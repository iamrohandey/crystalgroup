import { useState } from "react";
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Wand2,
  Check,
  RefreshCw,
  ShieldCheck,
  ScanSearch,
  ListChecks,
  PenLine,
} from "lucide-react";
import type { CoachResult } from "@/types";
import { AIServiceError, checkFeedback } from "@/lib/ai";
import { isGroqConfigured } from "@/config";
import { Spinner } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { cn } from "@/utils/cn";

export interface CoachPanelProps {
  employeeName: string;
  periodLabel: string;
  scores: { output_quality: number; attendance: number; teamwork: number };
  comment: string;
  onUseImproved: (text: string) => void;
}

type Phase = "idle" | "loading" | "done" | "error";

const SPEC_LABELS = ["Very vague", "Could be clearer", "Fairly specific", "Specific", "Excellent detail"];

const CAPABILITIES = [
  { icon: ScanSearch, text: "Detects contradictions between scores and the comment" },
  { icon: ListChecks, text: "Flags vague filler like “good job” with no evidence" },
  { icon: PenLine, text: "Suggests a specific, balanced rewrite you can edit" },
];

export function CoachPanel({ employeeName, periodLabel, scores, comment, onUseImproved }: CoachPanelProps) {
  const toast = useToast();
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<CoachResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ranSignature, setRanSignature] = useState("");

  const signature = JSON.stringify({ ...scores, comment, employeeName, periodLabel });
  const stale = phase === "done" && ranSignature !== signature;

  const run = async () => {
    if (!scores.output_quality || !scores.attendance || !scores.teamwork) {
      setPhase("error");
      setErrorMsg("Select all three scores (1–5) before asking the coach to check feedback.");
      return;
    }
    if (comment.trim().length < 4) {
      setPhase("error");
      setErrorMsg("Write a short comment first — the coach needs the written feedback to analyse.");
      return;
    }
    setPhase("loading");
    setErrorMsg(null);
    try {
      const res = await checkFeedback({
        ...scores,
        comment: comment.trim(),
        employeeName,
        monthLabel: periodLabel,
      });
      setResult(res);
      setRanSignature(signature);
      setPhase("done");
    } catch (err) {
      setErrorMsg(err instanceof AIServiceError ? err.message : "The AI coach is unavailable right now. Please try again.");
      setPhase("error");
    }
  };

  const useImproved = () => {
    if (!result?.improved_comment) return;
    onUseImproved(result.improved_comment);
    toast.success("Improved comment inserted", "Review and edit it — the review is never submitted automatically.");
  };

  return (
    <section className="cp-card relative overflow-hidden p-5 sm:p-6" aria-label="AI Feedback Coach">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-violet-200/40 blur-3xl" />

      <header className="relative flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-600/30">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[17px] font-extrabold tracking-tight text-slate-900">Feedback Coach</h3>
            <span
              className={cn(
                "cp-chip px-2 py-0.5 text-[10px]",
                isGroqConfigured ? "bg-emerald-50 text-emerald-700 ring-emerald-200/70" : "bg-violet-50 text-violet-700 ring-violet-200/70",
              )}
            >
              <ShieldCheck className="h-3 w-3" />
              {isGroqConfigured ? "Groq · Llama 3.3 70B" : "Built-in demo AI"}
            </span>
          </div>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
            Check that your scores and written feedback tell the same story.
          </p>
        </div>
      </header>

      {phase === "idle" && (
        <ul className="relative mt-4 space-y-2">
          {CAPABILITIES.map((c) => {
            const Icon = c.icon;
            return (
              <li key={c.text} className="flex items-center gap-2.5 rounded-xl bg-slate-50/80 px-3 py-2 text-[12.5px] font-semibold text-slate-600 ring-1 ring-slate-100">
                <Icon className="h-4 w-4 shrink-0 text-indigo-500" />
                {c.text}
              </li>
            );
          })}
        </ul>
      )}

      {phase === "loading" && (
        <div className="relative mt-5 space-y-3" aria-label="Coach is analysing">
          <div className="flex items-center gap-2 text-[13px] font-bold text-indigo-600">
            <Spinner className="h-4 w-4" /> Analysing scores, wording and tone…
          </div>
          <div className="cp-skeleton h-3 w-full" />
          <div className="cp-skeleton h-3 w-11/12" />
          <div className="cp-skeleton h-20 w-full rounded-xl" />
        </div>
      )}

      {phase === "error" && errorMsg && (
        <div role="alert" className="relative mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] font-semibold leading-relaxed text-rose-700 animate-scale-in">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{errorMsg}</span>
          <button type="button" onClick={run} className="shrink-0 rounded-lg bg-rose-600 px-2.5 py-1 text-[11.5px] font-bold text-white transition hover:bg-rose-700">
            Retry
          </button>
        </div>
      )}

      {phase === "done" && result && (
        <div className="relative mt-4 space-y-3.5 animate-fade-up">
          {stale && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] font-bold text-amber-800">
              <RefreshCw className="h-3.5 w-3.5" />
              Inputs changed since this check — re-run to refresh the analysis.
            </div>
          )}

          {/* consistency verdict */}
          <div
            className={cn(
              "flex items-start gap-2.5 rounded-xl px-3.5 py-3 ring-1",
              result.consistent
                ? "bg-emerald-50 text-emerald-800 ring-emerald-200/70"
                : "bg-rose-50 text-rose-800 ring-rose-200/70",
            )}
          >
            {result.consistent ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
            )}
            <div>
              <p className="text-[13.5px] font-extrabold">
                {result.consistent ? "Scores and comment look consistent" : "Possible score/comment mismatch"}
              </p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed opacity-90">
                {result.consistent
                  ? "The numeric ratings and the written narrative point in the same direction."
                  : "The coach found signals in the wording that conflict with the selected scores. Review the warnings below."}
              </p>
            </div>
          </div>

          {/* issues */}
          {result.issues.length > 0 && (
            <ul className="space-y-2">
              {result.issues.map((issue, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 rounded-xl bg-amber-50/80 px-3 py-2.5 text-[12.5px] leading-relaxed text-amber-900 ring-1 ring-amber-100"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <span>{issue}</span>
                </li>
              ))}
            </ul>
          )}

          {/* specificity meter */}
          <div className="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-600">Specificity score</p>
              <p className="tnum text-xs font-extrabold text-indigo-600">
                {result.specificity_score}/5 · {SPEC_LABELS[result.specificity_score - 1] ?? "—"}
              </p>
            </div>
            <div className="mt-2 flex gap-1.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <span
                  key={i}
                  className={cn(
                    "h-2 flex-1 rounded-full transition-colors",
                    i <= result.specificity_score ? "bg-gradient-to-r from-indigo-500 to-cyan-400" : "bg-slate-200",
                  )}
                />
              ))}
            </div>
          </div>

          {/* improved comment */}
          {result.improved_comment && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-indigo-700">
                <Wand2 className="h-3.5 w-3.5" /> Suggested rewrite
                {result.demo && <span className="ml-auto rounded bg-violet-100 px-1.5 py-0.5 text-[9.5px] text-violet-700">DEMO TEMPLATE</span>}
              </p>
              <p className="mt-2 text-[13.5px] leading-[1.7] text-slate-700">{result.improved_comment}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <button type="button" onClick={useImproved} className="cp-btn-primary !px-3.5 !py-2 text-[13px]">
                  <Check className="h-4 w-4" /> Use improved version
                </button>
                <span className="text-[11px] font-medium leading-snug text-slate-400">
                  Fills the comment box — you review &amp; submit manually.
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={run}
        disabled={phase === "loading"}
        className={cn(
          "relative mt-5 w-full",
          phase === "done"
            ? "cp-btn-ghost !border-indigo-200 !text-indigo-700 hover:!bg-indigo-50"
            : "cp-btn-primary",
        )}
      >
        {phase === "loading" ? (
          <>
            <Spinner /> Checking…
          </>
        ) : phase === "done" ? (
          <>
            <RefreshCw className="h-4 w-4" /> Check my feedback again
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" /> Check my feedback
          </>
        )}
      </button>
    </section>
  );
}
