/* ---------------------------------------------------------------------------
 * HARDCODED LOGIN DIRECTORY (prototype auth — no Supabase Auth required)
 *   Manager:  manager@crystal.com / manager123
 *   Employees: <firstname>@crystal.com / pass123   (e.g. priya@crystal.com)
 * The logged-in user is persisted to localStorage by App.tsx.
 * ------------------------------------------------------------------------- */

import type { AuthUser } from "@/types";
import { SEED_EMPLOYEES } from "@/data/seed";

export interface HardcodedUser extends AuthUser {
  password: string;
}

export const MANAGER_EMAIL = "manager@crystal.com";
export const MANAGER_PASSWORD = "manager123";
export const EMPLOYEE_PASSWORD = "pass123";

export const HARDCODED_USERS: HardcodedUser[] = [
  {
    id: "u-manager",
    name: "Dana Whitfield",
    email: MANAGER_EMAIL,
    password: MANAGER_PASSWORD,
    role: "manager",
    department: "People & Culture",
  },
  ...SEED_EMPLOYEES.map<HardcodedUser>((e) => ({
    id: `u-${e.id}`,
    name: e.name,
    email: e.email,
    password: EMPLOYEE_PASSWORD,
    role: "employee",
    employeeId: e.id,
    department: e.department,
  })),
];

export function findUser(email: string, password: string): HardcodedUser | undefined {
  const normalized = email.trim().toLowerCase();
  return HARDCODED_USERS.find(
    (u) => u.email.toLowerCase() === normalized && u.password === password,
  );
}
