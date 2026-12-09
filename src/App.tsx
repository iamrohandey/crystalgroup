import { useCallback, useEffect, useState } from "react";
import { Users, Bot, LayoutDashboard, LineChart, History } from "lucide-react";
import type { AuthUser, Employee, Review } from "@/types";
import { ToastProvider, useToast } from "@/components/Toast";
import { Login } from "@/components/Login";
import { Shell, type NavItem } from "@/components/Shell";
import { ManagerDashboard, type ManagerRoute } from "@/components/manager/ManagerDashboard";
import { EmployeeDashboard } from "@/components/EmployeeDashboard";
import { DataLoading, ErrorState } from "@/components/ui";
import { enableLocalDemoMode, fetchEmployees, fetchReviews } from "@/lib/store";

/* Persisted login (hardcoded prototype auth — see src/data/users.ts). */
const AUTH_STORAGE_KEY = "crystal_people_auth_v1";

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function AppRoot() {
  const toast = useToast();
  const [user, setUser] = useState<AuthUser | null>(readStoredUser);
  const [employees, setEmployees] = useState<Employee[] | null>(null);
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [managerRoute, setManagerRoute] = useState<ManagerRoute>({ name: "team" });
  const [employeeNav, setEmployeeNav] = useState("overview");

  const loadData = useCallback(
    async (silent = false) => {
      setError(null);
      try {
        const [emps, revs] = await Promise.all([fetchEmployees(), fetchReviews()]);
        setEmployees(emps);
        setReviews(revs);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unexpected error while loading data.";
        setError(message);
        if (silent) toast.error("Could not refresh data", message);
      }
    },
    [toast],
  );

  useEffect(() => {
    if (user) void loadData();
  }, [user, loadData]);

  const handleLogin = (next: AuthUser) => {
    setUser(next);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* localStorage unavailable (private mode) — session state still works */
    }
    setManagerRoute({ name: "team" });
    setEmployeeNav("overview");
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setUser(null);
    setEmployees(null);
    setReviews(null);
    setError(null);
    setManagerRoute({ name: "team" });
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  const navItems: NavItem[] =
    user.role === "manager"
      ? [
          { id: "team", label: "Team Overview", icon: Users },
          { id: "assistant", label: "HR Assistant", icon: Bot },
        ]
      : [
          { id: "overview", label: "My Overview", icon: LayoutDashboard, href: "#cp-overview" },
          { id: "scores", label: "Scores & Trend", icon: LineChart, href: "#cp-trend" },
          { id: "history", label: "Review History", icon: History, href: "#cp-history" },
        ];

  const activeNav =
    user.role === "manager"
      ? managerRoute.name === "employee"
        ? "team"
        : managerRoute.name
      : employeeNav;

  const handleNav = (id: string) => {
    if (user.role === "manager") {
      if (id === "team") setManagerRoute({ name: "team" });
      if (id === "assistant") setManagerRoute({ name: "assistant" });
      return;
    }
    setEmployeeNav(id);
    const target = id === "scores" ? "cp-trend" : id === "history" ? "cp-history" : "cp-overview";
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const dataReady = employees !== null && reviews !== null;

  return (
    <Shell user={user} navItems={navItems} activeId={activeNav} onNav={handleNav} onLogout={handleLogout}>
      {!dataReady ? (
        error ? (
          <ErrorState
            title="We couldn’t load the team data"
            message={`${error}. For a fresh Supabase project, double-check that you ran supabase-schema.sql and that the anon key is correct — or continue with the built-in local demo database.`}
            onRetry={() => void loadData()}
            extraAction={
              <button type="button" className="cp-btn-ghost" onClick={enableLocalDemoMode}>
                Switch to built-in local demo data
              </button>
            }
          />
        ) : (
          <DataLoading />
        )
      ) : user.role === "manager" ? (
        <ManagerDashboard
          employees={employees}
          reviews={reviews}
          route={managerRoute}
          onNavigate={setManagerRoute}
          onDataChanged={() => loadData(true)}
        />
      ) : (
        <EmployeeDashboard user={user} employees={employees} reviews={reviews} />
      )}
    </Shell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppRoot />
    </ToastProvider>
  );
}
