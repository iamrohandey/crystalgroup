import { useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  Search,
  Users,
  UserCheck,
  Hourglass,
  Gauge,
  ChevronRight,
  Bot,
  SearchX,
  RotateCcw,
  Building2,
} from "lucide-react";
import type { Employee, EmployeeStatus, Review } from "@/types";
import { getEmployeeStatuses, teamAverageForMonth } from "@/lib/analytics";
import { formatScore, monthLabel, tierFor, tierText } from "@/lib/format";
import { Avatar, EmptyState, StatusBadge } from "@/components/ui";
import { cn } from "@/utils/cn";

type Filter = "all" | "reviewed" | "pending";

interface ManagerTeamProps {
  employees: Employee[];
  reviews: Review[];
  onOpenEmployee: (id: string) => void;
  onOpenAssistant: () => void;
}

function StatCard({
  icon: Icon,
  label,
  value,
  iconWrap,
  onClick,
  active,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: ReactNode;
  iconWrap: string;
  onClick?: () => void;
  active?: boolean;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "cp-card group relative w-full overflow-hidden p-5 text-left transition-all duration-200",
        onClick ? "hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-900/10 active:scale-[0.99]" : "cursor-default",
        active && "ring-2 ring-amber-400/80",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-400">{label}</p>
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", iconWrap)}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="tnum mt-2 font-display text-[34px] font-extrabold leading-none tracking-tight text-slate-900">{value}</p>
      {children}
    </button>
  );
}

export function ManagerTeam({ employees, reviews, onOpenEmployee, onOpenAssistant }: ManagerTeamProps) {
  const currentMonth = useMemo(() => new Date().toISOString().slice(0, 7) + "-01", []);
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const [filter, setFilter] = useState<Filter>("all");

  const statuses = useMemo(() => getEmployeeStatuses(employees, reviews, currentMonth), [employees, reviews, currentMonth]);
  const teamAvg = useMemo(() => teamAverageForMonth(reviews, currentMonth), [reviews, currentMonth]);
  const departments = useMemo(() => Array.from(new Set(employees.map((e) => e.department))).sort(), [employees]);

  const reviewedCount = statuses.filter((s) => s.status === "reviewed").length;
  const pendingCount = statuses.length - reviewedCount;

  const filtered = useMemo(
    () =>
      statuses.filter((s) => {
        if (filter !== "all" && s.status !== filter) return false;
        if (department !== "all" && s.employee.department !== department) return false;
        const q = query.trim().toLowerCase();
        if (q) {
          return (
            s.employee.name.toLowerCase().includes(q) ||
            s.employee.email.toLowerCase().includes(q) ||
            s.employee.department.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [statuses, filter, department, query],
  );

  const resetFilters = () => {
    setQuery("");
    setDepartment("all");
    setFilter("all");
  };

  const filterTabs: Array<{ id: Filter; label: string; count: number }> = [
    { id: "all", label: "All", count: statuses.length },
    { id: "reviewed", label: "Reviewed", count: reviewedCount },
    { id: "pending", label: "Pending", count: pendingCount },
  ];

  return (
    <div className="animate-fade-up">
      {/* Page heading */}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-indigo-600">
            Manager workspace · {monthLabel(currentMonth)}
          </p>
          <h1 className="font-display text-[28px] font-extrabold tracking-tight text-slate-900 sm:text-[34px]">
            Team Overview
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-500">
            Track monthly check-in completion, then open any employee to score the month, coach the comment and explore trends.
          </p>
        </div>
        <button type="button" onClick={onOpenAssistant} className="cp-btn-primary">
          <Bot className="h-4 w-4" /> Ask HR Assistant
        </button>
      </div>

      {/* Stat cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Users}
          label="Total employees"
          value={employees.length}
          iconWrap="bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100"
        >
          <p className="mt-2.5 flex items-center gap-1.5 text-[12px] font-semibold text-slate-500">
            <Building2 className="h-3.5 w-3.5 text-slate-400" />
            {departments.length} departments
          </p>
        </StatCard>

        <StatCard
          icon={UserCheck}
          label="Reviewed this month"
          value={reviewedCount}
          iconWrap="bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100"
        >
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-[width] duration-700"
              style={{ width: `${employees.length ? (reviewedCount / employees.length) * 100 : 0}%` }}
            />
          </div>
          <p className="tnum mt-1.5 text-[11px] font-bold text-emerald-600">
            {employees.length ? Math.round((reviewedCount / employees.length) * 100) : 0}% completion
          </p>
        </StatCard>

        <StatCard
          icon={Hourglass}
          label="Pending"
          value={pendingCount}
          iconWrap="bg-amber-50 text-amber-600 ring-1 ring-amber-100"
          active={filter === "pending"}
          onClick={() => setFilter((f) => (f === "pending" ? "all" : "pending"))}
        >
          <p className="mt-2.5 text-[12px] font-semibold text-amber-700/90">
            {filter === "pending" ? "Showing pending employees — click again to clear" : "Click to filter the pending list"}
          </p>
        </StatCard>

        <StatCard
          icon={Gauge}
          label="Team average score"
          value={teamAvg != null ? formatScore(teamAvg) : "—"}
          iconWrap="bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-md shadow-indigo-600/20"
        >
          <p className="mt-2.5 text-[12px] font-semibold text-slate-500">
            Across {reviewedCount} submitted review{reviewedCount === 1 ? "" : "s"} ·{" "}
            <span className={cn("font-extrabold", teamAvg != null ? tierText[tierFor(teamAvg)] : "text-slate-400")}>
              {teamAvg != null && teamAvg >= 4 ? "Healthy" : teamAvg != null && teamAvg >= 3 ? "On track" : "Needs focus"}
            </span>
          </p>
        </StatCard>
      </div>

      {/* Controls */}
      <div className="cp-card mb-5 flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email or department…"
            aria-label="Search employees"
            className="cp-input !pl-10"
          />
        </div>
        <div className="relative">
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            aria-label="Filter by department"
            className="cp-input w-full appearance-none pr-9 font-semibold text-slate-600 lg:w-52"
          >
            <option value="all">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <ChevronRight className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 rotate-90 text-slate-400" />
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Status filter">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-[13px] font-bold transition-all duration-150 sm:flex-none",
                filter === tab.id ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-800",
              )}
            >
              {tab.label}
              <span
                className={cn(
                  "tnum rounded-full px-1.5 py-px text-[10.5px] font-extrabold",
                  filter === tab.id ? "bg-indigo-100 text-indigo-700" : "bg-slate-200/80 text-slate-500",
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Desktop table */}
      <div className="cp-card hidden overflow-hidden md:block">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[10.5px] uppercase tracking-[0.14em] text-slate-400">
                  <th className="px-6 py-3.5 font-extrabold">Employee</th>
                  <th className="px-4 py-3.5 font-extrabold">Department</th>
                  <th className="px-4 py-3.5 font-extrabold">Status · scores</th>
                  <th className="px-4 py-3.5 font-extrabold">Month avg</th>
                  <th className="px-6 py-3.5 text-right font-extrabold">Review form</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s: EmployeeStatus) => (
                  <tr
                    key={s.employee.id}
                    onClick={() => onOpenEmployee(s.employee.id)}
                    className="group cursor-pointer transition-colors duration-150 hover:bg-indigo-50/50"
                  >
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={s.employee.name} size="md" />
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-bold text-slate-900 transition-colors group-hover:text-indigo-700">
                            {s.employee.name}
                          </p>
                          <p className="truncate text-[11.5px] font-medium text-slate-400">{s.employee.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] font-semibold text-slate-600">
                      {s.employee.department}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={s.status} />
                      {s.current && (
                        <div className="mt-1.5 flex gap-1">
                          {[s.current.output_quality, s.current.attendance, s.current.teamwork].map((v, i) => (
                            <span
                              key={i}
                              className={cn(
                                "tnum flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-extrabold text-white",
                                v <= 2 ? "bg-rose-400" : v === 3 ? "bg-amber-400" : "bg-emerald-500",
                              )}
                            >
                              {v}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {s.currentAvg != null ? (
                        <span className={cn("tnum text-[18px] font-extrabold", tierText[tierFor(s.currentAvg)])}>
                          {formatScore(s.currentAvg)}
                          <span className="ml-0.5 text-[11px] font-bold text-slate-300">/5</span>
                        </span>
                      ) : (
                        <span className="text-[12px] font-semibold italic text-slate-300">Awaiting review</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12.5px] font-bold text-indigo-600 transition-all duration-150 group-hover:bg-indigo-100/80">
                        Open
                        <ChevronRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={SearchX}
            title="No employees match these filters"
            message="Try a different search term or clear the department and status filters."
            action={
              <button type="button" onClick={resetFilters} className="cp-btn-ghost">
                <RotateCcw className="h-4 w-4" /> Clear all filters
              </button>
            }
          />
        )}
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {filtered.length > 0 ? (
          filtered.map((s) => (
            <button
              key={s.employee.id}
              type="button"
              onClick={() => onOpenEmployee(s.employee.id)}
              className="cp-card flex w-full items-center gap-3 p-4 text-left transition-all duration-150 active:scale-[0.99]"
            >
              <Avatar name={s.employee.name} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14.5px] font-extrabold text-slate-900">{s.employee.name}</p>
                <p className="truncate text-[11.5px] font-semibold text-slate-400">{s.employee.department}</p>
                <div className="mt-2">
                  <StatusBadge status={s.status} />
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                {s.currentAvg != null ? (
                  <span className={cn("tnum text-xl font-extrabold", tierText[tierFor(s.currentAvg)])}>
                    {formatScore(s.currentAvg)}
                  </span>
                ) : (
                  <Hourglass className="h-5 w-5 text-amber-400" />
                )}
                <ChevronRight className="h-5 w-5 text-slate-300" />
              </div>
            </button>
          ))
        ) : (
          <div className="cp-card">
            <EmptyState
              icon={SearchX}
              title="No matches"
              message="Clear the filters to see the whole team again."
              action={
                <button type="button" onClick={resetFilters} className="cp-btn-ghost">
                  <RotateCcw className="h-4 w-4" /> Clear filters
                </button>
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
