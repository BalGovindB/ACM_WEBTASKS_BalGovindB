const test = require("node:test");
const assert = require("node:assert/strict");
const {
  parsePositiveId,
  validateRegisterInput,
  validateEventInput,
  validateRsvpUpdate,
} = require("../src/utils/validators");

test("parsePositiveId accepts positive integers and rejects invalid values", () => {
  assert.equal(parsePositiveId("12"), 12);
  assert.equal(parsePositiveId(0), null);
  assert.equal(parsePositiveId("-3"), null);
  assert.equal(parsePositiveId("abc"), null);
});

test("validateRegisterInput normalizes email and rejects short passwords", () => {
  const valid = validateRegisterInput({
    name: "Bal Govind B",
    email: "BAL@Example.com",
    rollNo: "AM.SC.U4CSE25028",
    password: "password123",
  });
  assert.equal(valid.data.email, "bal@example.com");

  const invalid = validateRegisterInput({
    name: "Bal",
    email: "bad-email",
    rollNo: "AM.SC.U4CSE25028",
    password: "123",
  });
  assert.ok(invalid.error);
});

test("validateEventInput enforces SIG list, date, and positive capacity", () => {
  const invalidSig = validateEventInput({
    title: "API Workshop",
    sig: "Unknown SIG",
    description: "Learn REST APIs cleanly.",
    venue: "Lab 1",
    eventDate: "2026-12-20T10:00:00Z",
    capacity: 25,
  });
  assert.ok(invalidSig.error);

  const ok = validateEventInput({
    title: "API Workshop",
    sig: "SIG DEV",
    description: "Learn REST APIs cleanly.",
    venue: "Lab 1",
    eventDate: "2026-12-20T10:00:00Z",
    capacity: 25,
  });
  assert.equal(ok.data.capacity, 25);
});

test("validateRsvpUpdate rejects unknown statuses", () => {
  const bad = validateRsvpUpdate({ status: "attended", notes: "" });
  assert.ok(bad.error);
  const good = validateRsvpUpdate({ status: "confirmed", notes: "Bringing laptop" });
  assert.equal(good.data.status, "confirmed");
});
