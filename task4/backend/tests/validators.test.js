const test = require("node:test");
const assert = require("node:assert/strict");
const {
  ORDER_TRANSITIONS,
  validateMenuItemInput,
  validateOrderInput,
} = require("../src/utils/validators");

test("ORDER_TRANSITIONS enforces sequential stages", () => {
  assert.deepEqual(ORDER_TRANSITIONS.Pending, ["Accepted", "Rejected"]);
  assert.deepEqual(ORDER_TRANSITIONS.Accepted, ["Preparing"]);
  assert.deepEqual(ORDER_TRANSITIONS.Preparing, ["Ready for Pickup"]);
  assert.deepEqual(ORDER_TRANSITIONS["Ready for Pickup"], ["Delivered"]);
  assert.deepEqual(ORDER_TRANSITIONS.Delivered, []);
});

test("validateMenuItemInput rejects non-positive prices", () => {
  const bad = validateMenuItemInput({ name: "Idli", price: -10 });
  assert.ok(bad.error);
  const ok = validateMenuItemInput({ name: "Idli", price: 45.5, description: "Steamed" });
  assert.equal(ok.data.price, 45.5);
});

test("validateOrderInput merges duplicate menuItemId quantities", () => {
  const result = validateOrderInput({
    restaurantId: 1,
    items: [
      { menuItemId: 5, quantity: 2 },
      { menuItemId: 5, quantity: 1 },
    ],
  });
  assert.deepEqual(result.data, {
    restaurantId: 1,
    items: [{ menuItemId: 5, quantity: 3 }],
  });
});
