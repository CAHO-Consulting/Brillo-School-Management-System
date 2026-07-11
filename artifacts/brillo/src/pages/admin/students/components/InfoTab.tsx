import { useState } from "react";
import type { StudentProfile, Student } from "@workspace/api-client-react";
import { ParentsSection } from "./ParentsSection";
import { AuthorizedPickupsSection } from "./AuthorizedPickupsSection";
import { AddParentSheet } from "./AddParentSheet";

export function InfoTab({ profile, student, studentId, isLoading }: {
  profile: StudentProfile | undefined;
  student: Student;
  studentId: number;
  isLoading: boolean;
}) {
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
      <ParentsSection
        studentId={studentId}
        parents={profile?.parents ?? []}
        onAdd={() => setShowAddParent(true)}
      />
      <AuthorizedPickupsSection
        studentId={student.id}
        pickups={profile?.authorizedPickups ?? []}
      />
      {showAddParent && (
        <AddParentSheet studentId={studentId} onClose={() => setShowAddParent(false)} />
      )}
    </div>
  );
}
