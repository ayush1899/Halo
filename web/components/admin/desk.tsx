"use client";

import { useState } from "react";
import { CITIES, categoryById } from "@/lib/catalog";
import { inr } from "@/lib/format";
import { useHalo } from "../halo";
import { WorkFrame } from "../work-frame";

export function AdminDesk() {
  const { orders, shops, products, people } = useHalo();
  const [city, setCity] = useState("all");
  const live = orders.filter((order) => !["delivered", "rejected", "cancelled"].includes(order.status));
  const delivered = orders.filter((order) => order.status === "delivered");
  const revenue = delivered.reduce((sum, order) => sum + order.total, 0);
  const commission = delivered.reduce((sum, order) => sum + order.platform, 0);
  const visibleShops = shops.filter((shop) => city === "all" || shop.cityId === city);
  const customers = people.filter((user) => user.role === "customer").length;
  const vendors = people.filter((user) => user.role === "vendor").length;
  const riders = people.filter((user) => user.role === "rider").length;

  return (
    <WorkFrame eyebrow="Operations" title="Halo desk">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Orders" value={String(orders.length)} hint={`${live.length} in motion`} />
        <Tile label="Delivered revenue" value={inr(revenue)} hint={`${inr(commission)} platform fee`} />
        <Tile label="People" value={String(customers + vendors + riders)} hint={`${customers} customers · ${vendors} shops · ${riders} riders`} />
        <Tile label="Catalogue" value={String(shops.length)} hint={`${products.length} items · ${visibleShops.filter((shop) => shop.open).length} open in view`} />
      </div>
      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="font-display text-3xl">Live orders</h2>
        <select className="field h-10 w-auto" value={city} onChange={(event) => setCity(event.target.value)}>
          <option value="all">All cities</option>
          {CITIES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
      <div className="mt-3 overflow-auto rounded-[24px] bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Shop</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Rider</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.filter((order) => {
              const shop = shops.find((item) => item.id === order.shopId);
              return city === "all" || shop?.cityId === city;
            }).map((order) => {
              const shop = shops.find((item) => item.id === order.shopId);
              return (
                <tr key={order.id} className="border-t border-[var(--line)]">
                  <td className="px-4 py-3">{order.code}<div className="text-xs text-[var(--muted)]">{order.customerName}</div></td>
                  <td className="px-4 py-3">{shop?.name}<div className="text-xs text-[var(--muted)]">{shop ? categoryById(shop.category).label : ""}</div></td>
                  <td className="px-4 py-3">{order.status.replaceAll("_", " ")}</td>
                  <td className="px-4 py-3">{order.riderName || "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{inr(order.total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <h2 className="mt-8 font-display text-3xl">Shops</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {visibleShops.map((shop) => (
          <li key={shop.id} className="flex items-center justify-between rounded-[22px] bg-[var(--paper-raised)] px-4 py-3">
            <div>
              <p className="font-medium">{shop.name}</p>
              <p className="text-sm text-[var(--muted)]">{categoryById(shop.category).label} · {shop.area} · {shop.open ? "Open" : "Closed"}</p>
            </div>
            <p className="text-sm tabular-nums">{shop.rating.toFixed(1)}</p>
          </li>
        ))}
      </ul>
      <p className="mt-8 max-w-2xl text-sm text-[var(--muted)]">Commission is a flat {inr(9)} Halo fee on every order, kept separate from the shop&apos;s item total and the rider&apos;s delivery payout. Category lists live in the catalogue so a new local business type does not require a new screen.</p>
    </WorkFrame>
  );
}

function Tile({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-[24px] bg-white p-4">
      <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">{label}</p>
      <p className="mt-1 font-display text-4xl tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-[var(--muted)]">{hint}</p>
    </div>
  );
}
