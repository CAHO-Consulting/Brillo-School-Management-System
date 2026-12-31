// Calls the main API endpoints against a real database.
// WARNING: this seeds first, which TRUNCATES every table. Only point it at a
// throwaway database. SMOKE_API_URL has no default so it can't run by accident.
import assert from "node:assert/strict";

const base = process.env.SMOKE_API_URL;
if (!base) {
  console.error("SMOKE_API_URL is required. This script wipes the database behind it.");
  process.exit(1);
}

async function call(method, path, { body, expect = 200 } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  assert.equal(res.status, expect, `${method} ${path} returned ${res.status}: ${text.slice(0, 300)}`);
  console.log(`ok  ${res.status} ${method} ${path}`);
  return text ? JSON.parse(text) : undefined;
}

async function waitForApi() {
  for (let attempt = 0; attempt < 60; attempt++) {
    const up = await fetch(`${base}/healthz`).then((r) => r.ok, () => false);
    if (up) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`API at ${base} did not start within 30 seconds`);
}

await waitForApi();
await call("GET", "/seed");

const students = await call("GET", "/students");
const staff = await call("GET", "/staff");
const parents = await call("GET", "/parents");
const classrooms = await call("GET", "/classrooms");
for (const [name, rows] of Object.entries({ students, staff, parents, classrooms })) {
  assert.ok(Array.isArray(rows) && rows.length > 0, `expected seeded ${name}`);
}
const [student, member, parent, classroom] = [students[0].id, staff[0].id, parents[0].id, classrooms[0].id];

for (const path of [
  "/dashboard",
  "/activity",
  "/announcements",
  "/attendance/today",
  "/audit-log",
  "/billing-plans",
  "/documents",
  "/fee-plans",
  "/invoices",
  "/school/settings",
  "/admin/families",
  "/admin/students",
  `/students/${student}`,
  `/students/${student}/activity`,
  `/students/${student}/documents`,
  `/students/${student}/invoices`,
  `/infant-logs/${student}`,
  `/attendance/student/${student}`,
  `/attendance/classroom/${classroom}`,
  `/classroom/${classroom}/contacts`,
  `/staff/${member}`,
  `/staff/${member}/clock-records`,
  `/parents/${parent}/students`,
  `/parents/${parent}/billing-summary`,
]) {
  await call("GET", path);
}

// One full write path: reject blanks, create, read back, delete.
const pickups = `/students/${student}/authorized-pickups`;
await call("POST", pickups, { body: { name: " ", relationship: "Aunt", idFileName: "id.pdf" }, expect: 400 });
const created = await call("POST", pickups, {
  body: { name: "Smoke Test", relationship: "Aunt", idFileName: "id.pdf" },
  expect: 201,
});
const hasPickup = async () =>
  (await call("GET", `/students/${student}`)).authorizedPickups.some((p) => p.id === created.id);
assert.ok(await hasPickup(), "created pickup is missing from the student");
await call("DELETE", `/authorized-pickups/${created.id}`);
assert.ok(!(await hasPickup()), "deleted pickup is still on the student");

console.log("Smoke test passed.");
