import * as zod from "zod";

export const CreateStudentBody = zod.object({
  firstName: zod.string(),
  lastName: zod.string(),
  dateOfBirth: zod.string(),
  classroomId: zod.number(),
  enrollmentDate: zod.string(),
});

export const UpdateStudentBody = zod.object({
  firstName: zod.string().optional(),
  lastName: zod.string().optional(),
  dateOfBirth: zod.string().optional(),
  classroomId: zod.number().optional(),
  enrollmentDate: zod.string().optional(),
});

export const WithdrawStudentBody = zod.object({
  staffId: zod.number(),
  withdrawalDate: zod.string(),
  reason: zod.string().optional(),
});
