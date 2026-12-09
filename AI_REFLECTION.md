# Why I used AI this way — and what I’d improve

1. I treated the LLM as a grounded editor/narrator rather than a source of truth: every HR fact (pending list, averages, month-over-month deltas) is computed in JavaScript first, passed to Groq as a context-JSON block, and the HR prompt forbids answers outside it (with the exact “I don’t have that data” fallback).
2. The Feedback Coach returns one strict, validated JSON contract, its rewrite only fills the textarea, and the manager reviews and submits manually — AI assists judgement, it never replaces it.
3. Because prototype keys may be absent, I built a deterministic on-device engine that mirrors each AI contract and clearly labels demo output, so every feature (coach, trend actions, grounded HR chat) is fully testable end-to-end with honest loading/error/empty states.
4. With more time I’d replace hardcoded auth with real Supabase Auth and per-employee RLS policies, add an audit history for review edits, CSV/PDF export, and a calibration view across departments.
5. For the AI layer I’d add streaming chat responses, prompt/response eval tests against the seeded contradictory reviews, and tune the Coach to cite the exact score-vs-comment conflict and learn from manager edits.
