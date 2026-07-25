import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, chain, clockRecordsTable, staffTable, auditLogTable } = vi.hoisted(() => {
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
    },
    chain,
    clockRecordsTable: {},
    staffTable: {},
    auditLogTable: {},
  };
});

vi.mock("@workspace/db", () => ({ db, clockRecordsTable, staffTable, auditLogTable }));

const {
  getClockStatus,
  listClockRecordsForStaff,
  clockIn,
  clockOut,
  getWeeklyHours,
  getHoursSummary,
  listClockRecordsForDate,
  updateClockRecord,
} = await import("./clock-records.service");

const record = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  staffId: 5,
  clockIn: new Date("2024-01-01T08:00:00Z"),
  clockOut: new Date("2024-01-01T16:30:00Z"),
  editedBy: null,
  editedAt: null,
  originalClockIn: null,
  originalClockOut: null,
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

describe("getClockStatus", () => {
  it("returns not clocked in when there's no open record", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await getClockStatus(5);

    expect(result).toEqual({ isClockedIn: false, clockInTime: null });
  });

  it("returns clocked in with the open record's clockIn time", async () => {
    db.select.mockReturnValueOnce(chain([record({ clockOut: null })]));

    const result = await getClockStatus(5);

    expect(result).toEqual({ isClockedIn: true, clockInTime: "2024-01-01T08:00:00.000Z" });
  });
});

describe("listClockRecordsForStaff", () => {
  it("maps records with computed totalHours", async () => {
    db.select.mockReturnValueOnce(chain([record()]));

    const result = await listClockRecordsForStaff(5, 4);

    expect(result).toEqual([{
      id: 1, staffId: 5, clockIn: "2024-01-01T08:00:00.000Z", clockOut: "2024-01-01T16:30:00.000Z",
      totalHours: 8.5, editedBy: null, editedAt: null,
    }]);
  });
});

describe("clockIn", () => {
  it("closes any open record and creates a new one", async () => {
    db.insert.mockReturnValueOnce(chain([record({ clockOut: null })]));

    const result = await clockIn(5);

    expect(db.update).toHaveBeenCalledTimes(1);
    expect(result.clockOut).toBeNull();
    expect(result.totalHours).toBeNull();
  });
});

describe("clockOut", () => {
  it("returns null when there's no open record", async () => {
    db.update.mockReturnValueOnce(chain([]));

    const result = await clockOut(5);

    expect(result).toBeNull();
  });

  it("closes the record and computes totalHours", async () => {
    db.update.mockReturnValueOnce(chain([record()]));

    const result = await clockOut(5);

    expect(result?.totalHours).toBe(8.5);
  });
});

describe("getWeeklyHours", () => {
  it("builds a daily breakdown and previous-weeks summary", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-01-03T12:00:00Z")); // Wednesday
    db.select
      .mockReturnValueOnce(chain([record({ clockIn: new Date("2024-01-01T08:00:00Z"), clockOut: new Date("2024-01-01T16:00:00Z") })])) // current week
      .mockReturnValueOnce(chain([])) // prev week 1
      .mockReturnValueOnce(chain([])) // prev week 2
      .mockReturnValueOnce(chain([])) // prev week 3
      .mockReturnValueOnce(chain([])); // prev week 4

    const result = await getWeeklyHours(5);

    expect(result.currentWeekHours).toBe(8);
    expect(result.dailyBreakdown).toHaveLength(7);
    expect(result.previousWeeks).toHaveLength(4);
  });
});

describe("getHoursSummary", () => {
  it("sums totalMinutes over an explicit date range", async () => {
    db.select.mockReturnValueOnce(chain([record({
      clockIn: new Date("2024-01-01T08:00:00Z"),
      clockOut: new Date("2024-01-01T09:00:00Z"),
    })]));

    const result = await getHoursSummary(5, "2024-01-01", "2024-01-02");

    expect(result).toEqual({ totalMinutes: 60 });
  });

  it("defaults to the last 7 days when no range is given", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await getHoursSummary(5);

    expect(result).toEqual({ totalMinutes: 0 });
  });
});

describe("listClockRecordsForDate", () => {
  it("resolves staff names for each record", async () => {
    db.select.mockReturnValueOnce(chain([{ record: record(), staff: { firstName: "Elena", lastName: "Ruiz" } }]));

    const result = await listClockRecordsForDate("2024-01-01");

    expect(result).toEqual([{
      id: 1, staffId: 5, staffName: "Elena Ruiz",
      clockIn: "2024-01-01T08:00:00.000Z", clockOut: "2024-01-01T16:30:00.000Z",
    }]);
  });
});

describe("updateClockRecord", () => {
  it("returns null when the record does not exist", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await updateClockRecord(999, { clockIn: "2024-01-01T08:00:00Z", editedById: 1 });

    expect(result).toBeNull();
    expect(db.insert).not.toHaveBeenCalled();
  });

  it("audit-logs the change and updates the record", async () => {
    db.select.mockReturnValueOnce(chain([record()])); // original lookup
    db.update.mockReturnValueOnce(chain([record({ editedBy: 1, editedAt: new Date("2024-01-02T00:00:00Z") })]));

    const result = await updateClockRecord(1, { clockIn: "2024-01-01T08:00:00Z", clockOut: "2024-01-01T16:30:00Z", editedById: 1 });

    expect(db.insert).toHaveBeenCalledTimes(1); // audit log entry
    expect(result?.editedBy).toBe(1);
  });
});
