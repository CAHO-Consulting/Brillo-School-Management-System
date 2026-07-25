import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, chain, staffTable, classroomsTable, clockRecordsTable } = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      from: vi.fn(() => obj),
      where: vi.fn(() => obj),
      orderBy: vi.fn(() => obj),
      limit: vi.fn(() => obj),
      leftJoin: vi.fn(() => obj),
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
      execute: vi.fn((_q?: unknown): Promise<{ rows: any[] }> => Promise.resolve({ rows: [{ id: 1 }] })),
    },
    chain,
    staffTable: {},
    classroomsTable: {},
    clockRecordsTable: {},
  };
});

vi.mock("@workspace/db", () => ({ db, staffTable, classroomsTable, clockRecordsTable }));

const { listStaff, createStaff, getStaffById, updateStaffRole } = await import("./staff.service");

const staff = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  firstName: "Elena",
  lastName: "Ruiz",
  email: "elena@example.com",
  phone: "555-1000",
  role: "teacher",
  classroomId: 3,
  startDate: "2023-01-01",
  ...overrides,
});

const classroom = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 3,
  name: "Sunflower Room",
  ...overrides,
});

beforeEach(() => {
  db.select.mockReset();
  db.insert.mockReset();
  db.update.mockReset();
  db.execute.mockReset();
  db.select.mockReturnValue(chain([]));
  db.insert.mockReturnValue(chain([]));
  db.update.mockReturnValue(chain([]));
  db.execute.mockReturnValue(Promise.resolve({ rows: [{ id: 1 }] }));
});

describe("listStaff", () => {
  it("attaches classroom name and clock status to each member", async () => {
    db.select
      .mockReturnValueOnce(chain([{ staff: staff(), classroom: classroom() }])) // members query
      .mockReturnValueOnce(chain([])); // getClockStatus -> not clocked in

    const result = await listStaff();

    expect(result).toEqual([{
      id: 1, firstName: "Elena", lastName: "Ruiz", email: "elena@example.com", phone: "555-1000",
      role: "teacher", classroomId: 3, classroomName: "Sunflower Room", startDate: "2023-01-01",
      isClockedIn: false, clockInTime: null,
    }]);
  });
});

describe("createStaff", () => {
  it("looks up the default school and resolves the assigned classroom", async () => {
    db.execute.mockReturnValueOnce(Promise.resolve({ rows: [{ id: 9 }] }));
    db.insert.mockReturnValueOnce(chain([staff()]));
    db.select.mockReturnValueOnce(chain([classroom()]));

    const result = await createStaff({ firstName: "Elena", lastName: "Ruiz", email: "elena@example.com", phone: "555-1000", role: "teacher", classroomId: 3, startDate: "2023-01-01" });

    expect(result.classroomName).toBe("Sunflower Room");
    expect(result.isClockedIn).toBe(false);
  });

  it("skips the classroom lookup when no classroom is assigned", async () => {
    db.insert.mockReturnValueOnce(chain([staff({ classroomId: null })]));

    const result = await createStaff({ firstName: "Elena", lastName: "Ruiz", email: "elena@example.com", phone: "555-1000", role: "teacher", startDate: "2023-01-01" });

    expect(result.classroomName).toBeNull();
    expect(db.select).not.toHaveBeenCalled();
  });
});

describe("getStaffById", () => {
  it("returns null when the staff member does not exist", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await getStaffById(999);

    expect(result).toBeNull();
  });

  it("returns the staff member with clock status", async () => {
    db.select
      .mockReturnValueOnce(chain([{ staff: staff(), classroom: classroom() }])) // staff+classroom lookup
      .mockReturnValueOnce(chain([{ clockIn: new Date("2024-01-01T08:00:00Z"), clockOut: null }])); // open clock record

    const result = await getStaffById(1);

    expect(result?.isClockedIn).toBe(true);
    expect(result?.clockInTime).toBe("2024-01-01T08:00:00.000Z");
  });
});

describe("updateStaffRole", () => {
  it("returns null when the staff member does not exist", async () => {
    db.update.mockReturnValueOnce(chain([]));

    const result = await updateStaffRole(999, "administrator");

    expect(result).toBeNull();
  });

  it("updates and returns the new role", async () => {
    db.update.mockReturnValueOnce(chain([{ id: 1, role: "administrator" }]));

    const result = await updateStaffRole(1, "administrator");

    expect(result).toEqual({ id: 1, role: "administrator" });
  });
});
