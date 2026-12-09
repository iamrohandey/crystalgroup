/* ╔══════════════════════════════════════════════════════════════════════════╗
 * ║                                                                          ║
 * ║   ██████╗██████╗ ██╗   ██╗███████╗████████╗ █████╗ ██╗                  ║
 * ║  ██╔════╝██╔══██╗╚██╗ ██╔╝██╔════╝╚══██╔══╝██╔══██╗██║                  ║
 * ║  ██║     ██████╔╝ ╚████╔╝ ███████╗   ██║   ███████║██║                  ║
 * ║  ██║     ██╔══██╗  ╚██╔╝  ╚════██║   ██║   ██╔══██║██║                  ║
 * ║  ╚██████╗██║  ██║   ██║   ███████║   ██║   ██║  ██║███████╗            ║
 * ║   ╚═════╝╚═╝  ╚═╝   ╚═╝   ╚══════╝   ╚═╝   ╚═╝  ╚═╝╚══════╝            ║
 * ║                                                                          ║
 * ║   CRYSTAL PEOPLE (LITE) — CONFIGURATION BLOCK — PASTE YOUR KEYS HERE    ║
 * ║                                                                          ║
 * ╠══════════════════════════════════════════════════════════════════════════╣
 * ║  1. SUPABASE (database)                                                  ║
 * ║     • Create a free project at https://supabase.com                     ║
 * ║     • Run the SQL in /supabase-schema.sql in the SQL Editor             ║
 * ║     • Project Settings → API → copy "Project URL" and "anon public" key ║
 * ║                                                                          ║
 * ║  2. GROQ (free AI — Feedback Coach, Trend Summary, HR Assistant)        ║
 * ║     • Create a free key at https://console.groq.com/keys  (gsk_...)     ║
 * ║                                                                          ║
 * ║  You can either paste directly into the placeholder strings below, OR  ║
 * ║  set environment variables (recommended for deployment):                ║
 * ║     VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_GROQ_API_KEY        ║
 * ║  in a local .env file or in Vercel / Netlify environment settings.      ║
 * ║                                                                          ║
 * ║  If the placeholders are left unchanged, the app runs in a fully        ║
 * ║  working LOCAL DEMO MODE: seeded data in localStorage + an on-device    ║
 * ║  rules engine that mirrors every AI JSON contract. Add real keys to     ║
 * ║  switch to Supabase persistence and live Groq intelligence.             ║
 * ╚══════════════════════════════════════════════════════════════════════════╝ */

const PLACEHOLDER_SUPABASE_URL = "https://YOUR-PROJECT-REF.supabase.co";
const PLACEHOLDER_SUPABASE_KEY = "YOUR_SUPABASE_ANON_PUBLIC_KEY";
const PLACEHOLDER_GROQ_KEY = "gsk_YOUR_GROQ_API_KEY";
const PLACEHOLDER_PATTERN = /your[-_](project|supabase|anon|groq|api|key)/i;

/* 👇👇👇 PASTE YOUR SUPABASE PROJECT URL HERE (e.g. https://abcdwxyz.supabase.co) */
export const SUPABASE_URL: string =
  (import.meta.env.VITE_SUPABASE_URL ?? "").trim() || PLACEHOLDER_SUPABASE_URL;

/* 👇👇👇 PASTE YOUR SUPABASE ANON / PUBLIC KEY HERE (eyJ... or sb_publishable_...) */
export const SUPABASE_ANON_KEY: string =
  (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim() || PLACEHOLDER_SUPABASE_KEY;

/* 👇👇👇 PASTE YOUR FREE GROQ API KEY HERE (starts with gsk_) */
export const GROQ_API_KEY: string =
  (import.meta.env.VITE_GROQ_API_KEY ?? "").trim() || PLACEHOLDER_GROQ_KEY;

/* ---- AI model / endpoint (fixed by the brief) --------------------------- */
export const GROQ_MODEL = "qwen/qwen3.8-27b";
export const GROQ_ENDPOINT =
  "https://api.groq.com/openai/v1/chat/completions";

/* ---- Feature detection --------------------------------------------------- */
export const isSupabaseConfigured: boolean =
  SUPABASE_URL !== PLACEHOLDER_SUPABASE_URL &&
  /^https:\/\/[a-z0-9-]{6,}\.supabase\.(co|in)\/?$/i.test(SUPABASE_URL) &&
  !PLACEHOLDER_PATTERN.test(SUPABASE_URL) &&
  SUPABASE_ANON_KEY !== PLACEHOLDER_SUPABASE_KEY &&
  SUPABASE_ANON_KEY.length > 20 &&
  !PLACEHOLDER_PATTERN.test(SUPABASE_ANON_KEY);

export const isGroqConfigured: boolean =
  GROQ_API_KEY !== PLACEHOLDER_GROQ_KEY &&
  GROQ_API_KEY.startsWith("gsk_") &&
  GROQ_API_KEY.length > 12 &&
  !PLACEHOLDER_PATTERN.test(GROQ_API_KEY);

export const APP_NAME = "Crystal People";
export const APP_EDITION = "Lite";
