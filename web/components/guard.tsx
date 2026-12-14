"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { homeFor, useHalo } from "./halo";
import { Mark } from "./mark";
import type { Role } from "@/lib/types";

export function Boot() {
  return (
    <div className="grid min-h-screen place-items-center px-6">
      <div className="flex flex-col items-center text-center">
        <Mark />
        <p className="mt-4 font-display text-4xl">halo</p>
        <p className="mt-1 text-sm text-[var(--muted)]">Opening the city</p>
      </div>
    </div>
  );
}

export function Guard({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user, booting } = useHalo();
  const router = useRouter();

  useEffect(() => {
    if (booting) return;
    if (!user) router.replace("/enter");
    else if (user.role !== role) router.replace(homeFor(user.role));
  }, [booting, user, role, router]);

  if (booting || !user || user.role !== role) return <Boot />;
  return children;
}
