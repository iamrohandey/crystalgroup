import type { Employee, Review } from "@/types";
import { ManagerTeam } from "@/components/manager/ManagerTeam";
import { EmployeeDetail } from "@/components/manager/EmployeeDetail";
import { HRAssistant } from "@/components/HRAssistant";

export type ManagerRoute =
  | { name: "team" }
  | { name: "assistant" }
  | { name: "employee"; id: string };

interface ManagerDashboardProps {
  employees: Employee[];
  reviews: Review[];
  route: ManagerRoute;
  onNavigate: (route: ManagerRoute) => void;
  onDataChanged: () => Promise<void> | void;
}

export function ManagerDashboard({ employees, reviews, route, onNavigate, onDataChanged }: ManagerDashboardProps) {
  if (route.name === "assistant") {
    return <HRAssistant employees={employees} reviews={reviews} managerName="Dana Whitfield" />;
  }

  if (route.name === "employee") {
    const employee = employees.find((e) => e.id === route.id);
    if (employee) {
      return (
        <EmployeeDetail
          employee={employee}
          reviews={reviews}
          onBack={() => onNavigate({ name: "team" })}
          onSaved={onDataChanged}
        />
      );
    }
    // Stale id (e.g. after data reset) — fall back to the team list.
    return (
      <ManagerTeam
        employees={employees}
        reviews={reviews}
        onOpenEmployee={(id) => onNavigate({ name: "employee", id })}
        onOpenAssistant={() => onNavigate({ name: "assistant" })}
      />
    );
  }

  return (
    <ManagerTeam
      employees={employees}
      reviews={reviews}
      onOpenEmployee={(id) => onNavigate({ name: "employee", id })}
      onOpenAssistant={() => onNavigate({ name: "assistant" })}
    />
  );
}
