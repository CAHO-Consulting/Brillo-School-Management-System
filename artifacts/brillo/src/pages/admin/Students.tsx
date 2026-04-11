import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ageLabel, fmtDate } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { Search } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";

export default function AdminStudents() {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [classroomFilter, setClassroomFilter] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);

  const { data: students, isLoading } = useQuery({
    queryKey: ["/api/students", classroomFilter],
    queryFn: async () => {
      const url = classroomFilter ? `/api/students?classroomId=${classroomFilter}` : "/api/students";
      const res = await fetch(url);
      return res.json() as Promise<any[]>;
    },
  });

  const { data: classrooms } = useQuery({
    queryKey: ["/api/classrooms"],
    queryFn: async () => {
      const res = await fetch("/api/classrooms");
      return res.json() as Promise<any[]>;
    },
  });

  const filtered = (students ?? []).filter((s: any) =>
    `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  if (selectedStudent) {
    return <StudentDetail student={selectedStudent} onBack={() => setSelectedStudent(null)} />;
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

        {classrooms && classrooms.length > 0 && (
          <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
            <button
              onClick={() => setClassroomFilter("")}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${!classroomFilter ? "bg-primary text-primary-foreground border-primary" : "bg-muted border-border text-muted-foreground"}`}
            >
              {t("students.all")}
            </button>
            {classrooms.map((c: any) => (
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
            {filtered.map((s: any, i: number) => (
              <button
                key={s.id}
                onClick={() => setSelectedStudent(s)}
                className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs hover:bg-accent transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <Avatar firstName={s.firstName} lastName={s.lastName} colorIndex={i} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-foreground">{s.firstName} {s.lastName}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {s.classroomName} · {ageLabel(s.dateOfBirth)}
                    </div>
                  </div>
                  <div className={`w-2 h-2 rounded-full ${s.status === "active" ? "bg-secondary" : "bg-muted-foreground"}`} />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState type="students" message={t("students.no_students")} />
        )}
      </div>
    </div>
  );
}

function StudentDetail({ student, onBack }: { student: any; onBack: () => void }) {
  const { t } = useI18n();

  const { data: profile } = useQuery({
    queryKey: ["/api/students/profile", student.id],
    queryFn: async () => {
      const res = await fetch(`/api/students/${student.id}/profile`);
      return res.json() as Promise<any>;
    },
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <span className="font-semibold text-sm text-foreground flex-1 text-center">{t("students.profile")}</span>
        <div className="w-10" />
      </div>
      <div className="px-4 md:px-6 py-4 md:py-6 space-y-4 max-w-4xl">
        <div className="flex items-center gap-4">
          <Avatar firstName={student.firstName} lastName={student.lastName} size="lg" />
          <div>
            <div className="text-lg font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {student.firstName} {student.lastName}
            </div>
            <div className="text-sm text-muted-foreground">{student.classroomName}</div>
            <div className="text-xs text-muted-foreground">{ageLabel(student.dateOfBirth)} · {t("students.dob")} {fmtDate(student.dateOfBirth)}</div>
          </div>
        </div>

        {profile?.parents && profile.parents.length > 0 && (
          <section>
            <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">{t("students.parents_guardians")}</h3>
            <div className="space-y-2">
              {profile.parents.map((p: any, i: number) => (
                <div key={p.id} className="bg-card border border-card-border rounded-2xl p-3 flex items-center gap-3">
                  <Avatar firstName={p.firstName} lastName={p.lastName} size="sm" colorIndex={i + 2} />
                  <div>
                    <div className="text-sm font-medium text-foreground">{p.firstName} {p.lastName}</div>
                    <div className="text-xs text-muted-foreground">{p.email} · {p.phone}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {profile?.authorizedPickups && profile.authorizedPickups.length > 0 && (
          <section>
            <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">{t("students.authorized_pickups")}</h3>
            <div className="space-y-2">
              {profile.authorizedPickups.map((p: any, i: number) => (
                <div key={i} className="bg-card border border-card-border rounded-2xl p-3">
                  <div className="text-sm font-medium text-foreground">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{p.relationship} · {p.phone}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {student.allergies && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-2xl p-3">
            <div className="text-xs font-semibold text-destructive mb-1">{t("students.allergies")}</div>
            <div className="text-sm text-foreground">{student.allergies}</div>
          </div>
        )}

        {student.medicalNotes && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3">
            <div className="text-xs font-semibold text-amber-700 mb-1">{t("students.medical_notes")}</div>
            <div className="text-sm text-foreground">{student.medicalNotes}</div>
          </div>
        )}
      </div>
    </div>
  );
}
