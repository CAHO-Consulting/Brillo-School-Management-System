import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  db,
  chain,
  billingPlansTable,
  feePlansTable,
  invoicesTable,
  invoiceLineItemsTable,
  studentsTable,
  studentParentsTable,
  studentBillingPlansTable,
} = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      from: vi.fn(() => obj),
      where: vi.fn(() => obj),
      orderBy: vi.fn(() => obj),
      limit: vi.fn(() => obj),
      leftJoin: vi.fn(() => obj),
      innerJoin: vi.fn(() => obj),
      values: vi.fn(() => obj),
      set: vi.fn(() => obj),
      returning: vi.fn(() => Promise.resolve(result)),
      then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
        Promise.resolve(result).then(resolve, reject),
    };
    return obj;
  }

  return {
    db: {
      select: vi.fn(() => chain([])),
      insert: vi.fn(() => chain([])),
      update: vi.fn(() => chain([])),
      delete: vi.fn(() => chain(undefined)),
      execute: vi.fn((): Promise<{ rows: any[] }> => Promise.resolve({ rows: [{ id: 1 }] })),
    },
    chain,
    billingPlansTable: {},
    feePlansTable: {},
    invoicesTable: {},
    invoiceLineItemsTable: {},
    studentsTable: {},
    studentParentsTable: {},
    studentBillingPlansTable: {},
  };
});

vi.mock("@workspace/db", () => ({
  db,
  billingPlansTable,
  feePlansTable,
  invoicesTable,
  invoiceLineItemsTable,
  studentsTable,
  studentParentsTable,
  studentBillingPlansTable,
}));

const {
  listBillingPlans,
  createBillingPlan,
  updateBillingPlan,
  listFeePlans,
  createFeePlan,
  listInvoices,
  listInvoicesForStudent,
  createInvoice,
  updateInvoice,
  listInvoiceLineItems,
  getBillingSummaryForParent,
} = await import("./billing.service");

const student = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 5,
  firstName: "Mia",
  lastName: "Diaz",
  ...overrides,
});

const invoice = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  studentId: 5,
  billingPlanId: 2,
  issuedDate: "2024-01-01",
  dueDate: "2024-02-01",
  status: "due",
  totalCents: 50000,
  paymentReference: "REF-1",
  ...overrides,
});

const plan = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 2,
  name: "Full Time",
  rateCents: 50000,
  cycle: "monthly",
  ...overrides,
});

beforeEach(() => {
  db.select.mockReset();
  db.insert.mockReset();
  db.update.mockReset();
  db.delete.mockReset();
  db.execute.mockReset();
  db.select.mockReturnValue(chain([]));
  db.insert.mockReturnValue(chain([]));
  db.update.mockReturnValue(chain([]));
  db.delete.mockReturnValue(chain(undefined));
  db.execute.mockReturnValue(Promise.resolve({ rows: [{ id: 1 }] }));
});

describe("listBillingPlans", () => {
  it("maps rows to DTOs", async () => {
    db.select.mockReturnValueOnce(chain([plan()]));

    const result = await listBillingPlans();

    expect(result).toEqual([{ id: 2, name: "Full Time", rateCents: 50000, cycle: "monthly" }]);
  });
});

describe("createBillingPlan", () => {
  it("looks up default school and inserts the plan", async () => {
    db.execute.mockReturnValueOnce(Promise.resolve({ rows: [{ id: 9 }] }));
    db.insert.mockReturnValueOnce(chain([plan()]));

    const result = await createBillingPlan({ name: "Full Time", rateCents: 50000, cycle: "monthly" });

    expect(result.id).toBe(2);
    expect(db.insert).toHaveBeenCalledTimes(1);
  });
});

describe("updateBillingPlan", () => {
  it("returns the updated plan", async () => {
    db.update.mockReturnValueOnce(chain([plan({ name: "Renamed" })]));

    const result = await updateBillingPlan(2, { name: "Renamed", rateCents: 50000, cycle: "monthly" });

    expect(result?.name).toBe("Renamed");
  });

  it("returns null when no plan matches", async () => {
    db.update.mockReturnValueOnce(chain([]));

    const result = await updateBillingPlan(999, { name: "X", rateCents: 1, cycle: "monthly" });

    expect(result).toBeNull();
  });
});

describe("listFeePlans", () => {
  it("maps rows to DTOs, defaulting recurrenceCycle", async () => {
    db.select.mockReturnValueOnce(chain([{ id: 3, name: "Late Pickup Fee", amountCents: 2500, feeType: "one_time", recurrenceCycle: null }]));

    const result = await listFeePlans();

    expect(result).toEqual([{ id: 3, name: "Late Pickup Fee", amountCents: 2500, feeType: "one_time", recurrenceCycle: null }]);
  });
});

describe("createFeePlan", () => {
  it("looks up default school and inserts the fee plan", async () => {
    db.execute.mockReturnValueOnce(Promise.resolve({ rows: [{ id: 9 }] }));
    db.insert.mockReturnValueOnce(chain([{ id: 3, name: "Late Pickup Fee", amountCents: 2500, feeType: "one_time", recurrenceCycle: null }]));

    const result = await createFeePlan({ name: "Late Pickup Fee", amountCents: 2500, feeType: "one_time" });

    expect(result.amountCents).toBe(2500);
  });
});

describe("listInvoices", () => {
  it("returns invoices joined with student names", async () => {
    db.select.mockReturnValueOnce(chain([{ invoice: invoice(), student: student() }]));

    const result = await listInvoices({});

    expect(result).toEqual([{
      id: 1, studentId: 5, studentName: "Mia Diaz", billingPlanId: 2,
      issuedDate: "2024-01-01", dueDate: "2024-02-01", status: "due",
      totalCents: 50000, paymentReference: "REF-1",
    }]);
  });

  it("filters by status", async () => {
    db.select.mockReturnValueOnce(chain([
      { invoice: invoice({ status: "due" }), student: student() },
      { invoice: invoice({ id: 2, status: "paid" }), student: student() },
    ]));

    const result = await listInvoices({ status: "paid" });

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe("paid");
  });

  it("filters by parentId via student links, returning [] when parent has no children", async () => {
    db.select
      .mockReturnValueOnce(chain([{ invoice: invoice(), student: student() }])) // invoices
      .mockReturnValueOnce(chain([])); // studentParents lookup

    const result = await listInvoices({ parentId: 99 });

    expect(result).toEqual([]);
  });
});

describe("listInvoicesForStudent", () => {
  it("returns invoices for the student in issuedDate desc order", async () => {
    db.select
      .mockReturnValueOnce(chain([student()])) // student lookup
      .mockReturnValueOnce(chain([invoice()])); // invoices

    const result = await listInvoicesForStudent(5);

    expect(result).toHaveLength(1);
    expect(result[0].studentName).toBe("Mia Diaz");
  });
});

describe("createInvoice", () => {
  it("returns null when the billing plan does not exist", async () => {
    db.select.mockReturnValueOnce(chain([])); // plan lookup -> none

    const result = await createInvoice({ studentId: 5, billingPlanId: 999, dueDate: "2024-02-01", additionalLineItems: [] });

    expect(result).toBeNull();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("creates the invoice with a tuition line plus additional line items", async () => {
    db.select
      .mockReturnValueOnce(chain([plan()])) // plan lookup
      .mockReturnValueOnce(chain([student()])); // student lookup for response
    db.execute.mockReturnValueOnce(Promise.resolve({ rows: [{ payment_reference: "REF-1" }] }));
    db.insert
      .mockReturnValueOnce(chain([invoice({ totalCents: 52500 })])) // invoice insert
      .mockReturnValueOnce(chain(undefined)) // tuition line insert
      .mockReturnValueOnce(chain(undefined)); // additional line items insert

    const result = await createInvoice({
      studentId: 5,
      billingPlanId: 2,
      dueDate: "2024-02-01",
      additionalLineItems: [{ description: "Field Trip", amountCents: 2500, lineType: "other" }],
    });

    expect(result?.totalCents).toBe(52500);
    expect(db.insert).toHaveBeenCalledTimes(3);
  });
});

describe("updateInvoice", () => {
  it("returns null when the invoice does not exist", async () => {
    db.update.mockReturnValueOnce(chain([]));

    const result = await updateInvoice(999, { status: "paid" });

    expect(result).toBeNull();
  });

  it("updates status without touching line items", async () => {
    db.update.mockReturnValueOnce(chain([invoice({ status: "paid" })]));
    db.select.mockReturnValueOnce(chain([student()])); // student lookup

    const result = await updateInvoice(1, { status: "paid" });

    expect(result?.status).toBe("paid");
    expect(db.delete).not.toHaveBeenCalled();
  });

  it("recalculates totalCents and replaces non-tuition line items", async () => {
    db.select
      .mockReturnValueOnce(chain([
        { lineType: "tuition", amountCents: 50000 },
        { lineType: "other", amountCents: 1000 },
      ])) // existing line items
      .mockReturnValueOnce(chain([student()])); // student lookup for response
    db.update.mockReturnValueOnce(chain([invoice({ totalCents: 52500 })]));

    const result = await updateInvoice(1, {
      additionalLineItems: [{ description: "Field Trip", amountCents: 2500, lineType: "other" }],
    });

    expect(db.delete).toHaveBeenCalledTimes(1);
    expect(db.insert).toHaveBeenCalledTimes(1);
    expect(result?.totalCents).toBe(52500);
  });
});

describe("listInvoiceLineItems", () => {
  it("maps line item rows to DTOs", async () => {
    db.select.mockReturnValueOnce(chain([{ id: 1, invoiceId: 1, description: "Tuition", amountCents: 50000, lineType: "tuition" }]));

    const result = await listInvoiceLineItems(1);

    expect(result).toEqual([{ id: 1, invoiceId: 1, description: "Tuition", amountCents: 50000, lineType: "tuition" }]);
  });
});

describe("getBillingSummaryForParent", () => {
  it("returns [] when the parent has no linked students", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await getBillingSummaryForParent(1);

    expect(result).toEqual([]);
  });

  it("builds a summary entry with plan and next due invoice", async () => {
    db.select
      .mockReturnValueOnce(chain([{ studentId: 5 }])) // studentParents links
      .mockReturnValueOnce(chain([student()])) // student lookup
      .mockReturnValueOnce(chain([{ // planLink
        sbp: { billingPlanId: 2, snapshotName: null, snapshotRateCents: null, snapshotCycle: null },
        plan: plan(),
      }]))
      .mockReturnValueOnce(chain([invoice({ status: "due", dueDate: "2024-02-01", totalCents: 50000 })])); // upcoming

    const result = await getBillingSummaryForParent(1);

    expect(result).toEqual([{
      studentId: 5,
      studentName: "Mia Diaz",
      plan: { id: 2, name: "Full Time", rateCents: 50000, cycle: "monthly" },
      nextDueDate: "2024-02-01",
      nextDueCents: 50000,
      nextDueStatus: "due",
    }]);
  });

  it("skips students that no longer exist", async () => {
    db.select
      .mockReturnValueOnce(chain([{ studentId: 5 }])) // studentParents links
      .mockReturnValueOnce(chain([])); // student lookup -> not found

    const result = await getBillingSummaryForParent(1);

    expect(result).toEqual([]);
  });
});
