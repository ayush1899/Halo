"use client";

import { useEffect, useState } from "react";
import { LoginView } from "@/components/login-view";
import { Mark } from "@/components/mark";
import { Button } from "@/components/ui";

const slides = [
  {
    kicker: "Halo",
    title: "The neighbourhood, at the door.",
    body: "Food, books, groceries, gifts, flowers, a pharmacy counter. If a local shop sells it, Halo can carry it.",
  },
  {
    kicker: "Shops",
    title: "One cart. One pickup.",
    body: "You order from a single shop so the rider makes one stop. The kitchen, the shelf, and the rider share the same order.",
  },
  {
    kicker: "Place",
    title: "We only look when you say so.",
    body: "Share this device’s location, or pick a city yourself. A blocked permission never becomes a guess.",
  },
];

export default function EnterPage() {
  const [ready, setReady] = useState(false);
  const [seen, setSeen] = useState(true);
  const [step, setStep] = useState(0);

  useEffect(() => {
    setSeen(localStorage.getItem("halo_onboarded") === "1");
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="text-center">
          <Mark />
          <p className="mt-4 font-display text-4xl">halo</p>
        </div>
      </div>
    );
  }

  if (!seen) {
    const slide = slides[step];
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-between px-6 py-10">
        <div className="flex items-center justify-between">
          <Mark />
          <button type="button" className="text-sm text-[var(--muted)]" onClick={() => { localStorage.setItem("halo_onboarded", "1"); setSeen(true); }}>Skip</button>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">{slide.kicker}</p>
          <h1 className="mt-3 font-display text-5xl leading-[0.95] md:text-6xl">{slide.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">{slide.body}</p>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="flex gap-2">
            {slides.map((item, index) => (
              <span key={item.kicker} className={`h-1.5 rounded-full ${index === step ? "w-8 bg-[var(--ink)]" : "w-3 bg-black/15"}`} />
            ))}
          </div>
          <Button
            onClick={() => {
              if (step < slides.length - 1) setStep(step + 1);
              else {
                localStorage.setItem("halo_onboarded", "1");
                setSeen(true);
              }
            }}
          >
            {step < slides.length - 1 ? "Continue" : "Enter"}
          </Button>
        </div>
      </main>
    );
  }

  return <LoginView />;
}
