import {
  db,
  conversationsTable,
  conversationParticipantsTable,
  conversationMessagesTable,
  studentParentsTable,
  staffTable,
} from "@workspace/db";
import { eq, and, inArray, isNull } from "drizzle-orm";
import { logger } from "../../lib/logger";

export type CreateConversationResult =
  | { ok: true; id: number; existing: boolean }
  | { ok: false; status: 400 | 404; error: string };

const ADMIN_ROLES = new Set(["administrator", "super_admin"]);

function staffGroupForRole(role: string): "admin" | "teacher" {
  return ADMIN_ROLES.has(role) ? "admin" : "teacher";
}

// Appends a message to a conversation and bumps its lastMessageAt, when content is provided.
async function appendMessageAndTouch(
  conversationId: number,
  senderId: number,
  senderType: "staff" | "parent",
  content: string | undefined,
): Promise<void> {
  if (!content) return;
  await db.insert(conversationMessagesTable).values({ conversationId, senderId, senderType, content });
  await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, conversationId));
}

// Adds every administrator/super_admin staff member as a participant.
async function addAllAdminParticipants(conversationId: number): Promise<void> {
  const adminStaff = await db.select().from(staffTable).where(inArray(staffTable.role, ["administrator", "super_admin"]));
  if (adminStaff.length > 0) {
    await db.insert(conversationParticipantsTable).values(
      adminStaff.map((s) => ({ conversationId, participantId: s.id, participantType: "staff" as const })),
    );
  }
}

// Adds a participant unless they're already in the conversation.
async function ensureParticipant(conversationId: number, participantId: number, participantType: "staff" | "parent"): Promise<void> {
  const [already] = await db.select().from(conversationParticipantsTable).where(
    and(
      eq(conversationParticipantsTable.conversationId, conversationId),
      eq(conversationParticipantsTable.participantId, participantId),
      eq(conversationParticipantsTable.participantType, participantType),
    ),
  );
  if (!already) {
    await db.insert(conversationParticipantsTable).values({ conversationId, participantId, participantType });
  }
}

// Finds the staff_admin (non-student) thread a given staff member belongs to, if any.
async function findStaffAdminThreadFor(staffId: number): Promise<number | undefined> {
  const rows = await db
    .select({ convId: conversationParticipantsTable.conversationId })
    .from(conversationParticipantsTable)
    .innerJoin(conversationsTable, eq(conversationsTable.id, conversationParticipantsTable.conversationId))
    .where(
      and(
        eq(conversationParticipantsTable.participantId, staffId),
        eq(conversationParticipantsTable.participantType, "staff"),
        eq(conversationsTable.staffGroup, "staff_admin"),
        isNull(conversationsTable.studentId),
      ),
    );
  return rows[0]?.convId;
}

// ── 1. Staff → Admin group (no student) ───────────────────────────────
async function createStaffAdminGroupThread(staffId: number, content: string | undefined): Promise<CreateConversationResult> {
  const existingConvId = await findStaffAdminThreadFor(staffId);
  if (existingConvId) {
    await appendMessageAndTouch(existingConvId, staffId, "staff", content);
    return { ok: true, id: existingConvId, existing: true };
  }

  const [conv] = await db.insert(conversationsTable).values({ studentId: null, staffGroup: "staff_admin" }).returning();
  await db.insert(conversationParticipantsTable).values({ conversationId: conv.id, participantId: staffId, participantType: "staff" });
  await addAllAdminParticipants(conv.id);
  await appendMessageAndTouch(conv.id, staffId, "staff", content);

  logger.info({ convId: conv.id, staffId }, "Staff→Admin group conversation created");
  return { ok: true, id: conv.id, existing: false };
}

// ── 2a. Admin → Teacher/Lead Teacher: staff_admin group thread ─────────
async function createAdminToTeacherThread(staffId: number, targetStaffId: number, content: string | undefined): Promise<CreateConversationResult> {
  const existingConvId = await findStaffAdminThreadFor(targetStaffId);
  if (existingConvId) {
    await appendMessageAndTouch(existingConvId, staffId, "staff", content);
    return { ok: true, id: existingConvId, existing: true };
  }

  const [conv] = await db.insert(conversationsTable).values({ studentId: null, staffGroup: "staff_admin" }).returning();
  await db.insert(conversationParticipantsTable).values({ conversationId: conv.id, participantId: targetStaffId, participantType: "staff" });
  await addAllAdminParticipants(conv.id);
  await appendMessageAndTouch(conv.id, staffId, "staff", content);

  logger.info({ convId: conv.id, staffId, targetStaffId }, "Admin→Teacher group conversation created");
  return { ok: true, id: conv.id, existing: false };
}

// ── 2b. All other staff-to-staff cases: staff_direct 1-to-1 ────────────
async function createStaffDirectThread(staffId: number, targetStaffId: number, content: string | undefined): Promise<CreateConversationResult> {
  const myConvIds = await db
    .select({ convId: conversationParticipantsTable.conversationId })
    .from(conversationParticipantsTable)
    .innerJoin(conversationsTable, eq(conversationsTable.id, conversationParticipantsTable.conversationId))
    .where(
      and(
        eq(conversationParticipantsTable.participantId, staffId),
        eq(conversationParticipantsTable.participantType, "staff"),
        eq(conversationsTable.staffGroup, "staff_direct"),
        isNull(conversationsTable.studentId),
      ),
    );

  let existingConvId: number | undefined;
  if (myConvIds.length > 0) {
    const ids = myConvIds.map((r) => r.convId);
    const [match] = await db
      .select({ convId: conversationParticipantsTable.conversationId })
      .from(conversationParticipantsTable)
      .where(
        and(
          inArray(conversationParticipantsTable.conversationId, ids),
          eq(conversationParticipantsTable.participantId, targetStaffId),
          eq(conversationParticipantsTable.participantType, "staff"),
        ),
      )
      .limit(1);
    existingConvId = match?.convId;
  }

  if (existingConvId) {
    await appendMessageAndTouch(existingConvId, staffId, "staff", content);
    return { ok: true, id: existingConvId, existing: true };
  }

  const [conv] = await db.insert(conversationsTable).values({ studentId: null, staffGroup: "staff_direct" }).returning();
  await db.insert(conversationParticipantsTable).values([
    { conversationId: conv.id, participantId: staffId, participantType: "staff" },
    { conversationId: conv.id, participantId: targetStaffId, participantType: "staff" },
  ]);
  await appendMessageAndTouch(conv.id, staffId, "staff", content);

  logger.info({ convId: conv.id, staffId, targetStaffId }, "Staff direct conversation created");
  return { ok: true, id: conv.id, existing: false };
}

// ── 2. Staff → Staff: looks up both roles, then delegates to 2a or 2b ──
async function createStaffToStaffThread(staffId: number, targetStaffId: number, content: string | undefined): Promise<CreateConversationResult> {
  const [initiatorRow] = await db.select().from(staffTable).where(eq(staffTable.id, staffId));
  const [targetRow] = await db.select().from(staffTable).where(eq(staffTable.id, targetStaffId));

  if (!initiatorRow || !targetRow) {
    return { ok: false, status: 404, error: "Staff not found" };
  }

  const initiatorIsAdmin = ADMIN_ROLES.has(initiatorRow.role);
  const targetIsAdmin = ADMIN_ROLES.has(targetRow.role);

  if (initiatorIsAdmin && !targetIsAdmin) {
    return createAdminToTeacherThread(staffId, targetStaffId, content);
  }
  return createStaffDirectThread(staffId, targetStaffId, content);
}

// ── 3. Parent-initiated path: always admin group, tied to a student ────
async function createParentInitiatedStudentThread(parentId: number, studentId: number, content: string | undefined): Promise<CreateConversationResult> {
  const staffGroup = "admin";

  const [existingConv] = await db
    .select()
    .from(conversationsTable)
    .where(and(eq(conversationsTable.studentId, studentId), eq(conversationsTable.staffGroup, staffGroup)))
    .orderBy(conversationsTable.id)
    .limit(1);

  if (existingConv) {
    await ensureParticipant(existingConv.id, parentId, "parent");
    await appendMessageAndTouch(existingConv.id, parentId, "parent", content);
    return { ok: true, id: existingConv.id, existing: true };
  }

  const [conv] = await db.insert(conversationsTable).values({ studentId, staffGroup }).returning();
  await addAllAdminParticipants(conv.id);

  const parentLinks = await db
    .select({ parentId: studentParentsTable.parentId })
    .from(studentParentsTable)
    .where(eq(studentParentsTable.studentId, studentId));
  if (parentLinks.length > 0) {
    await db.insert(conversationParticipantsTable).values(
      parentLinks.map((l) => ({ conversationId: conv.id, participantId: l.parentId, participantType: "parent" as const })),
    );
  }
  await appendMessageAndTouch(conv.id, parentId, "parent", content);

  logger.info({ convId: conv.id, studentId, parentId }, "Admin group conversation created by parent");
  return { ok: true, id: conv.id, existing: false };
}

// ── 4. Staff-initiated student thread (teacher ↔ parents) ──────────────
async function createStaffInitiatedStudentThread(staffId: number, studentId: number, content: string | undefined): Promise<CreateConversationResult> {
  const [staffRow] = await db.select().from(staffTable).where(eq(staffTable.id, staffId));
  if (!staffRow) {
    return { ok: false, status: 404, error: "Staff not found" };
  }
  const staffGroup = staffGroupForRole(staffRow.role);

  const [existingConv] = await db
    .select()
    .from(conversationsTable)
    .where(and(eq(conversationsTable.studentId, studentId), eq(conversationsTable.staffGroup, staffGroup)))
    .orderBy(conversationsTable.id)
    .limit(1);

  if (existingConv) {
    await ensureParticipant(existingConv.id, staffId, "staff");
    await appendMessageAndTouch(existingConv.id, staffId, "staff", content);
    return { ok: true, id: existingConv.id, existing: true };
  }

  const [conv] = await db.insert(conversationsTable).values({ studentId, staffGroup }).returning();
  await db.insert(conversationParticipantsTable).values({ conversationId: conv.id, participantId: staffId, participantType: "staff" });

  const parentLinks = await db
    .select({ parentId: studentParentsTable.parentId })
    .from(studentParentsTable)
    .where(eq(studentParentsTable.studentId, studentId));
  if (parentLinks.length > 0) {
    await db.insert(conversationParticipantsTable).values(
      parentLinks.map((l) => ({ conversationId: conv.id, participantId: l.parentId, participantType: "parent" as const })),
    );
  }
  await appendMessageAndTouch(conv.id, staffId, "staff", content);

  logger.info({ convId: conv.id, studentId, staffId }, "Student conversation created");
  return { ok: true, id: conv.id, existing: false };
}

// Dispatches to the right thread-creation strategy based on which fields are present.
export async function createOrFindConversation(input: {
  staffId?: number;
  parentId?: number;
  studentId?: number;
  targetStaffId?: number;
  adminGroup?: boolean;
  content?: string;
}): Promise<CreateConversationResult> {
  const { staffId, parentId, studentId, targetStaffId, adminGroup, content } = input;

  if (staffId && adminGroup && !studentId) {
    return createStaffAdminGroupThread(staffId, content);
  }
  if (staffId && targetStaffId && !studentId) {
    return createStaffToStaffThread(staffId, targetStaffId, content);
  }
  if (parentId && !staffId && studentId) {
    return createParentInitiatedStudentThread(parentId, studentId, content);
  }
  if (!staffId) {
    return { ok: false, status: 400, error: "staffId, parentId, or targetStaffId required" };
  }
  if (!studentId) {
    return { ok: false, status: 400, error: "studentId required for student thread" };
  }
  return createStaffInitiatedStudentThread(staffId, studentId, content);
}
