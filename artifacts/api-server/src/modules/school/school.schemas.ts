import * as zod from "zod";

export const UpdateSchoolSettingsBody = zod.object({
  name: zod.string().optional(),
  address: zod.string().optional(),
  timezone: zod.string().optional(),
  photoRetentionHours: zod.number().optional(),
  latePickupGraceMinutes: zod.number().optional(),
  closingHour: zod.number().min(0).max(23).optional(),
  paymentReference: zod.string().nullish(),
});
