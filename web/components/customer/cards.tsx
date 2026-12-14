"use client";

import Link from "next/link";
import { Heart, Star } from "lucide-react";
import { categoryById } from "@/lib/catalog";
import { inr, km } from "@/lib/format";
import type { Product, Shop } from "@/lib/types";
import { useHalo } from "../halo";
import { CategoryIcon } from "../icons";
import { Button, Photo, cn } from "../ui";
import { Qty } from "./shell";
import { useSaved } from "./memory";

export function ShopCard({ shop, distance, featured = false }: { shop: Shop; distance: number; featured?: boolean }) {
  const category = categoryById(shop.category);
  return (
    <Link href={`/c/shop/${shop.id}`} className={cn("group block overflow-hidden rounded-[28px] bg-[var(--paper-raised)] shadow-[var(--shadow)] transition hover:-translate-y-0.5", !shop.open && "opacity-80")}>
      <Photo category={shop.category} alt="" className={featured ? "h-52" : "h-36"} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em]" style={{ color: category.ink }}>{category.label}</p>
            <h3 className="mt-1 font-display text-[1.65rem] leading-none">{shop.name}</h3>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f3eee6] px-2 py-1 text-xs">
            <Star size={12} className="fill-[var(--ink)]" /> {shop.rating.toFixed(1)}
          </span>
        </div>
        <p className="mt-3 text-sm text-[var(--muted)]">
          {shop.area} · {km(distance)} · {shop.open ? `${shop.etaMin} min` : "Closed"}
        </p>
        <p className="mt-1 text-sm">{shop.open ? `Delivery ${inr(shop.fee)}` : "Opens again tomorrow morning"}</p>
      </div>
    </Link>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { shops, add, lines, setQty } = useHalo();
  const { has, toggle } = useSaved();
  const shop = shops.find((item) => item.id === product.shopId);
  const line = lines.find((item) => item.product.id === product.id);
  if (!shop) return null;
  return (
    <article className="flex flex-col overflow-hidden rounded-[28px] bg-[var(--paper-raised)] shadow-[var(--shadow)]">
      <Link href={`/c/item/${product.id}`} className="relative block">
        <Photo category={shop.category} alt="" className="h-36" />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/c/shop/${shop.id}`} className="text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">{shop.name}</Link>
            <h3 className="mt-1 font-display text-2xl leading-none"><Link href={`/c/item/${product.id}`}>{product.name}</Link></h3>
          </div>
          <button type="button" aria-label={has(product.id) ? "Remove from saved" : "Save"} onClick={() => toggle(product.id)} className="grid h-9 w-9 place-items-center rounded-full bg-[#f3eee6]">
            <Heart size={15} className={has(product.id) ? "fill-[var(--ember)] text-[var(--ember)]" : ""} />
          </button>
        </div>
        <p className="mt-2 line-clamp-2 text-sm text-[var(--muted)]">{product.blurb}</p>
        <div className="mt-auto flex items-center justify-between pt-4">
          <p className="font-medium tabular-nums">{inr(product.price)}</p>
          {line ? <Qty qty={line.qty} onChange={(qty) => setQty(product.id, qty)} /> : <Button className="h-9 px-3" onClick={() => add(product)} disabled={!shop.open}>Add</Button>}
        </div>
      </div>
    </article>
  );
}

export function SortChips({ value, onChange }: { value: string; onChange: (value: "relevance" | "distance" | "rating" | "time" | "popular") => void }) {
  const options = [
    ["relevance", "For you"],
    ["distance", "Nearest"],
    ["rating", "Rating"],
    ["time", "Fastest"],
    ["popular", "Popular"],
  ] as const;
  return (
    <div className="flex gap-2 overflow-auto pb-1">
      {options.map(([id, label]) => (
        <button key={id} type="button" onClick={() => onChange(id)} className={cn("h-9 shrink-0 rounded-full px-3 text-sm", value === id ? "bg-[var(--ink)] text-[#f3eee6]" : "bg-white")}>
          {label}
        </button>
      ))}
    </div>
  );
}
