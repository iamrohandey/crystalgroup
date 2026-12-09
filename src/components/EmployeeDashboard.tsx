import { useMemo } from "react";
import {
  Star,
  CalendarDays,
  Users,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  History,
  ClipboardList,
  type LucideIcon,
} from "lucide-react";
import type { AuthUser, Employee, Review } from "@/types";
import { reviewsForEmployee } from "@/lib/analytics";
import { formatScore, greeting, monthLabel, reviewAverage, tierFor, tierText } from "@/lib/format";
import { Avatar, ScoreDots } from "@/components/ui";
import { ScoreTrendChart } from "@/components/ScoreTrendChart";
import { ReviewTimeline } from "@/components/ReviewTimeline";
import { TrendPanel } from "@/components/TrendPanel";
import { cn } from "@/utils/cn";

/* ---- decorative crystal line mark for the hero -------------------------- */
function GemMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M32 6 L56 24 L32 58 L8 24 Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M32 6 L42 24 L32 58 L22 24 Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8 24 H56" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* ---- three dimension score cards ---------------------------------------- */
function DimensionCard({
  label,
  value,
  previous,
  icon: Icon,
  iconWrap,
}: {
  label: string;
  value: number;
  previous?: number;
  icon: LucideIcon;
  iconWrap: string;
}) {
  const diff = previous != null ? value - previous : 0;
  return (
    <div className="cp-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/8 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400 sm:text-[10.5px]">{label}</p>
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", iconWrap)}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className={cn("tnum mt-3 font-display text-[32px] font-extrabold leading-none sm:text-[34px]", tierText[tierFor(value)])}>
        {value}
        <span className="ml-0.5 text-base font-bold text-slate-300">/5</span>
      </p>
      <div className="mt-2.5 min-h-[18px]">
        {previous == null ? (
          <span className="text-[11.5px] font-bold text-slate-400">First recorded score</span>
        ) : Math.abs(diff) < 0.05 ? (
          <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-slate-500">
            <Minus className="h-3.5 w-3.5" /> Unchanged vs prev.
          </span>
        ) : diff > 0 ? (
          <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-emerald-600">
            <ArrowUpRight className="h-3.5 w-3.5" /> +{diff} vs prev.
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-rose-600">
            <ArrowDownRight className="h-3.5 w-3.5" /> {diff} vs prev.
          </span>
        )}
      </div>
      <div className="mt-3">
        <ScoreDots score={value} />
      </div>
    </div>
  );
}

/* ---- overall average card with progress ring ---------------------------- */
function OverallCard({ avg, delta }: { avg: number; delta?: number }) {
  const R = 26;
  const circumference = 2 * Math.PI * R;
  return (
    <div className="relative col-span-2 overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-cyan-500 p-5 text-white shadow-lg shadow-indigo-600/25 lg:col-span-1">
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
      <div className="relative flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-indigo-100">Overall average</p>
          <p className="tnum mt-2 font-display text-[38px] font-extrabold leading-none">
            {formatScore(avg)}
            <span className="text-lg font-bold text-indigo-200">/5</span>
          </p>
          <p className="tnum mt-2 text-[11.5px] font-bold text-indigo-100">
            {delta == null
              ? "Across your latest review"
              : Math.abs(delta) < 0.05
                ? "Flat vs previous month"
                : delta > 0
                  ? `▲ +${delta.toFixed(1)} vs previous`
                  : `▼ ${delta.toFixed(1)} vs previous`}
          </p>
        </div>
        <div className="relative h-[74px] w-[74px] shrink-0">
          <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" role="img" aria-label={`${Math.round((avg / 5) * 100)} percent of maximum score`}>
            <circle cx="32" cy="32" r={R} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="7" />
            <circle
              cx="32"
              cy="32"
              r={R}
              fill="none"
              stroke="white"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - Math.min(5, avg) / 5)}
              style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.22,1,0.36,1)" }}
            />
          </svg>
          <span className="tnum absolute inset-0 flex items-center justify-center text-[13px] font-extrabold">
            {Math.round((avg / 5) * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
}

function KeyItem({ dotClass, text }: { dotClass: string; text: string }) {
  return (
    <span className="flex items-center gap-2 text-[12.5px] font-bold text-slate-600">
      <span className={cn("h-2.5 w-2.5 rounded-full", dotClass)} />
      {text}
    </span>
  );
}

/* ---- page --------------------------------------------------------------- */

interface EmployeeDashboardProps {
  user: AuthUser;
  employees: Employee[];
  reviews: Review[];
}

export function EmployeeDashboard({ user, employees, reviews }: EmployeeDashboardProps) {
  const employee = useMemo(
    () =>
      employees.find((e) => e.id === user.employeeId) ??
      employees.find((e) => e.email.toLowerCase() === user.email.toLowerCase()),
    [employees, user],
  );

  const mine = useMemo(() => (employee ? reviewsForEmployee(reviews, employee.id) : []), [reviews, employee]);

  if (!employee) {
    return (
      <div className="cp-card mx-auto mt-10 max-w-lg p-10 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 ring-1 ring-amber-100">
          <ClipboardList className="h-8 w-8" />
        </div>
        <h1 className="mt-4 font-display text-xl font-extrabold text-slate-900">We couldn’t match your employee record</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Your login <span className="font-mono font-bold text-slate-600">{user.email}</span> is not linked to an employee row.
          Please log out and use one of the employee accounts listed in the demo credentials box (for example{" "}
          <span className="font-mono font-bold text-indigo-600">priya@crystal.com</span>).
        </p>
      </div>
    );
  }

  const latest = mine[0];
  const previous = latest ? mine.find((r) => r.review_month < latest.review_month) : undefined;
  const delta = latest && previous ? reviewAverage(latest) - reviewAverage(previous) : undefined;
  const firstName = employee.name.split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Greeting hero */}
      <section
        id="cp-overview"
        className="cp-rise relative scroll-mt-24 overflow-hidden rounded-[26px] bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white shadow-xl shadow-indigo-700/20 sm:p-9"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.7) 1px, transparent 1px)",
            backgroundSize: "34px 34px",
            WebkitMaskImage: "radial-gradient(ellipse 75% 130% at 82% 0%, black, transparent)",
            maskImage: "radial-gradient(ellipse 75% 130% at 82% 0%, black, transparent)",
          }}
        />
        <GemMark className="absolute -right-10 -top-12 h-56 w-56 text-white/15" />
        <div className="relative flex flex-wrap items-center gap-5">
          <div className="hidden sm:block">
            <Avatar name={employee.name} size="xl" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-indigo-200">{greeting()},</p>
            <h1 className="mt-0.5 font-display text-[30px] font-extrabold leading-tight tracking-tight sm:text-[38px]">
              {employee.name}
            </h1>
            <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-indigo-100">
              {latest ? (
                <>
                  Your latest check-in is from{" "}
                  <strong className="font-extrabold text-white">{monthLabel(latest.review_month)}</strong>. Here are your
                  scores, trend and manager comments — and a small AI coach to help you grow.
                </>
              ) : (
                <>
                  Welcome to your Crystal People space, {firstName}. Your monthly scores and manager comments will appear here
                  as soon as your manager completes the first check-in.
                </>
              )}
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-col sm:items-end">
            <span className="cp-chip border border-white/20 bg-white/10 px-3 py-1.5 text-white backdrop-blur">{employee.department}</span>
            <span className="cp-chip border border-white/20 bg-white/10 px-3 py-1.5 text-white backdrop-blur">
              {mine.length} review{mine.length === 1 ? "" : "s"} on record
            </span>
          </div>
        </div>
      </section>

      {/* Latest score cards */}
      {latest ? (
        <section id="cp-scores" className="grid scroll-mt-24 grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
          <DimensionCard
            label="Output Quality"
            value={latest.output_quality}
            previous={previous?.output_quality}
            icon={Star}
            iconWrap="bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100"
          />
          <DimensionCard
            label="Attendance"
            value={latest.attendance}
            previous={previous?.attendance}
            icon={CalendarDays}
            iconWrap="bg-cyan-50 text-cyan-600 ring-1 ring-cyan-100"
          />
          <DimensionCard
            label="Teamwork"
            value={latest.teamwork}
            previous={previous?.teamwork}
            icon={Users}
            iconWrap="bg-violet-50 text-violet-600 ring-1 ring-violet-100"
          />
          <OverallCard avg={reviewAverage(latest)} delta={delta} />
        </section>
      ) : (
        <section className="cp-card flex flex-col items-center px-6 py-14 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-400 ring-1 ring-indigo-100">
            <ClipboardList className="h-8 w-8" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-800">Your scores haven’t been published yet</h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
            When your manager submits your first monthly review, your three dimension scores, overall average and trend arrows
            will appear on this dashboard.
          </p>
        </section>
      )}

      {/* Chart + timeline (left) and AI trend summary (right, sticky on desktop) */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="space-y-8 xl:col-span-3">
          <div id="cp-trend" className="cp-card scroll-mt-24 p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900">Your score trend</h2>
              <p className="text-[12.5px] text-slate-500">
                The three dimensions across every recorded month — hover or tap the chart for exact values.
              </p>
            </div>
            <ScoreTrendChart reviews={mine} />
          </div>

          <div id="cp-history" className="scroll-mt-24">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                <History className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900">Your review timeline</h2>
                <p className="text-[12.5px] text-slate-500">
                  Newest first, with your manager’s comment and a trend arrow versus the previous month.
                </p>
              </div>
            </div>
            <ReviewTimeline reviews={mine} />
          </div>
        </div>

        <div className="xl:col-span-2">
          <div className="xl:sticky xl:top-6">
            <TrendPanel employee={employee} reviews={reviews} />
          </div>
        </div>
      </section>

      {/* Scoring key */}
      <section className="cp-card flex flex-col gap-4 p-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8 sm:p-6">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-slate-400">Scoring key</p>
        <KeyItem dotClass="bg-rose-500" text="1–2 · Needs development" />
        <KeyItem dotClass="bg-amber-500" text="3 · Meets expectations" />
        <KeyItem dotClass="bg-emerald-500" text="4–5 · Strong to exceptional" />
        <p className="text-[12px] font-medium text-slate-400 sm:ml-auto">
          One review per employee per month · trend arrows compare consecutive reviews
        </p>
      </section>
    </div>
  );
}
