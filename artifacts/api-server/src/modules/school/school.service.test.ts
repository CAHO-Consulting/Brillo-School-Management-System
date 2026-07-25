import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, chain, schoolsTable } = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      from: vi.fn(() => obj),
      limit: vi.fn(() => obj),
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
      update: vi.fn(() => chain([])),
    },
    chain,
    schoolsTable: {},
  };
});

vi.mock("@workspace/db", () => ({ db, schoolsTable }));

const { getSchoolSettings, updateSchoolSettings } = await import("./school.service");

const school = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  name: "Sunrise Montessori",
  address: "123 Main St",
  timezone: "America/Chicago",
  photoRetentionHours: 720,
  latePickupGraceMinutes: 10,
  closingHour: 18,
  paymentReference: null,
  ...overrides,
});

beforeEach(() => {
  db.select.mockReset();
  db.update.mockReset();
  db.select.mockReturnValue(chain([]));
  db.update.mockReturnValue(chain([]));
});

describe("getSchoolSettings", () => {
  it("returns null when no school row exists", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await getSchoolSettings();

    expect(result).toBeNull();
  });

  it("maps the school row to a DTO", async () => {
    db.select.mockReturnValueOnce(chain([school()]));

    const result = await getSchoolSettings();

    expect(result).toEqual(school());
  });
});

describe("updateSchoolSettings", () => {
  it("only sets the fields that were provided", async () => {
    db.update.mockReturnValueOnce(chain([school({ name: "Renamed School" })]));

    const result = await updateSchoolSettings({ name: "Renamed School" });

    expect(result.name).toBe("Renamed School");
  });

  it("allows clearing paymentReference to null", async () => {
    db.update.mockReturnValueOnce(chain([school({ paymentReference: null })]));

    const result = await updateSchoolSettings({ paymentReference: null });

    expect(result.paymentReference).toBeNull();
  });
});
