import type { Catalog, Order, OrderAction, Product, Role, Shop, User } from "./types";

const address = {
  label: "Home",
  line: "14, 4th Cross, 12th Main",
  area: "Indiranagar",
  city: "Bengaluru",
  landmark: "Near the metro pillar",
  phone: "9876543210",
};

const users: User[] = [
  { id: "demo_customer", role: "customer", name: "Aanya Shah", email: "aanya@halo.app", phone: address.phone, address },
  { id: "demo_vendor", role: "vendor", name: "Rohit Menon", email: "rohit@halo.app", shopId: "demo_shop_food" },
  { id: "demo_rider", role: "rider", name: "Imran Qureshi", email: "imran@halo.app", phone: "9988776655", vehicle: "Scooter", online: true, cityId: "bengaluru" },
  { id: "demo_admin", role: "admin", name: "Leela Iyer", email: "leela@halo.app" },
];

const shops: Shop[] = [
  { id: "demo_shop_food", name: "Indiranagar Kitchen", category: "food", cityId: "bengaluru", area: "Indiranagar", rating: 4.8, reviews: 214, etaMin: 25, fee: 30, open: true, blurb: "Neighbourhood favourites, made fresh.", vendorId: "demo_vendor" },
  { id: "demo_shop_books", name: "Corner Bookshop", category: "books", cityId: "bengaluru", area: "Domlur", rating: 4.7, reviews: 98, etaMin: 35, fee: 20, open: true, blurb: "Good reads from a local independent shop.", vendorId: "demo_vendor" },
];

const products: Product[] = [
  { id: "demo_product_1", shopId: "demo_shop_food", name: "Masala Dosa", price: 180, blurb: "Crisp dosa with house potato masala.", available: true },
  { id: "demo_product_2", shopId: "demo_shop_food", name: "Paneer Roll", price: 210, blurb: "Paneer tikka wrapped with fresh greens.", available: true },
  { id: "demo_product_3", shopId: "demo_shop_food", name: "Filter Coffee", price: 75, blurb: "Freshly brewed South Indian coffee.", available: true },
  { id: "demo_product_4", shopId: "demo_shop_books", name: "The Blue Umbrella", price: 199, blurb: "A much-loved local classic.", available: true },
];

function makeOrder(id: string, code: string, status: string, productId: string, name: string, price: number, minutesAgo: number): Order {
  const items = [{ productId, name, price, qty: 1 }];
  const subtotal = price;
  const fee = 30;
  const platform = 9;
  return {
    id,
    code,
    customerId: "demo_customer",
    customerName: "Aanya Shah",
    shopId: "demo_shop_food",
    ...(status === "delivered" ? { riderId: "demo_rider", riderName: "Imran Qureshi" } : {}),
    items,
    address,
    payment: "upi",
    status,
    subtotal,
    fee,
    platform,
    total: subtotal + fee + platform,
    createdAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
    handoverCode: code.slice(-4),
  };
}

const orders: Order[] = [
  makeOrder("demo_order_placed", "HL-1842", "placed", "demo_product_1", "Masala Dosa", 180, 8),
  makeOrder("demo_order_ready", "HL-1843", "ready", "demo_product_2", "Paneer Roll", 210, 24),
  makeOrder("demo_order_delivered", "HL-1845", "delivered", "demo_product_3", "Filter Coffee", 75, 50),
];

export function createDemoCatalog(role: Role): Catalog {
  const user = users.find((item) => item.role === role);
  if (!user) throw new Error(`No demo account is available for ${role}.`);

  const visibleOrders = role === "rider"
    ? orders.filter((order) => order.status === "ready" || order.riderId === user.id)
    : role === "admin"
      ? orders
      : orders.filter((order) => role === "customer" ? order.customerId === user.id : order.shopId === user.shopId);

  return {
    user: { ...user, ...(user.address ? { address: { ...user.address } } : {}) },
    shops: shops.map((shop) => ({ ...shop })),
    products: products.map((product) => ({ ...product })),
    orders: visibleOrders.map((order) => ({ ...order, items: order.items.map((item) => ({ ...item })) })),
    people: users.map((person) => ({ ...person })),
  };
}

export function applyDemoOrderAction(order: Order, user: User, action: OrderAction): Order {
  const nextStatus: Record<OrderAction, string> = {
    accept: "accepted",
    reject: "rejected",
    preparing: "preparing",
    ready: "ready",
    claim: "assigned",
    pickup: "picked_up",
    enroute: "on_the_way",
    deliver: "delivered",
    cancel: "cancelled",
  };

  return {
    ...order,
    status: nextStatus[action] ?? order.status,
    ...(action === "claim" ? { riderId: user.id, riderName: user.name } : {}),
  };
}

export function updateDemoShop(shopsToUpdate: Shop[], shopId: string, open: boolean): Shop[] {
  return shopsToUpdate.map((shop) => shop.id === shopId ? { ...shop, open } : shop);
}
