/* ---------------------------------------------------------------------------
 * Shared domain + AI contract types for Crystal People (Lite)
 * ------------------------------------------------------------------------- */

export type Role = "manager" | "employee";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Set when role === "employee": matches employees.id */
  employeeId?: string;
  department?: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
}

/** One monthly review row — mirrors public.reviews in Supabase. */
export interface Review {
  id: string;
  employee_id: string;
  /** First day of the month, formatted YYYY-MM-01 */
  review_month: string;
  output_quality: number; // 1-5
  attendance: number; // 1-5
  teamwork: number; // 1-5
  comment: string;
  created_at?: string;
}

/** Payload for insert / upsert (id + created_at are generated). */
export type ReviewInput = Omit<Review, "id" | "created_at">;

/* ---- AI contracts (the Groq prompts demand this exact JSON) ------------- */

export interface CoachResult {
  consistent: boolean;
  issues: string[];
  specificity_score: number; // 1-5
  improved_comment: string;
  /** True when produced by the built-in demo engine instead of Groq. */
  demo?: boolean;
}

export interface TrendResult {
  summary: string; // 3-4 plain-English sentences
  actions: string[]; // 2-3 concrete improvement / growth actions
  demo?: boolean;
}

export interface HRAnswer {
  content: string;
  demo?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  demo?: boolean;
  error?: boolean;
}

/* ---- Derived analytics --------------------------------------------------- */

export interface EmployeeStatus {
  employee: Employee;
  status: "reviewed" | "pending";
  /** The current-month review, if any. */
  current?: Review;
  currentAvg?: number;
  /** The most recent review of any month (drives employee dashboards). */
  latest?: Review;
  latestAvg?: number;
  /** Chronologically previous review (for trend arrows). */
  previous?: Review;
  delta?: number;
}
