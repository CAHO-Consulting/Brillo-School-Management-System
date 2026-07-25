import * as zod from "zod";

export const CreateStudentBody = zod.object({
  firstName: zod.string(),
  lastName: zod.string(),
  dateOfBirth: zod.string(),
  classroomId: zod.number(),
  enrollmentDate: zod.string(),
});
