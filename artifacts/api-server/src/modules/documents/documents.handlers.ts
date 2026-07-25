import type { Request, Response } from "express";
import { UploadStudentDocumentBody } from "./documents.schemas";
import { listAllDocuments, listDocumentsForStudent, uploadStudentDocument } from "./documents.service";

// GET /api/documents              — admin view, lists every document across all students
// GET /api/documents?studentId=N  — convenience alias used by the parent view
export async function getDocuments(req: Request, res: Response): Promise<void> {
  const studentId = req.query.studentId ? Number(req.query.studentId) : undefined;
  if (req.query.studentId !== undefined && isNaN(studentId!)) {
    res.status(400).json({ error: "Invalid studentId" });
    return;
  }

  if (studentId === undefined) {
    res.json(await listAllDocuments());
    return;
  }
  res.json(await listDocumentsForStudent(studentId));
}

export async function getStudentDocuments(req: Request, res: Response): Promise<void> {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  res.json(await listDocumentsForStudent(studentId));
}

export async function postStudentDocument(req: Request, res: Response): Promise<void> {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = UploadStudentDocumentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const doc = await uploadStudentDocument(studentId, parsed.data);
  res.status(201).json(doc);
}
