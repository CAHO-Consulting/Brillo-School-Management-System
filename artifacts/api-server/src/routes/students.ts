import { Router, type IRouter } from "express";
import { db, studentsTable, classroomsTable, parentsTable, studentParentsTable, authorizedPickupsTable, attendanceTable, billingPlansTable, studentBillingPlansTable, staffTable } from "@workspace/db";
import { eq, and, sql, inArray, or } from "drizzle-orm";
import {
  CreateStudentBody, AddStudentParentBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function calcAgeMonths(dob: string): number {
  const birth = new Date(dob);
  const now = new Date();
  return (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
}

async function getStudentCheckInStatus(studentId: number) {
  const today = new Date().toISOString().slice(0, 10);
  const [att] = await db.select().from(attendanceTable)
    .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)));
  return {
    isCheckedIn: !!(att?.checkInTime && !att?.checkOutTime),
    checkInTime: att?.checkInTime?.toISOString() ?? null,
  };
}

router.get("/students", async (req, res): Promise<void> => {
  const classroomId = req.query.classroom_id ? Number(req.query.classroom_id) : undefined;
  const status = req.query.status as string | undefined;

  let students = await db.select({
    student: studentsTable,
    classroom: classroomsTable,
  })
    .from(studentsTable)
    .leftJoin(classroomsTable, eq(studentsTable.classroomId, classroomsTable.id))
    .where(classroomId ? eq(studentsTable.classroomId, classroomId) : undefined);

  const today = new Date().toISOString().slice(0, 10);
  const result = await Promise.all(students.map(async ({ student, classroom }) => {
    const [att] = await db.select().from(attendanceTable)
      .where(and(eq(attendanceTable.studentId, student.id), eq(attendanceTable.date, today)));
    const isCheckedIn = !!(att?.checkInTime && !att?.checkOutTime);

    return {
      id: student.id,
      firstName: student.firstName,
      lastName: student.lastName,
      dateOfBirth: student.dateOfBirth,
      enrollmentDate: student.enrollmentDate,
      classroomId: student.classroomId,
      classroomName: classroom?.name ?? "",
      isCheckedIn,
      checkInTime: att?.checkInTime?.toISOString() ?? null,
      ageMonths: calcAgeMonths(student.dateOfBirth),
    };
  }));

  const filtered = status
    ? result.filter(s => status === "checked_in" ? s.isCheckedIn : !s.isCheckedIn)
    : result;

  res.json(filtered);
});

router.post("/students", async (req, res): Promise<void> => {
  const parsed = CreateStudentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const schoolId = 1;

  const [student] = await db.insert(studentsTable).values({
    schoolId,
    classroomId: parsed.data.classroomId,
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    dateOfBirth: parsed.data.dateOfBirth,
    enrollmentDate: parsed.data.enrollmentDate,
  }).returning();

  const [classroom] = await db.select().from(classroomsTable).where(eq(classroomsTable.id, student.classroomId));

  res.status(201).json({
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    dateOfBirth: student.dateOfBirth,
    enrollmentDate: student.enrollmentDate,
    classroomId: student.classroomId,
    classroomName: classroom?.name ?? "",
    isCheckedIn: false,
    checkInTime: null,
    ageMonths: calcAgeMonths(student.dateOfBirth),
  });
});

router.get("/students/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, id));
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }

  const [classroom] = await db.select().from(classroomsTable).where(eq(classroomsTable.id, student.classroomId));

  const parentLinks = await db.select({
    parent: parentsTable,
    relationship: studentParentsTable.relationship,
  })
    .from(studentParentsTable)
    .innerJoin(parentsTable, eq(studentParentsTable.parentId, parentsTable.id))
    .where(eq(studentParentsTable.studentId, id));

  const pickups = await db.select().from(authorizedPickupsTable).where(eq(authorizedPickupsTable.studentId, id));

  const [planLink] = await db.select({
    sbp: studentBillingPlansTable,
    plan: billingPlansTable,
  })
    .from(studentBillingPlansTable)
    .innerJoin(billingPlansTable, eq(studentBillingPlansTable.billingPlanId, billingPlansTable.id))
    .where(eq(studentBillingPlansTable.studentId, id))
    .orderBy(sql`${studentBillingPlansTable.assignedDate} DESC`)
    .limit(1);

  const { isCheckedIn, checkInTime } = await getStudentCheckInStatus(id);

  res.json({
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    dateOfBirth: student.dateOfBirth,
    enrollmentDate: student.enrollmentDate,
    classroomId: student.classroomId,
    classroomName: classroom?.name ?? "",
    isCheckedIn,
    checkInTime,
    ageMonths: calcAgeMonths(student.dateOfBirth),
    parents: parentLinks.map(({ parent, relationship }) => ({
      id: parent.id,
      firstName: parent.firstName,
      lastName: parent.lastName,
      email: parent.email,
      phone: parent.phone,
      relationship,
      notificationPush: parent.notificationPush,
      notificationSms: parent.notificationSms,
      notificationEmail: parent.notificationEmail,
    })),
    authorizedPickups: pickups.map(p => ({ id: p.id, name: p.name, relationship: p.relationship, idFileName: p.idFileName ?? null })),
    billingPlan: planLink ? {
      id: planLink.sbp.billingPlanId,
      name: planLink.sbp.snapshotName ?? planLink.plan.name,
      rateCents: planLink.sbp.snapshotRateCents ?? planLink.plan.rateCents,
      cycle: planLink.sbp.snapshotCycle ?? planLink.plan.cycle,
    } : null,
  });
});

// Assign (or reassign) a billing plan to a student — snapshots the template at this moment
router.post("/students/:id/billing-plan", async (req, res): Promise<void> => {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { billingPlanId } = req.body;
  if (!billingPlanId || isNaN(Number(billingPlanId))) {
    res.status(400).json({ error: "billingPlanId is required" }); return;
  }

  const [template] = await db.select().from(billingPlansTable).where(eq(billingPlansTable.id, Number(billingPlanId)));
  if (!template) { res.status(404).json({ error: "Billing plan not found" }); return; }

  const todayStr = new Date().toISOString().slice(0, 10);

  const [assignment] = await db.insert(studentBillingPlansTable).values({
    studentId,
    billingPlanId: template.id,
    assignedDate: todayStr,
    snapshotName: template.name,
    snapshotRateCents: template.rateCents,
    snapshotCycle: template.cycle,
  }).returning();

  res.status(201).json({
    id: assignment.id,
    studentId: assignment.studentId,
    billingPlanId: assignment.billingPlanId,
    assignedDate: assignment.assignedDate,
    name: assignment.snapshotName,
    rateCents: assignment.snapshotRateCents,
    cycle: assignment.snapshotCycle,
  });
});

router.post("/students/:id/parents", async (req, res): Promise<void> => {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = AddStudentParentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [parent] = await db.insert(parentsTable).values({
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    email: parsed.data.email,
    phone: parsed.data.phone,
  }).returning();

  await db.insert(studentParentsTable).values({
    studentId,
    parentId: parent.id,
    relationship: parsed.data.relationship,
  });

  res.status(201).json({ message: "Parent added successfully" });
});

router.delete("/students/:id/parents/:parentId", async (req, res): Promise<void> => {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const parentId = parseInt(Array.isArray(req.params.parentId) ? req.params.parentId[0] : req.params.parentId, 10);
  if (isNaN(studentId) || isNaN(parentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(studentParentsTable).where(
    and(eq(studentParentsTable.studentId, studentId), eq(studentParentsTable.parentId, parentId))
  );
  res.status(204).end();
});

router.get("/parents", async (_req, res): Promise<void> => {
  const parents = await db.select().from(parentsTable);
  res.json(parents.map(p => ({
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    email: p.email,
    phone: p.phone,
    notificationPush: p.notificationPush,
    notificationSms: p.notificationSms,
    notificationEmail: p.notificationEmail,
  })));
});

router.post("/students/:id/authorized-pickups", async (req, res): Promise<void> => {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { name, relationship, idFileName } = req.body;
  if (!name?.trim() || !relationship?.trim()) {
    res.status(400).json({ error: "name and relationship are required" }); return;
  }
  if (!idFileName?.trim()) {
    res.status(400).json({ error: "idFileName is required" }); return;
  }

  const [pickup] = await db.insert(authorizedPickupsTable).values({
    studentId,
    name: name.trim(),
    relationship: relationship.trim(),
    idFileName: idFileName.trim(),
  }).returning();

  res.status(201).json({ id: pickup.id, name: pickup.name, relationship: pickup.relationship, idFileName: pickup.idFileName });
});

router.delete("/authorized-pickups/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [deleted] = await db.delete(authorizedPickupsTable).where(eq(authorizedPickupsTable.id, id)).returning();
  if (!deleted) { res.status(404).json({ error: "Not found" }); return; }

  res.json({ success: true });
});

router.patch("/parents/:parentId/notifications", async (req, res): Promise<void> => {
  const parentId = parseInt(Array.isArray(req.params.parentId) ? req.params.parentId[0] : req.params.parentId, 10);
  if (isNaN(parentId)) { res.status(400).json({ error: "Invalid parentId" }); return; }

  const { notificationPush, notificationSms, notificationEmail } = req.body;
  const updates: Record<string, boolean> = {};
  if (typeof notificationPush === "boolean") updates.notificationPush = notificationPush;
  if (typeof notificationSms === "boolean") updates.notificationSms = notificationSms;
  if (typeof notificationEmail === "boolean") updates.notificationEmail = notificationEmail;

  if (Object.keys(updates).length === 0) { res.status(400).json({ error: "No valid fields" }); return; }

  const [updated] = await db.update(parentsTable).set(updates).where(eq(parentsTable.id, parentId)).returning();
  if (!updated) { res.status(404).json({ error: "Parent not found" }); return; }

  res.json({
    notificationPush: updated.notificationPush,
    notificationSms: updated.notificationSms,
    notificationEmail: updated.notificationEmail,
  });
});

router.get("/parents/:parentId/staff-contacts", async (req, res): Promise<void> => {
  const parentId = parseInt(Array.isArray(req.params.parentId) ? req.params.parentId[0] : req.params.parentId, 10);
  if (isNaN(parentId)) { res.status(400).json({ error: "Invalid parentId" }); return; }

  // Get all students linked to this parent
  const studentLinks = await db.select({ studentId: studentParentsTable.studentId })
    .from(studentParentsTable)
    .where(eq(studentParentsTable.parentId, parentId));
  const studentIds = studentLinks.map(l => l.studentId);

  // Get classrooms for those students
  let classroomIds: number[] = [];
  if (studentIds.length > 0) {
    const students = await db.select({ classroomId: studentsTable.classroomId, firstName: studentsTable.firstName, lastName: studentsTable.lastName, id: studentsTable.id })
      .from(studentsTable)
      .where(inArray(studentsTable.id, studentIds));
    classroomIds = students.filter(s => s.classroomId !== null).map(s => s.classroomId as number);
  }

  // Get lead teachers for those classrooms
  const teacherResults: { id: number; firstName: string; lastName: string; role: string; classroomId: number | null }[] = [];
  if (classroomIds.length > 0) {
    const teachers = await db.select({
      id: staffTable.id,
      firstName: staffTable.firstName,
      lastName: staffTable.lastName,
      role: staffTable.role,
      classroomId: staffTable.classroomId,
    }).from(staffTable)
      .where(and(
        inArray(staffTable.classroomId, classroomIds),
        or(eq(staffTable.role, "teacher"), eq(staffTable.role, "elevated_teacher"))
      ));
    teacherResults.push(...teachers);
  }

  // Get all administrators
  const admins = await db.select({
    id: staffTable.id,
    firstName: staffTable.firstName,
    lastName: staffTable.lastName,
    role: staffTable.role,
    classroomId: staffTable.classroomId,
  }).from(staffTable)
    .where(or(eq(staffTable.role, "administrator"), eq(staffTable.role, "super_admin")));

  // Deduplicate by id
  const seen = new Set<number>();
  const contacts: { id: number; firstName: string; lastName: string; role: string; classroomId: number | null }[] = [];
  for (const s of [...teacherResults, ...admins]) {
    if (!seen.has(s.id)) { seen.add(s.id); contacts.push(s); }
  }

  // Get classroom names
  const allClassroomIds = [...new Set(contacts.map(c => c.classroomId).filter(Boolean) as number[])];
  const classrooms = allClassroomIds.length > 0
    ? await db.select().from(classroomsTable).where(inArray(classroomsTable.id, allClassroomIds))
    : [];
  const classroomMap = new Map(classrooms.map(c => [c.id, c.name]));

  res.json(contacts.map(c => ({
    id: c.id,
    firstName: c.firstName,
    lastName: c.lastName,
    role: c.role,
    classroomName: c.classroomId ? (classroomMap.get(c.classroomId) ?? null) : null,
  })));
});

router.get("/classroom/:classroomId/contacts", async (req, res): Promise<void> => {
  const classroomId = parseInt(Array.isArray(req.params.classroomId) ? req.params.classroomId[0] : req.params.classroomId, 10);
  if (isNaN(classroomId)) { res.status(400).json({ error: "Invalid classroomId" }); return; }

  const students = await db.select().from(studentsTable).where(eq(studentsTable.classroomId, classroomId));

  const contacts = await Promise.all(students.map(async (student) => {
    const parentLinks = await db.select({
      parent: parentsTable,
      relationship: studentParentsTable.relationship,
    }).from(studentParentsTable)
      .innerJoin(parentsTable, eq(studentParentsTable.parentId, parentsTable.id))
      .where(eq(studentParentsTable.studentId, student.id));

    return {
      studentId: student.id,
      studentFirstName: student.firstName,
      studentLastName: student.lastName,
      parents: parentLinks.map(({ parent, relationship }) => ({
        id: parent.id,
        firstName: parent.firstName,
        lastName: parent.lastName,
        email: parent.email,
        phone: parent.phone,
        relationship,
      })),
    };
  }));

  res.json(contacts);
});

router.get("/parents/:parentId/students", async (req, res): Promise<void> => {
  const parentId = parseInt(Array.isArray(req.params.parentId) ? req.params.parentId[0] : req.params.parentId, 10);
  if (isNaN(parentId)) { res.status(400).json({ error: "Invalid parentId" }); return; }

  const rows = await db.select({
    student: studentsTable,
    classroom: classroomsTable,
  })
    .from(studentParentsTable)
    .innerJoin(studentsTable, eq(studentParentsTable.studentId, studentsTable.id))
    .leftJoin(classroomsTable, eq(studentsTable.classroomId, classroomsTable.id))
    .where(eq(studentParentsTable.parentId, parentId));

  res.json(rows.map(({ student, classroom }) => ({
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    classroomId: student.classroomId,
    classroomName: classroom?.name ?? "",
    dateOfBirth: student.dateOfBirth,
    enrollmentDate: student.enrollmentDate,
    ageMonths: calcAgeMonths(student.dateOfBirth),
  })));
});

export default router;
