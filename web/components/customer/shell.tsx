"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, MapPin, Package, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { CITIES } from "@/lib/catalog";
import { inr } from "@/lib/format";
import { homeFor, useHalo } from "../halo";
import { Wordmark } from "../mark";
import { Button, cn } from "../ui";

export function CustomerShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const halo = useHalo();
  const count = halo.lines.reduce((sum, line) => sum + line.qty, 0);
  const [placeOpen, setPlaceOpen] = useState(false);

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[#f3eee6]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-6">
          <Link href="/c" aria-label="Halo home"><Wordmark size={28} /></Link>
          <button type="button" onClick={() => setPlaceOpen(true)} className="inline-flex h-10 max-w-[46vw] items-center gap-1.5 rounded-full bg-white px-3 text-sm md:max-w-none">
            <MapPin size={15} />
            <span className="truncate">{halo.locationLabel}</span>
          </button>
          <div className="ml-auto hidden items-center gap-2 md:flex">
            <label className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
              <input id="halo-search" value={halo.query} onChange={(event) => { halo.setQuery(event.target.value); if (path !== "/c") router.push("/c"); }} placeholder="Search shops or items" className="field h-10 w-64 rounded-full pl-9" />
            </label>
            <NavLink href="/c" active={path === "/c"}>Home</NavLink>
            <NavLink href="/c/orders" active={path.startsWith("/c/orders")}>Orders</NavLink>
            <NavLink href="/c/account" active={path.startsWith("/c/account")}>Account</NavLink>
            <button type="button" onClick={() => halo.setCartOpen(true)} className="relative grid h-10 w-10 place-items-center rounded-full bg-[var(--ink)] text-[#f3eee6]" aria-label="Open cart">
              <ShoppingBag size={16} />
              {count > 0 ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--ember)] px-1 text-[11px]">{count}</span> : null}
            </button>
          </div>
          <button type="button" onClick={() => halo.setCartOpen(true)} className="relative ml-auto grid h-10 w-10 place-items-center rounded-full bg-[var(--ink)] text-[#f3eee6] md:hidden" aria-label="Open cart">
            <ShoppingBag size={16} />
            {count > 0 ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--ember)] px-1 text-[11px]">{count}</span> : null}
          </button>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <label className="relative block">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input id="halo-search-mobile" value={halo.query} onChange={(event) => { halo.setQuery(event.target.value); if (path !== "/c") router.push("/c"); }} placeholder="Search shops or items" className="field h-11 rounded-full pl-9" />
          </label>
        </div>
      </header>
      {children}
      <nav className="dock fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[#f3eee6]/95 backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-4 text-xs">
          <Dock href="/c" label="Home" active={path === "/c"} icon={<Home size={18} />} />
          <button type="button" className="grid place-items-center gap-1 py-2 text-[var(--muted)]" onClick={() => { router.push("/c"); document.getElementById("halo-search-mobile")?.focus(); }}>
            <Search size={18} />Search
          </button>
          <Dock href="/c/orders" label="Orders" active={path.startsWith("/c/orders")} icon={<Package size={18} />} />
          <Dock href="/c/account" label="Account" active={path.startsWith("/c/account")} icon={<UserRound size={18} />} />
        </div>
      </nav>
      {halo.cartOpen ? <CartSheet /> : null}
      {placeOpen ? <PlaceSheet onClose={() => setPlaceOpen(false)} /> : null}
      {halo.switchAsk ? <SwitchModal /> : null}
    </div>
  );
}

function NavLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return <Link href={href} className={cn("rounded-full px-3 py-2 text-sm", active ? "bg-white" : "text-[var(--muted)]")}>{children}</Link>;
}

function Dock({ href, label, active, icon }: { href: string; label: string; active: boolean; icon: React.ReactNode }) {
  return (
    <Link href={href} className={cn("grid place-items-center gap-1 py-2", active ? "text-[var(--ink)]" : "text-[var(--muted)]")}>
      {icon}{label}
    </Link>
  );
}

function PlaceSheet({ onClose }: { onClose: () => void }) {
  const { cityId, locate, locating, locationError, setCity } = useHalo();
  return (
    <div className="fixed inset-0 z-50">
      <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close location" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-auto rounded-t-[28px] bg-[#fffaf4] p-5 md:inset-x-auto md:bottom-auto md:left-1/2 md:top-24 md:w-[420px] md:-translate-x-1/2 md:rounded-[28px]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl">Where are you?</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Halo shows shops in the city you are in.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-black/5"><X size={16} /></button>
        </div>
        <Button className="mt-4 w-full" onClick={() => void locate().then((ok) => { if (ok) onClose(); })} disabled={locating}>
          {locating ? "Finding you…" : "Use this device's location"}
        </Button>
        {locationError ? <p className="mt-2 text-sm text-[#9d2b1f]" role="alert">{locationError}</p> : null}
        <ul className="mt-4 grid gap-1">
          {CITIES.map((city) => (
            <li key={city.id}>
              <button type="button" onClick={() => { setCity(city.id); onClose(); }} className={cn("flex w-full items-center justify-between rounded-2xl px-3 py-3 text-left", city.id === cityId ? "bg-[#f6d6c8]" : "hover:bg-black/5")}>
                <span>{city.name}</span>
                {city.id === cityId ? <span className="text-xs uppercase tracking-[0.14em]">Showing</span> : null}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function CartSheet() {
  const { lines, cartShop, money, setCartOpen, setQty, clearCart } = useHalo();
  const router = useRouter();
  return (
    <div className="fixed inset-0 z-50">
      <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close cart" onClick={() => setCartOpen(false)} />
      <aside className="absolute bottom-0 right-0 flex max-h-[92vh] w-full flex-col rounded-t-[28px] bg-[#fffaf4] p-5 shadow-2xl md:bottom-0 md:top-0 md:max-h-none md:w-[420px] md:rounded-none">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">Your cart</p>
            <h2 className="font-display text-3xl">{cartShop?.name ?? "Nothing yet"}</h2>
          </div>
          <button type="button" onClick={() => setCartOpen(false)} aria-label="Close cart" className="grid h-9 w-9 place-items-center rounded-full bg-black/5"><X size={16} /></button>
        </div>
        {lines.length === 0 ? (
          <p className="mt-8 text-sm text-[var(--muted)]">Add something from a shop nearby. A cart holds one shop at a time, so the rider makes a single stop.</p>
        ) : (
          <>
            <ul className="mt-5 flex-1 space-y-4 overflow-auto">
              {lines.map((line) => (
                <li key={line.product.id} className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{line.product.name}</p>
                    <p className="text-sm text-[var(--muted)]">{inr(line.product.price)}</p>
                  </div>
                  <Qty qty={line.qty} onChange={(qty) => setQty(line.product.id, qty)} />
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-[var(--line)] pt-4 text-sm">
              <Row label="Items" value={inr(money.subtotal)} />
              <Row label="Delivery" value={inr(money.fee)} />
              <Row label="Halo fee" value={inr(money.platform)} />
              <div className="flex justify-between pt-2 text-base font-medium"><dt>Total</dt><dd className="tabular-nums">{inr(money.total)}</dd></div>
            </dl>
            <Button className="mt-4 w-full" onClick={() => { setCartOpen(false); router.push("/c/checkout"); }}>Review order · {inr(money.total)}</Button>
            <button type="button" onClick={clearCart} className="mt-3 text-sm text-[var(--muted)]">Clear cart</button>
          </>
        )}
      </aside>
    </div>
  );
}

function SwitchModal() {
  const { switchAsk, shops, cartShop, confirmSwitch, cancelSwitch } = useHalo();
  const next = shops.find((shop) => shop.id === switchAsk?.shopId);
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center px-4">
      <button type="button" className="absolute inset-0 bg-black/45" aria-label="Keep current cart" onClick={cancelSwitch} />
      <div className="relative w-full max-w-sm rounded-[28px] bg-[#fffaf4] p-5">
        <h2 className="font-display text-3xl">Start a new cart?</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">Your current cart is from {cartShop?.name}. {next?.name} needs its own trip.</p>
        <div className="mt-4 grid gap-2">
          <Button onClick={confirmSwitch}>Switch to {next?.name}</Button>
          <Button variant="ghost" onClick={cancelSwitch}>Keep {cartShop?.name}</Button>
        </div>
      </div>
    </div>
  );
}

export function Qty({ qty, onChange }: { qty: number; onChange: (qty: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-[var(--line)] bg-white">
      <button type="button" className="grid h-9 w-9 place-items-center" onClick={() => onChange(qty - 1)} aria-label="Decrease quantity">−</button>
      <span className="w-5 text-center text-sm tabular-nums">{qty}</span>
      <button type="button" className="grid h-9 w-9 place-items-center disabled:opacity-30" onClick={() => onChange(qty + 1)} disabled={qty >= 10} aria-label="Increase quantity">+</button>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between text-[var(--muted)]"><dt>{label}</dt><dd className="tabular-nums text-[var(--ink)]">{value}</dd></div>;
}

export function DemoRoles() {
  const { user, cityId, enterDemo } = useHalo();
  const router = useRouter();
  if (!user?.email.endsWith("@halo.app")) return null;
  const items: { role: "customer" | "vendor" | "rider" | "admin"; label: string }[] = [
    { role: "customer", label: "Customer" },
    { role: "vendor", label: "Shop" },
    { role: "rider", label: "Rider" },
    { role: "admin", label: "Desk" },
  ];
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-black/5 p-1 text-xs">
      {items.map((item) => (
        <button
          key={item.role}
          type="button"
          className={cn("rounded-full px-2.5 py-1", user.role === item.role && "bg-white")}
          onClick={() => {
            if (user.role === item.role) return;
            void enterDemo(item.role, user.cityId ?? cityId).then((next) => router.push(homeFor(next.role)));
          }}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
