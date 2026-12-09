import { useMemo, useState } from "react";
import { ChartLine } from "lucide-react";
import type { Review } from "@/types";
import { monthAxis, monthLabel, reviewAverage } from "@/lib/format";
import { EmptyState } from "@/components/ui";

/* Custom responsive SVG line chart for the three scored dimensions. */

const W = 760;
const H = 272;
const PAD = { top: 24, right: 26, bottom: 38, left: 40 };

const DIMENSIONS = [
  { key: "output_quality", label: "Output Quality", color: "#6366f1" },
  { key: "attendance", label: "Attendance", color: "#06b6d4" },
  { key: "teamwork", label: "Teamwork", color: "#a855f7" },
] as const;

export function ScoreTrendChart({ reviews }: { reviews: Review[] }) {
  const [hover, setHover] = useState<number | null>(null);

  const data = useMemo(
    () => [...reviews].sort((a, b) => a.review_month.localeCompare(b.review_month)),
    [reviews],
  );

  const n = data.length;
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const x = (i: number) => (n <= 1 ? PAD.left + plotW / 2 : PAD.left + (i / (n - 1)) * plotW);
  const y = (v: number) => PAD.top + ((5 - v) / 4) * plotH;

  if (n === 0) {
    return (
      <EmptyState
        icon={ChartLine}
        title="No score history yet"
        message="Once monthly reviews are saved, the three dimensions will be plotted here across months."
      />
    );
  }

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(x(i) - px);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    setHover(best);
  };

  const hovered = hover != null ? data[hover] : null;
  const tooltipTransform =
    hover === 0 ? "translateX(2%)" : hover === n - 1 ? "translateX(-102%)" : "translateX(-50%)";

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-5 gap-y-1.5">
        {DIMENSIONS.map((d) => (
          <span key={d.key} className="flex items-center gap-2 text-xs font-bold text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
            {d.label}
          </span>
        ))}
        <span className="ml-auto text-[11px] font-semibold text-slate-400">Scale 1–5</span>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label="Line chart of output quality, attendance and teamwork scores across months"
          onMouseMove={handleMove}
          onMouseLeave={() => setHover(null)}
        >
          {/* grid + y labels */}
          {[1, 2, 3, 4, 5].map((v) => (
            <g key={v}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={y(v)}
                y2={y(v)}
                stroke={v === 3 ? "#e2e8f0" : "#eef2f7"}
                strokeWidth={v === 3 ? 1.4 : 1}
                strokeDasharray={v === 3 ? "5 5" : undefined}
              />
              <text x={PAD.left - 10} y={y(v)} textAnchor="end" dominantBaseline="central" fontSize="11" fontWeight="700" fill="#94a3b8">
                {v}
              </text>
            </g>
          ))}

          {/* x labels — anchor edge labels inward so they never clip */}
          {data.map((r, i) => (
            <text
              key={r.id}
              x={x(i)}
              y={H - PAD.bottom + 22}
              textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
              fontSize="11"
              fontWeight="700"
              fill={hover === i ? "#4f46e5" : "#64748b"}
            >
              {monthAxis(r.review_month)}
            </text>
          ))}

          {/* hover guide */}
          {hover != null && (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={PAD.top - 4}
              y2={H - PAD.bottom}
              stroke="#c7d2fe"
              strokeWidth="1.6"
              strokeDasharray="4 4"
            />
          )}

          {/* dimension lines + dots */}
          {DIMENSIONS.map((d, di) => {
            const points = data.map((r, i) => `${x(i)},${y(r[d.key])}`).join(" ");
            return (
              <g key={d.key}>
                <polyline
                  points={points}
                  fill="none"
                  stroke={d.color}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                  className="cp-chart-line"
                  style={{ animationDelay: `${di * 0.18}s` }}
                />
                {data.map((r, i) => (
                  <circle
                    key={r.id}
                    cx={x(i)}
                    cy={y(r[d.key])}
                    r={hover === i ? 5.5 : 3.8}
                    fill="#ffffff"
                    stroke={d.color}
                    strokeWidth="2.6"
                    className="transition-all duration-150"
                  />
                ))}
              </g>
            );
          })}
        </svg>

        {/* HTML tooltip */}
        {hovered && hover != null && (
          <div
            className="pointer-events-none absolute top-1 z-10 min-w-[168px] rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2.5 shadow-xl shadow-slate-900/10 backdrop-blur"
            style={{ left: `${(x(hover) / W) * 100}%`, transform: tooltipTransform }}
          >
            <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-400">
              {monthLabel(hovered.review_month)}
            </p>
            <div className="space-y-1">
              {DIMENSIONS.map((d) => (
                <div key={d.key} className="flex items-center gap-2 text-[12px]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="flex-1 font-semibold text-slate-500">{d.label}</span>
                  <span className="tnum font-extrabold text-slate-800">{hovered[d.key]}</span>
                </div>
              ))}
              <div className="mt-1 flex items-center justify-between border-t border-slate-100 pt-1.5 text-[12px]">
                <span className="font-bold text-slate-500">Average</span>
                <span className="tnum font-extrabold text-indigo-600">{reviewAverage(hovered).toFixed(1)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
