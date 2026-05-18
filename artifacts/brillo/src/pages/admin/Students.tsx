import { useState, useEffect, type ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ageLabel, fmtDate, fmtCurrency, fmtTimestamp, today } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { Search, ChevronRight, Plus, Trash2, FileText, UserCheck, X, UserPlus, Mail, Phone, Check, ArrowLeft, Pencil } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import type {
  Student,
  StudentProfile,
  Parent,
  AuthorizedPickup,
  BillingPlan,
  Invoice,
  InvoiceLineItem,
  FeePlan,
  Document,
  ActivityPost,
  Classroom,
  CreateStudentBody,
  AddParentBody,
} from "@workspace/api-client-react";

// Fields present in DB/API response but not yet in the OpenAPI spec
type StudentListItem = Student & { allergies?: string | null; medicalNotes?: string | null };
type AuthorizedPickupExtended = AuthorizedPickup & { idFileName?: string | null };

/* ─────────────────────────────── List view ──────────────────────── */

export default function AdminStudents() {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [classroomFilter, setClassroomFilter] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<StudentListItem | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);

  const { data: students, isLoading } = useQuery({
    queryKey: ["/api/students", classroomFilter],
    queryFn: async () => {
      const url = classroomFilter ? `/api/students?classroomId=${classroomFilter}` : "/api/students";
      const res = await fetch(url);
      return res.json() as Promise<StudentListItem[]>;
    },
  });

  const { data: classrooms } = useQuery({
    queryKey: ["/api/classrooms"],
    queryFn: async () => {
      const res = await fetch("/api/classrooms");
      return res.json() as Promise<Classroom[]>;
    },
  });

  const filtered = (students ?? []).filter((s: StudentListItem) =>
    `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  if (selectedStudent) {
    return (
      <StudentDetail
        student={selectedStudent}
        onBack={() => setSelectedStudent(null)}
      />
    );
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
            {filtered.map((s: StudentListItem, i: number) => (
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
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState type="students" message={t("students.no_students")} />
        )}
      </div>

      {/* FAB */}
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

/* ─────────────────────────── New student bottom sheet ───────────── */

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1.5">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  );
}

function NewStudentSheet({ classrooms, onClose }: { classrooms: Classroom[]; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [classroomId, setClassroomId] = useState("");
  const [enrollmentDate, setEnrollmentDate] = useState(new Date().toISOString().split("T")[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: CreateStudentBody) => {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/students"] });
      toast({ title: t("students.toast_added") });
      onClose();
    },
    onError: () => {
      toast({ title: t("students.toast_add_failed"), variant: "destructive" });
    },
  });

  function validate() {
    const errs: Record<string, string> = {};
    if (!firstName.trim()) errs.firstName = t("students.err_first_name");
    if (!lastName.trim()) errs.lastName = t("students.err_last_name");
    if (!dob) errs.dob = t("students.err_dob");
    if (!classroomId) errs.classroomId = t("students.err_classroom");
    if (!enrollmentDate) errs.enrollmentDate = t("students.err_enrollment");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      dateOfBirth: dob,
      classroomId: parseInt(classroomId),
      enrollmentDate,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>
        <div className="flex items-center justify-between px-5 pb-4 pt-2 border-b border-border">
          <h2 className="text-base font-semibold text-foreground">{t("students.new_student")}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4 pb-8">
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("students.form_first_name")} error={errors.firstName}>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </Field>
            <Field label={t("students.form_last_name")} error={errors.lastName}>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </Field>
          </div>

          <Field label={t("students.form_dob")} error={errors.dob}>
            <input
              type="date"
              value={dob}
              max={new Date().toISOString().split("T")[0]}
              onChange={(e) => setDob(e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </Field>

          <Field label={t("students.form_classroom")} error={errors.classroomId}>
            <select
              value={classroomId}
              onChange={(e) => setClassroomId(e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="">—</option>
              {classrooms.map((c: Classroom) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>

          <Field label={t("students.form_enrollment")} error={errors.enrollmentDate}>
            <input
              type="date"
              value={enrollmentDate}
              onChange={(e) => setEnrollmentDate(e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </Field>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-accent transition-colors"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              {mutation.isPending ? t("students.form_submitting") : t("students.form_submit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─────────────────────────────── Detail (tabbed) ────────────────── */

type ProfileTab = "info" | "billing" | "docs" | "activity";

function StudentDetail({ student, onBack }: { student: StudentListItem; onBack: () => void }) {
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
      {/* Top nav */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <span className="font-semibold text-sm text-foreground flex-1 text-center">{t("students.profile")}</span>
        <div className="w-10" />
      </div>

      {/* Hero */}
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

      {/* Tab bar */}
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

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-4 md:px-6 py-5 max-w-3xl space-y-5">
          {tab === "info"     && <InfoTab profile={profile} student={student} isLoading={profileLoading} studentId={student.id} />}
          {tab === "billing"  && <BillingTab studentId={student.id} billingPlan={profile?.billingPlan ?? null} />}
          {tab === "docs"     && <DocsTab studentId={student.id} />}
          {tab === "activity" && <ActivityTab studentId={student.id} />}
        </div>
      </div>
    </div>
  );
}

/* ── Info tab ─────────────────────────────────────────────────────── */

function InfoTab({ profile, student, studentId, isLoading }: {
  profile: StudentProfile | undefined;
  student: StudentListItem;
  studentId: number;
  isLoading: boolean;
}) {
  const { t } = useI18n();
  const [showAddParent, setShowAddParent] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Alerts */}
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

      {/* Parents / Guardians */}
      <ParentsSection
        studentId={studentId}
        parents={profile?.parents ?? []}
        onAdd={() => setShowAddParent(true)}
      />

      {/* Authorized Pickups */}
      <AuthorizedPickupsSection
        studentId={student.id}
        studentName={`${student.firstName} ${student.lastName}`}
        pickups={profile?.authorizedPickups ?? []}
      />

      {showAddParent && (
        <AddParentSheet
          studentId={studentId}
          onClose={() => setShowAddParent(false)}
        />
      )}
    </div>
  );
}

/* ── Parents section (editable) ─────────────────────────────────── */

function ParentsSection({ studentId, parents, onAdd }: {
  studentId: number;
  parents: Parent[];
  onAdd: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [removingId, setRemovingId] = useState<number | null>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["/api/students/detail", studentId] });

  const removeParent = useMutation({
    mutationFn: async (parentId: number) => {
      setRemovingId(parentId);
      const res = await fetch(`/api/students/${studentId}/parents/${parentId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("failed");
    },
    onSuccess: () => {
      toast({ title: t("students.toast_parent_removed") });
      setRemovingId(null);
      invalidate();
    },
    onError: () => {
      toast({ title: t("students.toast_parent_remove_failed"), variant: "destructive" });
      setRemovingId(null);
    },
  });

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("students.parents_guardians")}</h3>
        <button
          onClick={onAdd}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" />
          {t("students.add_parent")}
        </button>
      </div>

      {parents.length === 0 ? (
        <div className="bg-muted rounded-2xl p-4 text-center text-sm text-muted-foreground">
          {t("students.no_parents")}
        </div>
      ) : (
        <div className="space-y-2">
          {parents.map((p: Parent, i: number) => (
            <div key={p.id} className="bg-card border border-card-border rounded-2xl p-3">
              <div className="flex items-start gap-3">
                <Avatar firstName={p.firstName} lastName={p.lastName} size="sm" colorIndex={i + 2} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-foreground">{p.firstName} {p.lastName}</div>
                      <div className="text-xs text-muted-foreground capitalize">{p.relationship}</div>
                    </div>
                    <button
                      onClick={() => {
                        if (window.confirm(t("students.parent_unlink_confirm"))) {
                          removeParent.mutate(p.id);
                        }
                      }}
                      disabled={removingId === p.id}
                      className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors disabled:opacity-40 shrink-0"
                      aria-label="Remove parent"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3 mt-1.5">
                    <a
                      href={`mailto:${p.email}`}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                    >
                      <Mail className="w-3 h-3" />
                      {p.email}
                    </a>
                    <a
                      href={`tel:${p.phone}`}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                    >
                      <Phone className="w-3 h-3" />
                      {p.phone}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ── Add parent bottom sheet ─────────────────────────────────────── */

function AddParentSheet({ studentId, onClose }: { studentId: number; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [relationship, setRelationship] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: AddParentBody) => {
      const res = await fetch(`/api/students/${studentId}/parents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/students/detail", studentId] });
      toast({ title: t("students.toast_parent_added") });
      onClose();
    },
    onError: () => {
      toast({ title: t("students.toast_parent_add_failed"), variant: "destructive" });
    },
  });

  function validate() {
    const errs: Record<string, string> = {};
    if (!firstName.trim()) errs.firstName = t("students.err_first_name");
    if (!lastName.trim()) errs.lastName = t("students.err_last_name");
    if (!email.trim()) errs.email = t("students.err_email");
    if (!phone.trim()) errs.phone = t("students.err_phone");
    if (!relationship.trim()) errs.relationship = t("students.err_relationship");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      relationship: relationship.trim(),
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>
        <div className="flex items-center justify-between px-5 pb-4 pt-2 border-b border-border">
          <h2 className="text-base font-semibold text-foreground">{t("students.new_parent")}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4 pb-8">
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("students.form_first_name")} error={errors.firstName}>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </Field>
            <Field label={t("students.form_last_name")} error={errors.lastName}>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </Field>
          </div>

          <Field label={t("students.form_relationship")} error={errors.relationship}>
            <input
              value={relationship}
              placeholder="e.g. Mother, Father, Guardian"
              onChange={(e) => setRelationship(e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </Field>

          <Field label={t("students.form_email")} error={errors.email}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </Field>

          <Field label={t("students.form_phone")} error={errors.phone}>
            <input
              type="tel"
              value={phone}
              placeholder="(512) 555-0100"
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </Field>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-accent transition-colors"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              {mutation.isPending ? t("students.form_submitting") : t("students.parent_submit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Authorized pickups (editable) ──────────────────────────────── */

function AuthorizedPickupsSection({
  studentId,
  studentName,
  pickups,
}: {
  studentId: number;
  studentName: string;
  pickups: AuthorizedPickupExtended[];
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", relationship: "", idFileName: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [removingId, setRemovingId] = useState<number | null>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["/api/students/detail", studentId] });

  const addPickup = useMutation({
    mutationFn: async () => {
      const errs: Record<string, string> = {};
      if (!form.name.trim()) errs.name = t("profile.pickup_err_name");
      if (!form.relationship.trim()) errs.relationship = t("profile.pickup_err_relationship");
      if (!form.idFileName.trim()) errs.idFileName = t("profile.pickup_err_id");
      if (Object.keys(errs).length) { setErrors(errs); throw new Error("validation"); }
      setErrors({});
      const res = await fetch(`/api/students/${studentId}/authorized-pickups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name.trim(), relationship: form.relationship.trim(), idFileName: form.idFileName.trim() }),
      });
      if (!res.ok) throw new Error("failed");
    },
    onSuccess: () => {
      toast({ title: t("profile.pickup_added") });
      setForm({ name: "", relationship: "", idFileName: "" });
      setShowForm(false);
      invalidate();
    },
    onError: (e: Error) => {
      if (e?.message !== "validation") toast({ title: t("profile.pickup_add_failed"), variant: "destructive" });
    },
  });

  const removePickup = useMutation({
    mutationFn: async (pickupId: number) => {
      setRemovingId(pickupId);
      const res = await fetch(`/api/authorized-pickups/${pickupId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("failed");
    },
    onSuccess: () => {
      toast({ title: t("profile.pickup_removed") });
      invalidate();
    },
    onError: () => toast({ title: t("profile.pickup_remove_failed"), variant: "destructive" }),
    onSettled: () => setRemovingId(null),
  });

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("students.authorized_pickups")}</h3>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <Plus className="w-3.5 h-3.5" />
          {t("students.add_pickup")}
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <div className="bg-muted border border-border rounded-2xl p-4 mb-3 space-y-3">
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">{t("profile.pickup_name_label")}</label>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder={t("profile.pickup_name_placeholder")}
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">{t("profile.pickup_relationship_label")}</label>
            <input
              value={form.relationship}
              onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value }))}
              placeholder={t("profile.pickup_relationship_placeholder")}
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {errors.relationship && <p className="text-xs text-destructive mt-1">{errors.relationship}</p>}
          </div>
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">{t("students.add_pickup_id_label")}</label>
            <input
              value={form.idFileName}
              onChange={(e) => setForm((f) => ({ ...f, idFileName: e.target.value }))}
              placeholder={t("students.add_pickup_id_placeholder")}
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {errors.idFileName && <p className="text-xs text-destructive mt-1">{errors.idFileName}</p>}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => addPickup.mutate()}
              disabled={addPickup.isPending}
              className="flex-1 bg-primary text-primary-foreground text-sm font-medium py-2 rounded-xl disabled:opacity-60"
            >
              {addPickup.isPending ? t("profile.pickup_submitting") : t("profile.pickup_submit")}
            </button>
            <button
              onClick={() => { setShowForm(false); setErrors({}); setForm({ name: "", relationship: "", idFileName: "" }); }}
              className="px-4 bg-muted border border-border text-sm rounded-xl text-muted-foreground"
            >
              {t("common.cancel")}
            </button>
          </div>
        </div>
      )}

      {/* Pickup list */}
      {pickups.length === 0 && !showForm ? (
        <div className="bg-card border border-card-border rounded-2xl p-4 text-center text-sm text-muted-foreground">
          {t("students.no_pickups")}
        </div>
      ) : (
        <div className="space-y-2">
          {pickups.map((p: AuthorizedPickupExtended) => (
            <div key={p.id} className="bg-card border border-card-border rounded-2xl p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-secondary/15 flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4 text-secondary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-foreground">{p.name}</div>
                <div className="text-xs text-muted-foreground">{p.relationship}{p.idFileName && ` · ${p.idFileName}`}</div>
              </div>
              <button
                onClick={() => removePickup.mutate(p.id)}
                disabled={removingId === p.id}
                aria-label={t("profile.pickup_remove_aria")}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-40"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ── Invoice shared constants ─────────────────────────────────────── */

const INV_CYCLES = ["weekly", "biweekly", "monthly", "every6months", "annually"] as const;
type InvCycle = typeof INV_CYCLES[number];

const INV_CYCLE_COLORS: Record<InvCycle, string> = {
  weekly:       "bg-blue-100 text-blue-700 border-blue-200",
  biweekly:     "bg-violet-100 text-violet-700 border-violet-200",
  monthly:      "bg-emerald-100 text-emerald-700 border-emerald-200",
  every6months: "bg-orange-100 text-orange-700 border-orange-200",
  annually:     "bg-amber-100 text-amber-700 border-amber-200",
};

const INV_FEE_TYPE_COLORS: Record<string, string> = {
  one_time:  "bg-amber-100 text-amber-700 border-amber-200",
  recurring: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

const INV_INPUT_CLS = "w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground";

interface InvCustomLine { id: number; description: string; amountCents: number; lineType: "fee" | "other"; }

/* ── Billing tab ──────────────────────────────────────────────────── */

function BillingTab({ studentId, billingPlan }: { studentId: number; billingPlan: BillingPlan | null }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [showGenerate, setShowGenerate] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("due");
  const [showChangePlan, setShowChangePlan] = useState(false);

  const { data: invoices, isLoading } = useQuery({
    queryKey: ["/api/students/invoices", studentId],
    queryFn: async () => {
      const res = await fetch(`/api/students/${studentId}/invoices`);
      return res.json() as Promise<Invoice[]>;
    },
  });

  const all = invoices ?? [];
  const dueCents     = all.filter((i) => i.status === "due").reduce((s: number, i: Invoice) => s + i.totalCents, 0);
  const overdueCents = all.filter((i) => i.status === "overdue").reduce((s: number, i: Invoice) => s + i.totalCents, 0);
  const filtered     = statusFilter === "" ? all : all.filter((i) => i.status === statusFilter);

  const markPaid = useMutation({
    mutationFn: async (invoiceId: number) => {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "paid" }),
      });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/students/invoices", studentId] });
      toast({ title: t("billing.toast_marked_paid") });
    },
    onError: () => toast({ title: t("billing.toast_update_failed"), variant: "destructive" }),
  });

  function refreshInvoices() {
    qc.invalidateQueries({ queryKey: ["/api/students/invoices", studentId] });
  }

  return (
    <div className="space-y-4">
      {/* Billing plan card */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("students.billing_plan")}</h3>
          <button
            onClick={() => setShowChangePlan(true)}
            className="flex items-center gap-1 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 transition-colors px-2.5 py-1.5 rounded-xl"
          >
            {billingPlan ? t("billing.change_plan") : t("billing.assign_plan")}
          </button>
        </div>
        {billingPlan ? (
          <div className="bg-card border border-card-border rounded-2xl p-4">
            <div className="font-semibold text-sm text-foreground">{billingPlan.name}</div>
            <div className="text-xs text-muted-foreground mt-1">
              {fmtCurrency(billingPlan.rateCents)}
              {billingPlan.cycle === "monthly" ? t("billing.plan_cycle_monthly")
                : billingPlan.cycle === "weekly" ? t("billing.plan_cycle_weekly")
                : t("billing.plan_cycle_annually")}
              <span className="mx-1.5">·</span>
              <span className="text-primary/70">{t("billing.plan_template_note")}</span>
            </div>
          </div>
        ) : (
          <div className="bg-card border border-card-border rounded-2xl p-4 text-sm text-muted-foreground">
            {t("billing.plan_none")}
          </div>
        )}
      </section>

      {/* Invoices */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("billing.invoices")}</h3>
          <button
            onClick={() => setShowGenerate(true)}
            className="flex items-center gap-1 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 transition-colors px-2.5 py-1.5 rounded-xl"
          >
            <Plus className="w-3.5 h-3.5" />
            {t("billing.new_invoice")}
          </button>
        </div>

        {/* Summary cards */}
        {!isLoading && (
          <div className="grid grid-cols-2 gap-2 mb-3">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3">
              <div className="text-xs font-medium text-amber-600 mb-1">{t("billing.due_label")}</div>
              <div className="text-lg font-bold text-amber-700">{fmtCurrency(dueCents)}</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-2xl p-3">
              <div className="text-xs font-medium text-red-500 mb-1">{t("billing.overdue_label")}</div>
              <div className="text-lg font-bold text-red-600">{fmtCurrency(overdueCents)}</div>
            </div>
          </div>
        )}

        {/* Status filter chips */}
        {!isLoading && (
          <div className="flex items-center gap-1.5 flex-wrap mb-3">
            {([
              { key: "", label: t("common.all") },
              { key: "due",      label: t("status.due") },
              { key: "overdue",  label: t("status.overdue") },
              { key: "paid",     label: t("status.paid") },
              { key: "void",     label: t("status.void") },
            ] as const).map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setStatusFilter(key)}
                className={[
                  "px-3 py-1 rounded-full text-xs font-semibold border transition-colors",
                  statusFilter === key
                    ? "bg-primary text-white border-primary"
                    : "bg-card text-muted-foreground border-card-border hover:bg-accent",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-2">
            {filtered.map((inv: Invoice) => (
              <div key={inv.id} className="bg-card border border-card-border rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{fmtCurrency(inv.totalCents)}</span>
                      <StatusBadge status={inv.status} />
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {t("billing.invoice_issued", { date: fmtDate(inv.issuedDate) })}
                      {inv.dueDate && <> · {t("billing.invoice_due_on", { date: fmtDate(inv.dueDate) })}</>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {inv.status === "due" && (
                      <button
                        onClick={() => setEditingInvoice(inv)}
                        className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-accent text-muted-foreground transition-colors"
                        title={t("billing.edit_invoice")}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {(inv.status === "due" || inv.status === "overdue") && (
                      <button
                        onClick={() => markPaid.mutate(inv.id)}
                        disabled={markPaid.isPending}
                        className="text-xs font-medium text-secondary hover:underline disabled:opacity-50"
                      >
                        {t("billing.mark_paid")}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-card border border-card-border rounded-2xl p-4 text-center text-sm text-muted-foreground">
            {t("students.no_invoices")}
          </div>
        )}
      </section>

      {/* Sheets */}
      {showGenerate && (
        <StudentGenInvoiceSheet
          studentId={studentId}
          onClose={() => setShowGenerate(false)}
          onCreated={() => { refreshInvoices(); setShowGenerate(false); }}
        />
      )}
      {editingInvoice && (
        <EditInvoiceSheet
          invoice={editingInvoice}
          onClose={() => setEditingInvoice(null)}
          onSaved={() => { refreshInvoices(); setEditingInvoice(null); }}
        />
      )}
      {showChangePlan && (
        <ChangePlanSheet
          studentId={studentId}
          onClose={() => setShowChangePlan(false)}
          onAssigned={() => {
            qc.invalidateQueries({ queryKey: ["/api/students/detail", studentId] });
            setShowChangePlan(false);
          }}
        />
      )}
    </div>
  );
}

/* ── Change / assign billing plan sheet ─────────────────────────── */

function ChangePlanSheet({ studentId, onClose, onAssigned }: {
  studentId: number; onClose: () => void; onAssigned: () => void;
}) {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: plans, isLoading } = useQuery({
    queryKey: ["/api/billing-plans"],
    queryFn: async () => (await fetch("/api/billing-plans")).json() as Promise<BillingPlan[]>,
  });

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  async function handleAssign() {
    if (!selectedId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/students/${studentId}/billing-plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billingPlanId: selectedId }),
      });
      if (!res.ok) throw new Error("Failed");
      toast({ title: t("billing.toast_plan_assigned") });
      onAssigned();
    } catch {
      toast({ title: t("billing.toast_plan_assign_failed"), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[80dvh] flex flex-col overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-border shrink-0">
          <div className="w-10 h-1 bg-border rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {t("billing.change_plan_title")}
            </h2>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors text-muted-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4">
          {isLoading ? (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => <div key={i} className="bg-card border border-card-border rounded-2xl h-16 animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {(plans ?? []).map((plan: BillingPlan) => {
                const cycle = plan.cycle as keyof typeof INV_CYCLE_COLORS;
                const colorCls = INV_CYCLE_COLORS[cycle] ?? "bg-muted text-muted-foreground border-border";
                const isSelected = selectedId === plan.id;
                return (
                  <button
                    key={plan.id}
                    onClick={() => setSelectedId(plan.id)}
                    className={[
                      "w-full text-left rounded-2xl p-4 border transition-colors",
                      isSelected
                        ? "bg-primary/10 border-primary"
                        : "bg-card border-card-border hover:bg-accent",
                    ].join(" ")}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-foreground">{plan.name}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {fmtCurrency(plan.rateCents)}
                          <span className="ml-1">{t(`billing.cycle.${cycle}`)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${colorCls}`}>
                          {t(`billing.cycle.${cycle}`)}
                        </span>
                        {isSelected && <Check className="w-4 h-4 text-primary" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <button
            onClick={handleAssign}
            disabled={!selectedId || saving}
            className="mt-4 w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {saving ? t("common.loading") : t("billing.assign_plan")}
          </button>
          <div className="pb-safe h-4" />
        </div>
      </div>
    </div>
  );
}

/* ── Documents tab ───────────────────────────────────────────────── */

function docStatus(expirationDate: string | null): "valid" | "expiring_soon" | "expired" {
  if (!expirationDate) return "valid";
  const exp = new Date(expirationDate + "T00:00:00");
  const daysUntil = Math.ceil((exp.getTime() - Date.now()) / 86_400_000);
  if (daysUntil < 0) return "expired";
  if (daysUntil <= 30) return "expiring_soon";
  return "valid";
}

function DocsTab({ studentId }: { studentId: number }) {
  const { t } = useI18n();

  const { data: docs, isLoading } = useQuery({
    queryKey: ["/api/students/documents", studentId],
    queryFn: async () => {
      const res = await fetch(`/api/students/${studentId}/documents`);
      return res.json() as Promise<Document[]>;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />
        ))}
      </div>
    );
  }

  if (!docs || docs.length === 0) {
    return (
      <div className="bg-card border border-card-border rounded-2xl p-6 text-center text-sm text-muted-foreground">
        {t("students.no_documents")}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {docs.map((doc: Document) => {
        const status = docStatus(doc.expirationDate ?? null);
        return (
          <div key={doc.id} className="bg-card border border-card-border rounded-2xl p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-foreground">{doc.documentType}</span>
                <StatusBadge status={status} />
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">{doc.fileName}</div>
              <div className="text-xs text-muted-foreground">
                {t("docs.uploaded")}: {fmtDate(doc.uploadDate)}
                {doc.expirationDate && <> · {t("docs.expires")}: {fmtDate(doc.expirationDate ?? null)}</>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── Activity tab ────────────────────────────────────────────────── */

function ActivityTab({ studentId }: { studentId: number }) {
  const { t } = useI18n();

  const { data: posts, isLoading } = useQuery({
    queryKey: ["/api/students/activity", studentId],
    queryFn: async () => {
      const res = await fetch(`/api/students/${studentId}/activity`);
      return res.json() as Promise<ActivityPost[]>;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-24" />
        ))}
      </div>
    );
  }

  if (!posts || posts.length === 0) {
    return (
      <div className="bg-card border border-card-border rounded-2xl p-6 text-center text-sm text-muted-foreground">
        {t("students.no_activity")}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {posts.map((post: ActivityPost, i: number) => (
        <div key={post.id} className="bg-card border border-card-border rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Avatar firstName={post.staffName?.split(" ")[0] ?? "?"} lastName={post.staffName?.split(" ")[1] ?? ""} size="sm" colorIndex={i + 5} />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-foreground">{post.staffName}</div>
              <div className="text-[11px] text-muted-foreground">{fmtTimestamp(post.createdAt)}</div>
            </div>
          </div>
          {post.photoUrl && (
            <img
              src={post.photoUrl}
              alt=""
              className="w-full max-h-48 object-cover rounded-xl"
              loading="lazy"
            />
          )}
          <p className="text-sm text-foreground leading-relaxed">{post.content}</p>
        </div>
      ))}
    </div>
  );
}

/* ── Invoice sheet helper ─────────────────────────────────────────── */

function InvSheetWrap({ title, subtitle, step, totalSteps, onBack, onClose, children, footer }: {
  title: string; subtitle: string;
  step: number; totalSteps: number;
  onBack?: () => void; onClose: () => void;
  children: ReactNode; footer: ReactNode;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl flex flex-col" style={{ maxHeight: "92dvh" }}>
        <div className="w-10 h-1 bg-border rounded-full mx-auto mt-3 shrink-0" />
        {/* Header */}
        <div className="px-5 pt-3 pb-2 border-b border-border shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {onBack && (
                <button onClick={onBack} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent text-muted-foreground">
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <div>
                <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{title}</h2>
                <p className="text-xs text-muted-foreground">{subtitle}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent text-muted-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
          {/* Step progress */}
          <div className="flex gap-1.5 mt-3">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i < step ? "bg-primary" : "bg-muted"} ${i === step - 1 ? "flex-1" : "w-5"}`} />
            ))}
          </div>
        </div>
        {/* Body */}
        <div className="overflow-y-auto flex-1 px-5 py-4">{children}</div>
        {/* Footer */}
        <div className="px-5 pt-3 pb-5 border-t border-border shrink-0">{footer}<div className="pb-safe h-1" /></div>
      </div>
    </div>
  );
}

function InvField({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1.5">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  );
}

/* ── Student Generate Invoice Sheet (3 steps) ─────────────────────── */

function StudentGenInvoiceSheet({ studentId, onClose, onCreated }: {
  studentId: number; onClose: () => void; onCreated: () => void;
}) {
  const { t } = useI18n();
  const TOTAL = 3;
  const [step, setStep] = useState(1);
  const [selectedPlan, setSelectedPlan]   = useState<BillingPlan | null>(null);
  const [addedFeeIds, setAddedFeeIds]     = useState<Set<number>>(new Set());
  const [customLines, setCustomLines]     = useState<InvCustomLine[]>([]);
  const [customDesc, setCustomDesc]       = useState("");
  const [customAmount, setCustomAmount]   = useState("");
  const [dueDate, setDueDate]             = useState(today());

  const { data: plans }    = useQuery({ queryKey: ["/api/billing-plans"], queryFn: async () => (await fetch("/api/billing-plans")).json() as Promise<BillingPlan[]> });
  const { data: feePlans } = useQuery({ queryKey: ["/api/fee-plans"],     queryFn: async () => (await fetch("/api/fee-plans")).json()     as Promise<FeePlan[]> });

  const selectedFees = (feePlans ?? []).filter((f: FeePlan) => addedFeeIds.has(f.id));
  const tuitionCents = selectedPlan?.rateCents ?? 0;
  const feeCents     = selectedFees.reduce((s: number, f: FeePlan) => s + f.amountCents, 0);
  const customCents  = customLines.reduce((s, l) => s + l.amountCents, 0);
  const totalCents   = tuitionCents + feeCents + customCents;

  const mutation = useMutation({
    mutationFn: async () => {
      const additionalLineItems = [
        ...selectedFees.map((f: FeePlan) => ({ description: f.name, amountCents: f.amountCents, lineType: "fee" as const })),
        ...customLines.map((l)         => ({ description: l.description, amountCents: l.amountCents, lineType: "other" as const })),
      ];
      const res = await fetch("/api/invoices", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, billingPlanId: selectedPlan!.id, dueDate, additionalLineItems }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { toast({ title: t("billing.toast_invoice_created") }); onCreated(); },
    onError:   () =>   toast({ title: t("billing.toast_invoice_failed"), variant: "destructive" }),
  });

  function handleAddCustom() {
    const amount = parseFloat(customAmount);
    if (!customDesc.trim() || isNaN(amount) || amount <= 0) return;
    setCustomLines((p) => [...p, { id: Date.now(), description: customDesc.trim(), amountCents: Math.round(amount * 100), lineType: "other" }]);
    setCustomDesc(""); setCustomAmount("");
  }

  const canNext = step === 1 ? !!selectedPlan : step === 2 ? !!dueDate : false;

  const STEP_SUBTITLES = [t("billing.step_plan"), t("billing.step_line_items"), t("billing.step_review")];

  return (
    <InvSheetWrap
      title={t("billing.generate_invoice")}
      subtitle={STEP_SUBTITLES[step - 1]}
      step={step} totalSteps={TOTAL}
      onBack={step > 1 ? () => setStep((s) => s - 1) : undefined}
      onClose={onClose}
      footer={
        step < TOTAL ? (
          <button onClick={() => setStep((s) => s + 1)} disabled={!canNext}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 transition-colors flex items-center justify-center gap-2">
            {t("billing.next")} <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button onClick={() => mutation.mutate()} disabled={mutation.isPending || !dueDate}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 transition-colors">
            {mutation.isPending ? t("common.loading") : t("billing.generate_btn")}
          </button>
        )
      }
    >
      {step === 1 && (
        <InvStepPlan plans={plans ?? []} selected={selectedPlan} onSelect={(p) => { setSelectedPlan(p); setStep(2); }} />
      )}
      {step === 2 && (
        <InvStepLineItems
          tuitionPlan={selectedPlan} feePlans={feePlans ?? []}
          addedFeeIds={addedFeeIds}
          onToggleFee={(id) => setAddedFeeIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; })}
          customLines={customLines} onRemoveCustom={(id) => setCustomLines((p) => p.filter((l) => l.id !== id))}
          customDesc={customDesc} setCustomDesc={setCustomDesc}
          customAmount={customAmount} setCustomAmount={setCustomAmount}
          onAddCustom={handleAddCustom}
          dueDate={dueDate} setDueDate={setDueDate} totalCents={totalCents}
        />
      )}
      {step === 3 && (
        <InvStepReview tuitionPlan={selectedPlan} selectedFees={selectedFees} customLines={customLines} dueDate={dueDate} totalCents={totalCents} />
      )}
    </InvSheetWrap>
  );
}

/* ── Edit Invoice Sheet ───────────────────────────────────────────── */

function EditInvoiceSheet({ invoice, onClose, onSaved }: {
  invoice: Invoice; onClose: () => void; onSaved: () => void;
}) {
  const { t } = useI18n();
  const [dueDate, setDueDate] = useState<string>(invoice.dueDate ?? today());
  const [existingLines, setExistingLines]   = useState<InvCustomLine[]>([]);
  const [addedFeeIds, setAddedFeeIds]       = useState<Set<number>>(new Set());
  const [customLines, setCustomLines]       = useState<InvCustomLine[]>([]);
  const [customDesc, setCustomDesc]         = useState("");
  const [customAmount, setCustomAmount]     = useState("");
  const [tuitionCents, setTuitionCents]     = useState(0);
  const [linesLoaded, setLinesLoaded]       = useState(false);

  const { data: feePlans } = useQuery({ queryKey: ["/api/fee-plans"], queryFn: async () => (await fetch("/api/fee-plans")).json() as Promise<FeePlan[]> });

  // Load existing line items
  useQuery({
    queryKey: ["/api/invoices/line-items", invoice.id],
    queryFn: async () => {
      const res = await fetch(`/api/invoices/${invoice.id}/line-items`);
      const items = await res.json() as InvoiceLineItem[];
      const tuition = items.find((li: InvoiceLineItem) => li.lineType === "tuition");
      const others  = items.filter((li: InvoiceLineItem) => li.lineType !== "tuition");
      setTuitionCents(tuition?.amountCents ?? 0);
      setExistingLines(others.map((li: InvoiceLineItem) => ({ id: li.id, description: li.description, amountCents: li.amountCents, lineType: li.lineType as "fee" | "other" })));
      setLinesLoaded(true);
      return items;
    },
  });

  const selectedFees = (feePlans ?? []).filter((f: FeePlan) => addedFeeIds.has(f.id));
  const feeCents     = selectedFees.reduce((s: number, f: FeePlan) => s + f.amountCents, 0);
  const existCents   = existingLines.reduce((s, l) => s + l.amountCents, 0);
  const customCents  = customLines.reduce((s, l) => s + l.amountCents, 0);
  const totalCents   = tuitionCents + existCents + feeCents + customCents;

  const mutation = useMutation({
    mutationFn: async () => {
      const additionalLineItems = [
        ...existingLines.map((l) => ({ description: l.description, amountCents: l.amountCents, lineType: l.lineType })),
        ...selectedFees.map((f: FeePlan) => ({ description: f.name, amountCents: f.amountCents, lineType: "fee" as const })),
        ...customLines.map((l)        => ({ description: l.description, amountCents: l.amountCents, lineType: l.lineType })),
      ];
      const res = await fetch(`/api/invoices/${invoice.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dueDate, additionalLineItems }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { toast({ title: t("billing.toast_invoice_updated") }); onSaved(); },
    onError:   () =>   toast({ title: t("billing.toast_invoice_update_failed"), variant: "destructive" }),
  });

  function handleAddCustom() {
    const amount = parseFloat(customAmount);
    if (!customDesc.trim() || isNaN(amount) || amount <= 0) return;
    setCustomLines((p) => [...p, { id: Date.now(), description: customDesc.trim(), amountCents: Math.round(amount * 100), lineType: "other" }]);
    setCustomDesc(""); setCustomAmount("");
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl flex flex-col" style={{ maxHeight: "92dvh" }}>
        <div className="w-10 h-1 bg-border rounded-full mx-auto mt-3 shrink-0" />
        {/* Header */}
        <div className="px-5 pt-3 pb-3 border-b border-border shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{t("billing.edit_invoice")}</h2>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent text-muted-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{fmtCurrency(invoice.totalCents)} · {t("billing.invoice_due_on", { date: fmtDate(invoice.dueDate) })}</p>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-5">
          {!linesLoaded ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => <div key={i} className="h-12 bg-muted rounded-2xl animate-pulse" />)}
            </div>
          ) : (
            <>
              {/* Tuition — read-only */}
              <section>
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_tuition")}</div>
                <div className="bg-primary/5 border border-primary/20 rounded-2xl px-4 py-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">Tuition</span>
                  <span className="text-sm font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(tuitionCents)}</span>
                </div>
              </section>

              {/* Existing non-tuition lines */}
              {existingLines.length > 0 && (
                <section>
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.existing_charges")}</div>
                  <div className="space-y-2">
                    {existingLines.map((l) => (
                      <div key={l.id} className="flex items-center justify-between px-4 py-3 bg-card border border-card-border rounded-2xl">
                        <span className="text-sm text-foreground">{l.description}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(l.amountCents)}</span>
                          <button onClick={() => setExistingLines((p) => p.filter((x) => x.id !== l.id))} className="text-muted-foreground hover:text-destructive transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Optional fee plans to add */}
              {(feePlans ?? []).length > 0 && (
                <section>
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_optional_fees")}</div>
                  <div className="space-y-2">
                    {(feePlans ?? []).map((f: FeePlan) => {
                      const on = addedFeeIds.has(f.id);
                      return (
                        <button key={f.id} type="button" onClick={() => setAddedFeeIds((prev) => { const n = new Set(prev); n.has(f.id) ? n.delete(f.id) : n.add(f.id); return n; })}
                          className={`w-full text-left px-4 py-3 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${on ? "bg-secondary/10 border-secondary" : "bg-card border-card-border hover:border-secondary/40"}`}>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-foreground">{f.name}</div>
                            <div className="text-xs text-muted-foreground mt-0.5">{f.feeType === "recurring" && f.recurrenceCycle ? `Recurring · ${f.recurrenceCycle}` : "One-time"}</div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(f.amountCents)}</span>
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${on ? "bg-secondary border-secondary" : "border-muted-foreground/40"}`}>
                              {on && <Check className="w-3 h-3 text-white" />}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Custom charge */}
              <section>
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_custom_charge")}</div>
                {customLines.length > 0 && (
                  <div className="space-y-2 mb-2">
                    {customLines.map((l) => (
                      <div key={l.id} className="flex items-center justify-between px-4 py-3 bg-card border border-card-border rounded-2xl">
                        <span className="text-sm text-foreground">{l.description}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(l.amountCents)}</span>
                          <button onClick={() => setCustomLines((p) => p.filter((x) => x.id !== l.id))} className="text-muted-foreground hover:text-destructive transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input value={customDesc} onChange={(e) => setCustomDesc(e.target.value)} placeholder={t("billing.custom_desc_placeholder")} className={`${INV_INPUT_CLS} flex-1`}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddCustom(); } }} />
                  <div className="relative w-24 shrink-0">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                    <input type="number" min="0" step="0.01" value={customAmount} onChange={(e) => setCustomAmount(e.target.value)} placeholder="0.00" className={`${INV_INPUT_CLS} pl-6 pr-2`}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddCustom(); } }} />
                  </div>
                  <button type="button" onClick={handleAddCustom} className="shrink-0 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
                    {t("billing.custom_add_btn")}
                  </button>
                </div>
              </section>

              {/* Due date */}
              <InvField label={t("billing.due_date")}>
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={INV_INPUT_CLS} />
              </InvField>

              {/* Running total */}
              <div className="bg-muted rounded-2xl px-4 py-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">{t("billing.invoice_total")}</span>
                <span className="text-xl font-bold text-primary" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(totalCents)}</span>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 pt-3 pb-5 border-t border-border shrink-0">
          <button onClick={() => mutation.mutate()} disabled={mutation.isPending || !linesLoaded}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 transition-colors">
            {mutation.isPending ? t("common.loading") : t("billing.save_changes")}
          </button>
          <div className="pb-safe h-1" />
        </div>
      </div>
    </div>
  );
}

/* ── Plan step ────────────────────────────────────────────────────── */

function InvStepPlan({ plans, selected, onSelect }: { plans: BillingPlan[]; selected: BillingPlan | null; onSelect: (p: BillingPlan) => void }) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      {plans.map((p: BillingPlan) => {
        const cycle = p.cycle as InvCycle;
        const colorCls = INV_CYCLE_COLORS[cycle] ?? "bg-muted text-muted-foreground border-border";
        const isSelected = selected?.id === p.id;
        return (
          <button key={p.id} onClick={() => onSelect(p)}
            className={`w-full text-left px-4 py-3 rounded-2xl border transition-colors ${isSelected ? "bg-primary/10 border-primary" : "bg-card border-card-border hover:border-primary/40"}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-foreground">{p.name}</div>
                <div className="text-base font-bold text-foreground mt-0.5" style={{ fontFamily: "Fraunces, serif" }}>
                  {fmtCurrency(p.rateCents)}
                  <span className="text-xs font-normal text-muted-foreground ml-1">
                    {t("billing.per_cycle", { cycle: t(`billing.cycle.${p.cycle}`) ?? p.cycle })}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${colorCls}`}>{t(`billing.cycle.${cycle}`) ?? cycle}</span>
                {isSelected && <Check className="w-4 h-4 text-primary" />}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/* ── Line items step ─────────────────────────────────────────────── */

function InvStepLineItems({
  tuitionPlan, feePlans, addedFeeIds, onToggleFee,
  customLines, onRemoveCustom,
  customDesc, setCustomDesc, customAmount, setCustomAmount, onAddCustom,
  dueDate, setDueDate, totalCents,
}: {
  tuitionPlan: BillingPlan | null; feePlans: FeePlan[];
  addedFeeIds: Set<number>; onToggleFee: (id: number) => void;
  customLines: InvCustomLine[]; onRemoveCustom: (id: number) => void;
  customDesc: string; setCustomDesc: (v: string) => void;
  customAmount: string; setCustomAmount: (v: string) => void;
  onAddCustom: () => void;
  dueDate: string; setDueDate: (v: string) => void;
  totalCents: number;
}) {
  const { t } = useI18n();
  return (
    <div className="space-y-5">
      {/* Tuition read-only */}
      <section>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_tuition")}</div>
        <div className="bg-primary/5 border border-primary/20 rounded-2xl px-4 py-3 flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">{tuitionPlan?.name} Tuition</span>
          <span className="text-sm font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(tuitionPlan?.rateCents ?? 0)}</span>
        </div>
      </section>

      {/* Optional fee plans */}
      {feePlans.length > 0 && (
        <section>
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_optional_fees")}</div>
          <div className="space-y-2">
            {feePlans.map((f: FeePlan) => {
              const on = addedFeeIds.has(f.id);
              return (
                <button key={f.id} type="button" onClick={() => onToggleFee(f.id)}
                  className={`w-full text-left px-4 py-3 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${on ? "bg-secondary/10 border-secondary" : "bg-card border-card-border hover:border-secondary/40"}`}>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground">{f.name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{f.feeType === "recurring" && f.recurrenceCycle ? `Recurring · ${f.recurrenceCycle}` : "One-time"}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(f.amountCents)}</span>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${on ? "bg-secondary border-secondary" : "border-muted-foreground/40"}`}>
                      {on && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Custom line items */}
      <section>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_custom_charge")}</div>
        {customLines.length > 0 && (
          <div className="space-y-2 mb-2">
            {customLines.map((l) => (
              <div key={l.id} className="flex items-center justify-between px-4 py-3 bg-card border border-card-border rounded-2xl">
                <span className="text-sm text-foreground">{l.description}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(l.amountCents)}</span>
                  <button onClick={() => onRemoveCustom(l.id)} className="text-muted-foreground hover:text-destructive transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input value={customDesc} onChange={(e) => setCustomDesc(e.target.value)} placeholder={t("billing.custom_desc_placeholder")} className={`${INV_INPUT_CLS} flex-1`}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAddCustom(); } }} />
          <div className="relative w-24 shrink-0">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
            <input type="number" min="0" step="0.01" value={customAmount} onChange={(e) => setCustomAmount(e.target.value)} placeholder="0.00" className={`${INV_INPUT_CLS} pl-6 pr-2`}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAddCustom(); } }} />
          </div>
          <button type="button" onClick={onAddCustom} className="shrink-0 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
            {t("billing.custom_add_btn")}
          </button>
        </div>
      </section>

      {/* Due date */}
      <section>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.due_date")}</div>
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={INV_INPUT_CLS} />
      </section>

      {/* Running total */}
      <div className="bg-muted rounded-2xl px-4 py-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">{t("billing.invoice_total")}</span>
        <span className="text-xl font-bold text-primary" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(totalCents)}</span>
      </div>
    </div>
  );
}

/* ── Review step ─────────────────────────────────────────────────── */

function InvStepReview({ tuitionPlan, selectedFees, customLines, dueDate, totalCents }: {
  tuitionPlan: BillingPlan | null; selectedFees: FeePlan[]; customLines: InvCustomLine[]; dueDate: string; totalCents: number;
}) {
  const { t } = useI18n();
  const allLines = [
    { description: `${tuitionPlan?.name} Tuition`, amountCents: tuitionPlan?.rateCents ?? 0 },
    ...selectedFees.map((f: FeePlan) => ({ description: f.name, amountCents: f.amountCents })),
    ...customLines.map((l)        => ({ description: l.description, amountCents: l.amountCents })),
  ];
  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.due_date")}</div>
        <div className="text-sm font-semibold text-foreground">{fmtDate(dueDate)}</div>
      </div>
      <div>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.step_line_items")}</div>
        <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
          {allLines.map((line, i) => (
            <div key={i} className={`flex items-center justify-between px-4 py-3 ${i < allLines.length - 1 ? "border-b border-border" : ""}`}>
              <span className="text-sm text-foreground">{line.description}</span>
              <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(line.amountCents)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between px-4 py-3 bg-primary/5 border-t border-primary/15">
            <span className="text-sm font-bold text-foreground">{t("billing.invoice_total")}</span>
            <span className="text-lg font-bold text-primary" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(totalCents)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
