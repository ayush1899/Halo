"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CATEGORIES, COVERS } from "@/lib/catalog";
import { greeting } from "@/lib/format";
import { CategoryIcon } from "../icons";
import { Button } from "../ui";
import { sortShops, useNearby, type ShopSort } from "./browse";
import { ProductCard, ShopCard, SortChips } from "./cards";
import { useRecent } from "./memory";

const BANNERS = [
  { kicker: "Tonight", title: "A table, without the table.", text: "Kitchens near you are firing now.", href: "/c/category/food", image: COVERS.food },
  { kicker: "Same day", title: "Something to hand over.", text: "Gifts wrapped before the rider leaves.", href: "/c/category/gifts", image: COVERS.gifts },
  { kicker: "This morning", title: "Bread that still smells warm.", text: "Bakeries with a short trip.", href: "/c/category/bakery", image: COVERS.bakery },
];

export function HomeView() {
  const { user, filtered, products, q, rows, far, cityName, distanceNote, mode, locate, locating } = useNearby();
  const { ids: recentIds } = useRecent();
  const [sort, setSort] = useState<ShopSort>("relevance");
  const [banner, setBanner] = useState(0);
  const sorted = useMemo(() => sortShops(filtered, sort), [filtered, sort]);
  const quick = sorted.filter((row) => row.shop.open).slice().sort((a, b) => a.shop.etaMin - b.shop.etaMin).slice(0, 6);
  const popular = sorted.filter((row) => row.shop.open).slice().sort((a, b) => b.shop.reviews - a.shop.reviews).slice(0, 4);
  const picks = products.slice(0, 8);
  const recent = recentIds.flatMap((id) => products.filter((product) => product.id === id)).slice(0, 4);
  const first = user?.name.split(" ")[0] ?? "there";
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const slide = BANNERS[banner];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setBanner((index) => (index + 1) % BANNERS.length), 6500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <section className="grid items-stretch gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="rise flex flex-col justify-end py-2">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">{hello}, {first}</p>
          <h1 className="mt-3 max-w-xl font-display text-5xl leading-[0.92] md:text-7xl">{greeting()}</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--muted)]">{distanceNote}</p>
          {mode === "city" ? (
            <div className="mt-5">
              <Button variant="quiet" disabled={locating} onClick={() => void locate()}>{locating ? "Finding you…" : "Use this device's location"}</Button>
            </div>
          ) : null}
        </div>
        <Link href={slide.href} className="relative block min-h-64 overflow-hidden rounded-[32px] text-[#f3eee6]">
          <img src={slide.image} alt="" className="absolute inset-0 h-full w-full object-cover" referrerPolicy="no-referrer" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />
          <div className="relative flex h-full min-h-64 flex-col justify-end p-6">
            <p className="text-xs uppercase tracking-[0.18em] text-white/70">{slide.kicker}</p>
            <p className="mt-2 max-w-sm font-display text-4xl leading-none">{slide.title}</p>
            <p className="mt-3 max-w-xs text-sm text-white/80">{slide.text}</p>
            <div className="mt-5 flex gap-2">
              {BANNERS.map((item, index) => (
                <button key={item.kicker} type="button" aria-label={item.kicker} onClick={(event) => { event.preventDefault(); setBanner(index); }} className={`h-1.5 rounded-full ${index === banner ? "w-8 bg-white" : "w-3 bg-white/40"}`} />
              ))}
            </div>
          </div>
        </Link>
      </section>

      {far ? (
        <p className="mt-4 rounded-2xl bg-[#f6d6c8] px-4 py-3 text-sm">You are outside the cities Halo covers. Showing {cityName}, the nearest place we deliver.</p>
      ) : null}

      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="font-display text-3xl">Categories</h2>
          <Link href="/c/categories" className="text-sm text-[var(--muted)]">See all</Link>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {CATEGORIES.map((category) => (
            <Link key={category.id} href={`/c/category/${category.id}`} className="grid justify-items-center gap-2 rounded-[22px] px-1 py-3 text-center transition hover:-translate-y-0.5" style={{ background: category.tint, color: category.ink }}>
              <CategoryIcon id={category.id} />
              <span className="text-xs font-medium leading-tight">{category.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {q ? (
        <section className="mt-10">
          <h2 className="font-display text-3xl">Results for “{q}”</h2>
          {sorted.length === 0 && products.length === 0 ? <p className="mt-3 text-sm text-[var(--muted)]">Nothing in {cityName} matches that yet.</p> : null}
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((row) => <ShopCard key={row.shop.id} shop={row.shop} distance={row.km} />)}
          </div>
          {products.length ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.slice(0, 8).map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          ) : null}
        </section>
      ) : (
        <>
          <section className="mt-10">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl">Delivering quickly</h2>
                <p className="text-sm text-[var(--muted)]">Open shops with the shortest trip.</p>
              </div>
              <Link href="/c/nearby" className="shrink-0 text-sm text-[var(--muted)]">All nearby</Link>
            </div>
            <div className="flex gap-3 overflow-auto pb-2">
              {quick.map((row) => (
                <div key={row.shop.id} className="w-72 shrink-0"><ShopCard shop={row.shop} distance={row.km} /></div>
              ))}
              {quick.length === 0 ? <p className="text-sm text-[var(--muted)]">No open shops inside the delivery radius.</p> : null}
            </div>
          </section>

          <section className="mt-10">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl">Around {cityName}</h2>
                <p className="text-sm text-[var(--muted)]">{rows.length} shops inside the neighbourhood.</p>
              </div>
              <SortChips value={sort} onChange={setSort} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sorted.slice(0, 6).map((row) => <ShopCard key={row.shop.id} shop={row.shop} distance={row.km} featured />)}
            </div>
          </section>

          <section className="mt-10">
            <div className="mb-3 flex items-end justify-between">
              <h2 className="font-display text-3xl">Worth ordering</h2>
              <Link href="/c/offers" className="text-sm text-[var(--muted)]">Offers</Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {picks.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          </section>

          {recent.length ? (
            <section className="mt-10">
              <h2 className="font-display text-3xl">Recently viewed</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {recent.map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
            </section>
          ) : null}

          <section className="mt-10 mb-4">
            <h2 className="font-display text-3xl">Houses people return to</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {popular.map((row) => <ShopCard key={row.shop.id} shop={row.shop} distance={row.km} />)}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
