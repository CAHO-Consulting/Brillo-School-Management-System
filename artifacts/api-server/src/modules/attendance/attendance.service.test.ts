import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const {
  db,
  chain,
  attendanceTable,
  studentsTable,
  schoolsTable,
  feePlansTable,
  invoicesTable,
  invoiceLineItemsTable,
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
    attendanceTable: {},
    studentsTable: {},
    schoolsTable: {},
    feePlansTable: {},
    invoicesTable: {},
    invoiceLineItemsTable: {},
  };
});

vi.mock("@workspace/db", () => ({
  db,
  attendanceTable,
  studentsTable,
  schoolsTable,
  feePlansTable,
  invoicesTable,
  invoiceLineItemsTable,
}));

vi.mock("../../lib/logger", () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

const {
  checkInStudent,
  checkOutStudent,
  logAbsence,
  listClassroomAttendance,
  getStudentAttendanceStatus,
  listTodayAttendance,
} = await import("./attendance.service");

const student = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 5,
  firstName: "Mia",
  lastName: "Diaz",
  classroomId: 1,
  ...overrides,
});

const attendance = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  studentId: 5,
  date: "2024-01-01",
  checkInTime: null,
  checkOutTime: null,
  dropOffPerson: null,
  pickupPerson: null,
  pickupAuthorized: null,
  absenceReason: null,
  ...overrides,
});

beforeEach(() => {
  db.select.mockReset();
  db.insert.mockReset();
  db.update.mockReset();
  db.select.mockReturnValue(chain([]));
  db.insert.mockReturnValue(chain([]));
  db.update.mockReturnValue(chain([]));
  vi.useRealTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("checkInStudent", () => {
  it("creates a new record when none exists for today", async () => {
    db.select
      .mockReturnValueOnce(chain([])) // existing check
      .mockReturnValueOnce(chain([student()])); // student lookup
    db.insert.mockReturnValueOnce(chain([attendance({ checkInTime: new Date("2024-01-01T08:00:00Z") })]));

    const result = await checkInStudent(5, "Grandma");

    expect(db.insert).toHaveBeenCalledTimes(1);
    expect(db.update).not.toHaveBeenCalled();
    expect(result.studentId).toBe(5);
    expect(result.studentName).toBe("Mia Diaz");
    expect(result.checkInTime).toBe("2024-01-01T08:00:00.000Z");
  });

  it("updates the existing record when one exists for today", async () => {
    db.select
      .mockReturnValueOnce(chain([attendance()])) // existing check
      .mockReturnValueOnce(chain([student()])); // student lookup
    db.update.mockReturnValueOnce(chain([attendance({ checkInTime: new Date("2024-01-01T08:00:00Z") })]));

    const result = await checkInStudent(5, null);

    expect(db.update).toHaveBeenCalledTimes(1);
    expect(db.insert).not.toHaveBeenCalled();
    expect(result.checkInTime).toBe("2024-01-01T08:00:00.000Z");
  });
});

describe("checkOutStudent", () => {
  it("returns null when no check-in record exists for today", async () => {
    db.update.mockReturnValueOnce(chain([])); // .returning() -> []

    const result = await checkOutStudent(5, "Dad", true);

    expect(result).toBeNull();
  });

  it("returns the DTO with no late fee when checkout is within grace period", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2024, 0, 1, 10, 0, 0)); // 10am local, well before closing
    db.update.mockReturnValueOnce(chain([attendance({ checkOutTime: new Date() })]));
    db.select
      .mockReturnValueOnce(chain([student()])) // student lookup
      .mockReturnValueOnce(chain([{ closingHour: 18, latePickupGraceMinutes: 10 }])); // school

    const result = await checkOutStudent(5, "Dad", true);

    expect(result).not.toBeNull();
    expect(result!.latePickupFeeCents).toBeNull();
  });

  it("creates a late pickup fee when checkout is after the grace deadline", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2024, 0, 1, 22, 0, 0)); // 10pm local, well past any closing hour
    db.update.mockReturnValueOnce(chain([attendance({ checkOutTime: new Date() })]));
    db.select
      .mockReturnValueOnce(chain([student()])) // student lookup
      .mockReturnValueOnce(chain([{ closingHour: 18, latePickupGraceMinutes: 10 }])) // school
      .mockReturnValueOnce(chain([])) // existing fee check -> none
      .mockReturnValueOnce(chain([{ amountCents: 2500 }])); // fee plan
    db.insert
      .mockReturnValueOnce(chain([{ id: 42 }])) // invoice insert .returning()
      .mockReturnValueOnce(chain(undefined)); // line item insert

    const result = await checkOutStudent(5, "Dad", true);

    expect(result!.latePickupFeeCents).toBe(2500);
    expect(db.insert).toHaveBeenCalledTimes(2);
  });

  it("skips creating a duplicate fee when one already exists today", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2024, 0, 1, 22, 0, 0)); // 10pm local, well past any closing hour
    db.update.mockReturnValueOnce(chain([attendance({ checkOutTime: new Date() })]));
    db.select
      .mockReturnValueOnce(chain([student()])) // student lookup
      .mockReturnValueOnce(chain([{ closingHour: 18, latePickupGraceMinutes: 10 }])) // school
      .mockReturnValueOnce(chain([{ id: 1 }])); // existing fee found

    const result = await checkOutStudent(5, "Dad", true);

    expect(result!.latePickupFeeCents).toBeNull();
    expect(db.insert).not.toHaveBeenCalled();
  });
});

describe("logAbsence", () => {
  it("inserts a new record when none exists for today", async () => {
    db.select.mockReturnValueOnce(chain([]));

    await logAbsence(5, "Sick");

    expect(db.insert).toHaveBeenCalledTimes(1);
    expect(db.update).not.toHaveBeenCalled();
  });

  it("updates the existing record when one exists for today", async () => {
    db.select.mockReturnValueOnce(chain([attendance()]));

    await logAbsence(5, "Sick");

    expect(db.update).toHaveBeenCalledTimes(1);
    expect(db.insert).not.toHaveBeenCalled();
  });
});

describe("listClassroomAttendance", () => {
  it("returns [] when the classroom has no students", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await listClassroomAttendance(1, "2024-01-01");

    expect(result).toEqual([]);
    expect(db.select).toHaveBeenCalledTimes(1);
  });

  it("maps students to attendance records, defaulting missing ones", async () => {
    db.select
      .mockReturnValueOnce(chain([student(), student({ id: 6, firstName: "Leo" })]))
      .mockReturnValueOnce(chain([attendance({ studentId: 5 })]));

    const result = await listClassroomAttendance(1, "2024-01-01");

    expect(result).toHaveLength(2);
    expect(result[0].studentId).toBe(5);
    expect(result[1]).toMatchObject({ studentId: 6, id: null, firstName: "Leo" });
  });
});

describe("getStudentAttendanceStatus", () => {
  it("returns not_here when no record exists for today", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await getStudentAttendanceStatus(5);

    expect(result.status).toBe("not_here");
    expect(result.studentId).toBe(5);
  });

  it("returns checked_in when checkInTime is set but not checkOutTime", async () => {
    db.select.mockReturnValueOnce(chain([attendance({ checkInTime: new Date("2024-01-01T08:00:00Z") })]));

    const result = await getStudentAttendanceStatus(5);

    expect(result.status).toBe("checked_in");
  });

  it("returns checked_out when checkOutTime is set", async () => {
    db.select.mockReturnValueOnce(chain([attendance({
      checkInTime: new Date("2024-01-01T08:00:00Z"),
      checkOutTime: new Date("2024-01-01T17:00:00Z"),
    })]));

    const result = await getStudentAttendanceStatus(5);

    expect(result.status).toBe("checked_out");
  });

  it("returns absent when only absenceReason is set", async () => {
    db.select.mockReturnValueOnce(chain([attendance({ absenceReason: "Sick" })]));

    const result = await getStudentAttendanceStatus(5);

    expect(result.status).toBe("absent");
  });
});

describe("listTodayAttendance", () => {
  it("maps joined attendance+student rows to DTOs", async () => {
    db.select.mockReturnValueOnce(chain([{ att: attendance(), student: student() }]));

    const result = await listTodayAttendance();

    expect(result).toHaveLength(1);
    expect(result[0].studentName).toBe("Mia Diaz");
  });
});
