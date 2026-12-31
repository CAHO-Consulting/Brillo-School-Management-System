import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Field } from "./FormField";

afterEach(cleanup);

describe("Field", () => {
  it("shows the required marker when required", () => {
    render(<Field label="Name" required><input /></Field>);

    expect(screen.getByText("*")).toBeTruthy();
  });

  it("shows no required marker by default", () => {
    render(<Field label="Name"><input /></Field>);

    expect(screen.getByText("Name")).toBeTruthy();
    expect(screen.queryByText("*")).toBeNull();
  });
});
