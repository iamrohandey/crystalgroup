import { useState, type FormEvent } from "react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  ClipboardCheck,
  Sparkles,
  Bot,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";
import type { AuthUser } from "@/types";
import { HARDCODED_USERS, MANAGER_EMAIL, MANAGER_PASSWORD, EMPLOYEE_PASSWORD, findUser } from "@/data/users";
import { CrystalMark, Spinner } from "@/components/ui";
import loginVisual from "@/assets/login-crystal.jpg";
import { cn } from "@/utils/cn";

const EMPLOYEE_USERS = HARDCODED_USERS.filter((u) => u.role === "employee");

const VALUE_PROPS = [
  { icon: ClipboardCheck, title: "Structured check-ins", text: "Three clear 1–5 dimensions with one shared monthly record." },
  { icon: Sparkles, title: "AI Feedback Coach", text: "Catches score/comment contradictions and rewrites vague notes." },
  { icon: Bot, title: "HR Assistant", text: "Answers team questions from facts computed on your data." },
];

export function Login({ onLogin }: { onLogin: (user: AuthUser) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAllEmployees, setShowAllEmployees] = useState(false);

  const fill = (nextEmail: string, nextPassword: string) => {
    setEmail(nextEmail);
    setPassword(nextPassword);
    setError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim() || !password) {
      setError("Please enter both your work email and password.");
      return;
    }
    setError(null);
    setLoading(true);
    // Small delay so the sign-in state is visible (auth itself is hardcoded).
    window.setTimeout(() => {
      const found = findUser(email, password);
      if (!found) {
        setLoading(false);
        setError("These credentials do not match the demo directory. Pick a row in the demo box below.");
        return;
      }
      const { password: _omit, ...authUser } = found;
      void _omit;
      onLogin(authUser);
    }, 480);
  };

  return (
    <div className="min-h-screen bg-[#f4f6fc] lg:grid lg:grid-cols-[1.08fr_1fr]">
      {/* ---- Brand visual panel (desktop) ---- */}
      <div className="relative hidden min-h-screen overflow-hidden lg:block">
        <img src={loginVisual} alt="Faceted crystal refracting indigo and cyan light" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/85 via-indigo-900/55 to-indigo-950/90" />
        <div className="absolute inset-0 bg-gradient-to-tr from-indigo-700/45 via-transparent to-cyan-400/20" />

        <div className="relative z-10 flex h-full flex-col justify-between p-11 xl:p-14">
          <div className="flex items-center gap-3">
            <CrystalMark className="h-11 w-11 drop-shadow-lg" />
            <div className="leading-none text-white">
              <p className="font-display text-[22px] font-extrabold tracking-tight">Crystal People</p>
              <p className="mt-1 text-[10.5px] font-bold uppercase tracking-[0.22em] text-indigo-200">
                Monthly check-ins · Lite
              </p>
            </div>
          </div>

          <div className="max-w-xl">
            <div className="cp-chip mb-5 border border-white/20 bg-white/10 px-3 py-1.5 text-white backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              Internal performance check-in prototype
            </div>
            <h1 className="font-display text-[40px] font-extrabold leading-[1.08] tracking-tight text-white xl:text-[46px]">
              Every monthly review,
              <span className="block bg-gradient-to-r from-cyan-300 via-indigo-200 to-white bg-clip-text text-transparent">
                crystal clear.
              </span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-indigo-100">
              A calm home for your team’s monthly scores and manager notes — with AI that makes feedback fairer,
              trends visible and HR questions answerable in seconds.
            </p>

            <div className="mt-8 space-y-3.5">
              {VALUE_PROPS.map((p) => {
                const Icon = p.icon;
                return (
                  <div key={p.title} className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-cyan-200 backdrop-blur">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{p.title}</p>
                      <p className="text-[13px] leading-snug text-indigo-200">{p.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] font-semibold text-indigo-200">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_2px_rgba(52,211,153,0.7)]" />
              20-person demo team
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_10px_2px_rgba(103,232,249,0.7)]" />
              55 seeded reviews
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-violet-300 shadow-[0_0_10px_2px_rgba(196,181,253,0.7)]" />
              Supabase + Groq ready
            </span>
          </div>
        </div>
      </div>

      {/* ---- Login form panel ---- */}
      <div className="relative flex min-h-screen items-center justify-center px-4 py-10 sm:px-8">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden lg:hidden">
          <div className="absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-indigo-300/25 blur-3xl" />
        </div>

        <div className="relative w-full max-w-[452px]">
          <div className="mb-7 flex justify-center lg:hidden">
            <div className="flex items-center gap-2.5">
              <CrystalMark className="h-11 w-11" />
              <p className="font-display text-2xl font-extrabold tracking-tight">
                Crystal<span className="text-indigo-600"> People</span>
              </p>
            </div>
          </div>

          <div className="cp-card p-6 sm:p-8">
            <h2 className="font-display text-[26px] font-extrabold tracking-tight text-slate-900">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">Sign in with your demo workspace account to continue.</p>

            {error && (
              <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] font-semibold text-rose-700 animate-scale-in">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="cp-label">Work email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="username"
                    placeholder="you@crystal.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="cp-input !pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="cp-label">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="cp-input !pl-10 !pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="cp-btn-primary w-full !py-3 text-[15px]">
                {loading ? (
                  <>
                    <Spinner className="h-4.5 w-4.5" /> Signing in…
                  </>
                ) : (
                  <>
                    <LogIn className="h-4.5 w-4.5" /> Sign in to Crystal
                  </>
                )}
              </button>
            </form>

            {/* Demo credentials hint */}
            <div className="mt-6 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/90 via-white to-cyan-50/70 p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-indigo-600" />
                <p className="text-[13px] font-extrabold text-indigo-950">Demo credentials · hardcoded login</p>
              </div>

              <button
                type="button"
                onClick={() => fill(MANAGER_EMAIL, MANAGER_PASSWORD)}
                className="mt-3 flex w-full items-center gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-3 py-2.5 text-left shadow-sm shadow-indigo-600/25 transition-all hover:shadow-md hover:shadow-indigo-600/30 active:scale-[0.99]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px] font-extrabold text-white">
                  DW
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-extrabold text-white">Dana Whitfield · Manager</span>
                  <span className="block truncate font-mono text-[10.5px] text-indigo-100">
                    {MANAGER_EMAIL} / {MANAGER_PASSWORD}
                  </span>
                </span>
                <LogIn className="h-4 w-4 shrink-0 text-white/80" />
              </button>

              <button
                type="button"
                onClick={() => setShowAllEmployees((v) => !v)}
                aria-expanded={showAllEmployees}
                className="mt-2.5 flex w-full items-center justify-between rounded-lg px-1.5 py-1 text-[11.5px] font-bold text-indigo-700 transition hover:text-indigo-900"
              >
                <span>
                  20 employee accounts · password <span className="font-mono">{EMPLOYEE_PASSWORD}</span>
                </span>
                <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", showAllEmployees && "rotate-180")} />
              </button>

              <div
                className={cn(
                  "grid transition-all duration-300 ease-out",
                  showAllEmployees ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                )}
              >
                <div className="overflow-hidden">
                  <div className="max-h-40 space-y-0.5 overflow-y-auto pr-1">
                    {EMPLOYEE_USERS.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => fill(u.email, u.password)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-white active:scale-[0.99]"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[12px] font-bold text-slate-700">{u.name}</span>
                          <span className="block truncate font-mono text-[10px] text-slate-400">{u.email}</span>
                        </span>
                        <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-500 ring-1 ring-indigo-100">
                          {EMPLOYEE_PASSWORD}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {!showAllEmployees && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {["priya@crystal.com", "vikram@crystal.com", "karan@crystal.com", "zara@crystal.com"].map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => fill(em, EMPLOYEE_PASSWORD)}
                      className="rounded-full bg-white px-2.5 py-1 font-mono text-[10.5px] font-semibold text-indigo-600 ring-1 ring-indigo-100 transition hover:ring-indigo-300 active:scale-95"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <p className="mt-5 text-center text-[11.5px] font-medium leading-relaxed text-slate-400">
            Prototype build · Hardcoded demo auth · Persistence via Supabase (or built-in local demo mode) · AI by Groq Llama 3.3 70B
          </p>
        </div>
      </div>
    </div>
  );
}
