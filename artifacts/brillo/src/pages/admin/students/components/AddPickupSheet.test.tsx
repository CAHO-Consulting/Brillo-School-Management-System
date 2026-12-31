import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LangProvider } from "@/lib/i18n";

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ toast }));

import { AddPickupSheet } from "./AddPickupSheet";

const STUDENT_ID = 4;
const ERRORS = {
  name: "Name is required",
  relationship: "Relationship is required",
  idFileName: "ID reference is required",
};
const VALID = { name: "Rosa Diaz", relationship: "Aunt", idFileName: "passport.pdf" };

const fetchMock = vi.fn();

function setup() {
  const onClose = vi.fn();
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const user = userEvent.setup();
  const { container } = render(
    <QueryClientProvider client={client}>
      <LangProvider>
        <AddPickupSheet studentId={STUDENT_ID} onClose={onClose} />
      </LangProvider>
    </QueryClientProvider>,
  );

  async function fillForm(values: typeof VALID) {
    await user.type(screen.getByPlaceholderText("e.g. Grandma Rosa"), values.name);
    await user.type(screen.getByPlaceholderText("e.g. Grandmother"), values.relationship);
    await user.type(screen.getByPlaceholderText("e.g. passport_scan.pdf"), values.idFileName);
  }
  const submit = () => user.click(screen.getByRole("button", { name: "Add Person" }));

  return { container, user, onClose, invalidate, fillForm, submit };
}

beforeEach(() => {
  localStorage.clear();
  toast.mockReset();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true });
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("AddPickupSheet validation", () => {
  it("shows every error and sends nothing when all fields are empty", async () => {
    const { submit, onClose } = setup();

    await submit();

    for (const message of Object.values(ERRORS)) expect(screen.getByText(message)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each(["name", "relationship", "idFileName"] as const)(
    "shows only the %s error when that field is just spaces",
    async (field) => {
      const { fillForm, submit } = setup();

      await fillForm({ ...VALID, [field]: "   " });
      await submit();

      for (const [key, message] of Object.entries(ERRORS)) {
        expect(screen.queryByText(message) !== null).toBe(key === field);
      }
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("shows errors in Spanish", async () => {
    localStorage.setItem("brillo_lang", "es");
    const { user } = setup();

    await user.click(screen.getByRole("button", { name: "Agregar Persona" }));

    expect(screen.getByText("La referencia de ID es obligatoria")).toBeTruthy();
  });
});

describe("AddPickupSheet submission", () => {
  it("posts trimmed values, refreshes the student and closes", async () => {
    const { fillForm, submit, onClose, invalidate } = setup();

    await fillForm({ name: " Rosa Diaz ", relationship: " Aunt ", idFileName: " passport.pdf " });
    await submit();

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`/api/students/${STUDENT_ID}/authorized-pickups`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual(VALID);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["/api/students/detail", STUDENT_ID] });
    expect(toast).toHaveBeenCalledWith({ title: "Person added" });
  });

  it("stays open with the entered values when saving fails", async () => {
    fetchMock.mockResolvedValue({ ok: false });
    const { fillForm, submit, onClose } = setup();

    await fillForm(VALID);
    await submit();

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith({ title: "Failed to add person", variant: "destructive" }),
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue(VALID.name)).toBeTruthy();
  });
});

describe("AddPickupSheet closing", () => {
  it("closes on Escape", async () => {
    const { user, onClose } = setup();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Cancel", async () => {
    const { user, onClose } = setup();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on backdrop click", async () => {
    const { container, user, onClose } = setup();
    await user.click(container.querySelector(".backdrop-blur-sm")!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
