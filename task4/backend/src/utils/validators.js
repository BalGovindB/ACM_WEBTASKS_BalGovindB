const ALLOWED_ROLES = ["customer", "restaurant_admin"];

const ORDER_TRANSITIONS = {
  Pending: ["Accepted", "Rejected"],
  Accepted: ["Preparing"],
  Preparing: ["Ready for Pickup"],
  "Ready for Pickup": ["Delivered"],
  Delivered: [],
  Rejected: [],
};

function parsePositiveId(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function validateRegisterInput(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const role = typeof body?.role === "string" ? body.role.trim() : "customer";

  if (name.length < 2) return { error: "Name must be at least 2 characters." };
  if (!isValidEmail(email)) return { error: "Please provide a valid email address." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };
  if (!ALLOWED_ROLES.includes(role)) {
    return { error: `Role must be one of: ${ALLOWED_ROLES.join(", ")}.` };
  }

  return { data: { name, email, password, role } };
}

function validateLoginInput(body) {
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!isValidEmail(email) || !password) {
    return { error: "Valid email and password are required." };
  }
  return { data: { email, password } };
}

function validateRestaurantInput(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  const location = typeof body?.location === "string" ? body.location.trim() : "";
  const contactPhone = typeof body?.contactPhone === "string" ? body.contactPhone.trim() : "";

  if (name.length < 2) return { error: "Restaurant name must be at least 2 characters." };
  if (description.length < 5) return { error: "Description must be at least 5 characters." };
  if (location.length < 2) return { error: "Location is required." };
  if (contactPhone.length < 6) return { error: "Contact phone is required." };

  return { data: { name, description, location, contactPhone } };
}

function validateMenuItemInput(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  const price = Number(body?.price);
  const categoryId = body?.categoryId ? parsePositiveId(body.categoryId) : null;
  const isAvailable = body?.isAvailable !== undefined ? Boolean(body.isAvailable) : true;

  if (name.length < 2) return { error: "Menu item name must be at least 2 characters." };
  if (!Number.isFinite(price) || price <= 0) {
    return { error: "Price must be a positive number." };
  }
  if (body?.categoryId !== undefined && body?.categoryId !== null && body?.categoryId !== "" && !categoryId) {
    return { error: "Invalid categoryId." };
  }

  return {
    data: {
      name,
      description,
      price: Number(price.toFixed(2)),
      categoryId,
      isAvailable,
    },
  };
}

function validateOrderInput(body) {
  const restaurantId = parsePositiveId(body?.restaurantId);
  if (!restaurantId) return { error: "A valid restaurantId is required." };

  if (!Array.isArray(body?.items) || body.items.length === 0) {
    return { error: "Order must contain at least one item." };
  }

  const mergedQuantities = new Map();
  for (const rawItem of body.items) {
    const menuItemId = parsePositiveId(rawItem?.menuItemId);
    const quantity = Number(rawItem?.quantity);
    if (!menuItemId || !Number.isInteger(quantity) || quantity <= 0 || quantity > 50) {
      return { error: "Each item needs a valid menuItemId and integer quantity (1-50)." };
    }
    mergedQuantities.set(menuItemId, (mergedQuantities.get(menuItemId) || 0) + quantity);
  }

  const items = Array.from(mergedQuantities.entries()).map(([menuItemId, quantity]) => ({
    menuItemId,
    quantity,
  }));

  return { data: { restaurantId, items } };
}

module.exports = {
  ALLOWED_ROLES,
  ORDER_TRANSITIONS,
  parsePositiveId,
  validateRegisterInput,
  validateLoginInput,
  validateRestaurantInput,
  validateMenuItemInput,
  validateOrderInput,
};
