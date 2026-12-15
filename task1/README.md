# Task 1 — UI/UX Design: ACM Student Chapter Portal Redesign

- **Author:** Bal Govind B (`AM.SC.U4CSE25028`)
- **Deliverables:** UX Research & Audit, Information Architecture, Design Tokens (`design-tokens.json`), Interactive Reference Prototype (`prototype/`), and Figma Build Checklist.

---

## 1. Research & Audit of the Existing ACM Portal

### Observed Structure (ACM Student Chapter — Amrita Amritapuri)
The current chapter presence covers essential information across:
- Landing summary with impact stats (active members, awards, projects, events, papers)
- About / chapter mission
- Four Special Interest Groups (SIGs): **SIG AI**, **SIG Cyber**, **SIG DEV**, **SIG Glitch**
- Events (Evolumin, Epochon, ACM Summer School, workshops)
- Achievements (ICPC, Smart India Hackathon, c0c0n CTF) & GitHub repositories (`ACM-Amrita-Amritapuri`)
- Core Team & Office Bearers

### Key UX Pain Points Identified
1. **Fragmented Navigation & Journey Friction:** Visitors (especially freshers) struggle to jump from discovering a SIG to finding its beginner roadmap and joining/attending its next session.
2. **Weak Visual Hierarchy in Dense Sections:** Impact stats, events, and team cards often compete with heavy visual effects (custom cursors/animations), hurting scanability on mobile.
3. **Inconsistent Information Density for Learning Resources:** Roadmaps, GitHub repositories, and ACM Digital Library links are separated across external links rather than grouped by SIG/skill level.
4. **Accessibility & Motion Gaps:** Low-contrast muted text on dark surfaces and unguarded animations for `prefers-reduced-motion` users.

### Redesign Goals
- Clear **3-click user journey**: *Discover Chapter → Pick a SIG → Join Next Workshop / Start Learning Roadmap*.
- Strict **typography + 8px spacing scale** and **WCAG AA (>= 4.5:1) contrast** across dark/light themes.
- Full coverage of all **8 required sections** across **Desktop (1440px)**, **Tablet (768px)**, and **Mobile (375px)** viewports.

---

## 2. Website Structure & Sitemap (8 Sections)

```text
ACM Portal Redesign
├── 1. Home / Landing         -> Value prop, primary CTA ("Explore SIGs" / "Join ACM"), 4 key metrics
├── 2. About ACM              -> Mission, peer-learning model, ACM India Chapter identity
├── 3. Technical SIGs         -> Interactive tabs/cards for AI, Cyber, DEV, Glitch (focus + stack + lead)
├── 4. Events & Workshops     -> Filterable cards (Upcoming / Flagship / Past) + Quick RSVP drawer/modal
├── 5. Projects & Achievements-> Filterable showcase (ICPC, SIH, c0c0n CTF, Open Source builds)
├── 6. Team Members           -> Faculty Advisors, Office Bearers, SIG Leads with GitHub/LinkedIn links
├── 7. Learning Resources     -> Beginner-to-Advanced tracks per SIG + ACM Digital Library + GitHub links
└── 8. Contact & Join ACM     -> Recruitment pathway (3 steps), FAQ, and validated Contact/Interest form
```

---

## 3. Palette & Typography Options (Choose 1 in Figma)

All tokens are exported in [`design-tokens.json`](./design-tokens.json).

### Option A (Recommended — "ACM Obsidian & Cyan"): Modern Technical Chapter
- **Primary Accent (ACM Tech Blue):** `#2563EB` (on white) / `#38BDF8` (on dark surfaces)
- **Secondary Accent (SIG Highlight):** `#10B981` (success/live status) & `#8B5CF6` (secondary badge)
- **Backgrounds:** `#0B1120` (Canvas), `#111827` (Elevated Card), `#1E293B` (Border/Surface)
- **Text:** `#F8FAFC` (Primary, ~16.8:1 contrast), `#94A3B8` (Secondary, ~6.4:1 contrast)
- **Typography:**
  - Headings: `Space Grotesk` (700/600, tight tracking `-0.02em`)
  - Body/UI: `Inter` (400/500/600, `16px` base, `1.6` line-height)
  - Code/Badges/Roll/Tags: `JetBrains Mono` (500)
- **Why it fits:** Distinctly technical, aligns with ACM's blue heritage while looking crisp for developer/AI/cyber audiences.

### Option B ("Swiss Academic Light"): Editorial & High-Readability
- **Primary Accent:** `#0057B8` (Classic ACM Blue) + `#F97316` (Warm Action Highlight)
- **Backgrounds:** `#F8FAFC` (Canvas), `#FFFFFF` (Cards), `#E2E8F0` (Hairline Borders)
- **Text:** `#0F172A` (Primary), `#475569` (Secondary)
- **Typography:** `Plus Jakarta Sans` (Headings) + `Inter` (Body) + `IBM Plex Mono` (Tags)
- **Why it fits:** Great if you prefer an academic, daylight-first look resembling modern engineering blogs.

### Option C ("Cyber Terminal High-Contrast"): Bold & Minimalist
- **Primary Accent:** `#22D3EE` (Electric Cyan) + `#F43F5E` (CTF/Alert Accent)
- **Backgrounds:** `#09090B` (Pure Zinc Black), `#18181B` (Card Surface)
- **Text:** `#FAFAFA` (Primary), `#A1A1AA` (Secondary)
- **Typography:** `Sora` (Headings) + `DM Sans` (Body) + `Fira Code` (Labels)
- **Why it fits:** Appeals strongly to CTF/cybersecurity and hackathon culture, though requires restraint so it stays clean.

---

## 4. Responsive Grid & Breakpoints

| Viewport | Frame Width | Columns | Gutter | Side Margin | Navigation Pattern |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Desktop** | `1440px` | 12-col | `24px` | `80px` (max content `1200px`) | Sticky top navbar with section links + "Join ACM" CTA |
| **Tablet** | `768px` | 8-col | `20px` | `32px` | Top bar + compact 2-column card grids |
| **Mobile** | `375px` | 4-col | `16px` | `20px` | Sticky header + accessible slide-down drawer menu + single-col stack |

---

## 5. Interactive Reference Prototype & Vector Assets

Open [`prototype/index.html`](./prototype/index.html) directly in any browser (or serve locally) to inspect the working responsive layout, SIG switcher, event filters, accessible modal, and reduced-motion-safe hover transitions across desktop, tablet, and mobile sizes. Standalone vector assets ready to drag into Figma are available in [`assets/`](./assets).

---

## 6. Manual Figma Execution Checklist (What You Must Do)

1. **Create Figma File:** Name it `ACM_Portal_Redesign_BalGovindB`.
2. **Set Up Styles / Variables:** Pick **Option A, B, or C** from Section 3 and enter the exact hex + typography tokens from [`design-tokens.json`](./design-tokens.json).
3. **Create Component Library Page:** Build reusable Auto-Layout components with variants for:
   - Navbar (Desktop / Mobile closed / Mobile open)
   - Primary & Secondary Buttons (`Default`, `Hover`, `Focus`, `Disabled`)
   - SIG Card, Event Card (with status pill), Team Card, Resource Row
   - Footer
4. **Build Desktop Frames (`1440px`):** Assemble all **8 sections** cleanly with consistent `80px`/`96px` section vertical padding.
5. **Adapt to Tablet (`768px`) & Mobile (`375px`):** Use Auto Layout wrap/stack rules so cards flow `4/3 cols -> 2 cols -> 1 col` without clipped text or horizontal overflow.
6. **Wire Prototype Interactions:**
   - Top nav smooth-scroll links & mobile hamburger overlay
   - SIG tab switching (`AI` / `Cyber` / `DEV` / `Glitch`)
   - Event detail / RSVP overlay modal
   - Button hover states (`Smart Animate`, `200ms ease-out`)
7. **Export & Submit:**
   - Paste the public Figma share link (with "Anyone with the link can view") into the root `README.md` and `task1/README.md`.
   - Export key frame PNGs into `task1/exports/` (optional, helpful if reviewers browse GitHub offline).
