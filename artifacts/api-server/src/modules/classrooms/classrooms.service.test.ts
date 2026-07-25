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
      execute: vi.fn((): Promise<{ rows: any[] }> => Promise.resolve({ rows: [{ cnt: "0" }] })),
    },
    chain,
    classroomsTable: {},
  };
});

vi.mock("@workspace/db", () => ({ db, classroomsTable }));

const { listClassrooms } = await import("./classrooms.service");

const classroom = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  name: "Sunflower Room",
  minAgeMonths: 18,
  maxAgeMonths: 36,
  capacity: 12,
  ...overrides,
});

beforeEach(() => {
  db.select.mockReset();
  db.execute.mockReset();
  db.select.mockReturnValue(chain([]));
  db.execute.mockReturnValue(Promise.resolve({ rows: [{ cnt: "0" }] }));
});

describe("listClassrooms", () => {
  it("maps classrooms with their checked-in count", async () => {
    db.select.mockReturnValueOnce(chain([classroom()]));
    db.execute.mockReturnValueOnce(Promise.resolve({ rows: [{ cnt: "3" }] }));

    const result = await listClassrooms();

    expect(result).toEqual([{
      id: 1, name: "Sunflower Room", minAgeMonths: 18, maxAgeMonths: 36,
      capacity: 12, checkedInCount: 3, isInfantRoom: false,
    }]);
  });

  it("flags infant rooms via maxAgeMonths <= 18", async () => {
    db.select.mockReturnValueOnce(chain([classroom({ id: 2, name: "Infant Room", minAgeMonths: 0, maxAgeMonths: 18 })]));

    const result = await listClassrooms();

    expect(result[0].isInfantRoom).toBe(true);
  });

  it("defaults checkedInCount to 0 when the query returns no rows", async () => {
    db.select.mockReturnValueOnce(chain([classroom()]));
    db.execute.mockReturnValueOnce(Promise.resolve({ rows: [] }));

    const result = await listClassrooms();

    expect(result[0].checkedInCount).toBe(0);
  });
});
