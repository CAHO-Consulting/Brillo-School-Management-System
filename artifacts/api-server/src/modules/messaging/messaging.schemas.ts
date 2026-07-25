import * as zod from "zod";

export const SendMessageBody = zod.object({
  senderId: zod.number(),
  senderType: zod.enum(["staff", "parent"]),
  recipientId: zod.number(),
  recipientType: zod.enum(["staff", "parent"]),
  content: zod.string(),
});

export const SendAnnouncementBody = zod.object({
  staffId: zod.number(),
  target: zod.enum(["all_families", "classroom", "all_staff"]),
  classroomId: zod.number().nullish(),
  content: zod.string(),
});
