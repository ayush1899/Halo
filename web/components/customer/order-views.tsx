"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { cityById } from "@/lib/catalog";
import { ACTION_LABEL, statusHeadline, STEPS } from "@/lib/copy";
import { ago, inr, isToday, paymentLabel } from "@/lib/format";
import { availableActions, stepIndex } from "@/lib/logic";
import type { Address, Payment } from "@/lib/types";
import { useHalo } from "../halo";
import { Button, Empty, Field } from "../ui";

export function CheckoutView() {
  const { user, lines, cartShop, money, placeOrder, cityId } = useHalo();
  const router = useRouter();
  const [payment, setPayment] = useState<Payment>("upi");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const city = cityById(cityId);
  const saved = user?.address;

  if (!cartShop || lines.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <Empty title="Your cart is empty" text="Add something from a shop nearby. A cart holds one shop at a time." action={<Link href="/c" className="text-sm font-medium">Browse shops</Link>} />
      </div>
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const address: Address = {
      label: String(form.get("label") || "Home"),
      line: String(form.get("line") || ""),
      area: String(form.get("area") || ""),
      city: String(form.get("city") || ""),
      landmark: String(form.get("landmark") || ""),
      phone: String(form.get("phone") || ""),
    };
    setPending(true);
    setError("");
    try {
      const order = await placeOrder({
        address,
        payment,
        note: String(form.get("note") || ""),
        saveAddress: form.get("save") === "on",
      });
      router.push(`/c/orders/${order.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not place the order.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto grid max-w-5xl gap-8 px-4 py-6 md:grid-cols-[1.1fr_0.9fr] md:px-6">
      <div>
        <h1 className="font-display text-5xl">Checkout</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">{cartShop.name} · {lines.length} item{lines.length === 1 ? "" : "s"}</p>
        <div className="mt-6 grid gap-3">
          <Field label="Label" name="label" defaultValue={saved?.label || "Home"} />
          <Field label="Address" name="line" required minLength={4} defaultValue={saved?.line || ""} placeholder="House, street, cross" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Area" name="area" defaultValue={saved?.area || ""} placeholder="Indiranagar" />
            <Field label="City" name="city" defaultValue={saved?.city || city?.name || ""} />
          </div>
          <Field label="Landmark" name="landmark" defaultValue={saved?.landmark || ""} />
          <Field label="Phone" name="phone" required inputMode="numeric" pattern="\d{10}" defaultValue={saved?.phone || user?.phone || ""} placeholder="10-digit mobile" />
          <label className="block text-sm">
            <span className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-[var(--muted)]">Note for the shop</span>
            <textarea name="note" className="field" placeholder="Gate code, spice level, gift wrap" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="save" defaultChecked className="h-4 w-4" />
            Save this address on the account
          </label>
        </div>
        <p className="mt-6 text-xs uppercase tracking-[0.16em] text-[var(--muted)]">Payment</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(["upi", "card", "cash"] as Payment[]).map((item) => (
            <button key={item} type="button" onClick={() => setPayment(item)} className={`h-11 rounded-full text-sm ${payment === item ? "bg-[var(--ink)] text-[#f3eee6]" : "bg-white"}`}>
              {paymentLabel(item)}
            </button>
          ))}
        </div>
        {error ? <p className="mt-3 text-sm text-[#9d2b1f]" role="alert">{error}</p> : null}
        <Button type="submit" className="mt-4 w-full" disabled={pending || !cartShop.open}>{pending ? "Placing…" : cartShop.open ? `Place order · ${inr(money.total)}` : "Shop is closed"}</Button>
      </div>
      <aside className="h-fit rounded-[28px] bg-[var(--paper-raised)] p-5 shadow-[var(--shadow)]">
        <h2 className="font-display text-3xl">{cartShop.name}</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {lines.map((line) => (
            <li key={line.product.id} className="flex justify-between gap-3">
              <span>{line.qty} × {line.product.name}</span>
              <span className="tabular-nums">{inr(line.product.price * line.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 border-t border-[var(--line)] pt-4 text-sm">
          <Money label="Items" value={money.subtotal} />
          <Money label="Delivery" value={money.fee} />
          <Money label="Halo fee" value={money.platform} />
          <div className="flex justify-between pt-2 font-medium"><dt>Total</dt><dd className="tabular-nums">{inr(money.total)}</dd></div>
        </dl>
      </aside>
    </form>
  );
}

function Money({ label, value }: { label: string; value: number }) {
  return <div className="flex justify-between text-[var(--muted)]"><dt>{label}</dt><dd className="tabular-nums text-[var(--ink)]">{inr(value)}</dd></div>;
}

export function OrdersView() {
  const { orders, shops, reorder } = useHalo();
  const [error, setError] = useState("");
  const active = orders.filter((order) => !["delivered", "rejected", "cancelled"].includes(order.status));
  const past = orders.filter((order) => ["delivered", "rejected", "cancelled"].includes(order.status));
  if (!orders.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <Empty title="No orders yet" text="When you place one, it stays here and updates while the rider is out." action={<Link href="/c" className="text-sm font-medium">Find a shop</Link>} />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-6">
      <h1 className="font-display text-5xl">Orders</h1>
      {error ? <p className="mt-3 text-sm text-[#9d2b1f]">{error}</p> : null}
      <Group title="In motion" orders={active} shops={shops} />
      <Group
        title="Earlier"
        orders={past}
        shops={shops}
        onReorder={(order) => {
          try {
            reorder(order);
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not reorder.");
          }
        }}
      />
    </div>
  );
}

function Group({
  title,
  orders,
  shops,
  onReorder,
}: {
  title: string;
  orders: ReturnType<typeof useHalo>["orders"];
  shops: ReturnType<typeof useHalo>["shops"];
  onReorder?: (order: ReturnType<typeof useHalo>["orders"][number]) => void;
}) {
  if (!orders.length) return null;
  return (
    <section className="mt-6">
      <h2 className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">{title}</h2>
      <ul className="mt-3 space-y-3">
        {orders.map((order) => {
          const shop = shops.find((item) => item.id === order.shopId);
          return (
            <li key={order.id} className="rounded-[24px] bg-[var(--paper-raised)] p-4 shadow-[var(--shadow)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link href={`/c/orders/${order.id}`} className="font-display text-2xl">{shop?.name ?? "Shop"}</Link>
                  <p className="text-sm text-[var(--muted)]">{order.code} · {ago(order.createdAt)}{isToday(order.createdAt) ? "" : ""}</p>
                </div>
                <p className="tabular-nums">{inr(order.total)}</p>
              </div>
              <p className="mt-2 text-sm">{statusHeadline(order.status, shop?.name ?? "The shop")}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{order.items.map((item) => `${item.qty} × ${item.name}`).join(", ")}</p>
              {onReorder && order.status === "delivered" ? (
                <button type="button" className="mt-3 text-sm font-medium" onClick={() => onReorder(order)}>Order again</button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function TrackingView() {
  const { id } = useParams<{ id: string }>();
  const { orders, shops, user, act } = useHalo();
  const router = useRouter();
  const order = orders.find((item) => item.id === id);
  const [error, setError] = useState("");
  if (!order || !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <Empty title="That order is not here" text="It may belong to another account." action={<Link href="/c/orders" className="text-sm font-medium">All orders</Link>} />
      </div>
    );
  }
  const shop = shops.find((item) => item.id === order.shopId);
  const index = stepIndex(order.status);
  const closed = order.status === "cancelled" || order.status === "rejected";
  const actions = availableActions(order, { id: user.id, role: user.role, name: user.name, shopId: user.shopId });
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-6">
      <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">{order.code}</p>
      <h1 className="mt-2 font-display text-5xl leading-none">{statusHeadline(order.status, shop?.name ?? "The shop")}</h1>
      <p className="mt-3 text-sm text-[var(--muted)]">
        {order.address.line}, {order.address.area} · {paymentLabel(order.payment)} · {inr(order.total)}
        {order.riderName ? ` · ${order.riderName}` : ""}
      </p>
      {order.handoverCode && !closed && order.status !== "delivered" ? (
        <div className="mt-6 rounded-[24px] bg-[#1b1814] px-5 py-5 text-[#f3eee6]">
          <p className="text-xs uppercase tracking-[0.16em] text-white/50">Handover code</p>
          <p className="mt-1 font-display text-5xl tracking-[0.18em]">{order.handoverCode}</p>
          <p className="mt-2 text-sm text-white/70">Give this to the rider at the door. The delivery is not complete until they enter it.</p>
        </div>
      ) : null}
      {closed ? (
        <p className="mt-6 rounded-[24px] bg-[#f6d6c8] px-4 py-4 text-sm">{order.status === "cancelled" ? "This order was cancelled before the shop started." : "The shop declined. You have not been charged a delivery."}</p>
      ) : (
        <ol className="mt-8 space-y-0">
          {STEPS.map((step, stepNumber) => {
            const done = index >= stepNumber;
            const current = index === stepNumber;
            return (
              <li key={step.id} className="grid grid-cols-[1.25rem_1fr] gap-3">
                <div className="flex flex-col items-center">
                  <span className={`mt-1 h-3 w-3 rounded-full ${done ? "bg-[var(--ember)]" : "bg-black/15"} ${current ? "ring-4 ring-[#f6d6c8]" : ""}`} />
                  {stepNumber < STEPS.length - 1 ? <span className={`w-px flex-1 ${done && index > stepNumber ? "bg-[var(--ember)]" : "bg-black/10"}`} /> : null}
                </div>
                <div className="pb-6">
                  <p className={`text-sm font-medium ${done ? "" : "text-[var(--muted)]"}`}>{step.label}</p>
                  {current ? <p className="text-sm text-[var(--muted)]">{step.text}</p> : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <ul className="rounded-[24px] bg-white p-4 text-sm">
        {order.items.map((item) => (
          <li key={item.productId} className="flex justify-between py-1"><span>{item.qty} × {item.name}</span><span className="tabular-nums">{inr(item.price * item.qty)}</span></li>
        ))}
      </ul>
      {order.note ? <p className="mt-3 text-sm text-[var(--muted)]">Note: {order.note}</p> : null}
      {error ? <p className="mt-3 text-sm text-[#9d2b1f]">{error}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action}
            variant={action === "cancel" ? "danger" : "quiet"}
            onClick={() => {
              void act(order.id, action).catch((reason) => setError(reason instanceof Error ? reason.message : "Could not update."));
            }}
          >
            {ACTION_LABEL[action]}
          </Button>
        ))}
        <Button variant="ghost" onClick={() => router.push("/c/orders")}>All orders</Button>
      </div>
    </div>
  );
}
