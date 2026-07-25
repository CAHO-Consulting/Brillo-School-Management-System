import { describe, it, expect, vi, beforeEach } from "vitest";

const { db, chain, documentsTable, studentsTable } = vi.hoisted(() => {
  function chain(result: unknown) {
    const obj: any = {
      from: vi.fn(() => obj),
      where: vi.fn(() => obj),
      orderBy: vi.fn(() => obj),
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
    documentsTable: {},
    studentsTable: {},
  };
});

vi.mock("@workspace/db", () => ({ db, documentsTable, studentsTable }));

const { getDocumentStatus, listAllDocuments, listDocumentsForStudent, uploadStudentDocument } = await import("./documents.service");

const doc = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: 1,
  studentId: 5,
  uploadedById: 9,
  uploadedByType: "staff",
  fileName: "vaccine-record.pdf",
  fileUrl: null,
  documentType: "immunization",
  uploadDate: "2024-01-01",
  expirationDate: null,
  ...overrides,
});

beforeEach(() => {
  db.select.mockReset();
  db.insert.mockReset();
  db.select.mockReturnValue(chain([]));
  db.insert.mockReturnValue(chain([]));
});

describe("getDocumentStatus", () => {
  it("returns valid when there is no expiration date", () => {
    expect(getDocumentStatus(null)).toBe("valid");
  });

  it("returns expired when the expiration date is in the past", () => {
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    expect(getDocumentStatus(past)).toBe("expired");
  });

  it("returns expiring_soon when within 60 days", () => {
    const soon = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    expect(getDocumentStatus(soon)).toBe("expiring_soon");
  });

  it("returns valid when more than 60 days away", () => {
    const far = new Date(Date.now() + 120 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    expect(getDocumentStatus(far)).toBe("valid");
  });
});

describe("listAllDocuments", () => {
  it("attaches the student's name to each document", async () => {
    db.select.mockReturnValueOnce(chain([{ doc: doc(), student: { firstName: "Mia", lastName: "Diaz" } }]));

    const result = await listAllDocuments();

    expect(result).toEqual([{
      id: 1, studentId: 5, uploadedById: 9, uploadedByType: "staff", fileName: "vaccine-record.pdf",
      fileUrl: null, documentType: "immunization", uploadDate: "2024-01-01", expirationDate: null,
      status: "valid", studentName: "Mia Diaz",
    }]);
  });

  it("defaults studentName to null when the student no longer exists", async () => {
    db.select.mockReturnValueOnce(chain([{ doc: doc(), student: null }]));

    const result = await listAllDocuments();

    expect(result[0].studentName).toBeNull();
  });
});

describe("listDocumentsForStudent", () => {
  it("maps a student's documents without a studentName field", async () => {
    db.select.mockReturnValueOnce(chain([doc()]));

    const result = await listDocumentsForStudent(5);

    expect(result).toEqual([{
      id: 1, studentId: 5, uploadedById: 9, uploadedByType: "staff", fileName: "vaccine-record.pdf",
      fileUrl: null, documentType: "immunization", uploadDate: "2024-01-01", expirationDate: null, status: "valid",
    }]);
  });
});

describe("uploadStudentDocument", () => {
  it("inserts the document with today's uploadDate", async () => {
    db.insert.mockReturnValueOnce(chain([doc({ uploadDate: "2024-06-01" })]));

    const result = await uploadStudentDocument(5, {
      uploadedById: 9, uploadedByType: "staff", fileName: "vaccine-record.pdf", documentType: "immunization",
    });

    expect(result.uploadDate).toBe("2024-06-01");
    expect(result.status).toBe("valid");
  });
});
