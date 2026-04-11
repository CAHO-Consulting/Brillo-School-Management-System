import { createContext, useContext, useState, type ReactNode } from "react";

export type Role = "parent" | "teacher" | "elevated_teacher" | "admin" | "super_admin";

interface RoleInfo {
  label: string;
  personaName: string;
  personaTitle: string;
}

export const ROLES: Record<Role, RoleInfo> = {
  parent: { label: "Parent", personaName: "Isabella Martinez", personaTitle: "Luna's Parent" },
  teacher: { label: "Teacher", personaName: "Elena Voss", personaTitle: "Infant I Teacher" },
  elevated_teacher: { label: "Lead Teacher", personaName: "Priya Sharma", personaTitle: "Toddler Lead" },
  admin: { label: "Administrator", personaName: "Diana Walsh", personaTitle: "School Administrator" },
  super_admin: { label: "Super Admin", personaName: "Sam Torres", personaTitle: "Super Administrator" },
};

interface RoleContextType {
  role: Role;
  setRole: (r: Role) => void;
  info: RoleInfo;
}

const RoleContext = createContext<RoleContextType | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("parent");
  return (
    <RoleContext.Provider value={{ role, setRole, info: ROLES[role] }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used within RoleProvider");
  return ctx;
}
