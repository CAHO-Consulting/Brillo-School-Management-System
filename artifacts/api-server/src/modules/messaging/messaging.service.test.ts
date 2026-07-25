import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  db,
  chain,
  messagesTable,
  announcementsTable,
  staffTable,
  parentsTable,
  studentsTable,
  studentParentsTable,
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
    },
    chain,
    messagesTable: {},
    announcementsTable: {},
    staffTable: {},
    parentsTable: {},
    studentsTable: {},
    studentParentsTable: {},
  };
});

vi.mock("@workspace/db", () => ({
  db,
  messagesTable,
  announcementsTable,
  staffTable,
  parentsTable,
  studentsTable,
  studentParentsTable,
}));

vi.mock("../../lib/logger", () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

const {
  listThreadsForUser,
  sendMessage,
  getThreadMessages,
  createAnnouncement,
  listAnnouncements,
} = await import("./messaging.service");

const staff = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  firstName: "Priya",
  lastName: "Shah",
  role: "lead_teacher",
  classroomId: null,
  ...overrides,
});

const parent = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 2,
  firstName: "Isabella",
  lastName: "Cruz",
  ...overrides,
});

const message = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  senderId: 1,
  senderType: "staff",
  recipientId: 2,
  recipientType: "parent",
  content: "Hi",
  sentAt: new Date("2024-01-01T10:00:00Z"),
  readAt: null,
  ...overrides,
});

beforeEach(() => {
  db.select.mockReset();
  db.insert.mockReset();
  db.select.mockReturnValue(chain([]));
  db.insert.mockReturnValue(chain([]));
});

describe("listThreadsForUser", () => {
  it("groups messages by other party and counts unread", async () => {
    db.select
      .mockReturnValueOnce(chain([message()])) // messages query
      .mockReturnValueOnce(chain([parent()])) // getName(parent)
      .mockReturnValueOnce(chain([{ student: { firstName: "Mia", lastName: "Diaz" } }])); // student name lookup

    const result = await listThreadsForUser(1, "staff");

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      recipientId: 2,
      recipientType: "parent",
      recipientName: "Isabella Cruz",
      studentName: "Mia Diaz",
      unreadCount: 0,
    });
  });

  it("counts unread messages sent to the user", async () => {
    db.select
      .mockReturnValueOnce(chain([message({ recipientId: 1, recipientType: "staff", senderId: 2, senderType: "parent", readAt: null })]))
      .mockReturnValueOnce(chain([parent()]))
      .mockReturnValueOnce(chain([])); // no student link

    const result = await listThreadsForUser(1, "staff");

    expect(result[0].unreadCount).toBe(1);
    expect(result[0].studentName).toBeNull();
  });
});

describe("sendMessage", () => {
  it("sends a message when sender is not staff->parent", async () => {
    db.insert.mockReturnValueOnce(chain([message({ senderId: 2, senderType: "parent", recipientId: 1, recipientType: "staff" })]));
    db.select.mockReturnValueOnce(chain([staff()])); // getName(recipient's sender -> staff lookup for senderName)

    const result = await sendMessage({ senderId: 2, senderType: "parent", recipientId: 1, recipientType: "staff", content: "Hi" });

    expect(result.ok).toBe(true);
  });

  it("allows a non-elevated staff member to message any parent", async () => {
    db.select
      .mockReturnValueOnce(chain([staff({ role: "lead_teacher" })])) // sender lookup
      .mockReturnValueOnce(chain([staff()])); // getName for senderName
    db.insert.mockReturnValueOnce(chain([message()]));

    const result = await sendMessage({ senderId: 1, senderType: "staff", recipientId: 2, recipientType: "parent", content: "Hi" });

    expect(result.ok).toBe(true);
    expect(db.insert).toHaveBeenCalledTimes(1);
  });

  it("rejects an elevated teacher with no classroom assignment", async () => {
    db.select.mockReturnValueOnce(chain([staff({ role: "elevated_teacher", classroomId: null })]));

    const result = await sendMessage({ senderId: 1, senderType: "staff", recipientId: 2, recipientType: "parent", content: "Hi" });

    expect(result).toEqual({ ok: false, reason: "no_classroom" });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("rejects an elevated teacher messaging a parent outside their classroom", async () => {
    db.select
      .mockReturnValueOnce(chain([staff({ role: "elevated_teacher", classroomId: 9 })])) // sender lookup
      .mockReturnValueOnce(chain([{ id: 50 }])) // classroom students
      .mockReturnValueOnce(chain([{ parentId: 999 }])); // parent links, recipient not among them

    const result = await sendMessage({ senderId: 1, senderType: "staff", recipientId: 2, recipientType: "parent", content: "Hi" });

    expect(result).toEqual({ ok: false, reason: "out_of_scope" });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("allows an elevated teacher messaging a parent within their classroom", async () => {
    db.select
      .mockReturnValueOnce(chain([staff({ role: "elevated_teacher", classroomId: 9 })])) // sender lookup
      .mockReturnValueOnce(chain([{ id: 50 }])) // classroom students
      .mockReturnValueOnce(chain([{ parentId: 2 }])) // parent links, recipient matches
      .mockReturnValueOnce(chain([staff({ role: "elevated_teacher" })])); // getName for senderName
    db.insert.mockReturnValueOnce(chain([message()]));

    const result = await sendMessage({ senderId: 1, senderType: "staff", recipientId: 2, recipientType: "parent", content: "Hi" });

    expect(result.ok).toBe(true);
  });
});

describe("getThreadMessages", () => {
  it("returns messages between the two parties with sender names resolved", async () => {
    db.select
      .mockReturnValueOnce(chain([message()])) // messages query
      .mockReturnValueOnce(chain([staff()])); // getName for the single message's sender

    const result = await getThreadMessages(1, "staff", 2, "parent");

    expect(result).toHaveLength(1);
    expect(result[0].senderName).toBe("Priya Shah");
  });
});

describe("createAnnouncement", () => {
  it("creates the announcement and resolves the staff name", async () => {
    db.insert.mockReturnValueOnce(chain([{ id: 1, staffId: 1, target: "all_families", classroomId: null, content: "Reminder", sentAt: new Date("2024-01-01T00:00:00Z") }]));
    db.select.mockReturnValueOnce(chain([staff()]));

    const result = await createAnnouncement({ staffId: 1, target: "all_families", content: "Reminder" });

    expect(result.staffName).toBe("Priya Shah");
  });
});

describe("listAnnouncements", () => {
  it("maps joined rows to DTOs", async () => {
    db.select.mockReturnValueOnce(chain([{
      ann: { id: 1, staffId: 1, target: "all_families", classroomId: null, content: "Reminder", sentAt: new Date("2024-01-01T00:00:00Z") },
      staff: staff(),
    }]));

    const result = await listAnnouncements();

    expect(result).toHaveLength(1);
    expect(result[0].staffName).toBe("Priya Shah");
  });
});
