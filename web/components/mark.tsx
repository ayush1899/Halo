import { cn } from "./ui";

export function Mark({ size = 36, light = false }: { size?: number; light?: boolean }) {
  const tile = light ? "#f3eee6" : "#1b1814";
  const ring = light ? "#1b1814" : "#f3eee6";
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="12" fill={tile} />
      <circle cx="18" cy="18" r="8" fill="none" stroke={ring} strokeWidth="2" />
      <circle cx="18" cy="18" r="2.2" fill="#e23c1a" />
    </svg>
  );
}

export function Wordmark({ light = false, size = 32 }: { light?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark size={size} light={light} />
      <span className={cn("font-display text-[1.7rem] leading-none tracking-tight", light ? "text-[#f3eee6]" : "text-[var(--ink)]")}>halo</span>
    </span>
  );
}
