import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ageLabel } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { Search, ChevronRight, Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { Student, Classroom } from "@workspace/api-client-react";
import { StudentDetail } from "./components/StudentDetail";
import { NewStudentSheet } from "./components/NewStudentSheet";

type EnrollmentFilter = "active" | "inactive";

export default function AdminStudents() {
  const { t } = useI18n();
  const [search, setSearch]               = useState("");
  const [classroomFilter, setClassroomFilter] = useState("");
  const [enrollmentFilter, setEnrollmentFilter] = useState<EnrollmentFilter>("active");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showNewForm, setShowNewForm]     = useState(false);

  const { data: students, isLoading } = useQuery({
    queryKey: ["/api/students", classroomFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ enrollmentStatus: "all" });
      if (classroomFilter) params.set("classroom_id", classroomFilter);
      return (await fetch(`/api/students?${params}`)).json() as Promise<Student[]>;
    },
  });

  const { data: classrooms } = useQuery({
    queryKey: ["/api/classrooms"],
    queryFn: async () => (await fetch("/api/classrooms")).json() as Promise<Classroom[]>,
  });

  const filtered = (students ?? [])
    .filter((s: Student) => enrollmentFilter === "active" ? s.status === "active" : s.status !== "active")
    .filter((s: Student) => `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase()));

  if (selectedStudent) {
    return <StudentDetail student={selectedStudent} classrooms={classrooms ?? []} onBack={() => setSelectedStudent(null)} />;
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-6xl">
        <div className="flex items-center gap-2 mb-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("students.search")}
              className="w-full bg-muted border border-border rounded-2xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>

        <div className="flex gap-2 mb-3">
          {(["active", "inactive"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setEnrollmentFilter(f)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${enrollmentFilter === f ? "bg-primary text-primary-foreground border-primary" : "bg-muted border-border text-muted-foreground"}`}
            >
              {t(`students.filter_${f}`)}
            </button>
          ))}
        </div>

        {classrooms && classrooms.length > 0 && (
          <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
            <button
              onClick={() => setClassroomFilter("")}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${!classroomFilter ? "bg-primary text-primary-foreground border-primary" : "bg-muted border-border text-muted-foreground"}`}
            >
              {t("students.all")}
            </button>
            {classrooms.map((c: Classroom) => (
              <button
                key={c.id}
                onClick={() => setClassroomFilter(String(c.id))}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${classroomFilter === String(c.id) ? "bg-primary text-primary-foreground border-primary" : "bg-muted border-border text-muted-foreground"}`}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-muted-foreground">
            {filtered.length === 1
              ? t("students.count_one")
              : t("students.count_many", { count: filtered.length })}
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {filtered.map((s: Student, i: number) => (
              <button
                key={s.id}
                onClick={() => setSelectedStudent(s)}
                className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs hover:bg-accent transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <Avatar firstName={s.firstName} lastName={s.lastName} colorIndex={i} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-semibold text-foreground">{s.firstName} {s.lastName}</div>
                      {s.status !== "active" && <StatusBadge status={s.status} />}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {s.classroomName} · {ageLabel(s.dateOfBirth)}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState type="students" message={t("students.no_students")} />
        )}
      </div>

      <button
        onClick={() => setShowNewForm(true)}
        aria-label={t("students.add_student")}
        className="fixed bottom-6 right-6 z-20 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-xl hover:bg-primary/90 active:scale-95 transition-all flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      {showNewForm && (
        <NewStudentSheet
          classrooms={classrooms ?? []}
          onClose={() => setShowNewForm(false)}
        />
      )}
    </div>
  );
}
