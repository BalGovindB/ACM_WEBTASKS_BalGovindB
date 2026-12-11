const SIG_DATA = {
  ai: {
    tag: "Artificial Intelligence & ML",
    title: "SIG AI — Intelligent Systems & Applied Research",
    desc: "Master machine learning foundations, neural architectures, LLM workflows, and reproducible research through weekly reading circles and build sprints.",
    stack: ["Python", "PyTorch", "Scikit-Learn", "RAG"],
    schedule: "Wednesdays · 4:30 PM · Lab 2",
    entry: "Python + NumPy Basics",
  },
  cyber: {
    tag: "Offensive & Defensive Security",
    title: "SIG Cyber — CTF, Network & App Security",
    desc: "Explore web exploitation, cryptography, reverse engineering, and forensics while competing in national CTF challenges.",
    stack: ["Linux", "Burp Suite", "Wireshark", "Binary"],
    schedule: "Thursdays · 4:30 PM · Cyber Lab",
    entry: "Linux CLI + HTTP Basics",
  },
  dev: {
    tag: "Product Engineering",
    title: "SIG DEV — Full-Stack Web & Mobile Systems",
    desc: "Design accessible frontends, RESTful Node/Express backends, relational PostgreSQL schemas, and cloud deployments.",
    stack: ["HTML/CSS/JS", "Express.js", "PostgreSQL", "React Native"],
    schedule: "Fridays · 4:30 PM · Dev Studio",
    entry: "Git + HTML/CSS/JS Basics",
  },
  glitch: {
    tag: "Interactive Worlds",
    title: "SIG Glitch — Game Design & Creative Coding",
    desc: "Prototype mechanics, physics, shaders, and narrative loops in rapid collaborative game jams.",
    stack: ["Unity", "C#", "Pygame", "Blender"],
    schedule: "Saturdays · 2:00 PM · Media Room",
    entry: "Basic Programming Logic",
  },
};

const EVENTS = [
  {
    id: 1,
    category: "flagship",
    badge: "Flagship",
    title: "EvoLUMIN Hackathon",
    meta: "24-Hour Build · Campus Auditorium",
    summary: "Annual multi-track hackathon bringing student teams together to build software solutions under mentor guidance.",
  },
  {
    id: 2,
    category: "upcoming",
    badge: "Upcoming",
    title: "Full-Stack API & SQL Bootcamp",
    meta: "Saturday · 10:00 AM · SIG DEV",
    summary: "Hands-on session covering PostgreSQL schema design, parameterized queries, and deploying Express APIs.",
  },
  {
    id: 3,
    category: "upcoming",
    badge: "Upcoming",
    title: "ACM Summer School Prep",
    meta: "Next Month · Multi-Track",
    summary: "Introductory bridge workshop preparing newcomers across AI, Cyber, DEV, and Glitch tracks.",
  },
];

function setupMobileMenu() {
  const toggleBtn = document.getElementById("nav-toggle");
  const nav = document.getElementById("primary-nav");

  toggleBtn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
    });
  });
}

function setupSigTabs() {
  const tabs = document.querySelectorAll(".sig-tab");
  const tagEl = document.getElementById("sig-tag");
  const titleEl = document.getElementById("sig-title");
  const descEl = document.getElementById("sig-desc");
  const stackEl = document.getElementById("sig-stack");
  const scheduleEl = document.getElementById("sig-schedule");
  const entryEl = document.getElementById("sig-entry");

  function renderSig(key) {
    const item = SIG_DATA[key];
    if (!item) return;

    tagEl.textContent = item.tag;
    titleEl.textContent = item.title;
    descEl.textContent = item.desc;
    scheduleEl.textContent = item.schedule;
    entryEl.textContent = item.entry;

    stackEl.replaceChildren();
    item.stack.forEach((tech) => {
      const chip = document.createElement("span");
      chip.className = "tag-chip";
      chip.textContent = tech;
      stackEl.appendChild(chip);
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((btn) => {
        btn.classList.remove("is-active");
        btn.setAttribute("aria-selected", "false");
      });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");
      renderSig(tab.dataset.sig);
    });
  });

  renderSig("ai");
}

function setupEvents() {
  const grid = document.getElementById("events-grid");
  const filterBtns = document.querySelectorAll("[data-event-filter]");
  const dialog = document.getElementById("event-dialog");
  const modalClose = document.getElementById("modal-close");

  function openModal(eventItem) {
    document.getElementById("modal-tag").textContent = eventItem.badge;
    document.getElementById("modal-title").textContent = eventItem.title;
    document.getElementById("modal-meta").textContent = eventItem.meta;
    document.getElementById("modal-body").textContent = eventItem.summary;
    dialog.showModal();
  }

  function renderEvents(filter) {
    grid.replaceChildren();
    const visible = filter === "all"
      ? EVENTS
      : EVENTS.filter((ev) => ev.category === filter);

    visible.forEach((ev) => {
      const card = document.createElement("article");
      card.className = "card";

      const badge = document.createElement("span");
      badge.className = "pill";
      badge.textContent = ev.badge;

      const title = document.createElement("h3");
      title.textContent = ev.title;

      const meta = document.createElement("p");
      meta.className = "muted";
      meta.textContent = ev.meta;

      const summary = document.createElement("p");
      summary.textContent = ev.summary;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-secondary btn-sm";
      btn.textContent = "View Details";
      btn.addEventListener("click", () => openModal(ev));

      card.append(badge, title, meta, summary, btn);
      grid.appendChild(card);
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      renderEvents(btn.dataset.eventFilter);
    });
  });

  modalClose.addEventListener("click", () => dialog.close());
  document.getElementById("modal-cta").addEventListener("click", () => dialog.close());
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    dialog.addEventListener("click", (e) => {
      if (e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= e.clientY &&
        e.clientY <= rect.top + rect.height &&
        rect.left <= e.clientX &&
        e.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }

  renderEvents("all");
}

function setupJoinForm() {
  const form = document.getElementById("join-form");
  const feedback = document.getElementById("join-feedback");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const fullName = String(data.get("fullName") || "").trim();
    const rollNo = String(data.get("rollNo") || "").trim();
    const sig = String(data.get("sig") || "").trim();

    feedback.className = "form-feedback";
    if (!fullName || !rollNo || !sig) {
      feedback.classList.add("is-error");
      feedback.textContent = "Please fill in your name, roll number, and preferred SIG.";
      return;
    }

    feedback.classList.add("is-success");
    feedback.textContent = `Prototype preview: Recorded interest for ${fullName} (${rollNo}) in ${sig}.`;
    form.reset();
  });
}

setupMobileMenu();
setupSigTabs();
setupEvents();
setupJoinForm();
