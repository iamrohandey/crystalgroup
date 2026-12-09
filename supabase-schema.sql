-- ============================================================================
-- CRYSTAL PEOPLE (LITE) — SUPABASE SCHEMA + SEED DATA
-- Monthly performance check-ins for a team of 20
-- ----------------------------------------------------------------------------
-- HOW TO RUN
--   1. Create a free project at https://supabase.com
--   2. SQL Editor  ->  New query  ->  paste this ENTIRE file  ->  Run
--   3. Project Settings -> API: copy "Project URL" and the "anon" public key
--      into src/config.ts (or set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)
--
-- This script is SAFE TO RE-RUN: tables use IF NOT EXISTS and seed rows use
-- ON CONFLICT updates. Months are generated relative to the current date, so
-- the "current month" always has 15 reviewed employees and 5 pending.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------
create table if not exists public.employees (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null unique,
  department  text not null
);

create table if not exists public.reviews (
  id             uuid primary key default gen_random_uuid(),
  employee_id    uuid not null references public.employees(id) on delete cascade,
  review_month   date not null,                          -- FIRST DAY of the month
  output_quality int  not null check (output_quality between 1 and 5),
  attendance     int  not null check (attendance     between 1 and 5),
  teamwork       int  not null check (teamwork       between 1 and 5),
  comment        text not null default '',
  created_at     timestamptz not null default now(),
  unique (employee_id, review_month)                     -- one review / employee / month -> powers upsert
);

create index if not exists idx_reviews_employee on public.reviews (employee_id);
create index if not exists idx_reviews_month    on public.reviews (review_month);

-- ----------------------------------------------------------------------------
-- 2. ACCESS FOR THE PROTOTYPE (anon key)
--    The login is hardcoded in the React app, so Supabase only sees the PUBLIC
--    anon key. For a prototype the simplest path is RLS DISABLED (below).
--    >> Do NOT ship this to real production without Supabase Auth + RLS. <<
-- ----------------------------------------------------------------------------
alter table public.employees disable row level security;
alter table public.reviews  disable row level security;

grant select, insert, update, delete on public.employees to anon, authenticated;
grant select, insert, update, delete on public.reviews  to anon, authenticated;

-- OPTION B — permissive RLS policies instead of disabling RLS (optional):
-- alter table public.employees enable row level security;
-- alter table public.reviews  enable row level security;
-- drop policy if exists "prototype all access employees" on public.employees;
-- create policy "prototype all access employees" on public.employees
--   for all to anon, authenticated using (true) with check (true);
-- drop policy if exists "prototype all access reviews" on public.reviews;
-- create policy "prototype all access reviews" on public.reviews
--   for all to anon, authenticated using (true) with check (true);

-- ----------------------------------------------------------------------------
-- 3. SEED — 20 EMPLOYEES (fixed UUIDs so review seeds can reference them)
-- ----------------------------------------------------------------------------
insert into public.employees (id, name, email, department) values
  ('10000000-0000-4000-8000-000000000001', 'Priya Sharma',      'priya@crystal.com',      'Engineering'),
  ('10000000-0000-4000-8000-000000000002', 'Rahul Verma',       'rahul@crystal.com',      'Engineering'),
  ('10000000-0000-4000-8000-000000000003', 'Ananya Iyer',        'ananya@crystal.com',     'Design'),
  ('10000000-0000-4000-8000-000000000004', 'Arjun Mehta',       'arjun@crystal.com',      'Product'),
  ('10000000-0000-4000-8000-000000000005', 'Sneha Reddy',       'sneha@crystal.com',      'Engineering'),
  ('10000000-0000-4000-8000-000000000006', 'Vikram Nair',       'vikram@crystal.com',     'Sales'),
  ('10000000-0000-4000-8000-000000000007', 'Kavya Menon',       'kavya@crystal.com',      'Marketing'),
  ('10000000-0000-4000-8000-000000000008', 'Rohan Gupta',       'rohan@crystal.com',      'Engineering'),
  ('10000000-0000-4000-8000-000000000009', 'Ishita Joshi',      'ishita@crystal.com',     'People Operations'),
  ('10000000-0000-4000-8000-000000000010', 'Karan Singh',       'karan@crystal.com',      'Sales'),
  ('10000000-0000-4000-8000-000000000011', 'Meera Krishnan',    'meera@crystal.com',      'Finance'),
  ('10000000-0000-4000-8000-000000000012', 'Aditya Rao',        'aditya@crystal.com',     'Product'),
  ('10000000-0000-4000-8000-000000000013', 'Zara Khan',         'zara@crystal.com',       'Design'),
  ('10000000-0000-4000-8000-000000000014', 'Dev Patel',         'dev@crystal.com',        'Engineering'),
  ('10000000-0000-4000-8000-000000000015', 'Nisha Agarwal',     'nisha@crystal.com',      'Marketing'),
  ('10000000-0000-4000-8000-000000000016', 'Siddharth Bose',    'siddharth@crystal.com',  'Engineering'),
  ('10000000-0000-4000-8000-000000000017', 'Tanvi Kulkarni',    'tanvi@crystal.com',      'People Operations'),
  ('10000000-0000-4000-8000-000000000018', 'Harsh Malhotra',    'harsh@crystal.com',      'Sales'),
  ('10000000-0000-4000-8000-000000000019', 'Pooja Desai',       'pooja@crystal.com',      'Finance'),
  ('10000000-0000-4000-8000-000000000020', 'Nikhil Chopra',     'nikhil@crystal.com',     'Operations')
on conflict (email) do update
  set name = excluded.name, department = excluded.department;

-- ----------------------------------------------------------------------------
-- 4. SEED — REVIEWS (~3 months)
--    Employees 01-15: reviewed for M-2, M-1 and the CURRENT month.
--    Employees 16-20: reviewed for M-2 and M-1 only  -> 5 PENDING this month.
--    A few rows deliberately contradict themselves (scores vs. comment) and
--    one comment is deliberately vague, so the Feedback Coach has work to do.
-- ----------------------------------------------------------------------------
with months as (
  select
    date_trunc('month', current_date)::date                                  as m0,  -- current month (day 1)
    (date_trunc('month', current_date) - interval '1 month')::date           as m1,  -- last month
    (date_trunc('month', current_date) - interval '2 month')::date           as m2   -- two months ago
)
insert into public.reviews
  (employee_id, review_month, output_quality, attendance, teamwork, comment)
select
  v.eid::uuid,
  case v.mo when 0 then m.m0 when 1 then m.m1 else m.m2 end,
  v.o, v.a, v.t, v.comment
from months m
cross join (values
  -- 01 Priya Sharma — note: all 5s with a sharply negative comment (contradiction)
  ('10000000-0000-4000-8000-000000000001', 2, 4, 4, 4, 'Dependable delivery this month — completed the API migration on schedule and supported two junior engineers during release week.'),
  ('10000000-0000-4000-8000-000000000001', 1, 4, 5, 4, 'Strong sprint execution. Her code reviews are thorough and she improved the team deployment checklist.'),
  ('10000000-0000-4000-8000-000000000001', 0, 5, 5, 5, 'Priya has really struggled this month — she missed two critical deadlines and her communication with the team has been poor.'),

  -- 02 Rahul Verma — vague old note; low scores with a glowing comment (contradiction)
  ('10000000-0000-4000-8000-000000000002', 2, 3, 3, 3, 'Good job.'),
  ('10000000-0000-4000-8000-000000000002', 1, 3, 2, 3, 'Attendance issues affected sprint commitments; two unplanned absences slowed the checkout rewrite.'),
  ('10000000-0000-4000-8000-000000000002', 0, 2, 2, 3, 'Rahul is an absolute star — exceptional output, perfect attendance, and the most helpful teammate we have. He carried the whole sprint.'),

  -- 03 Ananya Iyer
  ('10000000-0000-4000-8000-000000000003', 2, 4, 4, 5, 'Shipped the first version of the design-system components and ran a well-attended workshop for engineering.'),
  ('10000000-0000-4000-8000-000000000003', 1, 5, 4, 5, 'Excellent redesign handoff. Specifications were detailed and developers had almost no follow-up questions.'),
  ('10000000-0000-4000-8000-000000000003', 0, 5, 5, 5, 'Led the Crystal UI refresh end to end. Flawless handoff, strong stakeholder communication, and she mentored two junior designers.'),

  -- 04 Arjun Mehta
  ('10000000-0000-4000-8000-000000000004', 2, 4, 3, 4, 'Roadmap planning was strong, though he missed several customer interviews due to conflicting meetings.'),
  ('10000000-0000-4000-8000-000000000004', 1, 4, 4, 4, 'Wrote a clear PRD for the check-in module and improved alignment between design and engineering.'),
  ('10000000-0000-4000-8000-000000000004', 0, 4, 4, 5, 'Drove the analytics specification and coordinated launch scope across three teams with clear weekly updates.'),

  -- 05 Sneha Reddy — high scores with a negative comment (contradiction, older month)
  ('10000000-0000-4000-8000-000000000005', 2, 5, 5, 4, 'Sneha output was disappointing and she was absent for two key release days.'),
  ('10000000-0000-4000-8000-000000000005', 1, 4, 4, 4, 'Recovered well after the coaching conversation — steady delivery and proactive status updates.'),
  ('10000000-0000-4000-8000-000000000005', 0, 4, 3, 4, 'Solid feature work on the sync service, but attendance slipped around the release window.'),

  -- 06 Vikram Nair — biggest improvement story (2.67 -> 4.00)
  ('10000000-0000-4000-8000-000000000006', 2, 3, 3, 4, 'Built a healthy mid-market pipeline and ran thoughtful discovery calls.'),
  ('10000000-0000-4000-8000-000000000006', 1, 2, 3, 3, 'Missed quota this quarter. Deal reviews showed weak discovery and inconsistent follow-up.'),
  ('10000000-0000-4000-8000-000000000006', 0, 4, 4, 4, 'Outstanding turnaround — closed two enterprise accounts and rebuilt the team pipeline-review cadence.'),

  -- 07 Kavya Menon
  ('10000000-0000-4000-8000-000000000007', 2, 4, 4, 4, 'The spring campaign reached 120% of its lead target with strong cost-per-lead control.'),
  ('10000000-0000-4000-8000-000000000007', 1, 4, 5, 4, 'Excellent coordination of the product launch event and very professional vendor management.'),
  ('10000000-0000-4000-8000-000000000007', 0, 5, 4, 5, 'Delivered the brand refresh on schedule; website engagement is up 28% and sales-enablement assets shipped early.'),

  -- 08 Rohan Gupta
  ('10000000-0000-4000-8000-000000000008', 2, 3, 4, 3, 'Steady bug-fix work, but he is ready for more end-to-end ownership of features.'),
  ('10000000-0000-4000-8000-000000000008', 1, 4, 4, 4, 'Took ownership of the offline-sync module and delivered it ahead of schedule with good tests.'),
  ('10000000-0000-4000-8000-000000000008', 0, 4, 3, 4, 'Strong technical delivery, but stand-up updates and async communication were inconsistent this month.'),

  -- 09 Ishita Joshi
  ('10000000-0000-4000-8000-000000000009', 2, 5, 5, 5, 'Ran a smooth appraisal cycle with 96% on-time completion and high employee feedback scores.'),
  ('10000000-0000-4000-8000-000000000009', 1, 4, 5, 5, 'The onboarding revamp reduced new-hire time-to-productivity by roughly two weeks.'),
  ('10000000-0000-4000-8000-000000000009', 0, 5, 5, 5, 'Exceptional rollout of the monthly check-in program — 95% team adoption and consistently high-quality review notes.'),

  -- 10 Karan Singh — declining, low average (trend action plan trigger)
  ('10000000-0000-4000-8000-000000000010', 2, 4, 3, 4, 'Consistent performer with strong client relationships; renewal conversations are well handled.'),
  ('10000000-0000-4000-8000-000000000010', 1, 3, 3, 3, 'Pipeline coverage dropped below the 3x benchmark, so we started a structured coaching plan.'),
  ('10000000-0000-4000-8000-000000000010', 0, 3, 2, 3, 'Forecasting accuracy remains weak and he missed two forecast calls without notice. Deal progression stalled in the late stage.'),

  -- 11 Meera Krishnan
  ('10000000-0000-4000-8000-000000000011', 2, 4, 5, 4, 'Clean month-end close and the audit preparation was well organised.'),
  ('10000000-0000-4000-8000-000000000011', 1, 4, 4, 5, 'Automated three manual reconciliation sheets, saving the team roughly six hours every week.'),
  ('10000000-0000-4000-8000-000000000011', 0, 5, 5, 4, 'Flawless quarterly close and provided clear, timely analysis for the leadership cost review.'),

  -- 12 Aditya Rao
  ('10000000-0000-4000-8000-000000000012', 2, 3, 4, 3, 'Good backlog hygiene; discovery depth is improving after customer-shadowing sessions.'),
  ('10000000-0000-4000-8000-000000000012', 1, 4, 4, 4, 'Shipped the usage-analytics dashboard, which quickly became the most-used internal product page.'),
  ('10000000-0000-4000-8000-000000000012', 0, 4, 4, 4, 'Strong discovery work on the HR assistant scope and clear, testable PRDs throughout the month.'),

  -- 13 Zara Khan
  ('10000000-0000-4000-8000-000000000013', 2, 4, 4, 5, 'Created a cohesive illustration system and iterated quickly on marketing pages.'),
  ('10000000-0000-4000-8000-000000000013', 1, 3, 4, 4, 'Some handoff details were missed, but she responded well to the new design-review checklist.'),
  ('10000000-0000-4000-8000-000000000013', 0, 4, 5, 5, 'Rebuilt the icon library and ran a well-received critique that raised overall craft standards.'),

  -- 14 Dev Patel — strong improvement after mentoring
  ('10000000-0000-4000-8000-000000000014', 2, 2, 3, 3, 'Code-quality issues slowed two stories; a paired-programming plan with a senior engineer was initiated.'),
  ('10000000-0000-4000-8000-000000000014', 1, 3, 3, 4, 'Noticeable improvement after mentoring — test coverage rose and review feedback was addressed quickly.'),
  ('10000000-0000-4000-8000-000000000014', 0, 4, 4, 4, 'Excellent progress — led the API rate-limiting feature with clean architecture and comprehensive tests.'),

  -- 15 Nisha Agarwal
  ('10000000-0000-4000-8000-000000000015', 2, 3, 3, 4, 'Kept the social calendar consistent but ran few content experiments.'),
  ('10000000-0000-4000-8000-000000000015', 1, 3, 4, 3, 'Strong webinar turnout, though post-event nurture emails went out several days late.'),
  ('10000000-0000-4000-8000-000000000015', 0, 4, 4, 4, 'Rebuilt the email nurture flow; open rates rose 15% and webinar follow-up is now automated.'),

  -- 16 Siddharth Bose — PENDING current month (2 prior reviews)
  ('10000000-0000-4000-8000-000000000016', 2, 4, 4, 4, 'Reliable backend delivery and calm incident handling during the payments outage.'),
  ('10000000-0000-4000-8000-000000000016', 1, 4, 5, 4, 'Great mentoring of two interns and led the database-index cleanup that cut p95 latency by 18%.'),

  -- 17 Tanvi Kulkarni — PENDING current month
  ('10000000-0000-4000-8000-000000000017', 2, 4, 5, 4, 'Strong follow-through on the engagement survey; action plans are now tracked monthly.'),
  ('10000000-0000-4000-8000-000000000017', 1, 5, 5, 5, 'The summer internship program was the best-rated in company history, with 90% conversion to offers.'),

  -- 18 Harsh Malhotra — PENDING current month; low recent average
  ('10000000-0000-4000-8000-000000000018', 2, 3, 3, 3, 'Mid-pack performance while ramping into the new territory; activity metrics look healthy.'),
  ('10000000-0000-4000-8000-000000000018', 1, 3, 2, 3, 'Ramp is slower than expected and CRM hygiene slipped. We increased check-ins to weekly.'),

  -- 19 Pooja Desai — PENDING current month
  ('10000000-0000-4000-8000-000000000019', 2, 4, 4, 5, 'Excellent FP&A support during the budget refresh; models were accurate and easy to follow.'),
  ('10000000-0000-4000-8000-000000000019', 1, 4, 5, 4, 'Coordinated the annual budget-planning cycle on an aggressive timeline with no missed deadlines.'),

  -- 20 Nikhil Chopra — PENDING current month
  ('10000000-0000-4000-8000-000000000020', 2, 3, 4, 3, 'Completed the warehouse process audit and closed three safety findings.'),
  ('10000000-0000-4000-8000-000000000020', 1, 4, 4, 4, 'Improved dispatch same-day SLA from 91% to 96% by resequencing the pick routes.')
) as v(eid, mo, o, a, t, comment)
on conflict (employee_id, review_month) do update set
  output_quality = excluded.output_quality,
  attendance     = excluded.attendance,
  teamwork       = excluded.teamwork,
  comment        = excluded.comment;

-- ----------------------------------------------------------------------------
-- 5. VERIFY (optional — run these selects to sanity-check the seed)
-- ----------------------------------------------------------------------------
-- select count(*) as employees from public.employees;                                   -- 20
-- select count(*) as reviews from public.reviews;                                       -- 55
-- select count(*) as reviewed_this_month
--   from public.reviews where review_month = date_trunc('month', current_date)::date;   -- 15
-- select e.name, e.department
--   from public.employees e
--   left join public.reviews r
--     on r.employee_id = e.id and r.review_month = date_trunc('month', current_date)::date
--   where r.id is null order by e.name;                                                 -- 5 pending
