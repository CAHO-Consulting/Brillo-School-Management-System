import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, chain, studentsTable, parentsTable, studentParentsTable, staffTable, classroomsTable } = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      from: vi.fn(() => obj),
      where: vi.fn(() => obj),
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
    staffTable: {},
    classroomsTable: {},
  };
});

vi.mock("@workspace/db", () => ({ db, studentsTable, parentsTable, studentParentsTable, staffTable, classroomsTable }));

const { getStaffContactsForParent, getClassroomContacts } = await import("./contacts.service");

beforeEach(() => {
  db.select.mockReset();
  db.select.mockReturnValue(chain([]));
});

describe("getStaffContactsForParent", () => {
  it("returns [] when the parent has no linked students and no admins exist", async () => {
    db.select
      .mockReturnValueOnce(chain([])) // studentLinks
      .mockReturnValueOnce(chain([])); // admins

    const result = await getStaffContactsForParent(1);

    expect(result).toEqual([]);
  });

  it("includes the classroom's teachers and all admins, deduped and with classroom names resolved", async () => {
    db.select
      .mockReturnValueOnce(chain([{ studentId: 5 }])) // studentLinks
      .mockReturnValueOnce(chain([{ id: 5, classroomId: 1, firstName: "Mia", lastName: "Diaz" }])) // students for classroomIds
      .mockReturnValueOnce(chain([{ id: 9, firstName: "Elena", lastName: "Ruiz", role: "teacher", classroomId: 1 }])) // teachers
      .mockReturnValueOnce(chain([{ id: 20, firstName: "Diana", lastName: "Soto", role: "administrator", classroomId: null }])) // admins
      .mockReturnValueOnce(chain([{ id: 1, name: "Sunflower Room" }])); // classrooms for names

    const result = await getStaffContactsForParent(2);

    expect(result).toEqual([
      { id: 9, firstName: "Elena", lastName: "Ruiz", role: "teacher", classroomName: "Sunflower Room" },
      { id: 20, firstName: "Diana", lastName: "Soto", role: "administrator", classroomName: null },
    ]);
  });
});

describe("getClassroomContacts", () => {
  it("attaches parent contacts to each student in the classroom", async () => {
    db.select
      .mockReturnValueOnce(chain([{ id: 5, firstName: "Mia", lastName: "Diaz" }])) // students in classroom
      .mockReturnValueOnce(chain([{ parent: { id: 2, firstName: "Isabella", lastName: "Cruz", email: "i@example.com", phone: "555" }, relationship: "mother" }])); // parent links

    const result = await getClassroomContacts(1);

    expect(result).toEqual([{
      studentId: 5, studentFirstName: "Mia", studentLastName: "Diaz",
      parents: [{ id: 2, firstName: "Isabella", lastName: "Cruz", email: "i@example.com", phone: "555", relationship: "mother" }],
    }]);
  });

  it("returns [] when the classroom has no students", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await getClassroomContacts(1);

    expect(result).toEqual([]);
  });
});
