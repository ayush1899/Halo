"use client";

import { FormEvent, useMemo, useState } from "react";
import { ACTION_LABEL } from "@/lib/copy";
import { ago, inr, isToday } from "@/lib/format";
import { availableActions } from "@/lib/logic";
import { useHalo } from "../halo";
import { WorkFrame } from "../work-frame";
import { Button, Field } from "../ui";

export function VendorDesk() {
  const halo = useHalo();
  const shop = halo.shops.find((item) => item.id === halo.user?.shopId);
  const menu = halo.products.filter((item) => item.shopId === shop?.id);
  const [error, setError] = useState("");
  const delivered = halo.orders.filter((order) => order.status === "delivered");
  const today = useMemo(() => halo.orders.filter((order) => isToday(order.createdAt)), [halo.orders]);
  const sales = delivered.reduce((sum, order) => sum + order.subtotal, 0);
  const commission = delivered.reduce((sum, order) => sum + order.platform, 0);
  const actor = halo.user ? { id: halo.user.id, role: halo.user.role, shopId: halo.user.shopId, name: halo.user.name } : null;

  async function run(task: () => Promise<void>) {
    setError("");
    try {
      await task();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save that.");
    }
  }

  function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    void run(async () => {
      await halo.saveProduct({ name: String(data.get("name") || ""), price: Number(data.get("price")), blurb: String(data.get("blurb") || "") });
      form.reset();
    });
  }

  if (!shop || !halo.user) {
    return (
      <WorkFrame eyebrow="Your shop" title="Opening">
        <p className="text-sm text-[var(--muted)]">Loading the counter…</p>
      </WorkFrame>
    );
  }

  return (
    <WorkFrame
      eyebrow="Your shop"
      title={shop.name}
      aside={
        <button
          type="button"
          onClick={() => void run(() => halo.setShopOpen(!shop.open))}
          className={`h-10 rounded-full px-4 text-sm ${shop.open ? "bg-[var(--tide)] text-white" : "bg-[var(--ink)] text-[#f3eee6]"}`}
        >
          {shop.open ? "Open" : "Closed"}
        </button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Open orders" value={String(halo.orders.filter((order) => !["delivered", "rejected", "cancelled"].includes(order.status)).length)} />
        <Stat label="Today" value={String(today.length)} />
        <Stat label="Item sales" value={inr(sales)} />
        <Stat label="Halo commission" value={inr(commission)} />
      </div>
      <p className="mt-3 text-sm text-[var(--muted)]">{shop.area} · {shop.open ? "Accepting orders" : "Customers can browse, not order."} Settlement on delivered orders is the item total. Halo keeps the {inr(9)} platform fee.</p>
      {error ? <p className="mt-3 text-sm text-[#9d2b1f]" role="alert">{error}</p> : null}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section>
          <h2 className="font-display text-3xl">Orders</h2>
          <ul className="mt-3 space-y-3">
            {halo.orders.map((order) => (
              <li key={order.id} className="rounded-[24px] bg-[var(--paper-raised)] p-4 shadow-[var(--shadow)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{order.code} · {order.customerName}</p>
                    <p className="text-sm text-[var(--muted)]">{ago(order.createdAt)} · {order.status.replaceAll("_", " ")}</p>
                  </div>
                  <p className="tabular-nums">{inr(order.total)}</p>
                </div>
                <p className="mt-2 text-sm">{order.items.map((item) => `${item.qty} × ${item.name}`).join(", ")}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">{order.address.line}, {order.address.area} · {order.address.phone}</p>
                {order.note ? <p className="mt-1 text-sm">Note: {order.note}</p> : null}
                {actor ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {availableActions(order, actor).map((action) => (
                      <Button key={action} variant={action === "reject" ? "danger" : "quiet"} className="h-9" onClick={() => void run(() => halo.act(order.id, action))}>
                        {ACTION_LABEL[action]}
                      </Button>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
            {halo.orders.length === 0 ? <p className="text-sm text-[var(--muted)]">No orders yet. Leave the shop open.</p> : null}
          </ul>
        </section>
        <section>
          <h2 className="font-display text-3xl">Menu</h2>
          <form onSubmit={addItem} className="mt-3 grid gap-2 rounded-[24px] bg-white p-4">
            <Field label="New item" name="name" required placeholder="Name" />
            <Field label="Price" name="price" required type="number" min={1} placeholder="₹" />
            <Field label="Note" name="blurb" placeholder="A short line" />
            <Button type="submit">Add to menu</Button>
          </form>
          <ul className="mt-3 space-y-2">
            {menu.map((product) => (
              <li key={product.id} className="rounded-[22px] bg-[var(--paper-raised)] p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{product.name}</p>
                    <p className="text-sm text-[var(--muted)]">{product.blurb}</p>
                  </div>
                  <p className="tabular-nums">{inr(product.price)}</p>
                </div>
                <div className="mt-2 flex gap-3 text-sm">
                  <button type="button" onClick={() => void run(() => halo.saveProduct({ id: product.id, available: !product.available }))}>
                    {product.available ? "Hide" : "Show"}
                  </button>
                  <button type="button" className="text-[#9d2b1f]" onClick={() => void run(() => halo.removeProduct(product.id))}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </WorkFrame>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[22px] bg-white px-4 py-4">
      <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">{label}</p>
      <p className="mt-1 font-display text-3xl tabular-nums">{value}</p>
    </div>
  );
}
