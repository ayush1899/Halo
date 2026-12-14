"use client";

import { CustomerShell } from "@/components/customer/shell";
import { Guard } from "@/components/guard";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Guard role="customer">
      <CustomerShell>{children}</CustomerShell>
    </Guard>
  );
}
