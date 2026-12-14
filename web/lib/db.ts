import fs from "fs/promises";
import path from "path";
import { buildDemoOrders, buildDemoProfiles, buildWorld } from "./catalog";
import { hashPassword } from "./password";
import type { Db } from "./types";

export const SEED_VERSION = 7;
const FILE = path.join(process.cwd(), "data", "db.json");

let memory: Db | null = null;
let queue: Promise<void> = Promise.resolve();

function createSeed(): Db {
  const { shops, products } = buildWorld();
  const passwordHash = hashPassword("halo123");
  const profiles = buildDemoProfiles();

  return {
    version: SEED_VERSION,
    users: profiles.map((profile) => ({ ...profile, passwordHash })),
    shops,
    products,
    orders: buildDemoOrders(shops, products, profiles),
    sessions: [],
  };
}

async function readFromDisk() {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const db = JSON.parse(raw) as Db;
    if (![SEED_VERSION, SEED_VERSION - 1, SEED_VERSION - 2, SEED_VERSION - 3].includes(db.version)) return null;
    return db;
  } catch {
    return null;
  }
}

function upgradeSeed(db: Db): Db {
  const { shops: seededShops, products: seededProducts } = buildWorld();
  const profiles = buildDemoProfiles();
  const passwordHash = hashPassword("halo123");
  const existingUsers = new Map(db.users.map((user) => [user.id, user]));
  const users = profiles.map((profile) => ({
    ...profile,
    ...existingUsers.get(profile.id),
    passwordHash: existingUsers.get(profile.id)?.passwordHash ?? passwordHash,
    cityId: profile.cityId,
  }));
  const seededShopIds = new Set(seededShops.map((shop) => shop.id));
  const seededProductIds = new Set(seededProducts.map((product) => product.id));
  const shops = [
    ...seededShops.map((shop) => {
      const existing = db.shops.find((item) => item.id === shop.id);
      return { ...existing, ...shop, open: existing?.open ?? shop.open };
    }),
    ...db.shops.filter((shop) => !seededShopIds.has(shop.id)),
  ];
  const products = [
    ...seededProducts.map((product) => {
      const existing = db.products.find((item) => item.id === product.id);
      return { ...existing, ...product, available: existing?.available ?? product.available };
    }),
    ...db.products.filter((product) => !seededProductIds.has(product.id)),
  ];
  const seededOrders = buildDemoOrders(shops, products, profiles);
  const supersededOrderIds = new Set([
    "ord_seed_placed",
    "ord_seed_ready",
    "ord_seed_road",
    "ord_seed_done",
    ...seededOrders.map((order, index) => {
      const cityId = order.shopId.split("_").slice(1, -1).join("_");
      return `ord_demo_${cityId}_${(index % 4) + 1}`;
    }),
  ]);
  const retainedOrders = db.orders.filter((order) => !supersededOrderIds.has(order.id));
  const orderIds = new Set(retainedOrders.map((order) => order.id));

  return {
    ...db,
    version: SEED_VERSION,
    users: [...users, ...db.users.filter((user) => !profiles.some((profile) => profile.id === user.id))],
    shops,
    products,
    orders: [...retainedOrders, ...seededOrders.filter((order) => !orderIds.has(order.id))],
  };
}

async function persist() {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(memory, null, 2));
}

async function hydrate() {
  if (memory?.version === SEED_VERSION) return memory;
  const disk = await readFromDisk();
  if (disk) {
    memory = disk.version === SEED_VERSION ? disk : upgradeSeed(disk);
    if (disk.version !== SEED_VERSION) await persist();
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
