import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, chain, activityPostsTable, activityPostStudentsTable, staffTable, studentsTable } = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      from: vi.fn(() => obj),
      where: vi.fn(() => obj),
      orderBy: vi.fn(() => obj),
      limit: vi.fn(() => obj),
      leftJoin: vi.fn(() => obj),
      values: vi.fn(() => obj),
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
    },
    chain,
    activityPostsTable: {},
    activityPostStudentsTable: {},
    staffTable: {},
    studentsTable: {},
  };
});

vi.mock("@workspace/db", () => ({
  db,
  activityPostsTable,
  activityPostStudentsTable,
  staffTable,
  studentsTable,
}));

const {
  listActivityForStudent,
  listActivityFeed,
  listActivityForClassroom,
  createActivityPost,
} = await import("./activity-posts.service");

const post = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  staffId: 10,
  content: "Painted with watercolors",
  photoUrl: null,
  createdAt: new Date("2024-01-01T00:00:00Z"),
  ...overrides,
});

const staff = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 10,
  firstName: "Elena",
  lastName: "Gomez",
  ...overrides,
});

beforeEach(() => {
  db.select.mockReset();
  db.insert.mockReset();
  db.select.mockReturnValue(chain([]));
  db.insert.mockReturnValue(chain([]));
});

describe("listActivityForStudent", () => {
  it("returns [] without querying posts when student has no links", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await listActivityForStudent(5);

    expect(result).toEqual([]);
    expect(db.select).toHaveBeenCalledTimes(1);
  });

  it("maps joined post+staff rows into DTOs with resolved student links", async () => {
    db.select
      .mockReturnValueOnce(chain([{ activityPostId: 1 }])) // post links for student
      .mockReturnValueOnce(chain([{ post: post(), staff: staff() }])) // joined post rows
      .mockReturnValueOnce(chain([{ studentId: 5 }])); // toDTO student links for post 1

    const result = await listActivityForStudent(5);

    expect(result).toEqual([
      {
        id: 1,
        staffId: 10,
        staffName: "Elena Gomez",
        content: "Painted with watercolors",
        photoUrl: null,
        createdAt: "2024-01-01T00:00:00.000Z",
        studentIds: [5],
      },
    ]);
  });

  it("falls back to 'Unknown' staffName when staff is missing", async () => {
    db.select
      .mockReturnValueOnce(chain([{ activityPostId: 1 }]))
      .mockReturnValueOnce(chain([{ post: post(), staff: null }]))
      .mockReturnValueOnce(chain([]));

    const [dto] = await listActivityForStudent(5);

    expect(dto.staffName).toBe("Unknown");
  });
});

describe("listActivityFeed", () => {
  it("delegates to listActivityForStudent when studentId is provided", async () => {
    db.select
      .mockReturnValueOnce(chain([{ activityPostId: 1 }]))
      .mockReturnValueOnce(chain([{ post: post(), staff: staff() }]))
      .mockReturnValueOnce(chain([{ studentId: 5 }]));

    const result = await listActivityFeed(5);

    expect(result).toHaveLength(1);
    expect(result[0].studentIds).toEqual([5]);
  });

  it("returns the unfiltered recent feed when studentId is null", async () => {
    db.select
      .mockReturnValueOnce(chain([{ post: post({ id: 2 }), staff: staff() }]))
      .mockReturnValueOnce(chain([{ studentId: 7 }]));

    const result = await listActivityFeed(null);

    expect(db.select).toHaveBeenCalledTimes(2);
    expect(result[0].id).toBe(2);
  });
});

describe("listActivityForClassroom", () => {
  it("returns [] when the classroom has no students", async () => {
    db.select.mockReturnValueOnce(chain([]));

    const result = await listActivityForClassroom(99);

    expect(result).toEqual([]);
    expect(db.select).toHaveBeenCalledTimes(1);
  });

  it("returns [] when classroom students have no activity posts", async () => {
    db.select
      .mockReturnValueOnce(chain([{ id: 1 }, { id: 2 }]))
      .mockReturnValueOnce(chain([]));

    const result = await listActivityForClassroom(99);

    expect(result).toEqual([]);
    expect(db.select).toHaveBeenCalledTimes(2);
  });

  it("dedupes shared posts across classroom students", async () => {
    db.select
      .mockReturnValueOnce(chain([{ id: 1 }, { id: 2 }])) // students in classroom
      .mockReturnValueOnce(chain([{ activityPostId: 1 }, { activityPostId: 1 }])) // duplicate links
      .mockReturnValueOnce(chain([{ post: post(), staff: staff() }])) // joined rows
      .mockReturnValueOnce(chain([{ studentId: 1 }, { studentId: 2 }])); // toDTO links

    const result = await listActivityForClassroom(99);

    expect(result).toHaveLength(1);
    expect(result[0].studentIds).toEqual([1, 2]);
  });
});

describe("createActivityPost", () => {
  it("inserts the post, links students, and returns the DTO", async () => {
    db.insert
      .mockReturnValueOnce(chain([post()])) // insert activity post, .returning()
      .mockReturnValueOnce(chain(undefined)); // insert student links
    db.select
      .mockReturnValueOnce(chain([staff()])) // fetch staff for DTO
      .mockReturnValueOnce(chain([{ studentId: 5 }, { studentId: 6 }])); // toDTO links

    const result = await createActivityPost({
      staffId: 10,
      content: "Painted with watercolors",
      studentIds: [5, 6],
    });

    expect(result).toEqual({
      id: 1,
      staffId: 10,
      staffName: "Elena Gomez",
      content: "Painted with watercolors",
      photoUrl: null,
      createdAt: "2024-01-01T00:00:00.000Z",
      studentIds: [5, 6],
    });
    expect(db.insert).toHaveBeenCalledTimes(2);
  });

  it("skips the student-link insert when no studentIds are given", async () => {
    db.insert.mockReturnValueOnce(chain([post()]));
    db.select
      .mockReturnValueOnce(chain([staff()]))
      .mockReturnValueOnce(chain([]));

    const result = await createActivityPost({
      staffId: 10,
      content: "Painted with watercolors",
    });

    expect(db.insert).toHaveBeenCalledTimes(1);
    expect(result.studentIds).toEqual([]);
  });
});
