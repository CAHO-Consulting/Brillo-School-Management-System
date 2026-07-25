import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ageLabel, fmtDate } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { useI18n } from "@/lib/i18n";
import type { Student, StudentProfile, Classroom } from "@workspace/api-client-react";
import type { ProfileTab } from "../types";
import { InfoTab } from "./InfoTab";
import { BillingTab } from "./BillingTab";
import { DocsTab } from "./DocsTab";
import { ActivityTab } from "./ActivityTab";

export function StudentDetail({ student, classrooms, onBack }: {
  student: Student;
  classrooms: Classroom[];
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [tab, setTab] = useState<ProfileTab>("info");

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["/api/students/detail", student.id],
    queryFn: async () => {
      const res = await fetch(`/api/students/${student.id}`);
      return res.json() as Promise<StudentProfile>;
    },
  });

  const TABS: { key: ProfileTab; label: string }[] = [
    { key: "info",     label: t("students.tab_info") },
    { key: "billing",  label: t("students.tab_billing") },
    { key: "docs",     label: t("students.tab_docs") },
    { key: "activity", label: t("students.tab_activity") },
  ];

  return (
    <div className="flex flex-col flex-1 overflow-hidden h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <span className="font-semibold text-sm text-foreground flex-1 text-center">{t("students.profile")}</span>
        <div className="w-10" />
      </div>

      <div className="px-4 md:px-6 pt-5 pb-4 shrink-0 border-b border-border bg-card">
        <div className="flex items-center gap-4">
          <Avatar firstName={student.firstName} lastName={student.lastName} size="lg" />
          <div>
            <div className="text-lg font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {student.firstName} {student.lastName}
            </div>
            <div className="text-sm text-muted-foreground">{student.classroomName}</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {ageLabel(student.dateOfBirth)} · {t("students.dob")} {fmtDate(student.dateOfBirth)}
              {student.enrollmentDate && (
                <> · {t("students.enrollment", { date: fmtDate(student.enrollmentDate) })}</>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex border-b border-border shrink-0 overflow-x-auto bg-background">
        {TABS.map((tb) => (
          <button
            key={tb.key}
            onClick={() => setTab(tb.key)}
            className={`shrink-0 px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
              tab === tb.key
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 md:px-6 py-5 max-w-3xl space-y-5">
          {tab === "info"     && <InfoTab profile={profile} student={student} isLoading={profileLoading} studentId={student.id} classrooms={classrooms} />}
          {tab === "billing"  && <BillingTab studentId={student.id} billingPlan={profile?.billingPlan ?? null} />}
          {tab === "docs"     && <DocsTab studentId={student.id} />}
          {tab === "activity" && <ActivityTab studentId={student.id} />}
        </div>
      </div>
    </div>
  );
}
