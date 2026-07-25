import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  db,
  chain,
  studentsTable,
  classroomsTable,
  attendanceTable,
  billingPlansTable,
  studentBillingPlansTable,
  parentsTable,
  studentParentsTable,
  authorizedPickupsTable,
  auditLogTable,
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
    },
    chain,
    studentsTable: {},
    classroomsTable: {},
    attendanceTable: {},
    billingPlansTable: {},
    studentBillingPlansTable: {},
    parentsTable: {},
    studentParentsTable: {},
    authorizedPickupsTable: {},
    auditLogTable: {},
  };
});

vi.mock("@workspace/db", () => ({
  db,
  studentsTable,
  classroomsTable,
  attendanceTable,
  billingPlansTable,
  studentBillingPlansTable,
  parentsTable,
  studentParentsTable,
  authorizedPickupsTable,
  auditLogTable,
}));

const {
  calcAgeMonths,
  listStudents,
  createStudent,
  updateStudent,
  withdrawStudent,
  getStudentDetail,
  assignBillingPlan,
} = await import("./students.service");

const student = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 5,
  firstName: "Mia",
  lastName: "Diaz",
  dateOfBirth: "2022-01-01",
  enrollmentDate: "2023-01-01",
  classroomId: 1,
  status: "active",
  withdrawalDate: null,
  ...overrides,
});

const classroom = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  name: "Sunflower Room",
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

describe("calcAgeMonths", () => {
  it("computes whole months between dob and now", () => {
    const now = new Date();
    // Day 15 avoids UTC-parse/local-timezone day-boundary shifts across a month.
    const dob = `${now.getFullYear() - 1}-${String(now.getMonth() + 1).padStart(2, "0")}-15`;
    expect(calcAgeMonths(dob)).toBe(12);
  });
});

describe("listStudents", () => {
  it("maps students with classroom and check-in status", async () => {
    db.select
      .mockReturnValueOnce(chain([{ student: student(), classroom: classroom() }])) // students query
      .mockReturnValueOnce(chain([{ checkInTime: new Date("2024-01-01T08:00:00Z"), checkOutTime: null }])); // attendance

    const result = await listStudents({});

    expect(result).toHaveLength(1);
    expect(result[0].isCheckedIn).toBe(true);
    expect(result[0].classroomName).toBe("Sunflower Room");
  });

  it("filters by status=checked_in", async () => {
    db.select
      .mockReturnValueOnce(chain([
        { student: student({ id: 5 }), classroom: classroom() },
        { student: student({ id: 6 }), classroom: classroom() },
      ]))
      .mockReturnValueOnce(chain([{ checkInTime: new Date(), checkOutTime: null }])) // student 5: checked in
      .mockReturnValueOnce(chain([])); // student 6: not checked in

    const result = await listStudents({ status: "checked_in" });

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(5);
  });

  it("includes status and withdrawalDate on each student", async () => {
    db.select
      .mockReturnValueOnce(chain([{ student: student({ status: "withdrawn", withdrawalDate: "2024-06-01" }), classroom: classroom() }]))
      .mockReturnValueOnce(chain([]));

    const result = await listStudents({ enrollmentStatus: "all" });

    expect(result[0].status).toBe("withdrawn");
    expect(result[0].withdrawalDate).toBe("2024-06-01");
  });

  it("defaults to filtering by active enrollment status when none is given", async () => {
    const studentsQuery = chain([]);
    db.select.mockReturnValueOnce(studentsQuery);

    await listStudents({});

    expect(studentsQuery.where).toHaveBeenCalledWith(expect.anything());
  });

  it("skips the enrollment status filter when 'all' is requested", async () => {
    const studentsQuery = chain([]);
    db.select.mockReturnValueOnce(studentsQuery);

    await listStudents({ enrollmentStatus: "all" });

    expect(studentsQuery.where).toHaveBeenCalledWith(undefined);
  });
});

describe("createStudent", () => {
  it("creates the student and resolves classroom name", async () => {
    db.insert.mockReturnValueOnce(chain([student()]));
    db.select.mockReturnValueOnce(chain([classroom()]));

    const result = await createStudent({ firstName: "Mia", lastName: "Diaz", dateOfBirth: "2022-01-01", classroomId: 1, enrollmentDate: "2023-01-01" });

    expect(result.classroomName).toBe("Sunflower Room");
    expect(result.isCheckedIn).toBe(false);
  });
});

describe("updateStudent", () => {
  it("returns null when the student does not exist", async () => {
    db.update.mockReturnValueOnce(chain([]));

    const result = await updateStudent(999, { firstName: "Renamed" });

    expect(result).toBeNull();
  });

  it("only sets the fields that were provided and resolves the classroom", async () => {
    db.update.mockReturnValueOnce(chain([student({ firstName: "Renamed" })]));
    db.select
      .mockReturnValueOnce(chain([classroom()])) // classroom lookup
      .mockReturnValueOnce(chain([])); // check-in status lookup

    const result = await updateStudent(5, { firstName: "Renamed" });

    expect(result?.firstName).toBe("Renamed");
    expect(result?.classroomName).toBe("Sunflower Room");
  });
});

describe("withdrawStudent", () => {
  it("returns null when the student does not exist", async () => {
    db.update.mockReturnValueOnce(chain([]));

    const result = await withdrawStudent(999, { staffId: 1, withdrawalDate: "2024-06-01" });

    expect(result).toBeNull();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("sets status to withdrawn, records the date, and audit-logs the action", async () => {
    db.update.mockReturnValueOnce(chain([student({ status: "withdrawn", withdrawalDate: "2024-06-01" })]));
    db.select
      .mockReturnValueOnce(chain([classroom()])) // classroom lookup
      .mockReturnValueOnce(chain([])); // check-in status lookup

    const result = await withdrawStudent(5, { staffId: 1, withdrawalDate: "2024-06-01", reason: "Moved away" });

    expect(result?.status).toBe("withdrawn");
    expect(result?.withdrawalDate).toBe("2024-06-01");
    expect(db.insert).toHaveBeenCalledTimes(1); // audit log entry
  });
});

describe("getStudentDetail", () => {
  it("returns null when the student does not exist", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await getStudentDetail(999);

    expect(result).toBeNull();
  });

  it("assembles the full student profile", async () => {
    db.select
      .mockReturnValueOnce(chain([student()])) // student lookup
      .mockReturnValueOnce(chain([classroom()])) // classroom lookup
      .mockReturnValueOnce(chain([{ parent: { id: 2, firstName: "Isabella", lastName: "Cruz", email: "i@example.com", phone: "555", notificationPush: true, notificationSms: false, notificationEmail: true }, relationship: "mother" }])) // parent links
      .mockReturnValueOnce(chain([{ id: 1, name: "Grandma", relationship: "grandparent", idFileName: "id.png" }])) // pickups
      .mockReturnValueOnce(chain([{ sbp: { billingPlanId: 3, snapshotName: null, snapshotRateCents: null, snapshotCycle: null }, plan: { name: "Full Time", rateCents: 50000, cycle: "monthly" } }])) // billing plan link
      .mockReturnValueOnce(chain([])); // attendance (check-in status)

    const result = await getStudentDetail(5);

    expect(result?.parents).toEqual([{
      id: 2, firstName: "Isabella", lastName: "Cruz", email: "i@example.com", phone: "555",
      relationship: "mother", notificationPush: true, notificationSms: false, notificationEmail: true,
    }]);
    expect(result?.authorizedPickups).toEqual([{ id: 1, name: "Grandma", relationship: "grandparent", idFileName: "id.png" }]);
    expect(result?.billingPlan).toEqual({ id: 3, name: "Full Time", rateCents: 50000, cycle: "monthly" });
  });
});

describe("assignBillingPlan", () => {
  it("returns null when the billing plan template does not exist", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await assignBillingPlan(5, 999);

    expect(result).toBeNull();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("snapshots the plan template onto the student assignment", async () => {
    db.select.mockReturnValueOnce(chain([{ id: 3, name: "Full Time", rateCents: 50000, cycle: "monthly" }]));
    db.insert.mockReturnValueOnce(chain([{
      id: 10, studentId: 5, billingPlanId: 3, assignedDate: "2024-01-01",
      snapshotName: "Full Time", snapshotRateCents: 50000, snapshotCycle: "monthly",
    }]));

    const result = await assignBillingPlan(5, 3);

    expect(result).toEqual({
      id: 10, studentId: 5, billingPlanId: 3, assignedDate: "2024-01-01",
      name: "Full Time", rateCents: 50000, cycle: "monthly",
    });
  });
});
