import { CITIES } from "./catalog";
import type { Action, Order, OrderStatus, Role } from "./types";

export type Actor = { id: string; role: Role; shopId?: string; name: string };
export type Point = { lat: number; lng: number };

export function haversine(a: Point, b: Point) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function matchCity(label: string) {
  const name = label.toLowerCase();
  return CITIES.find((city) => city.aliases.some((alias) => name.includes(alias))) ?? null;
}

export function nearestCity(lat: number, lng: number) {
  return CITIES.slice().sort((a, b) => haversine({ lat, lng }, a) - haversine({ lat, lng }, b))[0];
}

export const DELIVERY_RADIUS_KM = 8;

export function priceOrder(items: { price: number; qty: number }[], fee: number) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const platform = subtotal > 0 ? 9 : 0;
  return { subtotal, fee, platform, total: subtotal + fee + platform };
}

export function riderPayout(order: { fee: number }) {
  return order.fee + 18;
}

export function acceptHandover(code: string | undefined, given: string) {
  const expected = (code ?? "").trim();
  const attempt = given.trim();
  return /^\d{4}$/.test(expected) && expected === attempt;
}

export function availableActions(order: Order, actor: Actor): Action[] {
  if (order.status === "rejected" || order.status === "cancelled" || order.status === "delivered") return [];
  if (actor.role === "customer" && order.customerId === actor.id && order.status === "placed") return ["cancel"];
  if (actor.role === "vendor" && actor.shopId && order.shopId === actor.shopId) {
    if (order.status === "placed") return ["accept", "reject"];
    if (order.status === "accepted") return ["preparing"];
    if (order.status === "preparing") return ["ready"];
  }
  if (actor.role === "rider") {
    if (order.status === "ready" && !order.riderId) return ["claim"];
    if (order.riderId === actor.id && order.status === "assigned") return ["pickup"];
    if (order.riderId === actor.id && order.status === "picked_up") return ["enroute"];
    if (order.riderId === actor.id && order.status === "on_the_way") return ["deliver"];
  }
  return [];
}

export function applyAction(order: Order, action: Action, actor: Actor): Order {
  if (!availableActions(order, actor).includes(action)) {
    throw new Error("That step is not available anymore.");
  }
  if (action === "accept") return { ...order, status: "accepted" };
  if (action === "reject") return { ...order, status: "rejected" };
  if (action === "preparing") return { ...order, status: "preparing" };
  if (action === "ready") return { ...order, status: "ready" };
  if (action === "claim") return { ...order, status: "assigned", riderId: actor.id, riderName: actor.name };
  if (action === "pickup") return { ...order, status: "picked_up" };
  if (action === "enroute") return { ...order, status: "on_the_way" };
  if (action === "deliver") return { ...order, status: "delivered" };
  return { ...order, status: "cancelled" };
}

export const STEP_ORDER: OrderStatus[] = ["placed", "accepted", "preparing", "ready", "assigned", "picked_up", "on_the_way", "delivered"];

export function stepIndex(status: OrderStatus) {
  return STEP_ORDER.indexOf(status);
}
