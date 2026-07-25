import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  db,
  chain,
  conversationsTable,
  conversationParticipantsTable,
  conversationMessagesTable,
  studentsTable,
  parentsTable,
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
    studentsTable: {},
    parentsTable: {},
    staffTable: {},
  };
});

vi.mock("@workspace/db", () => ({
  db,
  conversationsTable,
  conversationParticipantsTable,
  conversationMessagesTable,
  studentsTable,
  parentsTable,
  staffTable,
}));

const {
  listConversationsForUser,
  getConversationMessages,
  postConversationMessage,
  markConversationRead,
} = await import("./conversations.service");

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

describe("listConversationsForUser", () => {
  it("returns [] when the user has no conversations", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await listConversationsForUser(1, "staff");

    expect(result).toEqual([]);
  });

  it("builds a summary for a staff-only thread with no student", async () => {
    db.select
      .mockReturnValueOnce(chain([{ conversationId: 1, lastReadAt: null }])) // participantRows
      .mockReturnValueOnce(chain([{ id: 1, studentId: null, staffGroup: "staff_direct", createdAt: new Date("2024-01-01T00:00:00Z"), lastMessageAt: new Date() }])) // conversations
      .mockReturnValueOnce(chain([{ content: "Hi", sentAt: new Date("2024-01-02T00:00:00Z") }])) // lastMsg
      .mockReturnValueOnce(chain([{ count: 2 }])) // unread
      .mockReturnValueOnce(chain([{ participantId: 9, participantType: "staff" }])) // participantList
      .mockReturnValueOnce(chain([staff({ id: 9 })])); // participant name lookup

    const result = await listConversationsForUser(1, "staff");

    expect(result).toEqual([{
      id: 1, studentId: null, studentName: null, staffGroup: "staff_direct",
      lastMessage: "Hi", lastMessageAt: "2024-01-02T00:00:00.000Z", unreadCount: 2,
      participants: [{ id: 9, type: "staff", name: "Priya Shah", role: "lead_teacher" }],
      createdAt: "2024-01-01T00:00:00.000Z",
    }]);
  });

  it("resolves student name and falls back lastMessageAt to createdAt when no messages exist", async () => {
    db.select
      .mockReturnValueOnce(chain([{ conversationId: 2, lastReadAt: new Date() }])) // participantRows
      .mockReturnValueOnce(chain([{ id: 2, studentId: 5, staffGroup: "admin", createdAt: new Date("2024-01-01T00:00:00Z"), lastMessageAt: null }])) // conversations
      .mockReturnValueOnce(chain([{ firstName: "Mia", lastName: "Diaz" }])) // student lookup
      .mockReturnValueOnce(chain([])) // lastMsg -> none
      .mockReturnValueOnce(chain([{ count: 0 }])) // unread
      .mockReturnValueOnce(chain([{ participantId: 2, participantType: "parent" }])) // participantList
      .mockReturnValueOnce(chain([{ firstName: "Isabella", lastName: "Cruz" }])); // parent lookup

    const result = await listConversationsForUser(2, "parent");

    expect(result[0].studentName).toBe("Mia Diaz");
    expect(result[0].lastMessage).toBeNull();
    expect(result[0].lastMessageAt).toBe("2024-01-01T00:00:00.000Z");
    expect(result[0].participants).toEqual([{ id: 2, type: "parent", name: "Isabella Cruz", role: null }]);
  });
});

describe("getConversationMessages", () => {
  it("resolves sender names for each message", async () => {
    db.select
      .mockReturnValueOnce(chain([{ id: 1, conversationId: 5, senderId: 1, senderType: "staff", content: "Hi", sentAt: new Date("2024-01-01T00:00:00Z") }])) // messages
      .mockReturnValueOnce(chain([staff()])); // getSenderName

    const result = await getConversationMessages(5);

    expect(result).toEqual([{
      id: 1, conversationId: 5, senderId: 1, senderType: "staff", senderName: "Priya Shah",
      content: "Hi", sentAt: "2024-01-01T00:00:00.000Z",
    }]);
  });
});

describe("postConversationMessage", () => {
  it("rejects a sender who isn't a participant", async () => {
    db.select.mockReturnValueOnce(chain([])); // participant check -> none

    const result = await postConversationMessage(5, 1, "staff", "Hi");

    expect(result).toEqual({ ok: false, status: 403, error: "Not a participant in this conversation" });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("inserts the message and resolves the sender name", async () => {
    db.select
      .mockReturnValueOnce(chain([{ id: 1 }])) // participant check -> found
      .mockReturnValueOnce(chain([staff()])); // getSenderName
    db.insert.mockReturnValueOnce(chain([{ id: 2, conversationId: 5, senderId: 1, senderType: "staff", content: "Hi", sentAt: new Date("2024-01-01T00:00:00Z") }]));

    const result = await postConversationMessage(5, 1, "staff", "Hi");

    expect(result).toEqual({
      ok: true,
      message: { id: 2, conversationId: 5, senderId: 1, senderType: "staff", senderName: "Priya Shah", content: "Hi", sentAt: "2024-01-01T00:00:00.000Z" },
    });
    expect(db.update).toHaveBeenCalledTimes(1);
  });
});

describe("markConversationRead", () => {
  it("updates the participant's lastReadAt", async () => {
    await markConversationRead(5, 1, "staff");

    expect(db.update).toHaveBeenCalledTimes(1);
  });
});
