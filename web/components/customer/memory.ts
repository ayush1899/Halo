"use client";

import { useCallback, useEffect, useState } from "react";
import { useHalo } from "../halo";

function readList(key: string) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function useUserList(prefix: string, limit: number) {
  const { user } = useHalo();
  const [ids, setIds] = useState<string[]>([]);
  const key = user ? `${prefix}_${user.id}` : "";

  useEffect(() => {
    if (!key) return;
    setIds(readList(key));
  }, [key]);

  const write = useCallback(
    (next: string[] | ((current: string[]) => string[])) => {
      const current = key ? readList(key) : [];
      const resolved = typeof next === "function" ? next(current) : next;
      const trimmed = resolved.slice(0, limit);
      setIds(trimmed);
      if (key) localStorage.setItem(key, JSON.stringify(trimmed));
    },
    [key, limit],
  );

  return { ids, write };
}

export function useSaved() {
  const { ids, write } = useUserList("halo_saved", 40);
  const toggle = useCallback(
    (id: string) => write((current) => (current.includes(id) ? current.filter((item) => item !== id) : [id, ...current])),
    [write],
  );
  return { ids, toggle, has: (id: string) => ids.includes(id) };
}

export function useRecent() {
  const { ids, write } = useUserList("halo_recent", 8);
  const remember = useCallback(
    (id: string) => write((current) => [id, ...current.filter((item) => item !== id)]),
    [write],
  );
  return { ids, remember };
}
