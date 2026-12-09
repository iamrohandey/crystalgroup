/* ---------------------------------------------------------------------------
 * Small shared presentation primitives — brand mark, avatars, badges,
 * score bars/dots, deltas, states (loading / empty / error), section headers.
 * ------------------------------------------------------------------------- */

import type { ComponentType, ReactNode } from "react";
import { LoaderCircle, Inbox, AlertTriangle, RefreshCw } from "lucide-react";
import { cn } from "@/utils/cn";
import {
  avatarGradient,
  formatScore,
  initials,
  tierBg,
  tierFor,
  tierText,
  type Tier,
} from "@/lib/format";

/* ---- Brand -------------------------------------------------------------- */

export function CrystalMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="cp-crystal-gradient" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#818cf8" />
          <stop offset="0.55" stopColor="#6366f1" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="17" fill="url(#cp-crystal-gradient)" />
      <path d="M32 12 L48 24 L32 52 L16 24 Z" fill="white" fillOpacity="0.96" />
      <path d="M32 12 L40.5 24 L32 52 L23.5 24 Z" fill="#c7d2fe" />
      <path d="M16 24 H48" stroke="#4f46e5" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M24 24 L32 52 M40 24 L32 52" stroke="#a5b4fc" strokeWidth="1.3" />
      <circle cx="49.5" cy="14.5" r="2.1" fill="#a5f3fc" />
      <circle cx="13.5" cy="47" r="1.6" fill="#c7d2fe" />
    </svg>
  );
}

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <CrystalMark className={compact ? "h-9 w-9" : "h-10 w-10"} />
      <div className="leading-none">
        <p className="font-display text-[19px] font-extrabold tracking-tight text-slate-900">
          Crystal<span className="bg-gradient-to-r from-indigo-600 to-cyan-600 bg-clip-text text-transparent"> People</span>
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-slate-400">
          Monthly check-ins
          <span className="rounded bg-gradient-to-r from-indigo-600 to-cyan-500 px-1.5 py-px text-[9px] font-extrabold tracking-wider text-white">
            LITE
          </span>
        </p>
      </div>
    </div>
  );
}

/* ---- Generic ------------------------------------------------------------ */

export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle className={cn("h-4 w-4 animate-spin", className)} />;
}

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" | "xl" }) {
  const sizes: Record<string, string> = {
    sm: "h-8 w-8 text-[11px]",
    md: "h-10 w-10 text-[13px]",
    lg: "h-12 w-12 text-[15px]",
    xl: "h-16 w-16 text-xl",
  };
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex shrink-0 select-none items-center justify-center rounded-full bg-gradient-to-br font-bold text-white shadow-sm ring-2 ring-white",
        avatarGradient(name),
        sizes[size],
      )}
    >
      {initials(name)}
    </div>
  );
}

export function StatusBadge({ status }: { status: "reviewed" | "pending" }) {
  if (status === "reviewed") {
    return (
      <span className="cp-chip bg-emerald-50 text-emerald-700 ring-emerald-200/80">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Reviewed this month
      </span>
    );
  }
  return (
    <span className="cp-chip bg-amber-50 text-amber-700 ring-amber-200/80">
      <span className="cp-pending-dot h-1.5 w-1.5 rounded-full bg-amber-500" />
      Pending
    </span>
  );
}

export function ScoreBadge({ score, className }: { score: number; className?: string }) {
  const tier: Tier = tierFor(score);
  return (
    <span
      className={cn(
        "cp-chip tnum",
        tier === "low" && "bg-rose-50 text-rose-700 ring-rose-200/80",
        tier === "mid" && "bg-amber-50 text-amber-700 ring-amber-200/80",
        tier === "high" && "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
        className,
      )}
    >
      {formatScore(score)}
      <span className="font-semibold opacity-60">/5</span>
    </span>
  );
}

/** Five discrete dots for an integer 1-5 score. */
export function ScoreDots({ score, className }: { score: number; className?: string }) {
  const tier = tierFor(score);
  return (
    <div className={cn("flex items-center gap-1", className)} aria-label={`${score} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 w-4 rounded-full transition-colors",
            i <= score ? tierBg[tier] : "bg-slate-200",
          )}
        />
      ))}
    </div>
  );
}

export function ScoreBar({ label, value }: { label: string; value: number }) {
  const tier = tierFor(value);
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-500">{label}</span>
        <span className={cn("tnum text-[13px] font-extrabold", tierText[tier])}>{value}<span className="font-semibold text-slate-300">/5</span></span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={cn("h-full rounded-full transition-[width] duration-700 ease-out", tierBg[tier])}
          style={{ width: `${(value / 5) * 100}%` }}
        />
      </div>
    </div>
  );
}

export function DeltaPill({ delta, className }: { delta?: number; className?: string }) {
  if (delta == null || Number.isNaN(delta)) {
    return (
      <span className={cn("cp-chip bg-slate-100 text-slate-500 ring-slate-200/70", className)}>
        <span className="text-[11px]">— first review</span>
      </span>
    );
  }
  if (Math.abs(delta) < 0.05) {
    return (
      <span className={cn("cp-chip bg-slate-100 text-slate-600 ring-slate-200/70 tnum", className)}>
        Flat vs prev.
      </span>
    );
  }
  const up = delta > 0;
  return (
    <span
      className={cn(
        "cp-chip tnum",
        up ? "bg-emerald-50 text-emerald-700 ring-emerald-200/80" : "bg-rose-50 text-rose-700 ring-rose-200/80",
        className,
      )}
    >
      {up ? "▲" : "▼"} {up ? "+" : ""}{delta.toFixed(1)} vs prev.
    </span>
  );
}

/* ---- Sections & states -------------------------------------------------- */

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-indigo-600">{eyebrow}</p>
        )}
        <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  message,
  action,
}: {
  icon?: ComponentType<{ className?: string }>;
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-cyan-50 text-indigo-500 ring-1 ring-indigo-100">
        <Icon className="h-8 w-8" />
      </div>
      <h3 className="mt-4 font-display text-base font-bold text-slate-800">{title}</h3>
      {message && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  extraAction,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  extraAction?: ReactNode;
}) {
  return (
    <div className="cp-card mx-auto mt-10 max-w-xl p-8 text-center animate-scale-in">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 ring-1 ring-rose-100">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">{message}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button type="button" className="cp-btn-primary" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" /> Try again
          </button>
        )}
        {extraAction}
      </div>
    </div>
  );
}

/** Skeleton screen shown while the initial dataset loads inside the shell. */
export function DataLoading() {
  return (
    <div className="space-y-6 animate-fade-in" aria-label="Loading data">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="cp-card p-5">
            <div className="flex items-center justify-between">
              <div className="cp-skeleton h-3.5 w-24" />
              <div className="cp-skeleton h-10 w-10 rounded-xl !rounded-xl" />
            </div>
            <div className="cp-skeleton mt-5 h-8 w-20" />
            <div className="cp-skeleton mt-3 h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="cp-card p-6">
        <div className="cp-skeleton h-6 w-56" />
        <div className="cp-skeleton mt-4 h-10 w-full rounded-xl" />
        <div className="mt-4 space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="cp-skeleton h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="cp-skeleton h-3.5 w-48" />
                <div className="cp-skeleton h-3 w-32" />
              </div>
              <div className="cp-skeleton hidden h-6 w-28 rounded-full sm:block" />
              <div className="cp-skeleton h-6 w-16 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
