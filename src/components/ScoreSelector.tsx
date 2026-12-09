import type { ReactNode } from "react";
import { cn } from "@/utils/cn";
import { scoreDescriptor, tierFor, tierText, type Tier } from "@/lib/format";

interface ScoreSelectorProps {
  label: string;
  icon?: ReactNode;
  value: number; // 0 means untouched
  onChange: (value: number) => void;
  error?: string;
  disabled?: boolean;
}

const ACTIVE: Record<Tier, string> = {
  low: "border-transparent bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-md shadow-rose-500/30",
  mid: "border-transparent bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-md shadow-amber-500/30",
  high: "border-transparent bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/30",
};

const IDLE_HOVER: Record<Tier, string> = {
  low: "hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700",
  mid: "hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700",
  high: "hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700",
};

export function ScoreSelector({ label, icon, value, onChange, error, disabled }: ScoreSelectorProps) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-700">
          <span className="text-indigo-500">{icon}</span>
          {label}
          <span className="text-rose-500">*</span>
        </span>
        <span className={cn("text-[11.5px] font-bold transition-colors", value ? tierText[tierFor(value)] : "text-slate-400")}>
          {value ? `${value} · ${scoreDescriptor(value)}` : "Select 1–5"}
        </span>
      </div>
      <div role="radiogroup" aria-label={label} className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {[1, 2, 3, 4, 5].map((n) => {
          const active = value === n;
          const tier = tierFor(n);
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onChange(n)}
              className={cn(
                "flex h-11 items-center justify-center rounded-xl border text-[15px] font-extrabold transition-all duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60",
                active ? ACTIVE[tier] : cn("border-slate-200 bg-white text-slate-500", IDLE_HOVER[tier]),
              )}
            >
              {n}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-1.5 text-xs font-semibold text-rose-600">{error}</p>}
    </div>
  );
}
