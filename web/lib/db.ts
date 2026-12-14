import fs from "fs/promises";
import path from "path";
import { buildWorld } from "./catalog";
import { priceOrder } from "./logic";
import { hashPassword } from "./password";
import type { Address, Db, Order, OrderItem } from "./types";

export const SEED_VERSION = 4;
const FILE = path.join(process.cwd(), "data", "db.json");

let memory: Db | null = null;
let queue: Promise<void> = Promise.resolve();

function stamp(minutesAgo: number) {
  return new Date(Date.now() - minutesAgo * 60000).toISOString();
}

function createSeed(): Db {
  const { shops, products } = buildWorld();
  const passwordHash = hashPassword("halo123");
  const address: Address = {
    label: "Home",
    line: "14, 4th Cross, 12th Main",
    area: "Indiranagar",
    city: "Bengaluru",
    landmark: "Near the metro pillar",
    phone: "9876543210",
  };
  const shop = shops.find((item) => item.id === "shop_bengaluru_food")!;
  const menu = products.filter((item) => item.shopId === shop.id);

  const make = (
    id: string,
    code: string,
    picks: { index: number; qty: number }[],
    status: Order["status"],
    payment: Order["payment"],
    minutesAgo: number,
    extra: Partial<Order> = {},
  ): Order => {
    const items: OrderItem[] = picks.map((pick) => ({
      productId: menu[pick.index].id,
      name: menu[pick.index].name,
      price: menu[pick.index].price,
      qty: pick.qty,
    }));
    const createdAt = stamp(minutesAgo);
    return {
      id,
      code,
      customerId: "u_customer",
      customerName: "Aanya Shah",
      shopId: shop.id,
      items,
      address,
      payment,
      status,
      ...priceOrder(items, shop.fee),
      createdAt,
      updatedAt: createdAt,
      handoverCode: code.replace(/\D/g, "").slice(-4),
      ...extra,
    };
  };

  return {
    version: SEED_VERSION,
    users: [
      {
        id: "u_customer",
        role: "customer",
        name: "Aanya Shah",
        email: "aanya@halo.app",
        passwordHash,
        phone: "9876543210",
        address,
      },
      {
        id: "u_vendor",
        role: "vendor",
        name: "Rohit Menon",
        email: "rohit@halo.app",
        passwordHash,
        shopId: "shop_bengaluru_food",
      },
      {
        id: "u_rider",
        role: "rider",
        name: "Imran Qureshi",
        email: "imran@halo.app",
        passwordHash,
        phone: "9988776655",
        vehicle: "Scooter",
        online: true,
        cityId: "bengaluru",
      },
      {
        id: "u_admin",
        role: "admin",
        name: "Leela Iyer",
        email: "leela@halo.app",
        passwordHash,
      },
    ],
    shops,
    products,
    orders: [
      make("ord_seed_placed", "HL-1842", [{ index: 0, qty: 1 }, { index: 1, qty: 1 }], "placed", "upi", 8, { note: "Extra napkins, please." }),
      make("ord_seed_ready", "HL-1843", [{ index: 2, qty: 1 }], "ready", "cash", 24),
      make("ord_seed_road", "HL-1844", [{ index: 3, qty: 2 }], "on_the_way", "card", 14, { riderId: "u_rider", riderName: "Imran Qureshi" }),
      make("ord_seed_done", "HL-1845", [{ index: 0, qty: 1 }], "delivered", "upi", 50, { riderId: "u_rider", riderName: "Imran Qureshi" }),
    ],
    sessions: [],
  };
}

async function readFromDisk() {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const db = JSON.parse(raw) as Db;
    if (db.version !== SEED_VERSION) return null;
    return db;
  } catch {
    return null;
  }
}

async function persist() {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(memory, null, 2));
}

async function hydrate() {
  if (memory?.version === SEED_VERSION) return memory;
  const disk = await readFromDisk();
  if (disk) {
    memory = disk;
    return memory;
  }
  memory = createSeed();
  await persist();
  return memory;
}

export function withDb<T>(fn: (db: Db) => T, write: boolean) {
  const task = queue.then(async () => {
    const db = await hydrate();
    const snapshot = write ? structuredClone(db) : null;
    try {
      const result = fn(db);
      if (write) await persist();
      return result;
    } catch (error) {
      if (write && snapshot) memory = snapshot;
      throw error;
    }
  });
  queue = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}
