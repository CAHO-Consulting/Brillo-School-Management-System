import * as zod from "zod";

export const AddStudentParentBody = zod.object({
  firstName: zod.string(),
  lastName: zod.string(),
  email: zod.string(),
  phone: zod.string(),
  relationship: zod.string(),
});
