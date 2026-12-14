import { buildDemoOrders, buildDemoProfiles, buildWorld } from "../shared/catalog";
import type { Catalog, Order, OrderAction, Role, User } from "./types";

export function createDemoCatalog(role: Role, cityId = "bengaluru"): Catalog {
  const { shops, products } = buildWorld();
  const profiles = buildDemoProfiles();
  const city = cityId || "bengaluru";
  const user = profiles.find((item) => item.role === role && (role === "admin" || item.cityId === city));
  if (!user) throw new Error(`No demo account is available for ${role} in ${cityId}.`);

  const orders = buildDemoOrders(shops, products, profiles);
  const visibleOrders = role === "rider"
    ? orders.filter((order) => order.status === "ready" || order.riderId === user.id)
    : role === "admin"
      ? orders
      : orders.filter((order) => role === "customer" ? order.customerId === user.id : order.shopId === user.shopId);

  return {
    user: { ...user, ...(user.address ? { address: { ...user.address } } : {}) },
    shops,
    products,
    orders: visibleOrders.map((order) => ({ ...order, items: order.items.map((item) => ({ ...item })) })),
    people: profiles,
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
    status: nextStatus[action],
    ...(action === "claim" ? { riderId: user.id, riderName: user.name } : {}),
  };
}

export function updateDemoShop(shops: Catalog["shops"], shopId: string, open: boolean) {
  return shops.map((shop) => shop.id === shopId ? { ...shop, open } : shop);
}
