import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, chain, authorizedPickupsTable } = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      where: vi.fn(() => obj),
      values: vi.fn(() => obj),
      returning: vi.fn(() => Promise.resolve(result)),
      then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
        Promise.resolve(result).then(resolve, reject),
    };
    return obj;
  }

  return {
    db: {
      insert: vi.fn(() => chain([])),
      delete: vi.fn(() => chain([])),
    },
    chain,
    authorizedPickupsTable: {},
  };
});

vi.mock("@workspace/db", () => ({ db, authorizedPickupsTable }));

const { addAuthorizedPickup, removeAuthorizedPickup } = await import("./pickups.service");

beforeEach(() => {
  db.insert.mockReset();
  db.delete.mockReset();
  db.insert.mockReturnValue(chain([]));
  db.delete.mockReturnValue(chain([]));
});

describe("addAuthorizedPickup", () => {
  it("creates the pickup record for the student", async () => {
    db.insert.mockReturnValueOnce(chain([{ id: 1, name: "Grandma", relationship: "grandparent", idFileName: "id.png" }]));

    const result = await addAuthorizedPickup(5, { name: "Grandma", relationship: "grandparent", idFileName: "id.png" });

    expect(result).toEqual({ id: 1, name: "Grandma", relationship: "grandparent", idFileName: "id.png" });
  });
});

describe("removeAuthorizedPickup", () => {
  it("returns true when a record was deleted", async () => {
    db.delete.mockReturnValueOnce(chain([{ id: 1 }]));

    const result = await removeAuthorizedPickup(1);

    expect(result).toBe(true);
  });

  it("returns false when no record matched", async () => {
    db.delete.mockReturnValueOnce(chain([]));

    const result = await removeAuthorizedPickup(999);

    expect(result).toBe(false);
  });
});
