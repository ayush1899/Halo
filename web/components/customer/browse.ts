"use client";

import { useMemo } from "react";
import { haversine, DELIVERY_RADIUS_KM } from "@/lib/logic";
import type { Product, Shop } from "@/lib/types";
import { useHalo } from "../halo";

export type NearbyShop = { shop: Shop; km: number };

export type ShopSort = "relevance" | "distance" | "rating" | "time" | "popular";

export function sortShops(rows: NearbyShop[], sort: ShopSort) {
  const copy = rows.slice();
  copy.sort((a, b) => {
    if (sort === "distance") return a.km - b.km;
    if (sort === "rating") return b.shop.rating - a.shop.rating || a.km - b.km;
    if (sort === "time") return a.shop.etaMin - b.shop.etaMin || a.km - b.km;
    if (sort === "popular") return b.shop.reviews - a.shop.reviews || a.km - b.km;
    if (a.shop.open !== b.shop.open) return a.shop.open ? -1 : 1;
    return a.km - b.km;
  });
  return copy;
}

export function useNearby() {
  const halo = useHalo();
  const rows = useMemo(() => {
    const list = halo.shops
      .filter((shop) => shop.cityId === halo.cityId)
      .map((shop) => ({ shop, km: haversine(halo.origin, shop) }))
      .filter((row) => halo.mode !== "device" || halo.far || row.km <= DELIVERY_RADIUS_KM);
    return sortShops(list, "distance");
  }, [halo.shops, halo.cityId, halo.origin, halo.mode, halo.far]);

  const q = halo.query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return rows;
    return rows.filter((row) => {
      if (row.shop.name.toLowerCase().includes(q) || row.shop.area.toLowerCase().includes(q) || row.shop.category.includes(q)) return true;
      return halo.products.some((product) => product.shopId === row.shop.id && product.name.toLowerCase().includes(q));
    });
  }, [rows, q, halo.products]);

  const products = useMemo(() => {
    const openIds = new Set(rows.filter((row) => row.shop.open).map((row) => row.shop.id));
    const catalog = halo.products.filter((product) => openIds.has(product.shopId) && product.available);
    if (!q) return catalog;
    return catalog.filter((product) => product.name.toLowerCase().includes(q) || product.blurb.toLowerCase().includes(q));
  }, [rows, halo.products, q]);

  return { ...halo, rows, filtered, products, q, radius: DELIVERY_RADIUS_KM };
}

export function shopOf(shops: Shop[], product: Product) {
  return shops.find((shop) => shop.id === product.shopId) ?? null;
}
