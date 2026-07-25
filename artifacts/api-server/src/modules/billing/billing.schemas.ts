import * as zod from "zod";

export const CreateBillingPlanBody = zod.object({
  name: zod.string(),
  rateCents: zod.number(),
  cycle: zod.enum([
    "weekly",
    "biweekly",
    "monthly",
    "every6months",
    "annually",
  ]),
});

export const CreateFeePlanBody = zod.object({
  name: zod.string(),
  amountCents: zod.number(),
  feeType: zod.enum(["one_time", "recurring"]),
  recurrenceCycle: zod.string().nullish(),
});
