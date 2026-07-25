import { Router, type IRouter } from "express";
import { getDocuments, getStudentDocuments, postStudentDocument } from "./documents.handlers";

const router: IRouter = Router();

router.get("/documents", getDocuments);
router.get("/students/:id/documents", getStudentDocuments);
router.post("/students/:id/documents", postStudentDocument);

export default router;
