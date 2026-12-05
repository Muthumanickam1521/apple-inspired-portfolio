---
name: preserve-functionality-tests
description: Use after any feature change or before committing in this portfolio. Rechecks tests/ and scripts/ (e2e.mjs, smoke.mjs), writes/updates automated tests so new functionality (e.g. active-section nav highlight) is locked in, and runs the full check suite.
---

# Preserve Functionality Automated Tests

## Purpose

Keep automated unit, E2E, and smoke tests synchronized with every change to UI behavior, styles, routes, or content so regressions are caught automatically before commit and in CI.

## When to use

- After adding, changing, or removing any component, route, CSS behavior, or `content/` structure.
- Before creating any commit (triggered automatically via `.githooks/pre-commit` and `.github/workflows/ci.yml`).

## Workflow

1. **Identify what changed**
   - Inspect modified components (`components/`, `app/`), stylesheets (`app/globals.css`), libraries (`lib/`), and content (`content/`).
   - List every user-visible behavior, accessibility attribute, and styling invariant introduced or altered.

2. **Recheck existing tests and scripts**
   - Review `tests/*.test.ts` and `tests/*.test.tsx` (Vitest + Testing Library).
   - Review `scripts/e2e.mjs` (Playwright browser suite), `scripts/smoke.mjs` (HTTP route checks), and `.github/workflows/ci.yml`.
   - Update any stale selectors, route expectations, or outdated assumptions caused by intentional changes.

3. **Write or update automated tests for new functionality**
   - **Unit / component tests (`tests/*.test.tsx`)**: Use Vitest (`@vitest-environment jsdom`) and `@testing-library/react`. Mock `next/navigation` (`usePathname`) as in `tests/site-header.test.tsx` when testing route-aware client components.
   - **CSS / static guards**: Read `app/globals.css` or `app/layout.tsx` via `node:fs` (as in `tests/functionality.test.tsx`) when preserving critical visual/accessibility rules.
   - **Browser E2E assertions (`scripts/e2e.mjs`)**: Add Playwright checks inside the existing `runTest(...)` and `assert(...)` pattern to verify real scroll, computed styles, and multi-route navigation.

4. **Run the full verification suite**
   - Always run:
     ```sh
     npm run lint
     npm run typecheck
     npm test
     ```
   - When a production server can be started, also verify build, smoke, and E2E:
     ```sh
     npm run build
     npm start &
     npm run smoke
     npm run test:e2e
     ```

5. **Preserve test integrity**
   - **Never** delete, skip, or weaken an existing assertion just to make a failing test pass. Fix the implementation bug, or update the test only if requirements intentionally changed—and document why.

## Currently protected functionality

- **Active nav section highlight**:
  - Homepage scroll-spy sets `.is-active` and `aria-current="location"` on the current section link, activates the last section at page bottom, and clears active state near the top (`scrollY < 100`).
  - Sub-routes highlight `Work` on `/work/*` and `Writing` on `/blog/*` with `aria-current="page"`.
  - Active style is minimal bold-only (`font-weight: 600`, `color: var(--ink)`) with no background box, border, or `::before` dot.
- **Theme toggle & persistence**: Switching light/dark updates `data-theme` and persists across page reloads.
- **Reading progress bar**: Rendered on sub-pages only (`/blog/*`, `/work/*`), absent on the homepage.
- **Responsive layout & zoom**: Grid columns adapt across breakpoints (1/2/3 columns) with zero horizontal overflow up to 200% zoom and 320px WCAG reflow.
- **Reduced motion**: Sections remain visible immediately when `prefers-reduced-motion: reduce` is enabled.

## Pre-commit checklist

- [ ] Changed behavior has corresponding Vitest unit tests in `tests/`.
- [ ] User flows and computed styles are covered in `scripts/e2e.mjs` (and routes in `scripts/smoke.mjs` if new routes were added).
- [ ] `npm run lint`, `npm run typecheck`, and `npm test` pass cleanly.
- [ ] Pre-commit hook (`.githooks/pre-commit`) and CI (`.github/workflows/ci.yml`) trigger tests automatically on every commit.
