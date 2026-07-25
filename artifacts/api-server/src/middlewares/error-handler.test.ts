import { describe, it, expect, vi } from "vitest";
import { errorHandler } from "./error-handler";

function mockReq() {
  return { log: { error: vi.fn() } } as any;
}

function mockRes() {
  const res: any = { headersSent: false };
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  return res;
}

describe("errorHandler", () => {
  it("logs the error and responds with a generic 500 JSON body", () => {
    const req = mockReq();
    const res = mockRes();
    const next = vi.fn();
    const err = new Error("db connection lost");

    errorHandler(err, req, res, next);

    expect(req.log.error).toHaveBeenCalledWith({ err }, "Unhandled error");
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: "Internal server error" });
    expect(next).not.toHaveBeenCalled();
  });

  it("defers to Express's default handler when headers were already sent", () => {
    const req = mockReq();
    const res = mockRes();
    res.headersSent = true;
    const next = vi.fn();
    const err = new Error("stream failed mid-response");

    errorHandler(err, req, res, next);

    expect(next).toHaveBeenCalledWith(err);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("handles non-Error thrown values", () => {
    const req = mockReq();
    const res = mockRes();
    const next = vi.fn();

    errorHandler("a plain string throw", req, res, next);

    expect(req.log.error).toHaveBeenCalledWith({ err: "a plain string throw" }, "Unhandled error");
    expect(res.status).toHaveBeenCalledWith(500);
  });
});
