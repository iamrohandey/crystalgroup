import { Quote, MessageSquareText } from "lucide-react";
import type { Review } from "@/types";
import { monthLabel, relativeMonth, reviewAverage, tierBg, tierFor } from "@/lib/format";
import { ScoreBar, ScoreBadge, DeltaPill, EmptyState } from "@/components/ui";
import { cn } from "@/utils/cn";

/* Vertical timeline of reviews, newest first, with trend arrows. */

export function ReviewTimeline({ reviews }: { reviews: Review[] }) {
  const sorted = [...reviews].sort((a, b) => b.review_month.localeCompare(a.review_month));

  if (sorted.length === 0) {
    return (
      <EmptyState
        icon={MessageSquareText}
        title="No reviews yet"
        message="The review timeline will appear here after the first monthly check-in is submitted."
      />
    );
  }

  return (
    <ol className="relative space-y-4 before:absolute before:bottom-3 before:left-[7px] before:top-3 before:w-px before:bg-gradient-to-b before:from-indigo-200 before:via-slate-200 before:to-transparent sm:space-y-5">
      {sorted.map((review, i) => {
        const avg = reviewAverage(review);
        const tier = tierFor(avg);
        const older = sorted[i + 1];
        const delta = older ? avg - reviewAverage(older) : undefined;

        return (
          <li key={review.id} className="relative pl-8 cp-rise" style={{ animationDelay: `${i * 90}ms` }}>
            <span
              aria-hidden="true"
              className={cn("absolute left-0 top-6 h-3.5 w-3.5 rounded-full ring-4 ring-white", tierBg[tier])}
              style={{ boxShadow: "0 0 0 1px rgba(15,23,42,0.10)" }}
            />
            <article className="cp-card-flat rounded-2xl p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-100 hover:shadow-lg hover:shadow-indigo-900/5 sm:p-5">
              <header className="flex flex-wrap items-center gap-2">
                <h4 className="font-display text-[15.5px] font-extrabold tracking-tight text-slate-900">
                  {monthLabel(review.review_month)}
                </h4>
                <span className="cp-chip bg-indigo-50 text-indigo-700 ring-indigo-100">{relativeMonth(review.review_month)}</span>
                <DeltaPill delta={delta} />
                <span className="ml-auto">
                  <ScoreBadge score={avg} />
                </span>
              </header>

              <div className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-3">
                <ScoreBar label="Output Quality" value={review.output_quality} />
                <ScoreBar label="Attendance" value={review.attendance} />
                <ScoreBar label="Teamwork" value={review.teamwork} />
              </div>

              {review.comment && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
                  <Quote className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                  <p className="text-[13.5px] leading-relaxed text-slate-600">{review.comment}</p>
                </div>
              )}
            </article>
          </li>
        );
      })}
    </ol>
  );
}
