import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, chain, parentsTable, studentParentsTable } = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      from: vi.fn(() => obj),
      where: vi.fn(() => obj),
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
      delete: vi.fn(() => chain(undefined)),
    },
    chain,
    parentsTable: {},
    studentParentsTable: {},
  };
});

vi.mock("@workspace/db", () => ({ db, parentsTable, studentParentsTable }));

const { listParents, addStudentParent, removeStudentParent, updateParentNotifications } = await import("./parents.service");

const parent = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 2,
  firstName: "Isabella",
  lastName: "Cruz",
  email: "isabella@example.com",
  phone: "555-1234",
  notificationPush: true,
  notificationSms: false,
  notificationEmail: true,
  ...overrides,
});

beforeEach(() => {
  db.select.mockReset();
  db.insert.mockReset();
  db.update.mockReset();
  db.delete.mockReset();
  db.select.mockReturnValue(chain([]));
  db.insert.mockReturnValue(chain([]));
  db.update.mockReturnValue(chain([]));
  db.delete.mockReturnValue(chain(undefined));
});

describe("listParents", () => {
  it("maps parents to DTOs", async () => {
    db.select.mockReturnValueOnce(chain([parent()]));

    const result = await listParents();

    expect(result).toEqual([parent()]);
  });
});

describe("addStudentParent", () => {
  it("creates the parent and links them to the student", async () => {
    db.insert
      .mockReturnValueOnce(chain([parent()])) // parent insert
      .mockReturnValueOnce(chain(undefined)); // studentParents link insert

    await addStudentParent(5, { firstName: "Isabella", lastName: "Cruz", email: "isabella@example.com", phone: "555-1234", relationship: "mother" });

    expect(db.insert).toHaveBeenCalledTimes(2);
  });
});

describe("removeStudentParent", () => {
  it("deletes the studentParents link", async () => {
    await removeStudentParent(5, 2);

    expect(db.delete).toHaveBeenCalledTimes(1);
  });
});

describe("updateParentNotifications", () => {
  it("returns null when the parent does not exist", async () => {
    db.update.mockReturnValueOnce(chain([]));

    const result = await updateParentNotifications(999, { notificationPush: true });

    expect(result).toBeNull();
  });

  it("returns the updated notification prefs", async () => {
    db.update.mockReturnValueOnce(chain([parent({ notificationSms: true })]));

    const result = await updateParentNotifications(2, { notificationSms: true });

    expect(result).toEqual({ notificationPush: true, notificationSms: true, notificationEmail: true });
  });
});
