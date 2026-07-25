import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, chain, studentsTable, parentsTable, studentParentsTable, classroomsTable } = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      from: vi.fn(() => obj),
      where: vi.fn(() => obj),
      orderBy: vi.fn(() => obj),
      leftJoin: vi.fn(() => obj),
      innerJoin: vi.fn(() => obj),
      then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
        Promise.resolve(result).then(resolve, reject),
    };
    return obj;
  }

  return {
    db: { select: vi.fn(() => chain([])) },
    chain,
    studentsTable: {},
    parentsTable: {},
    studentParentsTable: {},
    classroomsTable: {},
  };
});

vi.mock("@workspace/db", () => ({
  db,
  studentsTable,
  parentsTable,
  studentParentsTable,
  classroomsTable,
}));

const { listStudentsWithParents, listFamilies, listStudentsForParent } = await import("./families.service");

const student = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 5,
  firstName: "Mia",
  lastName: "Diaz",
  classroomId: 1,
  dateOfBirth: "2022-01-01",
  enrollmentDate: "2023-01-01",
  ...overrides,
});

const parent = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 2,
  firstName: "Isabella",
  lastName: "Cruz",
  phone: null,
  email: null,
  ...overrides,
});

const classroom = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  name: "Sunflower Room",
  ...overrides,
});

beforeEach(() => {
  db.select.mockReset();
  db.select.mockReturnValue(chain([]));
});

describe("listStudentsWithParents", () => {
  it("attaches classroom name and parent list to each student", async () => {
    db.select
      .mockReturnValueOnce(chain([{ student: student(), classroom: classroom() }])) // students query
      .mockReturnValueOnce(chain([{ parent: parent() }])); // parent links

    const result = await listStudentsWithParents();

    expect(result).toEqual([{
      id: 5, firstName: "Mia", lastName: "Diaz", classroomName: "Sunflower Room",
      parents: [{ id: 2, firstName: "Isabella", lastName: "Cruz" }],
    }]);
  });

  it("defaults classroomName to null when unassigned", async () => {
    db.select
      .mockReturnValueOnce(chain([{ student: student(), classroom: null }]))
      .mockReturnValueOnce(chain([]));

    const result = await listStudentsWithParents();

    expect(result[0].classroomName).toBeNull();
    expect(result[0].parents).toEqual([]);
  });
});

describe("listFamilies", () => {
  it("attaches linked students to each parent", async () => {
    db.select
      .mockReturnValueOnce(chain([parent()])) // parents query
      .mockReturnValueOnce(chain([{ student: student(), classroom: classroom() }])); // student links

    const result = await listFamilies();

    expect(result).toEqual([{
      id: 2, firstName: "Isabella", lastName: "Cruz", phone: null, email: null,
      students: [{ id: 5, firstName: "Mia", lastName: "Diaz", classroomName: "Sunflower Room" }],
    }]);
  });
});

describe("listStudentsForParent", () => {
  it("returns the parent's linked students", async () => {
    db.select.mockReturnValueOnce(chain([{ student: student(), classroom: classroom() }]));

    const result = await listStudentsForParent(2);

    expect(result).toEqual([{
      id: 5, firstName: "Mia", lastName: "Diaz", classroomId: 1, classroomName: "Sunflower Room",
      dateOfBirth: "2022-01-01", enrollmentDate: "2023-01-01", ageMonths: expect.any(Number),
    }]);
  });

  it("returns [] when the parent has no linked students", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await listStudentsForParent(2);

    expect(result).toEqual([]);
  });
});
