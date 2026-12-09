import { useMemo, useState } from "react";
import { TrendingUp, AlertTriangle, Target, ArrowRight, Sparkles, History } from "lucide-react";
import type { Employee, Review, TrendResult } from "@/types";
import { AIServiceError, summarizeTrend } from "@/lib/ai";
import { isGroqConfigured } from "@/config";
import { lastNReviews } from "@/lib/analytics";
import { reviewAverage } from "@/lib/format";
import { Spinner } from "@/components/ui";
import { cn } from "@/utils/cn";

interface TrendPanelProps {
  employee: Employee;
  reviews: Review[];
  title?: string;
}

type Phase = "idle" | "loading" | "done" | "error";

export function TrendPanel({ employee, reviews, title = "Trend Summary & Action Plan" }: TrendPanelProps) {
  const last3 = useMemo(() => lastNReviews(reviews, employee.id, 3), [reviews, employee.id]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<TrendResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const needsAction = last3.length > 0 && reviewAverage(last3[0]!) <= 3;

  const run = async () => {
    if (last3.length === 0) return;
    setPhase("loading");
    setErrorMsg(null);
    try {
      const res = await summarizeTrend({ employeeName: employee.name, reviews: last3 });
      setResult(res);
      setPhase("done");
    } catch (err) {
      setErrorMsg(err instanceof AIServiceError ? err.message : "The trend assistant is unavailable right now. Please try again.");
      setPhase("error");
    }
  };

  return (
    <section className="cp-card relative flex h-full flex-col overflow-hidden p-5 sm:p-6" aria-label="AI trend summary">
      <div aria-hidden className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-cyan-200/40 blur-3xl" />

      <header className="relative flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 via-sky-500 to-indigo-500 text-white shadow-lg shadow-cyan-500/25">
          <TrendingUp className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[17px] font-extrabold tracking-tight text-slate-900">{title}</h3>
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-slate-500">
            <History className="h-3.5 w-3.5 text-slate-400" />
            Analyses the last {Math.min(3, Math.max(last3.length, 1))} review{last3.length === 1 ? "" : "s"} · supportive tone
          </p>
        </div>
      </header>

      {last3.length === 0 ? (
        <div className="relative mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
            <History className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-bold text-slate-700">No review history yet</p>
          <p className="mt-1 max-w-xs text-[12.5px] leading-relaxed text-slate-500">
            After the first monthly review is saved for {employee.name.split(" ")[0]}, the AI trend summary and actions will appear here.
          </p>
        </div>
      ) : (
        <>
          {phase === "idle" && (
            <div className="relative mt-5 flex flex-1 flex-col">
              <p className="flex-1 text-[13px] leading-relaxed text-slate-500">
                Send the last up-to-three reviews to the AI. You’ll get a 3–4 sentence plain-English trend summary and
                {needsAction ? " concrete improvement actions because the latest average is at or below 3/5." : " tailored growth ideas for a strong performer."}
              </p>
              <button type="button" onClick={run} className="cp-btn-primary mt-5 w-full">
                <Sparkles className="h-4 w-4" />
                Summarise my last 3 months
              </button>
              {!isGroqConfigured && (
                <p className="mt-2.5 text-center text-[11px] font-semibold text-violet-600">
                  No Groq key detected — a built-in demo analysis will be generated.
                </p>
              )}
            </div>
          )}

          {phase === "loading" && (
            <div className="relative mt-5 flex-1 space-y-3" aria-label="Generating trend summary">
              <div className="flex items-center gap-2 text-[13px] font-bold text-indigo-600">
                <Spinner className="h-4 w-4" /> Reading {last3.length} reviews and drafting actions…
              </div>
              <div className="cp-skeleton h-3 w-full" />
              <div className="cp-skeleton h-3 w-11/12" />
              <div className="cp-skeleton h-3 w-4/5" />
              <div className="cp-skeleton mt-2 h-12 w-full rounded-xl" />
              <div className="cp-skeleton h-12 w-full rounded-xl" />
            </div>
          )}

          {phase === "error" && errorMsg && (
            <div role="alert" className="relative mt-5 flex-1">
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] font-semibold leading-relaxed text-rose-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button type="button" onClick={run} className="cp-btn-ghost mt-3 w-full">
                Try again
              </button>
            </div>
          )}

          {phase === "done" && result && (
            <div className="relative mt-5 flex-1 animate-fade-up">
              <div className="rounded-2xl border border-indigo-100/70 bg-gradient-to-br from-indigo-50/90 via-white to-cyan-50/70 p-4">
                <p className="text-[13.5px] leading-[1.75] text-slate-700">{result.summary}</p>
                {result.demo && (
                  <span className="cp-chip mt-3 bg-violet-100/80 px-2 py-0.5 text-[10px] text-violet-700 ring-violet-200/70">
                    Built-in demo analysis · add GROQ_API_KEY for live AI
                  </span>
                )}
              </div>

              {result.actions.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.1em] text-slate-700">
                    <Target className={cn("h-4 w-4", needsAction ? "text-rose-500" : "text-indigo-600")} />
                    {needsAction ? "Suggested improvement actions" : "Growth ideas"}
                  </p>
                  <ul className="space-y-2">
                    {result.actions.map((action, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-white px-3 py-2.5 text-[13px] leading-relaxed text-slate-600 shadow-sm transition-transform duration-150 hover:translate-x-0.5"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                          <ArrowRight className="h-3 w-3" />
                        </span>
                        <span>{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <button type="button" onClick={run} className="cp-btn-ghost mt-4 w-full !py-2 text-[13px]">
                <TrendingUp className="h-4 w-4" /> Regenerate analysis
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
