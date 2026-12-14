"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bike, LayoutDashboard, Store, UserRound } from "lucide-react";
import { CATEGORIES, CITIES, demoProfileFor } from "@/lib/catalog";
import { homeFor, useHalo } from "./halo";
import { Wordmark } from "./mark";
import { Button, cn } from "./ui";
import type { Role } from "@/lib/types";

const lanes = ["Food", "Books", "Gifts", "Stationery", "Grocery", "Pharmacy", "Flowers", "Bakery"];

export function LoginView() {
  const { user, booting, login, register, enterDemo } = useHalo();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [role, setRole] = useState<Role>("customer");
  const [demoCityId, setDemoCityId] = useState("bengaluru");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (!booting && user) router.replace(homeFor(user.role));
  }, [booting, user, router]);

  async function run(task: () => Promise<{ role: Role }>) {
    setError("");
    setPending(true);
    try {
      const next = await task();
      router.push(homeFor(next.role));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  function onLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(() => login(email, password));
  }

  function onRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(() =>
      register({
        role,
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
        shopName: form.get("shopName"),
        category: form.get("category"),
        cityId: form.get("cityId"),
        area: form.get("area"),
        vehicle: form.get("vehicle"),
      }),
    );
  }

  return (
    <main className="min-h-screen md:grid md:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-[#1b1814] text-[#f3eee6] md:flex md:min-h-screen md:flex-col md:justify-between md:p-12">
        <Wordmark light />
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-white/50">Local shops · live riders</p>
          <h1 className="mt-4 max-w-xl font-display text-6xl leading-[0.95] xl:text-7xl">The neighbourhood, delivered.</h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-white/70">
            Food, books, gifts, stationery, and the shop you already like — packed by them, carried by a rider who knows the lanes.
          </p>
          <div className="mt-8 max-w-sm rounded-[28px] border border-white/10 bg-white/5 p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-white/45">On the way</p>
            <p className="mt-2 font-display text-3xl">Saffron & Rye · 18 min</p>
            <p className="mt-1 text-sm text-white/65">Wood-fired margherita is being packed in Indiranagar.</p>
          </div>
        </div>
        <div className="overflow-hidden text-sm uppercase tracking-[0.18em] text-white/40">
          <div className="marquee">
            {[...lanes, ...lanes].map((lane, index) => (
              <span key={`${lane}-${index}`}>{lane}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="mb-8 md:hidden">
          <Wordmark />
          <p className="mt-4 font-display text-4xl leading-none">The neighbourhood, delivered.</p>
        </div>
        <div className="mx-auto w-full max-w-md">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--muted)]">{creating ? "Open a shop, or join a route" : "Step inside"}</p>
          <h2 className="mt-2 font-display text-4xl">{creating ? "Create your place in Halo" : "Who is arriving?"}</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            Customers order. Shop owners list what they sell. Riders carry the last mile. The same order moves across all three.
          </p>

          {creating ? (
            <form onSubmit={onRegister} className="mt-6 grid gap-3">
              <div className="grid grid-cols-3 gap-2">
                {(["customer", "vendor", "rider"] as Role[]).map((item) => (
                  <button key={item} type="button" onClick={() => setRole(item)} className={cn("h-11 rounded-full border text-sm", role === item ? "border-[var(--ink)] bg-[var(--ink)] text-[#f3eee6]" : "border-[var(--line)] bg-white")}>
                    {item === "vendor" ? "Shop" : item === "rider" ? "Rider" : "Customer"}
                  </button>
                ))}
              </div>
              <input name="name" required placeholder="Your name" className="field" />
              <input name="email" type="email" required placeholder="Email" className="field" />
              <input name="password" type="password" required minLength={6} placeholder="Password, 6 or more characters" className="field" />
              {role === "vendor" ? (
                <>
                  <input name="shopName" required placeholder="Shop name" className="field" />
                  <select name="category" required className="field" defaultValue="food">
                    {CATEGORIES.map((category) => (
                      <option key={category.id} value={category.id}>{category.label}</option>
                    ))}
                  </select>
                  <select name="cityId" required className="field" defaultValue="bengaluru">
                    {CITIES.map((city) => (
                      <option key={city.id} value={city.id}>{city.name}</option>
                    ))}
                  </select>
                  <input name="area" required placeholder="Neighbourhood, such as Indiranagar" className="field" />
                </>
              ) : null}
              {role === "rider" ? (
                <>
                  <select name="cityId" required className="field" defaultValue="bengaluru">
                    {CITIES.map((city) => (
                      <option key={city.id} value={city.id}>{city.name}</option>
                    ))}
                  </select>
                  <select name="vehicle" required className="field" defaultValue="Scooter">
                    <option>Scooter</option>
                    <option>Bike</option>
                    <option>Cycle</option>
                  </select>
                </>
              ) : null}
              {error ? <p className="text-sm text-[#9d2b1f]" role="alert">{error}</p> : null}
              <Button type="submit" disabled={pending} className="mt-1">{pending ? "Creating…" : "Create account"}</Button>
              <button type="button" className="text-sm text-[var(--muted)]" onClick={() => { setCreating(false); setError(""); }}>I already have an account</button>
            </form>
          ) : (
            <>
              <div className="mt-6 grid gap-2">
                <label className="grid gap-1.5 text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                  Demo city
                  <select value={demoCityId} onChange={(event) => setDemoCityId(event.target.value)} className="field text-sm normal-case tracking-normal">
                    {CITIES.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
                  </select>
                </label>
                {[
                  { role: "customer" as const, caption: "Customer · shop the local neighbourhood", icon: UserRound },
                  { role: "vendor" as const, caption: "Shop · manage local orders and menu", icon: Store },
                  { role: "rider" as const, caption: "Rider · manage deliveries in this city", icon: Bike },
                  { role: "admin" as const, caption: "Operations · every city, every order", icon: LayoutDashboard },
                ].map((demo) => (
                  <button key={demo.role} type="button" disabled={pending} onClick={() => void run(() => enterDemo(demo.role, demoCityId))} className="flex items-center gap-3 rounded-[22px] border border-[var(--line)] bg-[var(--paper-raised)] px-3 py-3 text-left transition hover:-translate-y-0.5 hover:border-[var(--ink)] disabled:opacity-50">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f6d6c8]"><demo.icon size={18} /></span>
                    <span>
                      <span className="block text-sm font-medium">{demoProfileFor(demo.role, demoCityId)?.name}</span>
                      <span className="block text-xs text-[var(--muted)]">{demo.caption}</span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs text-[var(--muted)]">Choose from eight cities. Each city has its own sample customer, shop, rider, shops, menu, and order history.</p>
              <form onSubmit={onLogin} className="mt-5 grid gap-3">
                <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required placeholder="Email" className="field" />
                <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required placeholder="Password" className="field" />
                {error ? <p className="text-sm text-[#9d2b1f]" role="alert">{error}</p> : null}
                <Button type="submit" variant="quiet" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
              </form>
              <button type="button" className="mt-4 text-sm font-medium" onClick={() => { setCreating(true); setError(""); }}>Create a customer, shop, or rider account</button>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
