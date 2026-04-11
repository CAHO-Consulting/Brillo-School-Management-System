import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ageLabel, fmtDate } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { Search, Users } from "lucide-react";

export default function AdminStudents() {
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
      <div className="px-4 py-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search students..."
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
              All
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
          <span className="text-xs text-muted-foreground">{filtered.length} student{filtered.length !== 1 ? "s" : ""}</span>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-2">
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
          <div className="text-center py-12 text-muted-foreground text-sm">
            <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No students found
          </div>
        )}
      </div>
    </div>
  );
}

function StudentDetail({ student, onBack }: { student: any; onBack: () => void }) {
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
        <button onClick={onBack} className="text-primary text-sm font-medium">Back</button>
        <span className="font-semibold text-sm text-foreground flex-1 text-center">Student Profile</span>
        <div className="w-10" />
      </div>
      <div className="px-4 py-4 space-y-4">
        <div className="flex items-center gap-4">
          <Avatar firstName={student.firstName} lastName={student.lastName} size="lg" />
          <div>
            <div className="text-lg font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {student.firstName} {student.lastName}
            </div>
            <div className="text-sm text-muted-foreground">{student.classroomName}</div>
            <div className="text-xs text-muted-foreground">{ageLabel(student.dateOfBirth)} · DOB {fmtDate(student.dateOfBirth)}</div>
          </div>
        </div>

        {profile?.parents && profile.parents.length > 0 && (
          <section>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Parents / Guardians</h3>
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
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Authorized Pickups</h3>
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
            <div className="text-xs font-semibold text-destructive mb-1">Allergies</div>
            <div className="text-sm text-foreground">{student.allergies}</div>
          </div>
        )}

        {student.medicalNotes && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3">
            <div className="text-xs font-semibold text-amber-700 mb-1">Medical Notes</div>
            <div className="text-sm text-foreground">{student.medicalNotes}</div>
          </div>
        )}
      </div>
    </div>
  );
}
