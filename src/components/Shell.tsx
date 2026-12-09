import { useState, type ComponentType, type ReactNode } from "react";
import { Menu, X, LogOut, RotateCcw, Database, Cpu, Sparkles } from "lucide-react";
import type { AuthUser } from "@/types";
import { Avatar, BrandLogo, CrystalMark } from "@/components/ui";
import { dataMode, resetLocalDemoData } from "@/lib/store";
import { isGroqConfigured, isSupabaseConfigured } from "@/config";
import { useToast } from "@/components/Toast";
import { cn } from "@/utils/cn";

export interface NavItem {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** When provided the item behaves as an in-page anchor. */
  href?: string;
}

interface ShellProps {
  user: AuthUser;
  navItems: NavItem[];
  activeId: string;
  onNav: (id: string) => void;
  onLogout: () => void;
  children: ReactNode;
}

function StatusFooter() {
  const toast = useToast();
  const isLocal = dataMode === "local";

  const handleReset = () => {
    if (window.confirm("Reset the local demo database back to the original 20 employees and seeded reviews?")) {
      resetLocalDemoData();
      toast.success("Demo data reset", "The original seed dataset was restored.");
      window.setTimeout(() => window.location.reload(), 700);
    }
  };

  return (
    <div className="space-y-2">
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
          System status
        </p>
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 text-slate-400" />
            <span className="flex-1 font-semibold text-slate-600">Database</span>
            {isLocal || !isSupabaseConfigured ? (
              <span className="cp-chip bg-indigo-50 px-2 py-0.5 text-[10.5px] text-indigo-700 ring-indigo-200/70">
                Local demo
              </span>
            ) : (
              <span className="cp-chip bg-emerald-50 px-2 py-0.5 text-[10.5px] text-emerald-700 ring-emerald-200/70">
                Supabase
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Cpu className="h-3.5 w-3.5 text-slate-400" />
            <span className="flex-1 font-semibold text-slate-600">AI engine</span>
            {isGroqConfigured ? (
              <span className="cp-chip bg-emerald-50 px-2 py-0.5 text-[10.5px] text-emerald-700 ring-emerald-200/70">
                Groq
              </span>
            ) : (
              <span className="cp-chip bg-violet-50 px-2 py-0.5 text-[10.5px] text-violet-700 ring-violet-200/70">
                Demo engine
              </span>
            )}
          </div>
        </div>
        {isLocal && (
          <button
            type="button"
            onClick={handleReset}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-500 transition-all hover:border-indigo-200 hover:text-indigo-600 active:scale-[0.98]"
          >
            <RotateCcw className="h-3 w-3" /> Reset demo data
          </button>
        )}
      </div>
    </div>
  );
}

function UserCard({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
      <Avatar name={user.name} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-bold text-slate-900">{user.name}</p>
        <p className="truncate text-[11.5px] font-medium text-slate-500">
          {user.role === "manager" ? "People Manager" : user.department ?? "Employee"}
        </p>
      </div>
      <button
        type="button"
        onClick={onLogout}
        title="Log out"
        aria-label="Log out"
        className="rounded-xl border border-slate-200 p-2 text-slate-400 transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-95"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

function NavList({
  items,
  activeId,
  onNav,
  onItemClick,
}: {
  items: NavItem[];
  activeId: string;
  onNav: (id: string) => void;
  onItemClick?: () => void;
}) {
  return (
    <nav className="space-y-1.5" aria-label="Primary">
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeId === item.id;
        const className = cn(
          "group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150",
          active
            ? "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-600/25"
            : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.99]",
        );
        const content = (
          <>
            <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-white" : "text-slate-400 transition-colors group-hover:text-indigo-500")} />
            <span className="flex-1 text-left">{item.label}</span>
            {active && <span className="h-1.5 w-1.5 rounded-full bg-white/90" />}
          </>
        );
        if (item.href) {
          return (
            <a
              key={item.id}
              href={item.href}
              className={className}
              onClick={() => {
                onNav(item.id);
                onItemClick?.();
              }}
            >
              {content}
            </a>
          );
        }
        return (
          <button
            key={item.id}
            type="button"
            className={className}
            aria-current={active ? "page" : undefined}
            onClick={() => {
              onNav(item.id);
              onItemClick?.();
            }}
          >
            {content}
          </button>
        );
      })}
    </nav>
  );
}

export function Shell({ user, navItems, activeId, onNav, onLogout, children }: ShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen">
      {/* Ambient background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="cp-grid-pattern absolute inset-x-0 top-0 h-[460px]" />
        <div className="absolute -top-32 left-[18%] h-96 w-96 rounded-full bg-indigo-300/25 blur-3xl" />
        <div className="absolute -top-24 right-[-7rem] h-80 w-80 rounded-full bg-cyan-200/35 blur-3xl" />
        <div className="absolute bottom-[-9rem] left-[-7rem] h-[26rem] w-[26rem] rounded-full bg-violet-200/25 blur-3xl" />
      </div>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[288px] flex-col border-r border-slate-200/70 bg-white/75 backdrop-blur-xl lg:flex">
        <div className="px-6 pb-5 pt-7">
          <BrandLogo />
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-400">
            Workspace
          </p>
          <NavList items={navItems} activeId={activeId} onNav={onNav} />
          {user.role === "manager" && (
            <div className="mt-5 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-600 to-violet-600 p-4 text-white shadow-lg shadow-indigo-600/20">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-200" />
                <p className="text-[13px] font-extrabold">AI tip of the day</p>
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-indigo-100">
                Open any employee and try “Check my feedback” — the coach flags score/comment contradictions before you save.
              </p>
            </div>
          )}
        </div>
        <div className="space-y-3 px-4 pb-5">
          <StatusFooter />
          <UserCard user={user} onLogout={onLogout} />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-slate-200/70 bg-white/85 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition active:scale-95"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <CrystalMark className="h-8 w-8" />
          <span className="font-display text-[17px] font-extrabold tracking-tight">
            Crystal<span className="text-indigo-600"> People</span>
          </span>
        </div>
        <Avatar name={user.name} size="sm" />
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <div className="cp-drawer-in absolute inset-y-0 left-0 flex w-[292px] max-w-[86vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-3 px-5 pb-4 pt-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <CrystalMark className="h-9 w-9 shrink-0" />
                <span className="truncate font-display text-[18px] font-extrabold tracking-tight text-slate-900">
                  Crystal<span className="text-indigo-600"> People</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-4">
              <p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-400">
                Workspace
              </p>
              <NavList
                items={navItems}
                activeId={activeId}
                onNav={onNav}
                onItemClick={() => setMobileOpen(false)}
              />
            </div>
            <div className="space-y-3 px-4 pb-6">
              <StatusFooter />
              <UserCard user={user} onLogout={onLogout} />
            </div>
          </div>
        </div>
      )}

      {/* Page content */}
      <main className="lg:pl-[288px]">
        <div className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">{children}</div>
      </main>
    </div>
  );
}
