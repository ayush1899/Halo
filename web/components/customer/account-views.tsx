"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { statusHeadline } from "@/lib/copy";
import { ago } from "@/lib/format";
import type { Address } from "@/lib/types";
import { useHalo } from "../halo";
import { Button, Empty, Field } from "../ui";
import { ProductCard } from "./cards";
import { useSaved } from "./memory";
import { DemoRoles } from "./shell";

export function AccountView() {
  const { user, saveAddress, logout, orders } = useHalo();
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const saved = user?.address;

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
    setError("");
    setMessage("");
    try {
      await saveAddress(address);
      setMessage("Address saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save.");
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-6 md:px-6">
      <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">{user?.email}</p>
      <h1 className="mt-2 font-display text-5xl">{user?.name}</h1>
      <div className="mt-4"><DemoRoles /></div>
      <div className="mt-6 grid grid-cols-2 gap-2 text-sm">
        <Link href="/c/saved" className="rounded-[22px] bg-white px-4 py-4">Saved items</Link>
        <Link href="/c/offers" className="rounded-[22px] bg-white px-4 py-4">Offers</Link>
        <Link href="/c/inbox" className="rounded-[22px] bg-white px-4 py-4">Notifications <span className="text-[var(--muted)]">({orders.length})</span></Link>
        <Link href="/c/help" className="rounded-[22px] bg-white px-4 py-4">Help</Link>
      </div>
      <form onSubmit={onSubmit} className="mt-8 grid gap-3">
        <h2 className="font-display text-3xl">Delivery address</h2>
        <Field label="Label" name="label" defaultValue={saved?.label || "Home"} />
        <Field label="Address" name="line" required minLength={4} defaultValue={saved?.line || ""} />
        <Field label="Area" name="area" defaultValue={saved?.area || ""} />
        <Field label="City" name="city" defaultValue={saved?.city || ""} />
        <Field label="Landmark" name="landmark" defaultValue={saved?.landmark || ""} />
        <Field label="Phone" name="phone" required pattern="\d{10}" defaultValue={saved?.phone || user?.phone || ""} />
        {error ? <p className="text-sm text-[#9d2b1f]">{error}</p> : null}
        {message ? <p className="text-sm text-[var(--tide)]">{message}</p> : null}
        <Button type="submit">Save address</Button>
      </form>
      <button type="button" className="mt-8 text-sm text-[var(--muted)]" onClick={() => void logout().then(() => router.push("/"))}>Sign out</button>
    </div>
  );
}

export function SavedView() {
  const { products } = useHalo();
  const { ids } = useSaved();
  const saved = ids.flatMap((id) => products.filter((product) => product.id === id));
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <h1 className="font-display text-5xl">Saved</h1>
      {saved.length === 0 ? (
        <div className="mt-6"><Empty title="Nothing saved" text="Hearts on a dish or a book stay on this device, with your account." /></div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {saved.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      )}
    </div>
  );
}

const OFFERS = [
  { shop: "Saffron & Rye", category: "food", title: "A second bowl, on the house of timing.", text: "Open kitchens in Indiranagar are the fastest trip on Halo tonight.", href: "/c/category/food" },
  { shop: "Little Ribbon", category: "gifts", title: "Wrapped before the rider starts.", text: "Gift shops pack the same day. Add a note at checkout.", href: "/c/category/gifts" },
  { shop: "Warm Crumb", category: "bakery", title: "Dawn bread, short ride.", text: "Bakeries with the earliest batches are listed first when you sort by time.", href: "/c/category/bakery" },
];

export function OffersView() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-6">
      <h1 className="font-display text-5xl">Offers</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">Halo does not invent a discount the shop did not set. These are the trips worth taking today.</p>
      <ul className="mt-6 space-y-3">
        {OFFERS.map((offer) => (
          <li key={offer.title}>
            <Link href={offer.href} className="block rounded-[28px] bg-[var(--paper-raised)] p-5 shadow-[var(--shadow)]">
              <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">{offer.shop}</p>
              <h2 className="mt-2 font-display text-3xl leading-none">{offer.title}</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">{offer.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function InboxView() {
  const { orders, shops } = useHalo();
  return (
    <div className="mx-auto max-w-xl px-4 py-6 md:px-6">
      <h1 className="font-display text-5xl">Notifications</h1>
      <ul className="mt-6 space-y-3">
        {orders.map((order) => {
          const shop = shops.find((item) => item.id === order.shopId);
          return (
            <li key={order.id}>
              <Link href={`/c/orders/${order.id}`} className="block rounded-[24px] bg-white px-4 py-4">
                <p className="text-sm font-medium">{statusHeadline(order.status, shop?.name ?? "The shop")}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">{order.code} · {ago(order.updatedAt)}</p>
              </Link>
            </li>
          );
        })}
      </ul>
      {orders.length === 0 ? <p className="mt-4 text-sm text-[var(--muted)]">Order updates will collect here.</p> : null}
    </div>
  );
}

const HELP = [
  { q: "Why can a cart hold only one shop?", a: "A rider makes one pickup. Mixing shops would be a second trip, with a second fee." },
  { q: "What if location is blocked?", a: "Choose a city by hand. Halo never guesses a street without permission." },
  { q: "When is an order charged?", a: "UPI and card are recorded on the order. Cash is collected by the rider. A declined order does not go out for delivery." },
  { q: "Pharmacy orders", a: "Halo lists everyday pharmacy goods from the shop. Prescription medicines stay with the pharmacist and local rules." },
];

export function HelpView() {
  return (
    <div className="mx-auto max-w-xl px-4 py-6 md:px-6">
      <h1 className="font-display text-5xl">Help</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">Write to care@halo.app and include the order code, such as HL-1842.</p>
      <dl className="mt-6 space-y-5">
        {HELP.map((item) => (
          <div key={item.q}>
            <dt className="font-medium">{item.q}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{item.a}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
