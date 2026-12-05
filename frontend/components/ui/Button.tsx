import Link from "next/link";
import type { ComponentProps } from "react";

const base =
  "press inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-medium tracking-wide disabled:opacity-50 disabled:pointer-events-none";

const variants = {
  primary: "bg-ochre text-white hover:bg-ochre-dark",
  dark: "bg-forest text-paper hover:bg-ink",
  outline: "border border-ink/30 text-ink hover:border-ink hover:bg-ink hover:text-paper",
  light: "border border-paper/50 text-paper hover:bg-paper hover:text-ink",
  ghost: "text-ink hover:bg-ink/5",
} as const;

type Variant = keyof typeof variants;

export function buttonClass(variant: Variant = "primary", extra = "") {
  return `${base} ${variants[variant]} ${extra}`;
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}
