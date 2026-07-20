import { Syringe, Phone, Stethoscope, ClipboardList, Camera, FileText } from "lucide-react";

export const PARENT_ID = 1;

export interface ChildSummary {
  id: number;
  firstName: string;
  lastName: string;
  classroomName: string | null;
}

export const DOC_TYPES = [
  { key: "immunization",  icon: Syringe,       labelKey: "billing.upload_type_immunization" },
  { key: "emergency",     icon: Phone,          labelKey: "billing.upload_type_emergency" },
  { key: "physical",      icon: Stethoscope,    labelKey: "billing.upload_type_physical" },
  { key: "enrollment",    icon: ClipboardList,  labelKey: "billing.upload_type_enrollment" },
  { key: "photo_release", icon: Camera,         labelKey: "billing.upload_type_photo_release" },
  { key: "other",         icon: FileText,       labelKey: "billing.upload_type_other" },
] as const;

export type DocTypeKey = typeof DOC_TYPES[number]["key"];

export const DOC_TYPE_LABELS: Record<DocTypeKey, string> = {
  immunization:  "Immunization Record",
  emergency:     "Emergency Contact",
  physical:      "Physical Exam",
  enrollment:    "Enrollment Agreement",
  photo_release: "Photo Release",
  other:         "Other",
};
