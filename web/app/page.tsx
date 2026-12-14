import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES, CITIES, categoryById } from "@/lib/catalog";
import { withDb } from "@/lib/db";
import { Wordmark } from "@/components/mark";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Halo — anything from the neighbourhood, delivered",
  description: "Food, groceries, books, gifts, pharmacy essentials, and other local shops, delivered from the city you are in.",
};

export default async function Storefront() {
  const { shops } = await withDb((db) => ({ shops: db.shops }), false);
  return (
    <main>
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
        <Wordmark size={28} />
        <Link href="/enter" className="inline-flex h-10 items-center rounded-full bg-[var(--ink)] px-4 text-sm text-[#f3eee6]">Enter Halo</Link>
      </header>
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.15fr_0.85fr] md:px-6 md:py-16">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">{shops.length} local shops · {CITIES.length} cities</p>
          <h1 className="mt-4 max-w-xl font-display text-6xl leading-[0.92] md:text-7xl">Anything the neighbourhood already sells.</h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-[var(--muted)]">
            Halo connects customers, shops, and riders in the same order. Choose a city, or share your location, and only the shops that can reach you stay on the page.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/enter" className="inline-flex h-11 items-center rounded-full bg-[var(--ember)] px-5 text-sm font-medium text-white">Start an order</Link>
            <a href="#cities" className="inline-flex h-11 items-center rounded-full bg-white px-5 text-sm">See the cities</a>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORIES.map((category) => (
            <div key={category.id} className="rounded-[24px] p-4" style={{ background: category.tint, color: category.ink }}>
              <p className="text-xs uppercase tracking-[0.14em] opacity-70">{shops.filter((shop) => shop.category === category.id && shop.open).length} open</p>
              <p className="mt-6 font-display text-3xl leading-none">{category.label}</p>
            </div>
          ))}
        </div>
      </section>
      <section id="cities" className="mx-auto max-w-6xl px-4 pb-16 md:px-6">
        <h2 className="font-display text-4xl">Where Halo delivers</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {CITIES.map((city) => {
            const local = shops.filter((shop) => shop.cityId === city.id);
            return (
              <article key={city.id} className="rounded-[28px] bg-[var(--paper-raised)] p-5 shadow-[var(--shadow)]">
                <h3 className="font-display text-3xl">{city.name}</h3>
                <p className="mt-1 text-sm text-[var(--muted)]">{city.areas.join(" · ")}</p>
                <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                  {local.map((shop) => (
                    <li key={shop.id}>{shop.name}<span className="text-[var(--muted)]"> · {categoryById(shop.category).label}</span></li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
