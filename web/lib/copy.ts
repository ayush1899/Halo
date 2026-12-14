import type { Action, OrderStatus } from "./types";

export const ACTION_LABEL: Record<Action, string> = {
  accept: "Accept order",
  reject: "Decline",
  preparing: "Start preparing",
  ready: "Ready for pickup",
  claim: "Take this delivery",
  pickup: "Picked up",
  enroute: "On the way",
  deliver: "Mark delivered",
  cancel: "Cancel order",
};

export const STEPS: { id: OrderStatus; label: string; text: string }[] = [
  { id: "placed", label: "Placed", text: "We sent this to the shop." },
  { id: "accepted", label: "Accepted", text: "The shop confirmed it." },
  { id: "preparing", label: "Preparing", text: "They are putting it together." },
  { id: "ready", label: "Ready", text: "Packed and waiting for a rider." },
  { id: "assigned", label: "Rider assigned", text: "A rider is heading to the shop." },
  { id: "picked_up", label: "Picked up", text: "The order is with your rider." },
  { id: "on_the_way", label: "On the way", text: "Almost at your door." },
  { id: "delivered", label: "Delivered", text: "It has arrived." },
];

export function statusHeadline(status: OrderStatus, shop: string) {
  switch (status) {
    case "placed":
      return `${shop} has your order.`;
    case "accepted":
      return `${shop} accepted.`;
    case "preparing":
      return `${shop} is preparing it.`;
    case "ready":
      return `Packed at ${shop}. A rider can take it now.`;
    case "assigned":
      return `A rider is collecting it from ${shop}.`;
    case "picked_up":
      return `Picked up from ${shop}.`;
    case "on_the_way":
      return "On the way to you.";
    case "delivered":
      return "Delivered.";
    case "rejected":
      return `${shop} could not take this order.`;
    case "cancelled":
      return "You cancelled this order.";
  }
}
