import * as zod from "zod";

export const UploadStudentDocumentBody = zod.object({
  uploadedById: zod.number(),
  uploadedByType: zod.enum(["staff", "parent"]),
  fileName: zod.string(),
  fileUrl: zod.string().nullish(),
  documentType: zod.string(),
  expirationDate: zod.string().nullish(),
});
