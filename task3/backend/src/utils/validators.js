const ALLOWED_SIGS = ["SIG DEV", "SIG AI", "SIG Cyber", "SIG Glitch", "General"];
const ALLOWED_RSVP_STATUSES = ["confirmed", "waitlisted", "cancelled"];

function parsePositiveId(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    return null;
  }
  return num;
}

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function validateRegisterInput(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const rollNo = typeof body?.rollNo === "string" ? body.rollNo.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!name || name.length < 2) return { error: "Name must be at least 2 characters." };
  if (!isValidEmail(email)) return { error: "Please provide a valid email address." };
  if (!rollNo || rollNo.length < 3) return { error: "Roll number is required." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };

  return { data: { name, email, rollNo, password } };
}

function validateLoginInput(body) {
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!isValidEmail(email) || !password) {
    return { error: "Valid email and password are required." };
  }
  return { data: { email, password } };
}

function validateEventInput(body) {
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const sig = typeof body?.sig === "string" ? body.sig.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  const venue = typeof body?.venue === "string" ? body.venue.trim() : "";
  const eventDateRaw = typeof body?.eventDate === "string" ? body.eventDate.trim() : "";
  const capacity = Number(body?.capacity);

  if (title.length < 3) return { error: "Title must be at least 3 characters." };
  if (!ALLOWED_SIGS.includes(sig)) {
    return { error: `SIG must be one of: ${ALLOWED_SIGS.join(", ")}.` };
  }
  if (description.length < 10) return { error: "Description must be at least 10 characters." };
  if (venue.length < 2) return { error: "Venue is required." };

  const parsedDate = new Date(eventDateRaw);
  if (!eventDateRaw || Number.isNaN(parsedDate.getTime())) {
    return { error: "Please provide a valid eventDate (ISO timestamp)." };
  }

  if (!Number.isInteger(capacity) || capacity <= 0 || capacity > 5000) {
    return { error: "Capacity must be a positive integer between 1 and 5000." };
  }

  return {
    data: {
      title,
      sig,
      description,
      venue,
      eventDate: parsedDate.toISOString(),
      capacity,
    },
  };
}

function validateRsvpUpdate(body) {
  const status = typeof body?.status === "string" ? body.status.trim() : "";
  const notes = typeof body?.notes === "string" ? body.notes.trim() : "";

  if (!ALLOWED_RSVP_STATUSES.includes(status)) {
    return { error: `Status must be one of: ${ALLOWED_RSVP_STATUSES.join(", ")}.` };
  }
  if (notes.length > 250) {
    return { error: "Notes must be 250 characters or fewer." };
  }

  return { data: { status, notes } };
}

module.exports = {
  ALLOWED_SIGS,
  ALLOWED_RSVP_STATUSES,
  parsePositiveId,
  validateRegisterInput,
  validateLoginInput,
  validateEventInput,
  validateRsvpUpdate,
};
