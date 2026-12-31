import type { Request, Response } from "express";
import { describe, it, expect, vi, beforeEach } from "vitest";

const { addAuthorizedPickup, removeAuthorizedPickup } = vi.hoisted(() => ({
  addAuthorizedPickup: vi.fn(),
  removeAuthorizedPickup: vi.fn(),
}));

vi.mock("./pickups.service", () => ({ addAuthorizedPickup, removeAuthorizedPickup }));

const { postAuthorizedPickup } = await import("./pickups.handlers");

const VALID = { name: "Rosa Diaz", relationship: "Aunt", idFileName: "passport.pdf" };

async function post(body: unknown, id = "4") {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
  await postAuthorizedPickup({ params: { id }, body } as unknown as Request, res as unknown as Response);
  return res;
}

beforeEach(() => {
  addAuthorizedPickup.mockReset();
});

describe("postAuthorizedPickup", () => {
  describe.each([
    ["name", "name and relationship are required"],
    ["relationship", "name and relationship are required"],
    ["idFileName", "idFileName is required"],
  ])("%s", (field, error) => {
    it.each([
      ["missing", undefined],
      ["empty", ""],
      ["only spaces", "   "],
    ])("returns 400 when %s", async (_case, value) => {
      const res = await post({ ...VALID, [field]: value });

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ error });
      expect(addAuthorizedPickup).not.toHaveBeenCalled();
    });
  });

  it("returns 400 when the student id is not a number", async () => {
    const res = await post(VALID, "abc");

    expect(res.status).toHaveBeenCalledWith(400);
    expect(addAuthorizedPickup).not.toHaveBeenCalled();
  });

  it("saves trimmed values and returns 201 with the pickup", async () => {
    const pickup = { id: 1, ...VALID };
    addAuthorizedPickup.mockResolvedValueOnce(pickup);

    const res = await post({ name: " Rosa Diaz ", relationship: " Aunt ", idFileName: " passport.pdf " });

    expect(addAuthorizedPickup).toHaveBeenCalledWith(4, VALID);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(pickup);
  });
});
