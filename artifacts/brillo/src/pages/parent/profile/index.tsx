import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChildSelector } from "@/components/parent/ChildSelector";
import type { Student, StudentProfile } from "@workspace/api-client-react";
import { PARENT_ID } from "./constants";
import { ChildrenList } from "./components/ChildrenList";
import { LinkedParentsSection } from "./components/LinkedParentsSection";
import { AuthorizedPickupsSection } from "./components/AuthorizedPickupsSection";
import { DocumentsLinkCard } from "./components/DocumentsLinkCard";
import { ChildDetailSheet } from "./components/ChildDetailSheet";
import { AddPickupSheet } from "./components/AddPickupSheet";

export default function ParentProfile() {
  const [addPickupOpen, setAddPickupOpen] = useState(false);
  const [selectedChild, setSelectedChild] = useState<Student | null>(null);
  const [activeChildId, setActiveChildId] = useState<number | null>(null);

  const { data: children, isLoading: childrenLoading } = useQuery({
    queryKey: ["/api/parents", PARENT_ID, "students"],
    queryFn: async () => {
      const res = await fetch(`/api/parents/${PARENT_ID}/students`);
      return res.json() as Promise<Student[]>;
    },
  });

  const resolvedChildId = activeChildId ?? children?.[0]?.id ?? null;
  const activeChild = children?.find(c => c.id === resolvedChildId);
  const multiChild = (children?.length ?? 0) > 1;

  const { data: student, isLoading } = useQuery({
    queryKey: ["/api/students", resolvedChildId],
    queryFn: async () => {
      const res = await fetch(`/api/students/${resolvedChildId}`);
      return res.json() as Promise<StudentProfile>;
    },
    enabled: resolvedChildId !== null,
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl space-y-6">

        <ChildrenList
          children={children ?? []}
          isLoading={childrenLoading}
          onSelect={setSelectedChild}
        />

        {multiChild && children && (
          <ChildSelector children={children} activeChildId={resolvedChildId} onSelect={setActiveChildId} />
        )}

        <LinkedParentsSection parents={student?.parents ?? []} isLoading={isLoading} />

        {resolvedChildId !== null && (
          <AuthorizedPickupsSection
            pickups={student?.authorizedPickups ?? []}
            isLoading={isLoading}
            studentId={resolvedChildId}
            onAdd={() => setAddPickupOpen(true)}
          />
        )}

        <DocumentsLinkCard childFirstName={activeChild?.firstName ?? ""} />

      </div>

      {resolvedChildId !== null && (
        <AddPickupSheet
          open={addPickupOpen}
          onClose={() => setAddPickupOpen(false)}
          studentId={resolvedChildId}
          studentFirstName={activeChild?.firstName ?? ""}
        />
      )}
      <ChildDetailSheet child={selectedChild} onClose={() => setSelectedChild(null)} />
    </div>
  );
}
