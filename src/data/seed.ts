/* ---------------------------------------------------------------------------
 * LOCAL DEMO SEED — mirrors supabase-schema.sql exactly.
 * Used automatically when Supabase keys are still placeholders, so the app is
 * fully clickable in a fresh checkout. Once real keys are added, Supabase is
 * the source of truth and this file is not used at runtime.
 * ------------------------------------------------------------------------- */

import type { Employee, Review } from "@/types";
import { monthFirst } from "@/lib/format";

export const SEED_EMPLOYEES: Employee[] = [
  { id: "10000000-0000-4000-8000-000000000001", name: "Priya Sharma",   email: "priya@crystal.com",     department: "Engineering" },
  { id: "10000000-0000-4000-8000-000000000002", name: "Rahul Verma",    email: "rahul@crystal.com",     department: "Engineering" },
  { id: "10000000-0000-4000-8000-000000000003", name: "Ananya Iyer",     email: "ananya@crystal.com",    department: "Design" },
  { id: "10000000-0000-4000-8000-000000000004", name: "Arjun Mehta",    email: "arjun@crystal.com",     department: "Product" },
  { id: "10000000-0000-4000-8000-000000000005", name: "Sneha Reddy",    email: "sneha@crystal.com",     department: "Engineering" },
  { id: "10000000-0000-4000-8000-000000000006", name: "Vikram Nair",    email: "vikram@crystal.com",    department: "Sales" },
  { id: "10000000-0000-4000-8000-000000000007", name: "Kavya Menon",    email: "kavya@crystal.com",     department: "Marketing" },
  { id: "10000000-0000-4000-8000-000000000008", name: "Rohan Gupta",    email: "rohan@crystal.com",     department: "Engineering" },
  { id: "10000000-0000-4000-8000-000000000009", name: "Ishita Joshi",   email: "ishita@crystal.com",    department: "People Operations" },
  { id: "10000000-0000-4000-8000-000000000010", name: "Karan Singh",    email: "karan@crystal.com",     department: "Sales" },
  { id: "10000000-0000-4000-8000-000000000011", name: "Meera Krishnan", email: "meera@crystal.com",     department: "Finance" },
  { id: "10000000-0000-4000-8000-000000000012", name: "Aditya Rao",     email: "aditya@crystal.com",    department: "Product" },
  { id: "10000000-0000-4000-8000-000000000013", name: "Zara Khan",      email: "zara@crystal.com",      department: "Design" },
  { id: "10000000-0000-4000-8000-000000000014", name: "Dev Patel",      email: "dev@crystal.com",       department: "Engineering" },
  { id: "10000000-0000-4000-8000-000000000015", name: "Nisha Agarwal",  email: "nisha@crystal.com",     department: "Marketing" },
  { id: "10000000-0000-4000-8000-000000000016", name: "Siddharth Bose", email: "siddharth@crystal.com", department: "Engineering" },
  { id: "10000000-0000-4000-8000-000000000017", name: "Tanvi Kulkarni", email: "tanvi@crystal.com",     department: "People Operations" },
  { id: "10000000-0000-4000-8000-000000000018", name: "Harsh Malhotra", email: "harsh@crystal.com",     department: "Sales" },
  { id: "10000000-0000-4000-8000-000000000019", name: "Pooja Desai",    email: "pooja@crystal.com",      department: "Finance" },
  { id: "10000000-0000-4000-8000-000000000020", name: "Nikhil Chopra",  email: "nikhil@crystal.com",    department: "Operations" },
];

/* [employee #, months ago (0 = current), output, attendance, teamwork, comment] */
type SeedTuple = [number, number, number, number, number, string];

const SEED_REVIEWS: SeedTuple[] = [
  // 01 Priya — all 5s + sharply negative comment (DELIBERATE CONTRADICTION)
  [1, 2, 4, 4, 4, "Dependable delivery this month — completed the API migration on schedule and supported two junior engineers during release week."],
  [1, 1, 4, 5, 4, "Strong sprint execution. Her code reviews are thorough and she improved the team deployment checklist."],
  [1, 0, 5, 5, 5, "Priya has really struggled this month — she missed two critical deadlines and her communication with the team has been poor."],

  // 02 Rahul — vague old note; low scores + glowing comment (DELIBERATE CONTRADICTION)
  [2, 2, 3, 3, 3, "Good job."],
  [2, 1, 3, 2, 3, "Attendance issues affected sprint commitments; two unplanned absences slowed the checkout rewrite."],
  [2, 0, 2, 2, 3, "Rahul is an absolute star — exceptional output, perfect attendance, and the most helpful teammate we have. He carried the whole sprint."],

  // 03 Ananya
  [3, 2, 4, 4, 5, "Shipped the first version of the design-system components and ran a well-attended workshop for engineering."],
  [3, 1, 5, 4, 5, "Excellent redesign handoff. Specifications were detailed and developers had almost no follow-up questions."],
  [3, 0, 5, 5, 5, "Led the Crystal UI refresh end to end. Flawless handoff, strong stakeholder communication, and she mentored two junior designers."],

  // 04 Arjun
  [4, 2, 4, 3, 4, "Roadmap planning was strong, though he missed several customer interviews due to conflicting meetings."],
  [4, 1, 4, 4, 4, "Wrote a clear PRD for the check-in module and improved alignment between design and engineering."],
  [4, 0, 4, 4, 5, "Drove the analytics specification and coordinated launch scope across three teams with clear weekly updates."],

  // 05 Sneha — high scores + negative comment (DELIBERATE CONTRADICTION, older month)
  [5, 2, 5, 5, 4, "Sneha's output was disappointing and she was absent for two key release days."],
  [5, 1, 4, 4, 4, "Recovered well after the coaching conversation — steady delivery and proactive status updates."],
  [5, 0, 4, 3, 4, "Solid feature work on the sync service, but attendance slipped around the release window."],

  // 06 Vikram — biggest improvement story (2.67 -> 4.00)
  [6, 2, 3, 3, 4, "Built a healthy mid-market pipeline and ran thoughtful discovery calls."],
  [6, 1, 2, 3, 3, "Missed quota this quarter. Deal reviews showed weak discovery and inconsistent follow-up."],
  [6, 0, 4, 4, 4, "Outstanding turnaround — closed two enterprise accounts and rebuilt the team pipeline-review cadence."],

  // 07 Kavya
  [7, 2, 4, 4, 4, "The spring campaign reached 120% of its lead target with strong cost-per-lead control."],
  [7, 1, 4, 5, 4, "Excellent coordination of the product launch event and very professional vendor management."],
  [7, 0, 5, 4, 5, "Delivered the brand refresh on schedule; website engagement is up 28% and sales-enablement assets shipped early."],

  // 08 Rohan
  [8, 2, 3, 4, 3, "Steady bug-fix work, but he is ready for more end-to-end ownership of features."],
  [8, 1, 4, 4, 4, "Took ownership of the offline-sync module and delivered it ahead of schedule with good tests."],
  [8, 0, 4, 3, 4, "Strong technical delivery, but stand-up updates and async communication were inconsistent this month."],

  // 09 Ishita
  [9, 2, 5, 5, 5, "Ran a smooth appraisal cycle with 96% on-time completion and high employee feedback scores."],
  [9, 1, 4, 5, 5, "The onboarding revamp reduced new-hire time-to-productivity by roughly two weeks."],
  [9, 0, 5, 5, 5, "Exceptional rollout of the monthly check-in program — 95% team adoption and consistently high-quality review notes."],

  // 10 Karan — declining, low average (trend action-plan trigger)
  [10, 2, 4, 3, 4, "Consistent performer with strong client relationships; renewal conversations are well handled."],
  [10, 1, 3, 3, 3, "Pipeline coverage dropped below the 3x benchmark, so we started a structured coaching plan."],
  [10, 0, 3, 2, 3, "Forecasting accuracy remains weak and he missed two forecast calls without notice. Deal progression stalled in the late stage."],

  // 11 Meera
  [11, 2, 4, 5, 4, "Clean month-end close and the audit preparation was well organised."],
  [11, 1, 4, 4, 5, "Automated three manual reconciliation sheets, saving the team roughly six hours every week."],
  [11, 0, 5, 5, 4, "Flawless quarterly close and provided clear, timely analysis for the leadership cost review."],

  // 12 Aditya
  [12, 2, 3, 4, 3, "Good backlog hygiene; discovery depth is improving after customer-shadowing sessions."],
  [12, 1, 4, 4, 4, "Shipped the usage-analytics dashboard, which quickly became the most-used internal product page."],
  [12, 0, 4, 4, 4, "Strong discovery work on the HR assistant scope and clear, testable PRDs throughout the month."],

  // 13 Zara
  [13, 2, 4, 4, 5, "Created a cohesive illustration system and iterated quickly on marketing pages."],
  [13, 1, 3, 4, 4, "Some handoff details were missed, but she responded well to the new design-review checklist."],
  [13, 0, 4, 5, 5, "Rebuilt the icon library and ran a well-received critique that raised overall craft standards."],

  // 14 Dev — strong improvement after mentoring
  [14, 2, 2, 3, 3, "Code-quality issues slowed two stories; a paired-programming plan with a senior engineer was initiated."],
  [14, 1, 3, 3, 4, "Noticeable improvement after mentoring — test coverage rose and review feedback was addressed quickly."],
  [14, 0, 4, 4, 4, "Excellent progress — led the API rate-limiting feature with clean architecture and comprehensive tests."],

  // 15 Nisha
  [15, 2, 3, 3, 4, "Kept the social calendar consistent but ran few content experiments."],
  [15, 1, 3, 4, 3, "Strong webinar turnout, though post-event nurture emails went out several days late."],
  [15, 0, 4, 4, 4, "Rebuilt the email nurture flow; open rates rose 15% and webinar follow-up is now automated."],

  // 16 Siddharth — PENDING current month
  [16, 2, 4, 4, 4, "Reliable backend delivery and calm incident handling during the payments outage."],
  [16, 1, 4, 5, 4, "Great mentoring of two interns and led the database-index cleanup that cut p95 latency by 18%."],

  // 17 Tanvi — PENDING current month
  [17, 2, 4, 5, 4, "Strong follow-through on the engagement survey; action plans are now tracked monthly."],
  [17, 1, 5, 5, 5, "The summer internship program was the best-rated in company history, with 90% conversion to offers."],

  // 18 Harsh — PENDING current month, low recent average
  [18, 2, 3, 3, 3, "Mid-pack performance while ramping into the new territory; activity metrics look healthy."],
  [18, 1, 3, 2, 3, "Ramp is slower than expected and CRM hygiene slipped. We increased check-ins to weekly."],

  // 19 Pooja — PENDING current month
  [19, 2, 4, 4, 5, "Excellent FP&A support during the budget refresh; models were accurate and easy to follow."],
  [19, 1, 4, 5, 4, "Coordinated the annual budget-planning cycle on an aggressive timeline with no missed deadlines."],

  // 20 Nikhil — PENDING current month
  [20, 2, 3, 4, 3, "Completed the warehouse process audit and closed three safety findings."],
  [20, 1, 4, 4, 4, "Improved dispatch same-day SLA from 91% to 96% by resequencing the pick routes."],
];

export function buildSeedReviews(): Review[] {
  return SEED_REVIEWS.map(([idx, monthsAgo, o, a, t, comment]) => {
    const employee = SEED_EMPLOYEES[idx - 1];
    return {
      id: `seed-review-${String(idx).padStart(2, "0")}-m${monthsAgo}`,
      employee_id: employee!.id,
      review_month: monthFirst(-monthsAgo),
      output_quality: o,
      attendance: a,
      teamwork: t,
      comment,
      created_at: new Date(Date.now() - monthsAgo * 30 * 24 * 60 * 60 * 1000).toISOString(),
    };
  });
}
