/* ---------------------------------------------------------------------------
 * ANALYTICS + HR CONTEXT ENGINE
 * Every fact the HR Assistant uses is computed HERE, in JavaScript, from the
 * loaded employees + reviews. The resulting HRContext object is passed to the
 * LLM as JSON; the model is instructed to answer only from it. The same
 * context drives the built-in demo answer engine when no Groq key is set.
 * ------------------------------------------------------------------------- */

import type { Employee, EmployeeStatus, Review } from "@/types";
import { monthFirst, monthLabel, reviewAverage, round1 } from "@/lib/format";

/* ---- sorting / selecting ------------------------------------------------ */

export function sortReviewsNewestFirst(reviews: Review[]): Review[] {
  return [...reviews].sort((a, b) => b.review_month.localeCompare(a.review_month));
}

export function reviewsForEmployee(reviews: Review[], employeeId: string): Review[] {
  return sortReviewsNewestFirst(reviews.filter((r) => r.employee_id === employeeId));
}

/** Last N reviews, newest first (sent to the Trend Summary AI). */
export function lastNReviews(reviews: Review[], employeeId: string, n = 3): Review[] {
  return reviewsForEmployee(reviews, employeeId).slice(0, n);
}

/** Reviews for the line chart, oldest -> newest. */
export function trendAscending(reviews: Review[], employeeId: string): Review[] {
  return reviewsForEmployee(reviews, employeeId).reverse();
}

/* ---- team / employee status --------------------------------------------- */

export function getEmployeeStatuses(
  employees: Employee[],
  reviews: Review[],
  month: string = monthFirst(0),
): EmployeeStatus[] {
  return employees.map((employee) => {
    const mine = reviewsForEmployee(reviews, employee.id); // newest first
    const current = mine.find((r) => r.review_month === month);
    const latest = mine[0];
    const previous = latest
      ? mine.find((r) => r.review_month < latest.review_month)
      : undefined;
    const latestAvg = latest ? reviewAverage(latest) : undefined;
    const currentAvg = current ? reviewAverage(current) : undefined;
    const delta =
      latest && previous ? reviewAverage(latest) - reviewAverage(previous) : undefined;
    return {
      employee,
      status: current ? "reviewed" : "pending",
      current,
      currentAvg,
      latest,
      latestAvg,
      previous,
      delta,
    };
  });
}

export function teamAverageForMonth(
  reviews: Review[],
  month: string = monthFirst(0),
): number | null {
  const rs = reviews.filter((r) => r.review_month === month);
  if (rs.length === 0) return null;
  return rs.reduce((sum, r) => sum + reviewAverage(r), 0) / rs.length;
}

/* ---- HR Assistant context (the exact JSON handed to the LLM) ------------ */

export interface HRContext {
  generated_at: string;
  current_month_id: string;
  current_month_label: string;
  scoring_scale: string;
  team_summary: {
    total_employees: number;
    reviewed_this_month: number;
    pending_this_month: number;
    team_average_score: number | null;
  };
  pending_this_month: Array<{
    name: string;
    department: string;
    email: string;
    last_review_month: string | null;
    last_average_score: number | null;
  }>;
  reviewed_this_month: Array<{
    name: string;
    department: string;
    output_quality: number;
    attendance: number;
    teamwork: number;
    average_score: number;
    comment: string;
  }>;
  month_over_month: Array<{
    name: string;
    department: string;
    previous_month: string;
    previous_average: number;
    current_month: string;
    current_average: number;
    delta: number;
    trend: "up" | "down" | "flat";
  }>;
  most_improved: Array<{
    name: string;
    department: string;
    from_average: number;
    to_average: number;
    delta: number;
  }>;
  needs_attention: Array<{
    name: string;
    department: string;
    latest_month: string;
    latest_average: number;
    weakest_dimension: string;
    reason: string;
  }>;
}

function weakestDimension(r: Review): string {
  const dims: Array<[string, number]> = [
    ["Output Quality", r.output_quality],
    ["Attendance", r.attendance],
    ["Teamwork", r.teamwork],
  ];
  dims.sort((a, b) => a[1] - b[1]);
  return dims[0]?.[0] ?? "Output Quality";
}

export function buildHRContext(
  employees: Employee[],
  reviews: Review[],
  month: string = monthFirst(0),
): HRContext {
  const statuses = getEmployeeStatuses(employees, reviews, month);
  const teamAvg = teamAverageForMonth(reviews, month);

  const pending = statuses
    .filter((s) => s.status === "pending")
    .map((s) => ({
      name: s.employee.name,
      department: s.employee.department,
      email: s.employee.email,
      last_review_month: s.latest?.review_month ?? null,
      last_average_score: s.latestAvg != null ? round1(s.latestAvg) : null,
    }));

  const reviewed = statuses
    .filter((s) => s.current)
    .map((s) => ({
      name: s.employee.name,
      department: s.employee.department,
      output_quality: s.current!.output_quality,
      attendance: s.current!.attendance,
      teamwork: s.current!.teamwork,
      average_score: round1(s.currentAvg ?? 0),
      comment: s.current!.comment,
    }));

  const mom = statuses
    .filter((s) => s.current && s.previous)
    .map((s) => {
      const delta = reviewAverage(s.current!) - reviewAverage(s.previous!);
      return {
        name: s.employee.name,
        department: s.employee.department,
        previous_month: s.previous!.review_month,
        previous_average: round1(reviewAverage(s.previous!)),
        current_month: s.current!.review_month,
        current_average: round1(reviewAverage(s.current!)),
        delta: round1(delta),
        trend: (delta > 0.1 ? "up" : delta < -0.1 ? "down" : "flat") as "up" | "down" | "flat",
      };
    });

  const mostImproved = mom
    .filter((m) => m.delta > 0)
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 5)
    .map((m) => ({
      name: m.name,
      department: m.department,
      from_average: m.previous_average,
      to_average: m.current_average,
      delta: m.delta,
    }));

  const needsAttention = statuses
    .filter((s) => s.latest && (s.latestAvg ?? 5) <= 3)
    .map((s) => ({
      name: s.employee.name,
      department: s.employee.department,
      latest_month: s.latest!.review_month,
      latest_average: round1(s.latestAvg ?? 0),
      weakest_dimension: weakestDimension(s.latest!),
      reason: `Latest overall average is ${round1(s.latestAvg ?? 0)}/5 (at or below 3); weakest dimension is ${weakestDimension(s.latest!)}.`,
    }))
    .sort((a, b) => a.latest_average - b.latest_average);

  return {
    generated_at: new Date().toISOString(),
    current_month_id: month,
    current_month_label: monthLabel(month),
    scoring_scale: "Each dimension is scored 1-5 (1 = Poor, 3 = Meets expectations, 5 = Exceptional). Overall average = mean of the three dimensions.",
    team_summary: {
      total_employees: employees.length,
      reviewed_this_month: reviewed.length,
      pending_this_month: pending.length,
      team_average_score: teamAvg != null ? round1(teamAvg) : null,
    },
    pending_this_month: pending,
    reviewed_this_month: reviewed,
    month_over_month: mom,
    most_improved: mostImproved,
    needs_attention: needsAttention,
  };
}

/* ---- Local answer engine (demo mode + guaranteed fallback phrasing) ----- */

export function answerFromContext(rawQuestion: string, ctx: HRContext): string {
  const q = rawQuestion.toLowerCase();
  const has = (...words: string[]) => words.some((w) => q.includes(w));

  if (
    has(
      "not reviewed",
      "haven't been reviewed",
      "have not been reviewed",
      "hasn't been reviewed",
      "who hasn",
      "pending",
      "missing review",
      "without a review",
      "remaining review",
      "left to review",
    )
  ) {
    if (ctx.pending_this_month.length === 0) {
      return `Everyone has a review recorded for ${ctx.current_month_label}. Great cadence!`;
    }
    const list = ctx.pending_this_month
      .map(
        (p) =>
          `• ${p.name} (${p.department}) — last review: ${
            p.last_review_month ? monthLabel(p.last_review_month) : "none on record"
          }${p.last_average_score != null ? `, average ${p.last_average_score.toFixed(1)}/5` : ""}`,
      )
      .join("\n");
    return `These ${ctx.pending_this_month.length} employees are still pending for ${ctx.current_month_label}:\n${list}\n\nA quick nudge or a scheduled 15-minute check-in would close the loop.`;
  }

  if (has("improved the most", "most improved", "biggest improvement", "improved most", "most progress", "improvement")) {
    if (ctx.most_improved.length === 0) {
      return "I don't have enough month-over-month data to calculate improvement yet — I need at least two months of reviews for the same employees.";
    }
    const list = ctx.most_improved
      .slice(0, 3)
      .map(
        (m, i) =>
          `${i + 1}. ${m.name} (${m.department}): ${m.from_average.toFixed(1)} → ${m.to_average.toFixed(1)} (${m.delta > 0 ? "+" : ""}${m.delta.toFixed(1)})`,
      )
      .join("\n");
    return `Comparing each employee's latest month average with the previous month, the biggest improvements are:\n${list}\n\nTop mover: ${ctx.most_improved[0]!.name} with a +${ctx.most_improved[0]!.delta.toFixed(1)} jump in average score.`;
  }

  if (has("attention", "struggl", "lowest score", "low score", "at risk", "concern", "needs support", "underperform", "worst", "doing poorly", "help")) {
    if (ctx.needs_attention.length === 0) {
      return "No employee currently has a latest average at or below 3/5. The team is tracking well.";
    }
    const list = ctx.needs_attention
      .map(
        (n) =>
          `• ${n.name} (${n.department}) — ${monthLabel(n.latest_month)} average ${n.latest_average.toFixed(1)}/5; weakest: ${n.weakest_dimension}`,
      )
      .join("\n");
    return `These employees may need extra support right now (latest average at or below 3/5):\n${list}\n\nA supportive 1:1 plus a short, measurable action plan is the usual next step.`;
  }

  if (has("highest", "best score", "top performer", "best performer", "strongest performer", "top score", "best average")) {
    const sorted = [...ctx.reviewed_this_month].sort((a, b) => b.average_score - a.average_score).slice(0, 5);
    if (sorted.length === 0) return `No reviews have been recorded for ${ctx.current_month_label} yet.`;
    const list = sorted
      .map((r, i) => `${i + 1}. ${r.name} (${r.department}) — ${r.average_score.toFixed(1)}/5`)
      .join("\n");
    return `Highest overall averages for ${ctx.current_month_label}:\n${list}`;
  }

  if (has("how many", "count", "reviewed this month", "completed", "completion")) {
    const s = ctx.team_summary;
    return `For ${ctx.current_month_label}: ${s.reviewed_this_month} of ${s.total_employees} employees have been reviewed, and ${s.pending_this_month} are still pending. The team average across submitted reviews is ${s.team_average_score != null ? `${s.team_average_score.toFixed(2)}/5` : "not available yet"}.`;
  }

  if (has("average", "overall", "team score", "how is the team", "how are we doing", "team health", "summary", "overview", "snapshot")) {
    const s = ctx.team_summary;
    return `Team snapshot for ${ctx.current_month_label}:\n• ${s.total_employees} employees in total\n• ${s.reviewed_this_month} reviewed · ${s.pending_this_month} pending\n• Team average: ${s.team_average_score != null ? `${s.team_average_score.toFixed(2)}/5` : "no reviews yet"}\n\nYou can ask "Who hasn't been reviewed this month?" or "Who improved the most?" for the details.`;
  }

  // Department-specific questions, e.g. "How is Engineering doing?"
  const dept = Array.from(
    new Set([...ctx.reviewed_this_month.map((r) => r.department), ...ctx.pending_this_month.map((p) => p.department)]),
  ).find((d) => q.includes(d.toLowerCase()));
  if (dept) {
    const pending = ctx.pending_this_month.filter((p) => p.department === dept);
    const reviewed = ctx.reviewed_this_month.filter((r) => r.department === dept);
    const avg = reviewed.length ? reviewed.reduce((s, r) => s + r.average_score, 0) / reviewed.length : null;
    return `${dept} · ${ctx.current_month_label}: ${reviewed.length} reviewed, ${pending.length} pending${
      pending.length ? ` (${pending.map((p) => p.name).join(", ")})` : ""
    }${avg != null ? `; average ${avg.toFixed(1)}/5` : ""}.`;
  }

  if (/^(hi|hello|hey|yo|thanks|thank you|good morning|good afternoon)\b/.test(q.trim())) {
    return "Hello! I answer questions about review completion, pending employees, score averages, trends and month-over-month changes — all computed from your live team data. Tap a suggested question to start.";
  }

  return "I don't have that data. I can report on review completion, pending employees, team averages, top improvements and employees who may need support — try one of the suggested questions below.";
}
