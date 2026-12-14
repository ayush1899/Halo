"use client";

import { FormEvent, useState } from "react";
import { CITIES } from "@/lib/catalog";
import { ACTION_LABEL } from "@/lib/copy";
import { ago, inr, isToday } from "@/lib/format";
import { availableActions, riderPayout } from "@/lib/logic";
import { useHalo } from "../halo";
import { WorkFrame } from "../work-frame";
import { Button } from "../ui";

export function RiderDesk() {
  const halo = useHalo();
  const user = halo.user;
  const [error, setError] = useState("");
  if (!user) return null;
  const actor = { id: user.id, role: user.role, name: user.name, shopId: user.shopId };
  const active = halo.orders.find((order) => order.riderId === user.id && !["delivered", "rejected", "cancelled"].includes(order.status));
  const open = halo.orders.filter((order) => order.status === "ready" && !order.riderId);
  const history = halo.orders.filter((order) => order.riderId === user.id && order.status === "delivered");
  const earned = history.reduce((sum, order) => sum + riderPayout(order), 0);
  const today = history.filter((order) => isToday(order.updatedAt)).reduce((sum, order) => sum + riderPayout(order), 0);

  async function run(task: () => Promise<void>) {
    setError("");
    try {
      await task();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update.");
    }
  }

  return (
    <WorkFrame
      eyebrow={user.vehicle || "Rider"}
      title={user.online ? "You are online" : "You are offline"}
      aside={
        <button type="button" onClick={() => void run(() => halo.setOnline(!user.online))} className={`h-10 rounded-full px-4 text-sm ${user.online ? "bg-[var(--tide)] text-white" : "bg-[var(--ink)] text-[#f3eee6]"}`}>
          {user.online ? "Go offline" : "Go online"}
        </button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-[32px] bg-[#1b1814] p-6 text-[#f3eee6]">
          <p className="text-xs uppercase tracking-[0.18em] text-white/50">{active ? "Current delivery" : "Waiting for a pickup"}</p>
          {active ? <Job orderId={active.id} /> : (
            <>
              <h2 className="mt-3 font-display text-5xl leading-none">{open.length ? `${open.length} ready to collect` : "Nothing ready"}</h2>
              <p className="mt-3 max-w-md text-sm text-white/65">Shops mark an order ready. You take one at a time, in {CITIES.find((city) => city.id === user.cityId)?.name}.</p>
            </>
          )}
          <div className="mt-6 grid grid-cols-2 gap-3 text-[#1b1814]">
            <div className="rounded-2xl bg-[#f3eee6] p-4"><p className="text-xs uppercase tracking-[0.14em] text-black/50">Today</p><p className="font-display text-3xl">{inr(today)}</p></div>
            <div className="rounded-2xl bg-[#f3eee6] p-4"><p className="text-xs uppercase tracking-[0.14em] text-black/50">All deliveries</p><p className="font-display text-3xl">{inr(earned)}</p></div>
          </div>
        </section>
        <section>
          <label className="block text-xs uppercase tracking-[0.14em] text-[var(--muted)]">City you ride in
            <select className="field mt-2" value={user.cityId || "bengaluru"} onChange={(event) => void run(() => halo.setRiderCity(event.target.value))}>
              {CITIES.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
            </select>
          </label>
          {error ? <p className="mt-3 text-sm text-[#9d2b1f]">{error}</p> : null}
          <h2 className="mt-6 font-display text-3xl">{active ? "This trip" : "Ready now"}</h2>
          <ul className="mt-3 space-y-3">
            {(active ? [active] : open).map((order) => {
              const shop = halo.shops.find((item) => item.id === order.shopId);
              return (
                <li key={order.id} className="rounded-[24px] bg-white p-4">
                  <p className="font-medium">{shop?.name} → {order.address.area}</p>
                  <p className="text-sm text-[var(--muted)]">{order.code} · {ago(order.updatedAt)} · you earn {inr(riderPayout(order))}</p>
                  <p className="mt-2 text-sm">Pickup: {shop?.area}. Drop: {order.address.line}, {order.address.area}.</p>
                  <p className="text-sm text-[var(--muted)]">{order.customerName} · {order.address.phone}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {availableActions(order, actor).map((action) => (
                      action === "deliver" ? (
                        <DeliverForm key={action} onSubmit={(otp) => run(() => halo.act(order.id, action, otp))} />
                      ) : (
                        <Button key={action} className="h-9" onClick={() => void run(() => halo.act(order.id, action))}>{ACTION_LABEL[action]}</Button>
                      )
                    ))}
                    <a className="inline-flex h-9 items-center rounded-full px-3 text-sm" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${order.address.line}, ${order.address.area}, ${order.address.city}`)}`} target="_blank" rel="noreferrer">Navigate</a>
                  </div>
                </li>
              );
            })}
            {!active && open.length === 0 ? <p className="text-sm text-[var(--muted)]">Stay online. A packed order in your city will show up here.</p> : null}
          </ul>
          <h2 className="mt-8 font-display text-3xl">History</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {history.map((order) => (
              <li key={order.id} className="flex justify-between rounded-2xl bg-white px-3 py-3">
                <span>{order.code} · {ago(order.updatedAt)}</span>
                <span className="tabular-nums">{inr(riderPayout(order))}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </WorkFrame>
  );
}

function DeliverForm({ onSubmit }: { onSubmit: (otp: string) => Promise<void> }) {
  const [otp, setOtp] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    void onSubmit(otp);
  }
  return (
    <form onSubmit={submit} className="flex gap-2">
      <input value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" placeholder="4-digit code" aria-label="Handover code" className="field h-9 w-32" />
      <Button type="submit" className="h-9" disabled={otp.length !== 4}>Confirm delivery</Button>
    </form>
  );
}

function Job({ orderId }: { orderId: string }) {
  const { orders, shops } = useHalo();
  const order = orders.find((item) => item.id === orderId);
  const shop = shops.find((item) => item.id === order?.shopId);
  if (!order) return null;
  return (
    <>
      <h2 className="mt-3 font-display text-5xl leading-none">{shop?.name}</h2>
      <p className="mt-3 text-sm text-white/70">Then to {order.address.line}, {order.address.area}. Handover to {order.customerName}.</p>
    </>
  );
}
