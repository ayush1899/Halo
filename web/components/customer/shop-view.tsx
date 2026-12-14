"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Heart, Star } from "lucide-react";
import { CATEGORIES, categoryById } from "@/lib/catalog";
import { haversine } from "@/lib/logic";
import { inr, km } from "@/lib/format";
import type { CategoryId } from "@/lib/types";
import { useHalo } from "../halo";
import { CategoryIcon } from "../icons";
import { Button, Empty, Photo } from "../ui";
import { sortShops, useNearby, type ShopSort } from "./browse";
import { ShopCard, SortChips } from "./cards";
import { Qty } from "./shell";
import { useRecent, useSaved } from "./memory";

export function ShopView() {
  const { id } = useParams<{ id: string }>();
  const { shops, products, origin, add, lines, setQty } = useHalo();
  const { has, toggle } = useSaved();
  const shop = shops.find((item) => item.id === id);
  const menu = products.filter((product) => product.shopId === id);
  if (!shop) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Empty title="This shop is not here" text="It may have left Halo, or it belongs to another city." action={<Link href="/c" className="text-sm font-medium">Back home</Link>} />
      </div>
    );
  }
  const category = categoryById(shop.category);
  const distance = haversine(origin, shop);
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-6">
      <Photo category={shop.category} alt="" className="h-56 rounded-[32px] md:h-72" />
      <p className="mt-5 text-xs uppercase tracking-[0.18em]" style={{ color: category.ink }}>{category.label} · {shop.area}</p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-5xl leading-none">{shop.name}</h1>
        <p className="inline-flex items-center gap-1 text-sm"><Star size={14} className="fill-[var(--ink)]" /> {shop.rating.toFixed(1)} · {shop.reviews} reviews</p>
      </div>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--muted)]">{shop.blurb}</p>
      <p className="mt-3 text-sm">{km(distance)} away · {shop.open ? `${shop.etaMin} min · delivery ${inr(shop.fee)}` : "Closed right now"}</p>
      <ul className="mt-8 divide-y divide-[var(--line)]">
        {menu.map((product) => {
          const line = lines.find((item) => item.product.id === product.id);
          return (
            <li key={product.id} className="flex items-center gap-3 py-4">
              <div className="min-w-0 flex-1">
                <Link href={`/c/item/${product.id}`} className="font-medium">{product.name}</Link>
                <p className="text-sm text-[var(--muted)]">{product.blurb}</p>
                <p className="mt-1 tabular-nums">{inr(product.price)}</p>
              </div>
              <button type="button" aria-label={has(product.id) ? "Remove from saved" : "Save"} onClick={() => toggle(product.id)} className="grid h-9 w-9 place-items-center rounded-full bg-white">
                <Heart size={15} className={has(product.id) ? "fill-[var(--ember)] text-[var(--ember)]" : ""} />
              </button>
              {line ? <Qty qty={line.qty} onChange={(qty) => setQty(product.id, qty)} /> : (
                <Button className="h-9" disabled={!shop.open || !product.available} onClick={() => add(product)}>Add</Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ItemView() {
  const { id } = useParams<{ id: string }>();
  const { products, shops, add, lines, setQty, origin } = useHalo();
  const { remember } = useRecent();
  const { has, toggle } = useSaved();
  const product = products.find((item) => item.id === id);
  const shop = shops.find((item) => item.id === product?.shopId);

  const productId = product?.id;
  useEffect(() => {
    if (productId) remember(productId);
  }, [productId, remember]);

  if (!product || !shop) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Empty title="That item is gone" text="The shop may have taken it off the menu." action={<Link href="/c" className="text-sm font-medium">Back home</Link>} />
      </div>
    );
  }
  const line = lines.find((item) => item.product.id === product.id);
  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-6 md:grid-cols-2 md:px-6">
      <Photo category={shop.category} alt="" className="h-72 rounded-[32px] md:h-full md:min-h-80" />
      <div className="flex flex-col">
        <Link href={`/c/shop/${shop.id}`} className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">{shop.name} · {shop.area}</Link>
        <h1 className="mt-2 font-display text-5xl leading-none">{product.name}</h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--muted)]">{product.blurb}</p>
        <p className="mt-4 text-sm">{shop.open ? `${shop.etaMin} min · ${km(haversine(origin, shop))} away` : "The shop is closed"}</p>
        <p className="mt-6 font-display text-4xl">{inr(product.price)}</p>
        <div className="mt-6 flex items-center gap-3">
          {line ? <Qty qty={line.qty} onChange={(qty) => setQty(product.id, qty)} /> : (
            <Button disabled={!shop.open || !product.available} onClick={() => add(product)}>Add to cart</Button>
          )}
          <Button variant="ghost" onClick={() => toggle(product.id)}>{has(product.id) ? "Saved" : "Save"}</Button>
        </div>
      </div>
    </div>
  );
}

export function CategoryView() {
  const { id } = useParams<{ id: string }>();
  const { filtered } = useNearby();
  const category = categoryById(id as CategoryId);
  const rows = filtered.filter((row) => row.shop.category === id);
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <p className="text-xs uppercase tracking-[0.18em]" style={{ color: category.ink }}>{category.label}</p>
      <h1 className="mt-2 max-w-xl font-display text-5xl leading-none">{category.blurb}</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => <ShopCard key={row.shop.id} shop={row.shop} distance={row.km} />)}
      </div>
      {rows.length === 0 ? <p className="mt-6 text-sm text-[var(--muted)]">No shops in this category for the city you chose.</p> : null}
    </div>
  );
}

export function CategoriesView() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <h1 className="font-display text-5xl">What do you need?</h1>
      <p className="mt-2 max-w-lg text-sm text-[var(--muted)]">Every category is a local business. Halo is built so a new kind of shop can join without a new app.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map((category) => (
          <Link key={category.id} href={`/c/category/${category.id}`} className="rounded-[28px] p-5 transition hover:-translate-y-0.5" style={{ background: category.tint, color: category.ink }}>
            <CategoryIcon id={category.id} size={22} />
            <h2 className="mt-6 font-display text-3xl">{category.label}</h2>
            <p className="mt-2 text-sm opacity-80">{category.blurb}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function NearbyView() {
  const { filtered, cityName } = useNearby();
  const [sort, setSort] = useState<ShopSort>("distance");
  const rows = sortShops(filtered, sort);
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <h1 className="font-display text-5xl">Near {cityName}</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">Shops inside the delivery radius, sorted the way you want them.</p>
      <div className="mt-4"><SortChips value={sort} onChange={setSort} /></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => <ShopCard key={row.shop.id} shop={row.shop} distance={row.km} />)}
      </div>
    </div>
  );
}
