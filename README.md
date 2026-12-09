# 💎 [Crystal People (Lite)](https://crystal-group.netlify.app/)

A complete, working prototype of an **internal monthly performance check-in tool** for a team of 20 employees.
React + TypeScript + Vite + Tailwind CSS v4 · **Supabase** database · **Groq** AI (`llama-3.3-70b-versatile`).

> ⚡ **No keys? No problem.** If the placeholder keys are left untouched, the app runs in a fully working
> **local demo mode**: the exact 20-person / 55-review seed lives in `localStorage`, and a built-in deterministic
> AI engine mirrors every Groq JSON contract. Add real keys to switch to Supabase persistence and live Groq AI.

---

## 1. Quick start (local)

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build -> dist/  (verified)
npm run preview    # serve the production build locally
```

Node 18+ recommended.

### Demo login (hardcoded)

| Role     | Email                | Password     |
| -------- | -------------------- | ------------ |
| Manager  | `manager@crystal.com` | `manager123` |
| Employee | `priya@crystal.com`   | `pass123`    |
| Employee | `vikram@crystal.com`  | `pass123`    |
| …and 18 more (`<firstname>@crystal.com`, e.g. `karan@`, `zara@`) | | `pass123` |

The login screen has a clickable **demo credentials** box — click the manager row or any employee to autofill.
The logged-in user is stored in `localStorage` (`crystal_people_auth_v1`); logout clears it.

---

## 2. Set up Supabase (database)

1. Create a free project at <https://supabase.com>.
2. Open **SQL Editor → New query**, paste the entire contents of **[`supabase-schema.sql`](./supabase-schema.sql)** and click **Run**.
   - Creates `employees` (20 seeded people) and `reviews` (55 seeded reviews across ~3 months).
   - `reviews` has `unique(employee_id, review_month)` and the app upserts on that pair.
   - Months are generated relative to today, so **15 employees are reviewed this month and 5 are pending**, always.
   - A few seeded reviews deliberately contradict themselves (all 5s + a negative comment; low scores + a glowing comment) and one is just `"Good job."` — perfect for the Feedback Coach demo.
3. **Project Settings → API**: copy the **Project URL** and the **`anon` / `public` key**.

> 🔓 **RLS note (prototype only):** the SQL disables Row Level Security on both tables and grants
> `anon, authenticated` full CRUD so the public anon key works with the hardcoded login. The file also includes
> commented permissive-policy alternatives. **Do not ship this to real production** — add Supabase Auth + real RLS.

## 3. Add your keys

Open **[`src/config.ts`](./src/config.ts)** — there is a large, clearly marked configuration block at the top:

```ts
export const SUPABASE_URL       = "https://YOUR-PROJECT-REF.supabase.co"; // 👈 paste Project URL
export const SUPABASE_ANON_KEY  = "YOUR_SUPABASE_ANON_PUBLIC_KEY";        // 👈 paste anon public key
export const GROQ_API_KEY       = "gsk_YOUR_GROQ_API_KEY";                // 👈 free at https://console.groq.com/keys
```

Or use environment variables (recommended for deployment) by creating a `.env` file:

```bash
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
VITE_GROQ_API_KEY=gsk_...
```

Get a free Groq key at <https://console.groq.com/keys>. The app calls the OpenAI-compatible endpoint
`https://api.groq.com/openai/v1/chat/completions` with model **`llama-3.3-70b-versatile`**.

The app auto-detects configuration: real Supabase credentials → Supabase mode; placeholder → local demo mode.
The sidebar footer shows the active **Database** and **AI engine** status, and local mode offers **Reset demo data**.

---

## 4. What’s inside

### Manager (`manager@crystal.com`)
- **Stat cards**: total employees, reviewed this month (with completion bar), pending (click-to-filter), team average.
- **Search + department + status filters**; responsive table on desktop, cards on mobile.
- **Employee review view**: month picker (defaults to current month), three 1–5 score selectors
  (Output Quality / Attendance / Teamwork), comment textarea with validation + character count.
  Submit **upserts** on `(employee_id, review_month)`; existing month reviews load into the form; success toast.
- **Feedback Coach**: `Check my feedback` sends scores + comment to Groq and expects strict JSON
  `{ consistent, issues[], specificity_score (1–5), improved_comment }`. Contradictions and vague comments become
  warnings; **Use improved version** fills the textarea — it never auto-submits.
- **Trend Summary + Action Plan** and the full score chart + review timeline inside the employee view.
- **HR Assistant** (sidebar): chat grounded in JavaScript-computed facts with **3 suggested questions** and a
  transparent inspector showing the exact **context JSON** sent to the model.

### Employee (e.g. `priya@crystal.com`)
- Time-aware greeting hero and department/record chips.
- Latest scores as **3 dimension cards + overall-average ring card**, each with a month-over-month delta.
- Custom animated **SVG line chart** of the three dimensions across months (hover tooltips).
- **Vertical timeline** (newest first): month, relative chip, three animated score bars, manager comment, trend arrow.
- **Summarise my last 3 months** AI button: 3–4 sentence supportive summary + 2–3 concrete actions when the latest
  average is ≤ 3 (growth ideas otherwise).

### Design & resilience
- Clean SaaS look: Inter + Plus Jakarta Sans, indigo→cyan crystal accent, soft shadows, micro-animations, fully responsive, `prefers-reduced-motion` respected.
- Consistent score language everywhere: **red ≤ 2 · amber = 3 · green ≥ 4** (averages rounded to nearest tier).
- Every AI call has **loading skeletons / friendly errors with retry / graceful empty states**; JSON responses are
  parsed safely (code fences and surrounding prose stripped, trailing commas repaired). The app never crashes on AI failure.

---

## 5. Deployment

### Vercel
1. Push this folder to a GitHub/GitLab repo and import it at <https://vercel.com/new>.
2. Framework preset: **Vite** (auto-detected). Build command `npm run build`, output directory `dist`.
3. **Environment Variables** add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GROQ_API_KEY`.
4. Deploy. (The included `vite-plugin-singlefile` inlines the JS/CSS into `dist/index.html`; the generated login
   image is inlined as well, so the build is portable.)

### Netlify
1. Push to Git and “Add new site → Import an existing project”.
2. Build command `npm run build`, publish directory `dist`.
3. Site configuration → **Environment variables** → add the three `VITE_*` keys.
4. Deploy. A `netlify.toml`/`vercel.json` is not required because this is a single-page app without client-side routes
   (navigation is state-based).

### Static preview
```bash
npm run build && npm run preview
```

---

## 6. Project map

```
supabase-schema.sql          # ★ Run this first: schema + RLS note + 20 employees + 55 reviews
src/config.ts                # ★★★ KEYS CONFIG BLOCK (Supabase + Groq) + env var support
src/types.ts                 # Domain + AI JSON contracts
src/data/users.ts            # Hardcoded manager + 20 employee logins
src/data/seed.ts             # Local demo seed (mirrors the SQL)
src/lib/format.ts            # Dates, score tiers (red/amber/green), avatars, deltas
src/lib/analytics.ts         # ★ JS facts engine: statuses, averages, deltas, HR context JSON, demo answer engine
src/lib/ai.ts                # ★ Groq calls, strict prompts, safe JSON parser, demo AI engine
src/lib/store.ts             # Supabase repository OR localStorage demo repository (same async API)
src/components/              # Login, Shell, Toast, charts, timeline, Coach, Trend, HR chat, dashboards
src/App.tsx                  # Auth state + role routing + data loading
AI_REFLECTION.md             # 5-line AI usage / future-improvement note
```

## 7. Suggested demo script

1. Log in as `manager@crystal.com / manager123` — note **5 pending** and team average ≈ **4.1**.
2. Open **Priya Sharma** → the form preloads her contradictory current-month review (all 5s, negative comment) →
   **Check my feedback** → inspect warnings → **Use improved version** (nothing submits automatically) → edit → **Submit**.
3. Open **Vikram Nair** → see the biggest improvement story (2.7 → 4.0) in chart/timeline → **Summarise my last 3 months**.
4. Open **HR Assistant** → click “Who hasn’t been reviewed this month?” → expand the **context JSON** to show the
   facts computed in JS before the AI call.
5. Log out, log in as `karan@crystal.com / pass123` → low scores trigger improvement actions in the trend summary.
