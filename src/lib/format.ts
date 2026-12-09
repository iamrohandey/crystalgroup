/* ---------------------------------------------------------------------------
 * Date / score / display helpers — single source of truth for the visual
 * scoring language:  red <= 2  ·  amber = 3  ·  green >= 4
 * Averages are rounded to the nearest integer before choosing a tier so that
 * e.g. 2.33 reads red, 2.67 reads amber and 3.67 reads green.
 * ------------------------------------------------------------------------- */

import type { Review } from "@/types";

/** First day of the month shifted by `offset` months (offset -1 = last month). */
export function monthFirst(offset = 0, from: Date = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth() + offset, 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

/** "2026-01-01" -> "January 2026" */
export function monthLabel(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

/** "2026-01-01" -> "Jan ’26" (chart axis) */
export function monthAxis(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  const short = new Date(y, (m ?? 1) - 1, 1).toLocaleDateString("en-US", {
    month: "short",
  });
  return `${short} ’${String(y).slice(2)}`;
}

/** Human relative label for timeline chips. */
export function relativeMonth(iso: string): string {
  if (iso === monthFirst(0)) return "This month";
  if (iso === monthFirst(-1)) return "Last month";
  if (iso === monthFirst(-2)) return "Two months ago";
  if (iso === monthFirst(-3)) return "Three months ago";
  return monthLabel(iso);
}

export function reviewAverage(r: Pick<Review, "output_quality" | "attendance" | "teamwork">): number {
  return (r.output_quality + r.attendance + r.teamwork) / 3;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function formatScore(n: number): string {
  return (Math.round(n * 10) / 10).toFixed(1);
}

export function formatDelta(n: number): string {
  const r = round1(n);
  return `${r > 0 ? "+" : ""}${r.toFixed(1)}`;
}

export type Tier = "low" | "mid" | "high";

export function tierFor(score: number): Tier {
  const s = Number.isInteger(score) ? score : Math.round(score);
  if (s <= 2) return "low";
  if (s === 3) return "mid";
  return "high";
}

export const tierText: Record<Tier, string> = {
  low: "text-rose-600",
  mid: "text-amber-600",
  high: "text-emerald-600",
};

export const tierBg: Record<Tier, string> = {
  low: "bg-rose-500",
  mid: "bg-amber-500",
  high: "bg-emerald-500",
};

export const tierSoft: Record<Tier, string> = {
  low: "bg-rose-50 text-rose-700 ring-rose-200/80",
  mid: "bg-amber-50 text-amber-700 ring-amber-200/80",
  high: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
};

export const tierHex: Record<Tier, string> = {
  low: "#f43f5e",
  mid: "#f59e0b",
  high: "#10b981",
};

export function scoreDescriptor(score: number): string {
  if (score <= 1) return "Poor";
  if (score === 2) return "Below expectations";
  if (score === 3) return "Meets expectations";
  if (score === 4) return "Strong";
  return "Exceptional";
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

const AVATAR_GRADIENTS = [
  "from-indigo-500 to-violet-500",
  "from-cyan-500 to-sky-500",
  "from-violet-500 to-fuchsia-500",
  "from-blue-500 to-indigo-500",
  "from-teal-500 to-emerald-500",
  "from-fuchsia-500 to-pink-500",
  "from-amber-500 to-orange-500",
  "from-sky-500 to-cyan-500",
];

export function avatarGradient(name: string): string {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length];
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "Working late";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function uid(prefix = "id"): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
