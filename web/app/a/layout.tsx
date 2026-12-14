"use client";

import { Guard } from "@/components/guard";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Guard role="admin">{children}</Guard>;
}
