import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, chain, classroomsTable } = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      from: vi.fn(() => obj),
      then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
        Promise.resolve(result).then(resolve, reject),
    };
    return obj;
  }

  return {
    db: {
      select: vi.fn(() => chain([])),
      execute: vi.fn((_query?: unknown): Promise<{ rows: any[] }> => Promise.resolve({ rows: [] })),
    },
    chain,
    classroomsTable: {},
  };
});

vi.mock("@workspace/db", () => ({ db, classroomsTable }));

const { getDashboardSummary } = await import("./dashboard.service");

const classroom = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  name: "Sunflower Room",
  capacity: 12,
  ...overrides,
});

// getDashboardSummary fires its independent metric queries via Promise.all,
// so execute() calls can interleave in any order. Route each execute call to
// its answer by inspecting the SQL text rather than relying on call order.
function sqlText(query: any): string {
  return (query?.queryChunks ?? [])
    .map((chunk: any) => (chunk?.value ? chunk.value.join("") : ""))
    .join("");
}

function routeExecuteByQuery(routes: { match: string; rows: any[] }[]) {
  db.execute.mockImplementation((query: any) => {
    const text = sqlText(query);
    const route = routes.find((r) => text.includes(r.match));
    return Promise.resolve({ rows: route?.rows ?? [] });
  });
}

beforeEach(() => {
  db.select.mockReset();
  db.execute.mockReset();
  db.select.mockReturnValue(chain([]));
  db.execute.mockReturnValue(Promise.resolve({ rows: [] }));
});

describe("getDashboardSummary", () => {
  it("aggregates all dashboard metrics", async () => {
    db.select.mockReturnValueOnce(chain([classroom()]));
    routeExecuteByQuery([
      { match: "FROM attendance WHERE date", rows: [{ cnt: "4" }] },
      { match: "FROM clock_records", rows: [{ cnt: "2" }] },
      { match: "FROM documents", rows: [{ cnt: "1" }] },
      { match: "FROM invoices", rows: [{ cnt: "3", total: "15000" }] },
      { match: "JOIN students s ON s.id = a.student_id", rows: [{ cnt: "5" }] },
      { match: "FROM activity_posts", rows: [
        { id: 1, staff_id: 9, content: "Nap time", photo_url: null, created_at: new Date("2024-01-01T12:00:00Z"), first_name: "Elena", last_name: "Ruiz" },
      ] },
      { match: "FROM activity_post_students", rows: [{ student_id: 5 }] },
      { match: "date::text AS day", rows: [{ day: "2024-01-01", cnt: "7" }] },
    ]);

    const result = await getDashboardSummary();

    expect(result.totalCheckedIn).toBe(4);
    expect(result.staffClockedIn).toBe(2);
    expect(result.pendingDocumentExpirations).toBe(1);
    expect(result.unpaidInvoicesCount).toBe(3);
    expect(result.unpaidInvoicesTotalCents).toBe(15000);
    expect(result.classroomOccupancy).toEqual([
      { classroomId: 1, classroomName: "Sunflower Room", checkedIn: 5, capacity: 12 },
    ]);
    expect(result.recentActivity).toEqual([{
      id: 1, staffId: 9, staffName: "Elena Ruiz", content: "Nap time",
      photoUrl: null, createdAt: "2024-01-01T12:00:00.000Z", studentIds: [5],
    }]);
    expect(result.checkinTrend).toHaveLength(7);
  });

  it("defaults counts to 0 when queries return no rows", async () => {
    const result = await getDashboardSummary();

    expect(result.totalCheckedIn).toBe(0);
    expect(result.staffClockedIn).toBe(0);
    expect(result.pendingDocumentExpirations).toBe(0);
    expect(result.unpaidInvoicesCount).toBe(0);
    expect(result.unpaidInvoicesTotalCents).toBe(0);
    expect(result.classroomOccupancy).toEqual([]);
    expect(result.recentActivity).toEqual([]);
    expect(result.checkinTrend).toHaveLength(7);
    expect(result.checkinTrend.every((p) => p.count === 0)).toBe(true);
  });

  it("resolves staffName to Unknown when the post has no linked staff", async () => {
    routeExecuteByQuery([
      { match: "FROM activity_posts", rows: [
        { id: 1, staff_id: null, content: "Note", photo_url: null, created_at: "2024-01-01", first_name: null, last_name: null },
      ] },
    ]);

    const result = await getDashboardSummary();

    expect(result.recentActivity[0].staffName).toBe("Unknown");
  });
});
