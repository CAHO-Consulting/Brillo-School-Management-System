export const PARENT_ID = 1;

export interface PlanSummary {
  studentId: number;
  studentName: string;
  plan: { id: number; name: string; rateCents: number; cycle: string } | null;
  nextDueDate: string | null;
  nextDueCents: number | null;
  nextDueStatus: string | null;
}
