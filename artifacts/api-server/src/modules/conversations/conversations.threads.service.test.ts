import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  db,
  chain,
  conversationsTable,
  conversationParticipantsTable,
  conversationMessagesTable,
  studentParentsTable,
  staffTable,
} = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      from: vi.fn(() => obj),
      where: vi.fn(() => obj),
      orderBy: vi.fn(() => obj),
      limit: vi.fn(() => obj),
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
    },
    chain,
    conversationsTable: {},
    conversationParticipantsTable: {},
    conversationMessagesTable: {},
    studentParentsTable: {},
    staffTable: {},
  };
});

vi.mock("@workspace/db", () => ({
  db,
  conversationsTable,
  conversationParticipantsTable,
  conversationMessagesTable,
  studentParentsTable,
  staffTable,
}));

vi.mock("../../lib/logger", () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

const { createOrFindConversation } = await import("./conversations.threads.service");

const staff = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  firstName: "Priya",
  lastName: "Shah",
  role: "lead_teacher",
  ...overrides,
});

beforeEach(() => {
  db.select.mockReset();
  db.insert.mockReset();
  db.update.mockReset();
  db.select.mockReturnValue(chain([]));
  db.insert.mockReturnValue(chain([]));
  db.update.mockReturnValue(chain([]));
});

describe("createOrFindConversation — staff→admin group (branch 1)", () => {
  it("reuses an existing staff_admin thread and appends the message", async () => {
    db.select.mockReturnValueOnce(chain([{ convId: 10 }])); // findStaffAdminThreadFor

    const result = await createOrFindConversation({ staffId: 1, adminGroup: true, content: "Help" });

    expect(result).toEqual({ ok: true, id: 10, existing: true });
    expect(db.insert).toHaveBeenCalledTimes(1); // message only
    expect(db.update).toHaveBeenCalledTimes(1); // lastMessageAt touch
  });

  it("creates a new staff_admin thread with all admins when none exists", async () => {
    db.select
      .mockReturnValueOnce(chain([])) // findStaffAdminThreadFor -> none
      .mockReturnValueOnce(chain([{ id: 20 }, { id: 21 }])); // adminStaff
    db.insert
      .mockReturnValueOnce(chain([{ id: 11 }])) // conversation insert
      .mockReturnValueOnce(chain(undefined)) // initiator participant insert
      .mockReturnValueOnce(chain(undefined)) // admin participants insert
      .mockReturnValueOnce(chain(undefined)); // message insert

    const result = await createOrFindConversation({ staffId: 1, adminGroup: true, content: "Help" });

    expect(result).toEqual({ ok: true, id: 11, existing: false });
    expect(db.insert).toHaveBeenCalledTimes(4);
  });
});

describe("createOrFindConversation — staff→staff (branch 2)", () => {
  it("returns 404 when either staff member is not found", async () => {
    db.select
      .mockReturnValueOnce(chain([])) // initiatorRow -> not found
      .mockReturnValueOnce(chain([staff()])); // targetRow

    const result = await createOrFindConversation({ staffId: 1, targetStaffId: 2 });

    expect(result).toEqual({ ok: false, status: 404, error: "Staff not found" });
  });

  it("2a: admin messaging a teacher reuses that teacher's staff_admin thread", async () => {
    db.select
      .mockReturnValueOnce(chain([staff({ role: "administrator" })])) // initiatorRow (admin)
      .mockReturnValueOnce(chain([staff({ role: "teacher" })])) // targetRow
      .mockReturnValueOnce(chain([{ convId: 30 }])); // findStaffAdminThreadFor(target)

    const result = await createOrFindConversation({ staffId: 1, targetStaffId: 2, content: "Hi" });

    expect(result).toEqual({ ok: true, id: 30, existing: true });
  });

  it("2a: admin messaging a teacher creates a new staff_admin thread when none exists", async () => {
    db.select
      .mockReturnValueOnce(chain([staff({ role: "administrator" })])) // initiatorRow
      .mockReturnValueOnce(chain([staff({ role: "teacher" })])) // targetRow
      .mockReturnValueOnce(chain([])) // findStaffAdminThreadFor(target) -> none
      .mockReturnValueOnce(chain([{ id: 40 }])); // adminStaff
    db.insert
      .mockReturnValueOnce(chain([{ id: 31 }])) // conversation insert
      .mockReturnValueOnce(chain(undefined)) // target participant insert
      .mockReturnValueOnce(chain(undefined)) // admin participants insert
      .mockReturnValueOnce(chain(undefined)); // message insert

    const result = await createOrFindConversation({ staffId: 1, targetStaffId: 2, content: "Hi" });

    expect(result).toEqual({ ok: true, id: 31, existing: false });
  });

  it("2b: two teachers get a 1-to-1 staff_direct thread created", async () => {
    db.select
      .mockReturnValueOnce(chain([staff({ role: "teacher" })])) // initiatorRow
      .mockReturnValueOnce(chain([staff({ role: "teacher" })])) // targetRow
      .mockReturnValueOnce(chain([])); // myConvIds -> none
    db.insert
      .mockReturnValueOnce(chain([{ id: 50 }])) // conversation insert
      .mockReturnValueOnce(chain(undefined)) // both participants insert
      .mockReturnValueOnce(chain(undefined)); // message insert

    const result = await createOrFindConversation({ staffId: 1, targetStaffId: 2, content: "Hi" });

    expect(result).toEqual({ ok: true, id: 50, existing: false });
  });

  it("2b: reuses an existing staff_direct thread between the same two staff", async () => {
    db.select
      .mockReturnValueOnce(chain([staff({ role: "teacher" })])) // initiatorRow
      .mockReturnValueOnce(chain([staff({ role: "teacher" })])) // targetRow
      .mockReturnValueOnce(chain([{ convId: 60 }])) // myConvIds
      .mockReturnValueOnce(chain([{ convId: 60 }])); // match

    const result = await createOrFindConversation({ staffId: 1, targetStaffId: 2, content: "Hi" });

    expect(result).toEqual({ ok: true, id: 60, existing: true });
  });
});

describe("createOrFindConversation — parent-initiated student thread (branch 3)", () => {
  it("reuses the existing admin-group thread for the student and adds the parent if missing", async () => {
    db.select
      .mockReturnValueOnce(chain([{ id: 70 }])) // existingConv
      .mockReturnValueOnce(chain([])); // ensureParticipant -> not already in

    const result = await createOrFindConversation({ parentId: 5, studentId: 9, content: "Question" });

    expect(result).toEqual({ ok: true, id: 70, existing: true });
    expect(db.insert).toHaveBeenCalledTimes(2); // add participant + message
  });

  it("creates a new admin-group thread with all admins and the student's other parents", async () => {
    db.select
      .mockReturnValueOnce(chain([])) // existingConv -> none
      .mockReturnValueOnce(chain([{ id: 80 }])) // adminStaff
      .mockReturnValueOnce(chain([{ parentId: 6 }])); // parentLinks
    db.insert
      .mockReturnValueOnce(chain([{ id: 71 }])) // conversation insert
      .mockReturnValueOnce(chain(undefined)) // admin participants insert
      .mockReturnValueOnce(chain(undefined)) // parent participants insert
      .mockReturnValueOnce(chain(undefined)); // message insert

    const result = await createOrFindConversation({ parentId: 5, studentId: 9, content: "Question" });

    expect(result).toEqual({ ok: true, id: 71, existing: false });
  });
});

describe("createOrFindConversation — staff-initiated student thread (branch 4)", () => {
  it("requires staffId, parentId, or targetStaffId", async () => {
    const result = await createOrFindConversation({ studentId: 9 });

    expect(result).toEqual({ ok: false, status: 400, error: "staffId, parentId, or targetStaffId required" });
  });

  it("requires studentId for a staff-initiated thread", async () => {
    const result = await createOrFindConversation({ staffId: 1 });

    expect(result).toEqual({ ok: false, status: 400, error: "studentId required for student thread" });
  });

  it("returns 404 when the initiating staff member does not exist", async () => {
    db.select.mockReturnValueOnce(chain([])); // staffRow -> not found

    const result = await createOrFindConversation({ staffId: 1, studentId: 9 });

    expect(result).toEqual({ ok: false, status: 404, error: "Staff not found" });
  });

  it("reuses the existing thread for the student's staff group", async () => {
    db.select
      .mockReturnValueOnce(chain([staff({ role: "teacher" })])) // staffRow
      .mockReturnValueOnce(chain([{ id: 90 }])) // existingConv
      .mockReturnValueOnce(chain([])); // ensureParticipant -> not already in

    const result = await createOrFindConversation({ staffId: 1, studentId: 9, content: "Update" });

    expect(result).toEqual({ ok: true, id: 90, existing: true });
  });

  it("creates a new student thread with the assigned staff and the student's parents", async () => {
    db.select
      .mockReturnValueOnce(chain([staff({ role: "teacher" })])) // staffRow
      .mockReturnValueOnce(chain([])) // existingConv -> none
      .mockReturnValueOnce(chain([{ parentId: 4 }])); // parentLinks
    db.insert
      .mockReturnValueOnce(chain([{ id: 91 }])) // conversation insert
      .mockReturnValueOnce(chain(undefined)) // staff participant insert
      .mockReturnValueOnce(chain(undefined)) // parent participants insert
      .mockReturnValueOnce(chain(undefined)); // message insert

    const result = await createOrFindConversation({ staffId: 1, studentId: 9, content: "Update" });

    expect(result).toEqual({ ok: true, id: 91, existing: false });
  });
});
