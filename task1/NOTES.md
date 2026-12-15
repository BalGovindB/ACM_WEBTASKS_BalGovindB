# Task 1 Notes — UI/UX Design (ACM Portal Redesign)

## Design & Architecture Decisions
- **8-Section Linear + Anchor Architecture:** Structured the landing flow in a clear narrative order (*Mission -> SIGs -> Events -> Proof/Projects -> People -> Resources -> Join*) so first-year students never get lost hunting through nested submenus.
- **3 Palette & Typography Options Provided:** Chose **Option A (ACM Obsidian & Cyan)** as the primary token set because dark slate `#0B1120` paired with sky cyan `#38BDF8` keeps WCAG AA contrast (>= 6:1 on body text) while avoiding harsh pure-black glare.
- **Interactive HTML/CSS/JS Reference Prototype (`prototype/`):** Built a lightweight zero-dependency prototype alongside the Figma checklist so every spacing rule, hover transition, modal interaction, and responsive breakpoint (`375px`, `768px`, `1440px`) can be tested directly in Chrome DevTools before locking components in Figma.
- **Accessibility by Default:** Added skip-to-content navigation, semantic `<header>/<main>/<section>/<footer>` landmarks, keyboard-closable `<dialog>` modal (`closedby="any"` + Safari backdrop fallback + `overscroll-behavior: contain`), `aria-selected` tabs for SIG switching, and `@media (prefers-reduced-motion: reduce)` guards.
- **Reusable Vector Icon Set (`assets/`):** Exported standalone SVG icons (`hero-network.svg`, `icon-mentorship.svg`, `icon-opensource.svg`, `icon-global.svg`) matching the prototype so they can be dropped directly into Figma frames.

## Problems Considered & Solutions
1. **Problem:** Showing all 4 SIGs + their sub-topics + learning tracks at once creates massive vertical clutter on mobile (`375px`).
   - **Solution:** Used an accessible tabbed SIG Explorer on Desktop/Tablet/Mobile where one SIG's detailed curriculum, tools, and lead are active at a time, reducing scroll fatigue while keeping all 4 SIGs one click away.
2. **Problem:** Recruitment links and learning resources are scattered across GitHub and PDFs on many club sites.
   - **Solution:** Grouped resources directly by track (Beginner -> Intermediate -> Reference/ACM Digital Library) inside Section 7 with direct action links.

## Interview Q&A Cheat Sheet

1. **Q: Why did you choose this color palette and font pairing?**
   - **A:** `#0B1120` canvas with `#111827` elevated surfaces gives clear visual layering without pure-black harshness; `#38BDF8` provides crisp primary CTAs with strong contrast; `Space Grotesk` headings distinguish technical branding while `Inter` keeps long paragraphs highly readable at `16px / 1.6`.
2. **Q: How did you handle responsiveness across Desktop, Tablet, and Mobile?**
   - **A:** I used a 12-col (`1440px`) -> 8-col (`768px`) -> 4-col (`375px`) grid system. Multi-card grids step down from 3–4 columns on desktop to 2 columns on tablet and 1 column on mobile, while the top horizontal navbar collapses into an accessible toggleable drawer below `768px`.
3. **Q: What UX issues did you fix compared to a typical student chapter site?**
   - **A:** Replaced scattered links with a single 3-step student onboarding flow (*Pick SIG -> Attend Workshop -> Use Learning Track*), removed distracting pointer gimmicks on small viewports, and ensured WCAG AA text contrast and `prefers-reduced-motion` support.
4. **Q: How did you ensure accessibility in your UI design?**
   - **A:** Minimum `16px` body copy, >= `4.5:1` text contrast, visible keyboard `:focus-visible` rings, semantic landmarks, `44px+` touch targets on mobile buttons/tabs, and clean state labels (not relying on color alone).
5. **Q: How would a developer implement your Figma design cleanly?**
   - **A:** Directly map `design-tokens.json` into CSS custom properties (`:root` variables) and build responsive CSS Grid/Flexbox sections matching the 8/12-column constraints and Auto Layout spacing tokens (`8px` grid).
