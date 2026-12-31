import { useState } from "react";
import type { StudentProfile, Student, Classroom } from "@workspace/api-client-react";
import { useI18n } from "@/lib/i18n";
import { StatusBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/fmt";
import { Pencil, UserMinus } from "lucide-react";
import { ParentsSection } from "./ParentsSection";
import { AuthorizedPickupsSection } from "./AuthorizedPickupsSection";
import { AddParentSheet } from "./AddParentSheet";
import { AddPickupSheet } from "./AddPickupSheet";
import { EditStudentSheet } from "./EditStudentSheet";
import { WithdrawStudentDialog } from "./WithdrawStudentDialog";

export function InfoTab({ profile, student, studentId, classrooms, isLoading }: {
  profile: StudentProfile | undefined;
  student: Student;
  studentId: number;
  classrooms: Classroom[];
  isLoading: boolean;
}) {
  const { t } = useI18n();
  const [showAddParent, setShowAddParent] = useState(false);
  const [showAddPickup, setShowAddPickup] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
        ))}
      </div>
    );
  }

  const status = profile?.status ?? student.status;
  const withdrawalDate = profile?.withdrawalDate ?? student.withdrawalDate;

  return (
    <div className="space-y-5">
      <section className="bg-card border border-card-border rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <StatusBadge status={status} />
          {status === "withdrawn" && withdrawalDate && (
            <span className="text-xs text-muted-foreground">{t("students.withdrawn_on", { date: fmtDate(withdrawalDate) })}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowEdit(true)}
            className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <Pencil className="w-3.5 h-3.5" />{t("students.edit_student")}
          </button>
          {status === "active" && (
            <button
              onClick={() => setShowWithdraw(true)}
              className="flex items-center gap-1 text-xs font-medium text-destructive hover:underline"
            >
              <UserMinus className="w-3.5 h-3.5" />{t("students.withdraw_student")}
            </button>
          )}
        </div>
      </section>

      <ParentsSection
        studentId={studentId}
        parents={profile?.parents ?? []}
        onAdd={() => setShowAddParent(true)}
      />
      <AuthorizedPickupsSection
        studentId={student.id}
        pickups={profile?.authorizedPickups ?? []}
        onAdd={() => setShowAddPickup(true)}
      />
      {showAddParent && (
        <AddParentSheet studentId={studentId} onClose={() => setShowAddParent(false)} />
      )}
      {showAddPickup && (
        <AddPickupSheet studentId={studentId} onClose={() => setShowAddPickup(false)} />
      )}
      {showEdit && (
        <EditStudentSheet student={student} classrooms={classrooms} onClose={() => setShowEdit(false)} />
      )}
      {showWithdraw && (
        <WithdrawStudentDialog studentId={studentId} onClose={() => setShowWithdraw(false)} />
      )}
    </div>
  );
}
