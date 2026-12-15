const API_BASE = window.APP_CONFIG.API_BASE_URL.replace(/\/+$/, "");

const state = {
  token: localStorage.getItem("acm_task3_token") || "",
  user: null,
  events: [],
  myRegistrations: [],
};

const el = {
  userBadge: document.getElementById("user-badge"),
  openAuthBtn: document.getElementById("open-auth-btn"),
  logoutBtn: document.getElementById("logout-btn"),
  statusBanner: document.getElementById("status-banner"),
  statusMessage: document.getElementById("status-message"),
  statusClose: document.getElementById("status-close"),
  loadingBar: document.getElementById("loading-bar"),
  filterForm: document.getElementById("filter-form"),
  searchInput: document.getElementById("search-input"),
  sigFilter: document.getElementById("sig-filter"),
  eventsList: document.getElementById("events-list"),
  eventsCount: document.getElementById("events-count"),
  eventFormHeading: document.getElementById("event-form-heading"),
  formAuthHint: document.getElementById("form-auth-hint"),
  cancelEditBtn: document.getElementById("cancel-edit-btn"),
  eventForm: document.getElementById("event-form"),
  editingEventId: document.getElementById("editing-event-id"),
  evTitle: document.getElementById("ev-title"),
  evSig: document.getElementById("ev-sig"),
  evVenue: document.getElementById("ev-venue"),
  evDate: document.getElementById("ev-date"),
  evCapacity: document.getElementById("ev-capacity"),
  evDescription: document.getElementById("ev-description"),
  eventSubmitBtn: document.getElementById("event-submit-btn"),
  myRsvpsList: document.getElementById("my-rsvps-list"),
  refreshRsvpsBtn: document.getElementById("refresh-rsvps-btn"),
  authDialog: document.getElementById("auth-dialog"),
  closeAuthBtn: document.getElementById("close-auth-btn"),
  tabLogin: document.getElementById("tab-login"),
  tabRegister: document.getElementById("tab-register"),
  authModalTitle: document.getElementById("auth-modal-title"),
  loginForm: document.getElementById("login-form"),
  registerForm: document.getElementById("register-form"),
  confirmDialog: document.getElementById("confirm-dialog"),
  confirmText: document.getElementById("confirm-text"),
  confirmCancel: document.getElementById("confirm-cancel"),
  confirmOk: document.getElementById("confirm-ok"),
  detailDialog: document.getElementById("detail-dialog"),
  detailTitle: document.getElementById("detail-title"),
  detailMeta: document.getElementById("detail-meta"),
  detailDesc: document.getElementById("detail-desc"),
  detailAttendees: document.getElementById("detail-attendees"),
  detailClose: document.getElementById("detail-close"),
};

let activeRequests = 0;

function setLoading(isLoading) {
  activeRequests = Math.max(0, activeRequests + (isLoading ? 1 : -1));
  el.loadingBar.classList.toggle("hidden", activeRequests === 0);
}

function showBanner(type, message) {
  el.statusBanner.className = `banner is-${type}`;
  el.statusMessage.textContent = message;
}

function clearBanner() {
  el.statusBanner.className = "banner hidden";
  el.statusMessage.textContent = "";
}

async function apiRequest(path, options = {}) {
  setLoading(true);
  try {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    if (state.token) {
      headers.Authorization = `Bearer ${state.token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return data;
  } finally {
    setLoading(false);
  }
}

function confirmAction(message) {
  return new Promise((resolve) => {
    el.confirmText.textContent = message;
    el.confirmDialog.showModal();

    let settled = false;
    const cleanup = (result) => {
      if (settled) return;
      settled = true;
      el.confirmOk.removeEventListener("click", onOk);
      el.confirmCancel.removeEventListener("click", onCancel);
      el.confirmDialog.removeEventListener("close", onDialogClose);
      if (el.confirmDialog.open) {
        el.confirmDialog.close();
      }
      resolve(result);
    };

    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);
    const onDialogClose = () => cleanup(false);

    el.confirmOk.addEventListener("click", onOk);
    el.confirmCancel.addEventListener("click", onCancel);
    el.confirmDialog.addEventListener("close", onDialogClose);
  });
}

function updateAuthUI() {
  const signedIn = Boolean(state.user);
  el.userBadge.classList.toggle("hidden", !signedIn);
  el.logoutBtn.classList.toggle("hidden", !signedIn);
  el.openAuthBtn.classList.toggle("hidden", signedIn);
  el.refreshRsvpsBtn.classList.toggle("hidden", !signedIn);
  el.formAuthHint.classList.toggle("hidden", signedIn);

  if (signedIn) {
    el.userBadge.textContent = `${state.user.name} (${state.user.roll_no})`;
  } else {
    el.userBadge.textContent = "";
  }
}

function formatLocalDate(isoString) {
  return new Date(isoString).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function toDatetimeLocalValue(isoString) {
  const date = new Date(isoString);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function resetEventForm() {
  el.editingEventId.value = "";
  el.eventForm.reset();
  el.evCapacity.value = "40";
  el.eventFormHeading.textContent = "Create Event";
  el.eventSubmitBtn.textContent = "Publish Event";
  el.cancelEditBtn.classList.add("hidden");
}

function startEditingEvent(ev) {
  el.editingEventId.value = String(ev.id);
  el.evTitle.value = ev.title;
  el.evSig.value = ev.sig;
  el.evVenue.value = ev.venue;
  el.evDate.value = toDatetimeLocalValue(ev.event_date);
  el.evCapacity.value = String(ev.capacity);
  el.evDescription.value = ev.description;
  el.eventFormHeading.textContent = `Edit Event #${ev.id}`;
  el.eventSubmitBtn.textContent = "Save Changes";
  el.cancelEditBtn.classList.remove("hidden");
  el.eventForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
  el.evTitle.focus();
}

function renderEvents() {
  el.eventsList.replaceChildren();
  el.eventsCount.textContent = `${state.events.length} event(s)`;

  if (state.events.length === 0) {
    const empty = document.createElement("p");
    empty.className = "panel muted";
    empty.textContent = "No events match your current filters.";
    el.eventsList.appendChild(empty);
    return;
  }

  const registeredEventIds = new Set(state.myRegistrations.map((r) => r.event_id));

  state.events.forEach((ev) => {
    const card = document.createElement("article");
    card.className = "event-card";

    const top = document.createElement("div");
    top.className = "event-top";

    const sigPill = document.createElement("span");
    sigPill.className = "pill";
    sigPill.textContent = ev.sig;

    const seats = document.createElement("span");
    seats.className = "muted small";
    seats.textContent = `${ev.confirmed_count} / ${ev.capacity} confirmed`;
    top.append(sigPill, seats);

    const title = document.createElement("h3");
    title.style.margin = "0";
    title.textContent = ev.title;

    const meta = document.createElement("p");
    meta.className = "event-meta";
    meta.textContent = `${formatLocalDate(ev.event_date)} · ${ev.venue} · Host: ${ev.creator_name}`;

    const desc = document.createElement("p");
    desc.style.margin = "0";
    desc.textContent = ev.description;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const rsvpBtn = document.createElement("button");
    rsvpBtn.type = "button";
    rsvpBtn.className = "btn btn-primary btn-sm";
    if (registeredEventIds.has(ev.id)) {
      rsvpBtn.textContent = "Already Registered";
      rsvpBtn.disabled = true;
    } else {
      rsvpBtn.textContent = ev.confirmed_count >= ev.capacity ? "Join Waitlist" : "RSVP Now";
      rsvpBtn.addEventListener("click", () => handleRegisterForEvent(ev.id));
    }
    actions.appendChild(rsvpBtn);

    const detailsBtn = document.createElement("button");
    detailsBtn.type = "button";
    detailsBtn.className = "btn btn-secondary btn-sm";
    detailsBtn.textContent = "Details";
    detailsBtn.addEventListener("click", () => handleViewEventDetails(ev.id));
    actions.appendChild(detailsBtn);

    if (state.user && state.user.id === ev.created_by) {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-secondary btn-sm";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => startEditingEvent(ev));

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn btn-danger btn-sm";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () => handleDeleteEvent(ev));

      actions.append(editBtn, deleteBtn);
    }

    card.append(top, title, meta, desc, actions);
    el.eventsList.appendChild(card);
  });
}

function renderMyRsvps() {
  el.myRsvpsList.replaceChildren();

  if (!state.user) {
    const msg = document.createElement("p");
    msg.className = "muted small";
    msg.textContent = "Sign in to view and manage your event registrations.";
    el.myRsvpsList.appendChild(msg);
    return;
  }

  if (state.myRegistrations.length === 0) {
    const msg = document.createElement("p");
    msg.className = "muted small";
    msg.textContent = "You haven't registered for any events yet.";
    el.myRsvpsList.appendChild(msg);
    return;
  }

  state.myRegistrations.forEach((reg) => {
    const card = document.createElement("article");
    card.className = "rsvp-card";

    const top = document.createElement("div");
    top.className = "event-top";

    const title = document.createElement("strong");
    title.textContent = reg.event_title;

    const statusPill = document.createElement("span");
    statusPill.className = `pill pill-${reg.status}`;
    statusPill.textContent = reg.status;
    top.append(title, statusPill);

    const meta = document.createElement("p");
    meta.className = "event-meta";
    meta.textContent = `${reg.sig} · ${formatLocalDate(reg.event_date)}`;

    const noteInput = document.createElement("input");
    noteInput.type = "text";
    noteInput.value = reg.notes || "";
    noteInput.placeholder = "Optional attendee note...";
    noteInput.className = "rsvp-note-input";
    noteInput.style.cssText = "padding:8px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);";

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "btn btn-secondary btn-sm";
    saveBtn.textContent = "Save Note";
    saveBtn.addEventListener("click", () => handleUpdateRsvp(reg, noteInput.value));

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn-danger btn-sm";
    cancelBtn.textContent = "Cancel RSVP";
    cancelBtn.addEventListener("click", () => handleCancelRsvp(reg));

    actions.append(saveBtn, cancelBtn);
    card.append(top, meta, noteInput, actions);
    el.myRsvpsList.appendChild(card);
  });
}

async function loadEvents() {
  const params = new URLSearchParams();
  const search = el.searchInput.value.trim();
  const sig = el.sigFilter.value;

  if (search) params.set("search", search);
  if (sig && sig !== "All") params.set("sig", sig);

  const queryString = params.toString() ? `?${params.toString()}` : "";
  const data = await apiRequest(`/events${queryString}`);
  state.events = data.events || [];
  renderEvents();
}

async function loadMyRsvps() {
  if (!state.token) {
    state.myRegistrations = [];
    renderMyRsvps();
    renderEvents();
    return;
  }

  const data = await apiRequest("/registrations/my");
  state.myRegistrations = data.registrations || [];
  renderMyRsvps();
  renderEvents();
}

async function hydrateSession() {
  if (!state.token) {
    state.user = null;
    updateAuthUI();
    return;
  }

  try {
    const data = await apiRequest("/auth/me");
    state.user = data.user;
  } catch (err) {
    state.token = "";
    state.user = null;
    localStorage.removeItem("acm_task3_token");
  }
  updateAuthUI();
}

async function handleViewEventDetails(eventId) {
  try {
    const data = await apiRequest(`/events/${eventId}`);
    const ev = data.event;
    const regs = data.registrations || [];

    el.detailTitle.textContent = ev.title;
    el.detailMeta.textContent = `${ev.sig} · ${formatLocalDate(ev.event_date)} · ${ev.venue} · Capacity ${ev.capacity}`;
    el.detailDesc.textContent = ev.description;
    el.detailAttendees.replaceChildren();

    if (regs.length === 0) {
      const none = document.createElement("p");
      none.className = "muted small";
      none.textContent = "No participants registered yet.";
      el.detailAttendees.appendChild(none);
    } else {
      regs.forEach((r) => {
        const row = document.createElement("div");
        row.className = "rsvp-card";
        row.style.padding = "10px 12px";

        const line = document.createElement("div");
        line.className = "event-top";

        const who = document.createElement("span");
        who.textContent = `${r.user_name} (${r.roll_no})`;

        const pill = document.createElement("span");
        pill.className = `pill pill-${r.status}`;
        pill.textContent = r.status;

        line.append(who, pill);
        row.appendChild(line);
        el.detailAttendees.appendChild(row);
      });
    }

    el.detailDialog.showModal();
  } catch (err) {
    showBanner("error", err.message);
  }
}

async function handleRegisterForEvent(eventId) {
  if (!state.user) {
    el.authDialog.showModal();
    showBanner("error", "Please sign in first to RSVP for an event.");
    return;
  }

  try {
    const data = await apiRequest("/registrations", {
      method: "POST",
      body: JSON.stringify({ eventId, notes: "" }),
    });
    showBanner("success", `RSVP recorded with status: ${data.registration.status}.`);
    await Promise.all([loadEvents(), loadMyRsvps()]);
  } catch (err) {
    showBanner("error", err.message);
  }
}

async function handleDeleteEvent(ev) {
  const approved = await confirmAction(`Delete "${ev.title}"? This also removes all RSVPs.`);
  if (!approved) return;

  try {
    await apiRequest(`/events/${ev.id}`, { method: "DELETE" });
    if (el.editingEventId.value === String(ev.id)) {
      resetEventForm();
    }
    showBanner("success", "Event deleted.");
    await Promise.all([loadEvents(), loadMyRsvps()]);
  } catch (err) {
    showBanner("error", err.message);
  }
}

async function handleUpdateRsvp(reg, newNotes) {
  try {
    await apiRequest(`/registrations/${reg.id}`, {
      method: "PUT",
      body: JSON.stringify({ status: reg.status, notes: newNotes }),
    });
    showBanner("success", "RSVP note updated.");
    await loadMyRsvps();
  } catch (err) {
    showBanner("error", err.message);
  }
}

async function handleCancelRsvp(reg) {
  const approved = await confirmAction(`Cancel your RSVP for "${reg.event_title}"?`);
  if (!approved) return;

  try {
    await apiRequest(`/registrations/${reg.id}`, { method: "DELETE" });
    showBanner("success", "RSVP cancelled.");
    await Promise.all([loadEvents(), loadMyRsvps()]);
  } catch (err) {
    showBanner("error", err.message);
  }
}

function setupListeners() {
  el.statusClose.addEventListener("click", clearBanner);

  el.filterForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await loadEvents();
    } catch (err) {
      showBanner("error", err.message);
    }
  });

  el.eventForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.user) {
      el.authDialog.showModal();
      showBanner("error", "Sign in to create or edit events.");
      return;
    }

    const editingId = el.editingEventId.value;
    const rawDate = el.evDate.value ? new Date(el.evDate.value) : null;
    const eventDate = rawDate && !Number.isNaN(rawDate.getTime()) ? rawDate.toISOString() : "";

    const payload = {
      title: el.evTitle.value.trim(),
      sig: el.evSig.value,
      venue: el.evVenue.value.trim(),
      eventDate,
      capacity: Number(el.evCapacity.value),
      description: el.evDescription.value.trim(),
    };

    try {
      if (editingId) {
        await apiRequest(`/events/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        showBanner("success", "Event updated successfully.");
      } else {
        await apiRequest("/events", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showBanner("success", "Event published successfully.");
      }
      resetEventForm();
      await loadEvents();
    } catch (err) {
      showBanner("error", err.message);
    }
  });

  el.cancelEditBtn.addEventListener("click", resetEventForm);
  el.refreshRsvpsBtn.addEventListener("click", () => {
    loadMyRsvps().catch((err) => showBanner("error", err.message));
  });

  el.openAuthBtn.addEventListener("click", () => el.authDialog.showModal());
  el.closeAuthBtn.addEventListener("click", () => el.authDialog.close());
  el.detailClose.addEventListener("click", () => el.detailDialog.close());

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    [el.authDialog, el.detailDialog, el.confirmDialog].forEach((dlg) => {
      dlg.addEventListener("click", (e) => {
        if (e.target !== dlg) return;
        const rect = dlg.getBoundingClientRect();
        const inside =
          rect.top <= e.clientY &&
          e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX &&
          e.clientX <= rect.left + rect.width;
        if (!inside) dlg.close();
      });
    });
  }

  el.tabLogin.addEventListener("click", () => {
    el.authModalTitle.textContent = "Sign In";
    el.loginForm.classList.remove("hidden");
    el.registerForm.classList.add("hidden");
    el.tabLogin.className = "btn btn-primary btn-sm";
    el.tabRegister.className = "btn btn-secondary btn-sm";
  });

  el.tabRegister.addEventListener("click", () => {
    el.authModalTitle.textContent = "Create Account";
    el.registerForm.classList.remove("hidden");
    el.loginForm.classList.add("hidden");
    el.tabRegister.className = "btn btn-primary btn-sm";
    el.tabLogin.className = "btn btn-secondary btn-sm";
  });

  el.loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: document.getElementById("login-email").value.trim(),
          password: document.getElementById("login-password").value,
        }),
      });
      state.token = data.token;
      state.user = data.user;
      localStorage.setItem("acm_task3_token", data.token);
      el.loginForm.reset();
      el.authDialog.close();
      updateAuthUI();
      showBanner("success", `Welcome back, ${data.user.name}!`);
      await Promise.all([loadEvents(), loadMyRsvps()]);
    } catch (err) {
      showBanner("error", err.message);
    }
  });

  el.registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: document.getElementById("reg-name").value.trim(),
          rollNo: document.getElementById("reg-roll").value.trim(),
          email: document.getElementById("reg-email").value.trim(),
          password: document.getElementById("reg-password").value,
        }),
      });
      state.token = data.token;
      state.user = data.user;
      localStorage.setItem("acm_task3_token", data.token);
      el.registerForm.reset();
      el.authDialog.close();
      updateAuthUI();
      showBanner("success", `Account created for ${data.user.name}!`);
      await Promise.all([loadEvents(), loadMyRsvps()]);
    } catch (err) {
      showBanner("error", err.message);
    }
  });

  el.logoutBtn.addEventListener("click", () => {
    state.token = "";
    state.user = null;
    state.myRegistrations = [];
    localStorage.removeItem("acm_task3_token");
    resetEventForm();
    updateAuthUI();
    renderEvents();
    renderMyRsvps();
    showBanner("success", "Signed out.");
  });
}

async function init() {
  setupListeners();
  await hydrateSession();
  try {
    await Promise.all([loadEvents(), loadMyRsvps()]);
  } catch (err) {
    showBanner("error", `Unable to reach API (${err.message}). Make sure backend is running.`);
  }
}

init();
