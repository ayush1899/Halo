"use client";

import { useRouter } from "next/navigation";
import { Wordmark } from "./mark";
import { DemoRoles } from "./customer/shell";
import { useHalo } from "./halo";

export function WorkFrame({
  eyebrow,
  title,
  aside,
  children,
}: {
  eyebrow: string;
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { logout } = useHalo();
  const router = useRouter();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[#f3eee6]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-6">
          <Wordmark size={28} />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">{eyebrow}</p>
            <p className="truncate text-sm font-medium">{title}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden sm:block"><DemoRoles /></div>
            {aside}
            <button type="button" className="text-sm text-[var(--muted)]" onClick={() => void logout().then(() => router.push("/"))}>Sign out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">{children}</main>
    </div>
  );
}
