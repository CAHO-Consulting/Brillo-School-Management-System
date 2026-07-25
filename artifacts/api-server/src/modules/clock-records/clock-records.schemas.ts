import * as zod from "zod";

export const UpdateClockRecordBody = zod.object({
  clockIn: zod.string(),
  clockOut: zod.string().nullish(),
  editedById: zod.number(),
});
