import { Router, type IRouter } from "express";
import { db, documentsTable, studentsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { UploadStudentDocumentBody } from "../lib/schemas";

const router: IRouter = Router();

function getDocumentStatus(expirationDate: string | null): "valid" | "expiring_soon" | "expired" {
  if (!expirationDate) return "valid";
  const exp = new Date(expirationDate);
  const now = new Date();
  const daysUntilExpiry = (exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (daysUntilExpiry < 0) return "expired";
  if (daysUntilExpiry <= 60) return "expiring_soon";
  return "valid";
}

// GET /api/documents              — admin view, lists every document across all students
// GET /api/documents?studentId=N  — convenience alias used by the parent view
router.get("/documents", async (req, res): Promise<void> => {
  const studentId = req.query.studentId ? Number(req.query.studentId) : undefined;
  if (req.query.studentId !== undefined && isNaN(studentId!)) {
    res.status(400).json({ error: "Invalid studentId" });
    return;
  }

  if (studentId === undefined) {
    const rows = await db.select({ doc: documentsTable, student: studentsTable })
      .from(documentsTable)
      .leftJoin(studentsTable, eq(documentsTable.studentId, studentsTable.id))
      .orderBy(sql`${documentsTable.createdAt} DESC`);

    res.json(rows.map(({ doc, student }) => ({
      id: doc.id,
      studentId: doc.studentId,
      studentName: student ? `${student.firstName} ${student.lastName}` : null,
      uploadedById: doc.uploadedById,
      uploadedByType: doc.uploadedByType,
      fileName: doc.fileName,
      fileUrl: doc.fileUrl ?? null,
      documentType: doc.documentType,
      uploadDate: doc.uploadDate,
      expirationDate: doc.expirationDate ?? null,
      status: getDocumentStatus(doc.expirationDate),
    })));
    return;
  }

  const docs = await db.select().from(documentsTable)
    .where(eq(documentsTable.studentId, studentId))
    .orderBy(sql`${documentsTable.createdAt} DESC`);

  res.json(docs.map(d => ({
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
  })));
});

router.get("/students/:id/documents", async (req, res): Promise<void> => {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const docs = await db.select().from(documentsTable)
    .where(eq(documentsTable.studentId, studentId))
    .orderBy(sql`${documentsTable.createdAt} DESC`);

  res.json(docs.map(d => ({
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
  })));
});

router.post("/students/:id/documents", async (req, res): Promise<void> => {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = UploadStudentDocumentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [doc] = await db.insert(documentsTable).values({
    studentId,
    uploadedById: parsed.data.uploadedById,
    uploadedByType: parsed.data.uploadedByType,
    fileName: parsed.data.fileName,
    fileUrl: parsed.data.fileUrl ?? null,
    documentType: parsed.data.documentType,
    uploadDate: new Date().toISOString().slice(0, 10),
    expirationDate: parsed.data.expirationDate ?? null,
  }).returning();

  res.status(201).json({
    id: doc.id,
    studentId: doc.studentId,
    uploadedById: doc.uploadedById,
    uploadedByType: doc.uploadedByType,
    fileName: doc.fileName,
    fileUrl: doc.fileUrl ?? null,
    documentType: doc.documentType,
    uploadDate: doc.uploadDate,
    expirationDate: doc.expirationDate ?? null,
    status: getDocumentStatus(doc.expirationDate),
  });
});

export default router;
