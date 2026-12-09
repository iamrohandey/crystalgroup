/* ---------------------------------------------------------------------------
 * DATA ACCESS LAYER
 * Chooses Supabase when real credentials are configured; otherwise serves the
 * exact seeded dataset from localStorage (with realistic latency) so the
 * prototype is fully functional without any setup.
 * ------------------------------------------------------------------------- */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/config";
import type { Employee, Review, ReviewInput } from "@/types";
import { SEED_EMPLOYEES, buildSeedReviews } from "@/data/seed";
import { uid } from "@/lib/format";

const DB_STORAGE_KEY = "crystal_people_db_v1";
const FORCE_DEMO_KEY = "crystal_people_force_demo";

let client: SupabaseClient | null = null;
if (isSupabaseConfigured) {
  try {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
    });
  } catch {
    client = null;
  }
}

export function isForcedDemo(): boolean {
  try {
    return localStorage.getItem(FORCE_DEMO_KEY) === "1";
  } catch {
    return false;
  }
}

/** Used by the data-error screen: skip a broken Supabase project and run local. */
export function enableLocalDemoMode(): void {
  try {
    localStorage.setItem(FORCE_DEMO_KEY, "1");
  } catch {
    /* ignore */
  }
  window.location.reload();
}

export type DataMode = "supabase" | "local";

export const dataMode: DataMode = client && !isForcedDemo() ? "supabase" : "local";

/* ---- local localStorage database ---------------------------------------- */

interface LocalDB {
  employees: Employee[];
  reviews: Review[];
}

function loadLocalDB(): LocalDB {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDB;
      if (Array.isArray(parsed.employees) && Array.isArray(parsed.reviews)) {
        return parsed;
      }
    }
  } catch {
    /* corrupted payload -> reseed */
  }
  const fresh: LocalDB = { employees: SEED_EMPLOYEES, reviews: buildSeedReviews() };
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    /* storage unavailable (private mode) — in-memory still works for the session */
  }
  return fresh;
}

function persistLocalDB(db: LocalDB): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* ignore quota / privacy errors */
  }
}

export function resetLocalDemoData(): void {
  persistLocalDB({ employees: SEED_EMPLOYEES, reviews: buildSeedReviews() });
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/* ---- public async API (same shape for both backends) -------------------- */

export async function fetchEmployees(): Promise<Employee[]> {
  if (dataMode === "supabase" && client) {
    const { data, error } = await client
      .from("employees")
      .select("*")
      .order("name", { ascending: true });
    if (error) throw new Error(`Supabase could not load employees: ${error.message}`);
    return (data ?? []) as unknown as Employee[];
  }
  await wait(320);
  return loadLocalDB().employees;
}

export async function fetchReviews(): Promise<Review[]> {
  if (dataMode === "supabase" && client) {
    const { data, error } = await client
      .from("reviews")
      .select("*")
      .order("review_month", { ascending: false });
    if (error) throw new Error(`Supabase could not load reviews: ${error.message}`);
    return (data ?? []) as unknown as Review[];
  }
  await wait(420);
  return loadLocalDB().reviews;
}

/** Insert or update the one review for (employee_id, review_month). */
export async function upsertReview(input: ReviewInput): Promise<Review> {
  if (dataMode === "supabase" && client) {
    const { data, error } = await client
      .from("reviews")
      .upsert(input, { onConflict: "employee_id,review_month" })
      .select("*")
      .single();
    if (error) throw new Error(`Supabase could not save the review: ${error.message}`);
    return data as unknown as Review;
  }

  await wait(420);
  const db = loadLocalDB();
  const idx = db.reviews.findIndex(
    (r) => r.employee_id === input.employee_id && r.review_month === input.review_month,
  );
  let saved: Review;
  if (idx >= 0) {
    saved = { ...db.reviews[idx]!, ...input };
    db.reviews[idx] = saved;
  } else {
    saved = { ...input, id: uid("local-review"), created_at: new Date().toISOString() };
    db.reviews.push(saved);
  }
  persistLocalDB(db);
  return saved;
}
