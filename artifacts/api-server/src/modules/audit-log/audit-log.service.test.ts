import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, chain, auditLogTable, staffTable } = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      from: vi.fn(() => obj),
      leftJoin: vi.fn(() => obj),
      orderBy: vi.fn(() => obj),
      limit: vi.fn(() => obj),
      then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
        Promise.resolve(result).then(resolve, reject),
    };
    return obj;
  }

  return {
    db: { select: vi.fn(() => chain([])) },
    chain,
    auditLogTable: {},
    staffTable: {},
  };
});

vi.mock("@workspace/db", () => ({ db, auditLogTable, staffTable }));

const { listAuditLog } = await import("./audit-log.service");

beforeEach(() => {
  db.select.mockReset();
  db.select.mockReturnValue(chain([]));
});

describe("listAuditLog", () => {
  it("resolves the acting staff member's name", async () => {
    db.select.mockReturnValueOnce(chain([{
      log: { id: 1, staffId: 9, action: "edit_clock_record", entityType: "clock_records", entityId: 42, oldValue: null, newValue: null, createdAt: new Date("2024-01-01T00:00:00Z") },
      staff: { firstName: "Diana", lastName: "Soto" },
    }]));

    const result = await listAuditLog();

    expect(result).toEqual([{
      id: 1, staffId: 9, staffName: "Diana Soto", action: "edit_clock_record", entityType: "clock_records",
      entityId: 42, oldValue: null, newValue: null, createdAt: "2024-01-01T00:00:00.000Z",
    }]);
  });

  it("defaults staffName to Unknown when the staff member no longer exists", async () => {
    db.select.mockReturnValueOnce(chain([{
      log: { id: 2, staffId: 99, action: "edit_clock_record", entityType: "clock_records", entityId: 5, oldValue: null, newValue: null, createdAt: new Date("2024-01-01T00:00:00Z") },
      staff: null,
    }]));

    const result = await listAuditLog();

    expect(result[0].staffName).toBe("Unknown");
  });
});
