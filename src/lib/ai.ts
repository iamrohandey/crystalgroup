/* ---------------------------------------------------------------------------
 * AI SERVICE — Groq (llama-3.3-70b-versatile, OpenAI-compatible endpoint)
 *
 * Three features, each with a strict JSON / text contract:
 *   1. checkFeedback()  -> Feedback Coach for the manager review form
 *   2. summarizeTrend() -> Trend summary + action plan for an employee
 *   3. askHRAssistant() -> manager chat answered from pre-computed HRContext
 *
 * If GROQ_API_KEY is still the placeholder, a deterministic on-device DEMO
 * engine returns the same shapes so the prototype is fully testable.
 * Every network/parse failure is thrown as AIServiceError with a friendly
 * message; components own the try/catch + retry UI.
 * ------------------------------------------------------------------------- */

import { GROQ_API_KEY, GROQ_ENDPOINT, GROQ_MODEL, isGroqConfigured } from "@/config";
import type { CoachResult, HRAnswer, Review, TrendResult } from "@/types";
import { answerFromContext, type HRContext } from "@/lib/analytics";
import { clamp, monthLabel, reviewAverage } from "@/lib/format";

export class AIServiceError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "AIServiceError";
  }
}

/* ---- low-level Groq call ------------------------------------------------ */

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

async function groqChat(
  messages: ChatMessage[],
  opts: { json?: boolean; temperature?: number } = {},
): Promise<string> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 45_000);
  let res: Response;
  try {
    res = await fetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages,
        temperature: opts.temperature ?? 0.3,
        max_tokens: 300,
        ...(opts.json ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: controller.signal,
    });
  } catch (err) {
    window.clearTimeout(timeout);
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new AIServiceError("The AI request timed out after 45 seconds. Please try again.");
    }
    throw new AIServiceError(
      "Could not reach the Groq API. Check your internet connection and try again.",
    );
  }
  window.clearTimeout(timeout);

  if (!res.ok) {
    let detail = "";
    try {
      const body = (await res.json()) as { error?: { message?: string }; message?: string };
      detail = body?.error?.message ?? body?.message ?? "";
    } catch {
      /* non-JSON error body */
    }
    if (res.status === 401) {
      throw new AIServiceError("Groq rejected the API key (401). Double-check GROQ_API_KEY in src/config.ts.", 401);
    }
    if (res.status === 429) {
      throw new AIServiceError("Groq rate limit reached (429). Wait a few seconds and try again.", 429);
    }
    throw new AIServiceError(
      `Groq request failed (HTTP ${res.status})${detail ? `: ${detail}` : ""}`,
      res.status,
    );
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content.trim().length === 0) {
    throw new AIServiceError("The AI returned an empty response. Please try again.");
  }
  return content;
}

/** Safely parse a JSON object from an LLM response — strips ```json fences and prose. */
export function extractJsonObject<T>(raw: string): T {
  let text = raw.trim();
  const fence = text.match(/```(?:json|JSON)?\s*([\s\S]*?)```/);
  if (fence?.[1]) text = fence[1].trim();

  try {
    return JSON.parse(text) as T;
  } catch {
    /* fall through to brace extraction */
  }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end > start) {
    let slice = text.slice(start, end + 1);
    try {
      return JSON.parse(slice) as T;
    } catch {
      /* try repairing trailing commas */
    }
    slice = slice.replace(/,\s*([}\]])/g, "$1");
    try {
      return JSON.parse(slice) as T;
    } catch {
      /* give up */
    }
  }
  throw new AIServiceError("The AI returned an unreadable response. Please try again.");
}

/* ===========================================================================
 * 1) FEEDBACK COACH
 * ========================================================================= */

export interface CoachInput {
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  employeeName?: string;
  monthLabel?: string;
}

const COACH_SYSTEM = `You are "Crystal Coach", a meticulous, supportive HR feedback editor inside the Crystal People monthly check-in tool.
The manager provides three integer scores (output_quality, attendance, teamwork; each 1-5) and the written review comment.

Your tasks:
1. Decide whether the SCORES and the COMMENT tell the same story. They are inconsistent when, for example, all scores are 4-5 but the comment is clearly negative (missed deadlines, poor communication, absences), OR scores are 1-2 but the comment is glowing ("superstar", "best ever", "perfect attendance").
2. List concrete issues as short strings: score/comment contradictions, vague filler ("good job", "well done" without evidence), unsupported superlatives, missing impact, or tone problems. If the feedback is sound, return an empty array.
3. Rate specificity_score as an integer 1-5: 1 = vague praise/criticism with no evidence; 3 = some detail; 5 = specific behaviours with dates/metrics and impact.
4. Write improved_comment: 2-4 sentences that are specific, behavioural, balanced and constructive. Keep genuine praise. Do NOT invent facts that are not implied. When the input contradicts itself, write a neutral, evidence-based rewrite and phrase concerns carefully.

Return ONLY one strict JSON object, no markdown fences and no extra prose, exactly:
{"consistent": boolean, "issues": string[], "specificity_score": number, "improved_comment": string}`;

function normalizeCoach(parsed: Partial<CoachResult>): CoachResult {
  const issues = Array.isArray(parsed.issues)
    ? parsed.issues.map((i) => String(i).trim()).filter(Boolean)
    : [];
  const specificity = clamp(Math.round(Number(parsed.specificity_score) || 3), 1, 5);
  const improved = typeof parsed.improved_comment === "string" ? parsed.improved_comment.trim() : "";
  if (!improved) {
    throw new AIServiceError("The AI's response was missing the improved comment. Please try again.");
  }
  return {
    consistent: Boolean(parsed.consistent),
    issues,
    specificity_score: specificity,
    improved_comment: improved,
  };
}

export async function checkFeedback(input: CoachInput): Promise<CoachResult> {
  if (!isGroqConfigured) {
    await demoDelay();
    return demoCheckFeedback(input);
  }
  const raw = await groqChat(
    [
      { role: "system", content: COACH_SYSTEM },
      {
        role: "user",
        content: JSON.stringify({
          employee_name: input.employeeName ?? "Employee",
          review_month: input.monthLabel ?? "Current month",
          scores: {
            output_quality: input.output_quality,
            attendance: input.attendance,
            teamwork: input.teamwork,
          },
          comment: input.comment,
        }),
      },
    ],
    { json: true, temperature: 0.2 },
  );
  return { ...normalizeCoach(extractJsonObject<Partial<CoachResult>>(raw)), demo: false };
}

/* ===========================================================================
 * 2) TREND SUMMARY + ACTION PLAN
 * ========================================================================= */

export interface TrendInput {
  employeeName: string;
  /** Up to 3 reviews, NEWEST FIRST. */
  reviews: Review[];
}

const TREND_SYSTEM = `You are "Crystal Trends", a supportive people-analytics coach inside the Crystal People monthly check-in tool.
You receive the last 1-3 monthly reviews for one employee, newest first. Each review has three scores (output_quality, attendance, teamwork, 1-5) and a manager comment.

Return ONLY one strict JSON object, no markdown fences and no extra prose:
{"summary": string, "actions": string[]}

Rules for "summary":
- 3-4 plain-English sentences describing the trajectory of the three dimensions, the overall average movement, and themes from the manager comments.
- Be specific: cite numbers and month names. Keep the tone warm, fair and supportive. Do not say you are an AI.

Rules for "actions":
- 2-3 concrete next steps as short strings.
- If the LATEST overall average is at or below 3, the actions MUST be practical improvement steps (e.g. weekly 1:1 check-ins, paired mentoring, clearly scoped weekly deliverables, an attendance/availability plan, collecting peer feedback).
- If performance is strong, give 2-3 growth suggestions (stretch project, mentoring, next-level goal).`;

function normalizeTrend(parsed: Partial<TrendResult>): TrendResult {
  const summary = typeof parsed.summary === "string" ? parsed.summary.trim() : "";
  const actions = Array.isArray(parsed.actions)
    ? parsed.actions.map((a) => String(a).trim()).filter(Boolean).slice(0, 4)
    : [];
  if (!summary) throw new AIServiceError("The AI's response was missing the trend summary. Please try again.");
  return { summary, actions: actions.length ? actions : ["Keep the monthly check-in rhythm and revisit the trend next month."] };
}

export async function summarizeTrend(input: TrendInput): Promise<TrendResult> {
  if (input.reviews.length === 0) {
    return {
      summary:
        "There are no reviews for this employee yet. Once the first monthly check-in is saved, Crystal will summarise the trend and suggest next steps here.",
      actions: [],
      demo: !isGroqConfigured,
    };
  }
  if (!isGroqConfigured) {
    await demoDelay();
    return demoTrendSummary(input);
  }
  const payload = {
    employee_name: input.employeeName,
    reviews_newest_first: input.reviews.slice(0, 3).map((r) => ({
      month: r.review_month,
      month_label: monthLabel(r.review_month),
      output_quality: r.output_quality,
      attendance: r.attendance,
      teamwork: r.teamwork,
      average: Number(reviewAverage(r).toFixed(2)),
      comment: r.comment,
    })),
  };
  const raw = await groqChat(
    [
      { role: "system", content: TREND_SYSTEM },
      { role: "user", content: JSON.stringify(payload) },
    ],
    { json: true, temperature: 0.35 },
  );
  return { ...normalizeTrend(extractJsonObject<Partial<TrendResult>>(raw)), demo: false };
}

/* ===========================================================================
 * 3) HR ASSISTANT (facts pre-computed in JS -> context JSON -> grounded AI)
 * ========================================================================= */

const HR_SYSTEM = `You are "Crystal", the HR analytics assistant inside Crystal People (Lite), an internal monthly check-in tool for a 20-person team.
You are given COMPUTED TEAM DATA as JSON_CONTEXT — every fact in it was calculated by the application from its database.

Answer the manager's question using ONLY facts present in JSON_CONTEXT.
Rules:
- Never invent employee names, departments, scores, months or numbers that are not in JSON_CONTEXT.
- If the answer cannot be derived from JSON_CONTEXT, your reply MUST contain the exact phrase "I don't have that data." You may add one friendly sentence about what you can answer.
- Be concise, warm and specific. Use "•" bullets for lists and format averages to 1 decimal place.
- Do not output JSON or code blocks in your answer.`;

export async function askHRAssistant(question: string, context: HRContext): Promise<HRAnswer> {
  if (!isGroqConfigured) {
    await demoDelay(500, 900);
    return { content: answerFromContext(question, context), demo: true };
  }
  try {
    const raw = await groqChat(
      [
        { role: "system", content: HR_SYSTEM },
        {
          role: "user",
          content: `JSON_CONTEXT:\n${JSON.stringify(context, null, 2)}\n\nMANAGER QUESTION: ${question}`,
        },
      ],
      { json: false, temperature: 0.2 },
    );
    return { content: raw.trim(), demo: false };
  } catch (err) {
    if (err instanceof AIServiceError && err.status === 429) {
      return { content: answerFromContext(question, context), demo: true };
    }
    throw err;
  }
}

/* ===========================================================================
 * BUILT-IN DEMO AI ENGINE (no GROQ_API_KEY configured)
 * Deterministic heuristics that honour the same contracts + JSON shapes.
 * ========================================================================= */

function demoDelay(min = 620, max = 1250): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, min + Math.random() * (max - min)));
}

function countMatches(text: string, words: string[]): number {
  return words.reduce((n, w) => n + (text.includes(w) ? 1 : 0), 0);
}

function snippetAround(original: string, loweredNeedle: string, radius = 46): string {
  const idx = original.toLowerCase().indexOf(loweredNeedle);
  if (idx === -1) return original.slice(0, 90);
  const start = Math.max(0, idx - radius);
  const end = Math.min(original.length, idx + loweredNeedle.length + radius);
  return `${start > 0 ? "…" : ""}${original.slice(start, end).trim()}${end < original.length ? "…" : ""}`;
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

const DIMENSION_PRAISE: Record<string, string> = {
  "Output Quality": "consistently delivering high-quality, reliable work",
  Attendance: "being present, punctual and dependable for the team",
  Teamwork: "supporting colleagues and communicating openly",
};

const DIMENSION_DEVELOP: Record<string, string> = {
  "Output Quality": "two prioritised weekly deliverables with clear quality criteria and a definition of done",
  Attendance: "a clear availability plan covering core hours, absence notice and on-time check-ins",
  Teamwork: "one visible collaboration goal, such as same-day review responses and proactive progress updates",
};

export function demoCheckFeedback(input: CoachInput): CoachResult {
  const scores = [input.output_quality, input.attendance, input.teamwork];
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const original = input.comment.trim();
  const text = original.toLowerCase();

  const strongPositive = ["exceptional", "outstanding", "superstar", "absolute star", "best", "amazing", "excellent", "perfect", "fantastic", "incredible", "flawless", "carried the whole"];
  const mildPositive = ["good", "great", "strong", "solid", "reliable", "consistent", "improved", "improvement", "well", "healthy"];
  const negative = ["struggl", "missed", "poor", "disappoint", "absent", "absence", "late", "weak", "terrible", "worst", "inconsistent", "stalled", "slow", "unplanned", "without notice"];

  const strongPosHits = countMatches(text, strongPositive);
  const mildPosHits = countMatches(text, mildPositive);
  const negHit = negative.find((w) => text.includes(w));
  const negHits = countMatches(text, negative);

  const issues: string[] = [];
  let consistent = true;

  const isVeryHigh = avg >= 4.33;
  const isLow = avg <= 2.67;
  const looksGlowing = strongPosHits > 0 || mildPosHits >= 2;

  if (isVeryHigh && negHits > 0) {
    consistent = false;
    issues.push(
      `Scores are very high (overall ${avg.toFixed(1)}/5) but the comment contains clearly negative language ("${
        negHit ? snippetAround(original, negHit) : "concerns"
      }"). Scores and narrative contradict each other — either correct the scores or rewrite the comment so strengths and concerns are both represented.`,
    );
  } else if (isLow && looksGlowing && negHits === 0) {
    consistent = false;
    issues.push(
      `Scores are low (overall ${avg.toFixed(1)}/5) yet the comment is strongly positive with no development notes. This mismatch will confuse the employee and distort trend charts — align the comment with the rating, or fix the scores if they were entered by mistake.`,
    );
  }

  const wordCount = original.split(/\s+/).filter(Boolean).length;
  const isVagueExact = /^(good job|nice work|good work|well done|great job|ok|okay|fine|as usual|n\/a|good)[!. ]*$/i.test(original);
  const hasMetric = /\d/.test(original);

  if (isVagueExact || wordCount < 6) {
    issues.push(
      `The comment is too vague ("${truncate(original, 40)}"). Add one specific example, the impact it created, and one next step so the employee knows exactly what to repeat or improve.`,
    );
  } else if (wordCount < 16 && !hasMetric) {
    issues.push(
      "The comment is short on evidence. Name a project, behaviour, date or measurable result to make the feedback specific and fair.",
    );
  }

  if (consistent && issues.length === 0 && !hasMetric) {
    issues.push("Scores and tone look broadly aligned. To raise specificity, add a concrete example or a measurable result from the month.");
  }

  let specificity = 2;
  if (wordCount >= 18) specificity += 1;
  if (wordCount >= 40) specificity += 1;
  if (hasMetric) specificity += 1;
  if (isVagueExact || wordCount < 6) specificity = 1;
  specificity = clamp(specificity, 1, 5);

  const dims = [
    { label: "Output Quality", value: input.output_quality },
    { label: "Attendance", value: input.attendance },
    { label: "Teamwork", value: input.teamwork },
  ];
  const strongest = [...dims].sort((a, b) => b.value - a.value)[0]!;
  const weakest = [...dims].sort((a, b) => a.value - b.value)[0]!;
  const firstName = input.employeeName ? input.employeeName.split(" ")[0]! : "the employee";
  const period = input.monthLabel ? `for ${input.monthLabel}` : "this month";

  let improved = `${firstName} holds an overall average of ${avg.toFixed(1)}/5 across the three dimensions ${period}. `;
  improved += `${strongest.label} (${strongest.value}/5) is a clear strength — ${DIMENSION_PRAISE[strongest.label]}. `;
  if (weakest.value <= 3 && weakest.label !== strongest.label) {
    improved += `The main development area is ${weakest.label} (${weakest.value}/5): agree on ${DIMENSION_DEVELOP[weakest.label]}, and review progress at the next check-in. `;
  }
  if (!consistent) {
    improved += `The draft note mixes conflicting signals ("${truncate(original, 96)}"). Before sending, attach the specific facts behind each score so the review is fair, defensible and genuinely useful.`;
  } else if (original) {
    improved += `The manager's note captures the core message ("${truncate(original, 120)}"); strengthen it with one concrete example and a clear next-step commitment.`;
  } else {
    improved += "Add one specific example from the month and a shared commitment for the next review.";
  }

  return { consistent, issues, specificity_score: specificity, improved_comment: improved, demo: true };
}

export function demoTrendSummary(input: TrendInput): TrendResult {
  const chrono = [...input.reviews].reverse(); // oldest -> newest
  const first = chrono[0]!;
  const last = chrono[chrono.length - 1]!;
  const a0 = reviewAverage(first);
  const aN = reviewAverage(last);
  const delta = aN - a0;
  const firstName = input.employeeName.split(" ")[0]!;
  const latestAvg = reviewAverage(last);
  const latestMonth = monthLabel(last.review_month);

  const dims = [
    { label: "Output Quality", value: last.output_quality, first: first.output_quality },
    { label: "Attendance", value: last.attendance, first: first.attendance },
    { label: "Teamwork", value: last.teamwork, first: first.teamwork },
  ];
  const strongest = [...dims].sort((a, b) => b.value - a.value)[0]!;
  const weakest = [...dims].sort((a, b) => a.value - b.value)[0]!;
  const dimensionSentence =
    strongest.value === weakest.value
      ? `In the latest review (${latestMonth}), all three dimensions are level at ${strongest.value}/5 — a consistent, well-rounded picture.`
      : `In the latest review (${latestMonth}), ${strongest.label} leads at ${strongest.value}/5, while ${weakest.label} is the softest dimension at ${weakest.value}/5.`;

  const movement =
    delta > 0.25
      ? `climbed from ${a0.toFixed(1)} to ${aN.toFixed(1)}/5 — a clear upward trend`
      : delta < -0.25
        ? `eased from ${a0.toFixed(1)} to ${aN.toFixed(1)}/5, which deserves attention`
        : `held broadly steady around ${aN.toFixed(1)}/5`;

  const summary =
    `Across the last ${chrono.length} review${chrono.length > 1 ? "s" : ""}, ${firstName}'s overall average ${movement}. ` +
    `${dimensionSentence} ` +
    `The manager's most recent note emphasises: “${truncate(last.comment, 150)}”. ` +
    (latestAvg <= 3
      ? `Because the latest average sits at ${latestAvg.toFixed(1)}/5, a focused, supportive improvement plan with frequent check-ins is recommended.`
      : `With the latest average at ${latestAvg.toFixed(1)}/5, the focus can shift to stretch opportunities and sustaining the momentum.`);

  let actions: string[];
  if (latestAvg <= 3) {
    actions = [
      `Run a weekly 20-minute 1:1 for the next month focused on ${weakest.label.toLowerCase()}: review concrete examples and remove blockers.`,
      `Agree on ${DIMENSION_DEVELOP[weakest.label]}, written down and tracked between check-ins.`,
      "Record one piece of evidence per week of the expected behaviour, then re-score together at the next monthly review.",
    ];
  } else {
    actions = [
      `Assign a stretch project or ownership area that leverages their strength in ${strongest.label.toLowerCase()}.`,
      "Ask them to mentor a newer teammate or run one knowledge-sharing session for the team.",
      "Set one next-level goal for the quarter (scope, quality or impact) and agree how success will be measured.",
    ];
  }
  return { summary, actions, demo: true };
}
