import { randomInt } from "crypto";
import { NextResponse } from "next/server";
import { CATEGORIES, COVERS, cityById } from "@/lib/catalog";
import { withDb } from "@/lib/db";
import { acceptHandover, applyAction, priceOrder, type Actor } from "@/lib/logic";
import { newId, newToken, verifyPassword, hashPassword } from "@/lib/password";
import type { Action, Address, Db, Order, Payment, Product, PublicUser, Role, Shop, User } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const API_HEADERS = {
  "Cache-Control": "no-store",
};

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: API_HEADERS });
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: API_HEADERS });
}

function fail(error: unknown) {
  if (error instanceof HttpError) return json({ error: error.message }, error.status);
  if (error instanceof Error && error.message === "That step is not available anymore.") {
    return json({ error: error.message }, 400);
  }
  console.error(error);
  return json({ error: "Something went wrong on our side." }, 500);
}

async function readBody(req: Request) {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function clean(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

function toPublic(user: User): PublicUser {
  const copy = { ...user };
  delete (copy as Partial<User>).passwordHash;
  return copy;
}

function tokenOf(req: Request) {
  const header = req.headers.get("authorization") || "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

function requireUser(req: Request, db: Db) {
  const token = tokenOf(req);
  const session = db.sessions.find((item) => item.token === token);
  const expiry = session ? Date.parse(session.expiresAt) : Number.NaN;
  const expired = Boolean(session && (!Number.isFinite(expiry) || expiry <= Date.now()));
  if (expired) {
    db.sessions = db.sessions.filter((item) => item.token !== token);
  }
  const user = session && !expired ? db.users.find((item) => item.id === session.userId) : undefined;
  if (!user) throw new HttpError(401, "Please sign in again.");
  return user;
}

function addressFrom(input: unknown): Address {
  const source = (input ?? {}) as Record<string, unknown>;
  return {
    label: clean(source.label, 24) || "Home",
    line: clean(source.line, 120),
    area: clean(source.area, 60),
    city: clean(source.city, 40),
    landmark: clean(source.landmark, 80),
    phone: clean(source.phone, 16).replace(/\D/g, "").slice(0, 10),
  };
}

function actor(user: User): Actor {
  return { id: user.id, role: user.role, shopId: user.shopId, name: user.name };
}

function catalog(db: Db, req: Request) {
  const user = requireUser(req, db);
  let orders = db.orders;
  if (user.role === "customer") orders = orders.filter((order) => order.customerId === user.id);
  if (user.role === "vendor") orders = orders.filter((order) => order.shopId === user.shopId);
  if (user.role === "rider") {
    orders = orders.filter((order) => {
      if (order.riderId === user.id) return true;
      const shop = db.shops.find((item) => item.id === order.shopId);
      return order.status === "ready" && !order.riderId && shop?.cityId === user.cityId;
    });
  }
  orders = orders
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((order) => visibleOrder(order, user));
  const payload = { user: toPublic(user), shops: db.shops, products: db.products, orders };
  if (user.role === "admin") return { ...payload, people: db.users.map(toPublic) };
  return payload;
}

function login(db: Db, body: Record<string, unknown>) {
  const email = clean(body.email, 80).toLowerCase();
  const password = String(body.password ?? "");
  const user = db.users.find((item) => item.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new HttpError(401, "That email and password don't match.");
  }
  const token = newToken();
  db.sessions.push({ token, userId: user.id, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() });
  return { token, user: toPublic(user) };
}

function register(db: Db, body: Record<string, unknown>) {
  const name = clean(body.name, 40);
  const email = clean(body.email, 80).toLowerCase();
  const password = String(body.password ?? "");
  const role = body.role as Role;
  if (name.length < 2) throw new HttpError(400, "Add your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "That email does not look right.");
  if (password.length < 6) throw new HttpError(400, "Use at least 6 characters for the password.");
  if (!["customer", "vendor", "rider"].includes(role)) throw new HttpError(400, "Choose how you will use Halo.");
  if (db.users.some((item) => item.email === email)) throw new HttpError(400, "An account already uses that email.");

  const user: User = {
    id: newId("u"),
    role,
    name,
    email,
    passwordHash: hashPassword(password),
    phone: clean(body.phone, 16).replace(/\D/g, "").slice(0, 10),
  };

  if (role === "customer") {
    user.address = { label: "Home", line: "", area: "", city: "Bengaluru", landmark: "", phone: user.phone || "" };
  }

  if (role === "rider") {
    const city = cityById(String(body.cityId ?? ""));
    const vehicle = ["Bike", "Scooter", "Cycle"].includes(String(body.vehicle)) ? String(body.vehicle) : "";
    if (!city) throw new HttpError(400, "Choose the city you ride in.");
    if (!vehicle) throw new HttpError(400, "Choose a bike, scooter, or cycle.");
    user.cityId = city.id;
    user.vehicle = vehicle;
    user.online = false;
  }

  if (role === "vendor") {
    const city = cityById(String(body.cityId ?? ""));
    const category = CATEGORIES.find((item) => item.id === body.category);
    const shopName = clean(body.shopName, 48);
    const area = clean(body.area, 40);
    if (!shopName) throw new HttpError(400, "Name your shop.");
    if (!category) throw new HttpError(400, "Choose what you sell.");
    if (!city) throw new HttpError(400, "Choose the city your shop is in.");
    if (!area) throw new HttpError(400, "Add the neighbourhood.");
    const shopId = newId("shop");
    user.shopId = shopId;
    db.shops.push({
      id: shopId,
      name: shopName,
      category: category.id,
      cityId: city.id,
      area,
      lat: city.lat + 0.012,
      lng: city.lng + 0.012,
      rating: 5,
      reviews: 0,
      etaMin: 30,
      fee: 29,
      open: true,
      blurb: category.blurb,
      vendorId: user.id,
      image: COVERS[category.id],
    });
    category.menu.forEach((item, index) => {
      db.products.push({
        id: `${shopId}_${index}`,
        shopId,
        name: item.name,
        price: item.price,
        blurb: item.blurb,
        available: true,
        image: COVERS[category.id],
      });
    });
  }

  db.users.push(user);
  const token = newToken();
  db.sessions.push({ token, userId: user.id, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() });
  return { token, user: toPublic(user) };
}

function placeOrder(db: Db, req: Request, body: Record<string, unknown>) {
  const user = requireUser(req, db);
  if (user.role !== "customer") throw new HttpError(400, "Only a customer account can place an order.");
  const shop = db.shops.find((item) => item.id === body.shopId);
  if (!shop) throw new HttpError(404, "That shop is not on Halo.");
  if (!shop.open) throw new HttpError(400, "This shop is closed. Your cart is still saved.");
  const incoming = Array.isArray(body.items) ? body.items : [];
  if (!incoming.length) throw new HttpError(400, "Add something before placing the order.");
  const items = incoming.map((raw) => {
    const source = raw as { productId?: string; qty?: number };
    const product = db.products.find((item) => item.id === source.productId && item.shopId === shop.id);
    const qty = Number(source.qty);
    if (!product || !product.available) throw new HttpError(400, "Something in your cart is no longer available.");
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) throw new HttpError(400, "Choose between 1 and 10 of each item.");
    return { productId: product.id, name: product.name, price: product.price, qty };
  });
  const address = addressFrom(body.address);
  if (!address.city) address.city = cityById(shop.cityId)?.name || "";
  if (address.line.length < 4) throw new HttpError(400, "Add a fuller address so the rider can find you.");
  if (!/^\d{10}$/.test(address.phone)) throw new HttpError(400, "Add a 10-digit phone number.");
  const payment = (["upi", "card", "cash"].includes(String(body.payment)) ? body.payment : "upi") as Payment;
  const now = new Date().toISOString();
  const order = {
    id: newId("ord"),
    code: `HL-${1842 + db.orders.length}`,
    customerId: user.id,
    customerName: user.name,
    shopId: shop.id,
    items,
    address,
    payment,
    status: "placed" as const,
    ...priceOrder(items, shop.fee),
    createdAt: now,
    updatedAt: now,
    note: clean(body.note, 180),
    handoverCode: String(randomInt(1000, 10000)),
  };
  db.orders.push(order);
  if (body.saveAddress) user.address = address;
  user.phone = address.phone;
  return { order, user: toPublic(user) };
}

function updateOrder(db: Db, req: Request, id: string, body: Record<string, unknown>) {
  const user = requireUser(req, db);
  const order = db.orders.find((item) => item.id === id);
  if (!order) throw new HttpError(404, "That order is not here.");
  const action = String(body.action) as Action;
  if (action === "claim") {
    if (!user.online) throw new HttpError(400, "Go online before taking a delivery.");
    const busy = db.orders.some(
      (item) => item.riderId === user.id && !["delivered", "rejected", "cancelled"].includes(item.status),
    );
    if (busy) throw new HttpError(400, "Finish the delivery you already have.");
    const shop = db.shops.find((item) => item.id === order.shopId);
    if (shop?.cityId !== user.cityId) throw new HttpError(400, "That delivery is in another city.");
  }
  if (action === "deliver" && !acceptHandover(order.handoverCode, clean(body.otp, 8))) {
    throw new HttpError(400, "The handover code does not match.");
  }
  const next = applyAction(order, action, actor(user));
  Object.assign(order, next, { updatedAt: new Date().toISOString() });
  return { order: visibleOrder(order, user) };
}

function visibleOrder(order: Order, user: User) {
  if (user.role === "admin" || (user.role === "customer" && order.customerId === user.id)) return order;
  const copy = { ...order };
  delete copy.handoverCode;
  return copy;
}

function ownShop(db: Db, user: User) {
  if (user.role !== "vendor" || !user.shopId) throw new HttpError(400, "This account does not have a shop.");
  const shop = db.shops.find((item) => item.id === user.shopId);
  if (!shop) throw new HttpError(404, "Your shop could not be found.");
  return shop;
}

function addProduct(db: Db, req: Request, body: Record<string, unknown>) {
  const shop = ownShop(db, requireUser(req, db));
  const name = clean(body.name, 60);
  const price = Number(body.price);
  if (!name) throw new HttpError(400, "Name the item.");
  if (!Number.isFinite(price) || price < 1 || price > 100000) throw new HttpError(400, "Enter a price in rupees.");
  const product: Product = {
    id: newId("prd"),
    shopId: shop.id,
    name,
    price: Math.round(price),
    blurb: clean(body.blurb, 140),
    available: true,
    image: COVERS[shop.category],
  };
  db.products.push(product);
  return { product };
}

function editProduct(db: Db, req: Request, id: string, body: Record<string, unknown>) {
  const shop = ownShop(db, requireUser(req, db));
  const product = db.products.find((item) => item.id === id && item.shopId === shop.id);
  if (!product) throw new HttpError(404, "That item is not on your menu.");
  if (body.name != null) {
    const name = clean(body.name, 60);
    if (!name) throw new HttpError(400, "Name the item.");
    product.name = name;
  }
  if (body.price != null) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 1 || price > 100000) throw new HttpError(400, "Enter a price in rupees.");
    product.price = Math.round(price);
  }
  if (body.blurb != null) product.blurb = clean(body.blurb, 140);
  if (typeof body.available === "boolean") product.available = body.available;
  return { product };
}

function removeProduct(db: Db, req: Request, id: string) {
  const shop = ownShop(db, requireUser(req, db));
  const index = db.products.findIndex((item) => item.id === id && item.shopId === shop.id);
  if (index < 0) throw new HttpError(404, "That item is not on your menu.");
  db.products.splice(index, 1);
  return { ok: true };
}

function setShop(db: Db, req: Request, body: Record<string, unknown>) {
  const shop: Shop = ownShop(db, requireUser(req, db));
  if (typeof body.open === "boolean") shop.open = body.open;
  return { shop };
}

function updateMe(db: Db, req: Request, body: Record<string, unknown>) {
  const user = requireUser(req, db);
  if (typeof body.online === "boolean" && user.role === "rider") user.online = body.online;
  if (body.cityId && user.role === "rider") {
    const city = cityById(String(body.cityId));
    if (!city) throw new HttpError(400, "Choose a city Halo delivers in.");
    user.cityId = city.id;
  }
  if (body.address && user.role === "customer") {
    const address = addressFrom(body.address);
    if (address.line.length < 4) throw new HttpError(400, "Add a fuller address.");
    if (address.phone && !/^\d{10}$/.test(address.phone)) throw new HttpError(400, "Add a 10-digit phone number.");
    user.address = address;
    if (address.phone) user.phone = address.phone;
  }
  return { user: toPublic(user) };
}

async function handle(req: Request, method: string, path: string[]) {
  const key = path[0];
  const id = path[1];
  const body = method === "GET" ? {} : await readBody(req);

  if (method === "GET" && key === "health") return { ok: true, service: "halo" };
  if (method === "GET" && key === "catalog") return withDb((db) => catalog(db, req), false);
  if (method === "POST" && key === "auth") {
    return withDb((db) => (body.mode === "register" ? register(db, body) : login(db, body)), true);
  }
  if (method === "POST" && key === "logout") {
    return withDb((db) => {
      const token = tokenOf(req);
      db.sessions = db.sessions.filter((item) => item.token !== token);
      return { ok: true };
    }, true);
  }
  if (method === "POST" && key === "orders") return withDb((db) => placeOrder(db, req, body), true);
  if (method === "PATCH" && key === "orders" && id) return withDb((db) => updateOrder(db, req, id, body), true);
  if (method === "POST" && key === "products") return withDb((db) => addProduct(db, req, body), true);
  if (method === "PATCH" && key === "products" && id) return withDb((db) => editProduct(db, req, id, body), true);
  if (method === "DELETE" && key === "products" && id) return withDb((db) => removeProduct(db, req, id), true);
  if (method === "PATCH" && key === "shop") return withDb((db) => setShop(db, req, body), true);
  if (method === "PATCH" && key === "me") return withDb((db) => updateMe(db, req, body), true);
  throw new HttpError(404, "Not found.");
}

async function dispatch(req: Request, ctx: { params: Promise<{ path: string[] }> }, method: string) {
  try {
    const { path } = await ctx.params;
    return json(await handle(req, method, path));
  } catch (error) {
    return fail(error);
  }
}

export function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return dispatch(req, ctx, "GET");
}
export function POST(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return dispatch(req, ctx, "POST");
}
export function PATCH(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return dispatch(req, ctx, "PATCH");
}
export function DELETE(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return dispatch(req, ctx, "DELETE");
}
