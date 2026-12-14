import { clsx } from "clsx";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { COVERS, categoryById } from "@/lib/catalog";
import type { CategoryId } from "@/lib/types";

export function cn(...parts: Array<string | false | null | undefined>) {
  return clsx(parts);
}

const buttons = {
  primary: "bg-[var(--ember)] text-white hover:bg-[#cf3516]",
  quiet: "bg-[var(--ink)] text-[#f3eee6] hover:bg-black",
  ghost: "bg-transparent hover:bg-black/5",
  tide: "bg-[var(--tide)] text-white hover:bg-[#0c5a53]",
  danger: "bg-transparent text-[#9d2b1f] hover:bg-[#9d2b1f]/10",
  white: "bg-white text-[var(--ink)] hover:bg-[#fff4ea]",
};

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttons }) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40",
        buttons[variant],
        className,
      )}
    />
  );
}

export function Field({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-[var(--muted)]">{label}</span>
      <input {...props} className={cn("field", props.className)} />
    </label>
  );
}

export function Area({ label, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-[var(--muted)]">{label}</span>
      <textarea {...props} className={cn("field", props.className)} />
    </label>
  );
}

export function Photo({ category, alt, className }: { category: CategoryId; alt: string; className?: string }) {
  const tint = categoryById(category).tint;
  return (
    <div className={cn("relative overflow-hidden", className)} style={{ background: tint }}>
      <img
        src={COVERS[category]}
        alt={alt}
        className="h-full w-full object-cover"
        referrerPolicy="no-referrer"
        onError={(event) => {
          event.currentTarget.style.display = "none";
        }}
      />
    </div>
  );
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="rounded-[28px] border border-dashed border-[var(--line)] bg-white/50 px-6 py-12 text-center">
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--muted)]">{text}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
