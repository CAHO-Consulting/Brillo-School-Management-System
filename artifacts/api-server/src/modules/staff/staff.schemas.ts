import * as zod from "zod";

export const CreateStaffBody = zod.object({
  firstName: zod.string(),
  lastName: zod.string(),
  email: zod.string(),
  phone: zod.string(),
  role: zod.enum([
    "teacher",
    "elevated_teacher",
    "administrator",
    "super_admin",
  ]),
  classroomId: zod.number().nullish(),
  startDate: zod.string(),
});
