import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Star,
  Users as UsersIcon,
  ClipboardCheck,
  Send,
  CheckCircle2,
  Building2,
  Mail,
  Clock3,
  History,
} from "lucide-react";
import type { Employee, Review, ReviewInput } from "@/types";
import { reviewsForEmployee } from "@/lib/analytics";
import { monthFirst, monthLabel, reviewAverage } from "@/lib/format";
import { upsertReview } from "@/lib/store";
import { useToast } from "@/components/Toast";
import { Avatar, ScoreBadge, Spinner, StatusBadge } from "@/components/ui";
import { ScoreSelector } from "@/components/ScoreSelector";
import { CoachPanel } from "@/components/CoachPanel";
import { TrendPanel } from "@/components/TrendPanel";
import { ScoreTrendChart } from "@/components/ScoreTrendChart";
import { ReviewTimeline } from "@/components/ReviewTimeline";
import { cn } from "@/utils/cn";

interface EmployeeDetailProps {
  employee: Employee;
  reviews: Review[];
  onBack: () => void;
  onSaved: () => Promise<void> | void;
}

interface FormErrors {
  month?: string;
  scores?: string;
  comment?: string;
}

export function EmployeeDetail({ employee, reviews, onBack, onSaved }: EmployeeDetailProps) {
  const toast = useToast();
  const mine = useMemo(() => reviewsForEmployee(reviews, employee.id), [reviews, employee.id]);

  const currentMonthIso = monthFirst(0);
  const [month, setMonth] = useState(currentMonthIso.slice(0, 7)); // <input type="month">
  const [output, setOutput] = useState(0);
  const [attendance, setAttendance] = useState(0);
  const [teamwork, setTeamwork] = useState(0);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const monthIso = `${month}-01`;
  const existingForMonth = mine.find((r) => r.review_month === monthIso);
  const latest = mine[0];
  const currentReview = mine.find((r) => r.review_month === currentMonthIso);

  // Load the selected month's review into the form (upsert editing flow).
  useEffect(() => {
    const r = mine.find((x) => x.review_month === `${month}-01`);
    if (r) {
      setOutput(r.output_quality);
      setAttendance(r.attendance);
      setTeamwork(r.teamwork);
      setComment(r.comment);
    } else {
      setOutput(0);
      setAttendance(0);
      setTeamwork(0);
      setComment("");
    }
    setErrors({});
  }, [month, mine]);

  const resetToCurrentMonth = () => {
    setMonth(currentMonthIso.slice(0, 7));
    const r = mine.find((x) => x.review_month === currentMonthIso);
    if (r) {
      setOutput(r.output_quality);
      setAttendance(r.attendance);
      setTeamwork(r.teamwork);
      setComment(r.comment);
    } else {
      setOutput(0);
      setAttendance(0);
      setTeamwork(0);
      setComment("");
    }
    setErrors({});
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: FormErrors = {};
    if (!month) nextErrors.month = "Choose the review month.";
    if (!output || !attendance || !teamwork) nextErrors.scores = "All three scores are required.";
    if (comment.trim().length < 5) nextErrors.comment = "Add a comment of at least 5 characters so the feedback is actionable.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Please complete the review", "All three scores and a meaningful comment are required.");
      return;
    }

    const payload: ReviewInput = {
      employee_id: employee.id,
      review_month: monthIso,
      output_quality: output,
      attendance,
      teamwork,
      comment: comment.trim(),
    };

    setSaving(true);
    try {
      await upsertReview(payload);
      toast.success(
        existingForMonth ? "Review updated" : "Review saved",
        `${employee.name} · ${monthLabel(monthIso)} — unique on employee + month (upsert).`,
      );
      await onSaved();
    } catch (err) {
      toast.error("Could not save the review", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-bold text-slate-500 transition-all hover:bg-white hover:text-indigo-600 hover:shadow-sm active:scale-[0.98]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to team list
      </button>

      {/* Employee hero */}
      <div className="cp-card relative mb-6 overflow-hidden p-5 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-indigo-200/40 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 right-32 h-56 w-56 rounded-full bg-cyan-200/40 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-4">
          <Avatar name={employee.name} size="xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-[26px] font-extrabold tracking-tight text-slate-900 sm:text-3xl">{employee.name}</h1>
              {latest && <ScoreBadge score={reviewAverage(latest)} />}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" /> {employee.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-slate-400" /> {employee.department}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5 text-slate-400" /> {mine.length} review{mine.length === 1 ? "" : "s"} on record
              </span>
            </div>
          </div>
          <StatusBadge status={currentReview ? "reviewed" : "pending"} />
        </div>
      </div>

      {/* Form + AI Coach */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <form onSubmit={handleSubmit} noValidate className="cp-card p-5 sm:p-7 xl:col-span-3">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900">Monthly review form</h2>
              <p className="text-[12.5px] text-slate-500">One record per employee per month — submitting again updates it.</p>
            </div>
          </div>

          <div className="mb-6">
            <label htmlFor="review-month" className="cp-label">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-indigo-500" /> Review month <span className="text-rose-500">*</span>
              </span>
            </label>
            <input
              id="review-month"
              type="month"
              value={month}
              min="2020-01"
              max={currentMonthIso.slice(0, 7)}
              onChange={(e) => setMonth(e.target.value)}
              className={cn("cp-input max-w-[240px] font-semibold", errors.month && "!border-rose-400 !ring-rose-500/10")}
            />
            {errors.month && <p className="mt-1.5 text-xs font-semibold text-rose-600">{errors.month}</p>}
            {existingForMonth && (
              <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[11.5px] font-bold text-indigo-700 ring-1 ring-indigo-100">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Existing {monthLabel(monthIso)} review loaded — “Submit review” will update it (upsert).
              </p>
            )}
          </div>

          <div className="space-y-5">
            <ScoreSelector
              label="Output Quality"
              icon={<Star className="h-4 w-4" />}
              value={output}
              onChange={setOutput}
              error={errors.scores ? "All three 1–5 scores are required." : undefined}
            />
            <ScoreSelector label="Attendance" icon={<CalendarDays className="h-4 w-4" />} value={attendance} onChange={setAttendance} />
            <ScoreSelector label="Teamwork" icon={<UsersIcon className="h-4 w-4" />} value={teamwork} onChange={setTeamwork} />
          </div>
          {errors.scores && <p className="mt-2 text-xs font-semibold text-rose-600">{errors.scores}</p>}

          <div className="mt-6">
            <label htmlFor="review-comment" className="cp-label">
              Manager comment <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="review-comment"
              rows={5}
              maxLength={1200}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did they do well this month? Name one specific example, the impact it had, and one clear next step…"
              className={cn("cp-input resize-y leading-relaxed", errors.comment && "!border-rose-400 !ring-rose-500/10")}
            />
            <div className="mt-1.5 flex items-center justify-between gap-3">
              {errors.comment ? (
                <p className="text-xs font-semibold text-rose-600">{errors.comment}</p>
              ) : (
                <span className="text-[11.5px] font-medium text-slate-400">Specific, behavioural and balanced works best.</span>
              )}
              <span className="tnum shrink-0 text-[11px] font-semibold text-slate-400">{comment.length}/1200</span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
            <button type="submit" disabled={saving} className="cp-btn-primary min-w-[172px]">
              {saving ? (
                <>
                  <Spinner /> Saving…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" /> {existingForMonth ? "Update review" : "Submit review"}
                </>
              )}
            </button>
            <button type="button" onClick={resetToCurrentMonth} disabled={saving} className="cp-btn-ghost">
              Reset to current month
            </button>
            <p className="w-full text-[11.5px] font-medium text-slate-400 sm:ml-auto sm:w-auto">
              Validated · upsert on (employee_id, review_month) · success toast
            </p>
          </div>
        </form>

        <div className="xl:col-span-2">
          <div className="xl:sticky xl:top-6">
            <CoachPanel
              employeeName={employee.name}
              periodLabel={monthLabel(monthIso)}
              scores={{ output_quality: output, attendance, teamwork }}
              comment={comment}
              onUseImproved={setComment}
            />
          </div>
        </div>
      </div>

      {/* Trend chart + timeline (left) and AI trend summary (right, sticky) */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="space-y-8 xl:col-span-3">
          <div className="cp-card p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900">Score trend</h2>
              <p className="text-[12.5px] text-slate-500">
                Every recorded month for {employee.name.split(" ")[0]}, across the three dimensions.
              </p>
            </div>
            <ScoreTrendChart reviews={mine} />
          </div>

          <div>
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
                <History className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900">Review history</h2>
                <p className="text-[12.5px] text-slate-500">
                  Newest first · the arrow compares each review’s average with the previous month.
                </p>
              </div>
            </div>
            <ReviewTimeline reviews={mine} />
          </div>
        </div>

        <div className="xl:col-span-2">
          <div className="xl:sticky xl:top-6">
            <TrendPanel employee={employee} reviews={reviews} />
          </div>
        </div>
      </div>
    </div>
  );
}
