import { db, documentsTable, studentsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

export type DocumentStatus = "valid" | "expiring_soon" | "expired";

export interface DocumentDTO {
  id: number;
  studentId: number;
  uploadedById: number;
  uploadedByType: string;
  fileName: string;
  fileUrl: string | null;
  documentType: string;
  uploadDate: string;
  expirationDate: string | null;
  status: DocumentStatus;
}

export interface DocumentWithStudentDTO extends DocumentDTO {
  studentName: string | null;
}

export function getDocumentStatus(expirationDate: string | null): DocumentStatus {
  if (!expirationDate) return "valid";
  const exp = new Date(expirationDate);
  const now = new Date();
  const daysUntilExpiry = (exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (daysUntilExpiry < 0) return "expired";
  if (daysUntilExpiry <= 60) return "expiring_soon";
  return "valid";
}

function toDTO(d: typeof documentsTable.$inferSelect): DocumentDTO {
  return {
    id: d.id,
    studentId: d.studentId,
    uploadedById: d.uploadedById,
    uploadedByType: d.uploadedByType,
    fileName: d.fileName,
    fileUrl: d.fileUrl ?? null,
    documentType: d.documentType,
    uploadDate: d.uploadDate,
    expirationDate: d.expirationDate ?? null,
    status: getDocumentStatus(d.expirationDate),
  };
}

// Admin view: every document across all students, with the owning student's name.
export async function listAllDocuments(): Promise<DocumentWithStudentDTO[]> {
  const rows = await db.select({ doc: documentsTable, student: studentsTable })
    .from(documentsTable)
    .leftJoin(studentsTable, eq(documentsTable.studentId, studentsTable.id))
    .orderBy(sql`${documentsTable.createdAt} DESC`);

  return rows.map(({ doc, student }) => ({
    ...toDTO(doc),
    studentName: student ? `${student.firstName} ${student.lastName}` : null,
  }));
}

export async function listDocumentsForStudent(studentId: number): Promise<DocumentDTO[]> {
  const docs = await db.select().from(documentsTable)
    .where(eq(documentsTable.studentId, studentId))
    .orderBy(sql`${documentsTable.createdAt} DESC`);

  return docs.map(toDTO);
}

export async function uploadStudentDocument(studentId: number, input: {
  uploadedById: number;
  uploadedByType: string;
  fileName: string;
  fileUrl?: string | null;
  documentType: string;
  expirationDate?: string | null;
}): Promise<DocumentDTO> {
  const [doc] = await db.insert(documentsTable).values({
    studentId,
    uploadedById: input.uploadedById,
    uploadedByType: input.uploadedByType,
    fileName: input.fileName,
    fileUrl: input.fileUrl ?? null,
    documentType: input.documentType,
    uploadDate: new Date().toISOString().slice(0, 10),
    expirationDate: input.expirationDate ?? null,
  }).returning();

  return toDTO(doc);
}
