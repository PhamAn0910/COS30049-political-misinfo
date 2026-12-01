# Design guidelines

The frontend uses one design system, chosen on 2026-12-01 from two trials. It is based on the "Eilo" dashboard shot in
[design-refs/eilo-dashboard/](design-refs/eilo-dashboard/README.md): flat light tiles, soft colour used as whole-card
fills, two-tone titles and big plain numbers. This page says how to keep new screens consistent with it.

The tokens live in [frontend/src/index.css](../frontend/src/index.css). Components use the semantic utilities below,
never raw Tailwind colours (`slate-*`, `red-*`...) and never `dark:` variants. The tokens already switch with the theme.

## Direction

| | |
|---|---|
| Scene | A student, tutor or marker checks a news claim on a laptop or phone and wants a calm answer they can read at a glance. |
| Look | Pale grey canvas with a faint yellow, pink and lavender wash (light mode only). White tiles with small radii. No shadows on cards. |
| Signature | Two-tone titles (dark first line, grey second line) and big, regular-weight numbers on a yellow card. |
| Colour rule | Colour fills whole cards, at most one or two per page. Red and green mean misinformation and factual only. |

## Colour tokens

| Role | Utilities | Use for |
|---|---|---|
| Canvas | `bg-canvas` + `bg-canvas-wash` | The page background (already on the app root). |
| Surfaces | `bg-surface`, `bg-surface-raised`, `bg-surface-subtle`, `bg-muted` | Tiles; fields and inner tiles; chips and the tab strip; small badges and tracks. |
| Lines | `border-line`, `border-line-soft`, `border-line-strong` | Dividers; table rows; field and outline-button borders. Cards have no border. |
| Text | `text-fg`, `text-fg-secondary`, `text-fg-muted`, `text-fg-subtle`, `text-fg-faint`, `text-fg-hint` | Headings; body; secondary labels; hints; captions; counters. Every one passes 4.5:1 on its surfaces. |
| Accent | `bg-accent` / `text-on-accent`, `hover:bg-accent-hover`, `text-accent-text`, `bg-accent-soft`, `ring-accent-ring` | The one primary action (near-black in light mode, yellow in dark mode), links, selection and focus. |
| Highlights | `bg-highlight-yellow`, `bg-highlight-pink`, `bg-highlight-lavender` | Whole-card fills. Yellow is for the page's key figure or verdict. |
| Verdicts | `misinfo-*`, `factual-*`, `caution-*` with `-title`, `-text`, `-soft`, `-wash`, `-line` | Verdict headings, chips, alerts and their borders. Never for decoration. |

Put content on the yellow card inside `.on-highlight`. Yellow stays yellow in dark mode, so this keeps the ink dark.

Charts take their colours from [Charts/chartTheme.js](../frontend/src/components/Charts/chartTheme.js). These are fixed
values, because D3 and the graph's image export need real colours. SVG charts may also use `var(--ds-chart-misinfo)`
and `var(--ds-chart-factual)`.

## Type, shape and spacing

- Font: Plus Jakarta Sans Variable (self-hosted, loaded in `main.jsx`).
- Page title: `<TwoToneTitle as="h1" size="display" first="..." second="..." />`, then one intro paragraph in
  `text-sm text-fg-subtle` capped at about 70 characters per line.
- Card title: `TwoToneTitle` at `size="card"`, or a single `text-lg font-semibold` line.
- Figures: big and regular weight (`text-4xl font-normal tabular-nums`). Use `common/Kpi.jsx` for headline numbers, and
  add `highlight` to at most one tile per page.
- Radii: `rounded-control` (6 px) for buttons, fields, chips and badges; `rounded-card` (8 px) for tiles. Avoid pills,
  except status dots and the status badge.
- Gaps: `gap-3` between tiles, so they sit close like a board; `p-5 sm:p-6` inside tiles.

## Components and states

- Buttons and other tap targets are at least 44 px tall (`min-h-11`), and show a visible focus outline in the accent
  colour.
- Primary button: `bg-accent text-on-accent hover:bg-accent-hover`, one per view. Secondary actions: outline
  (`border border-line-strong`) or plain text.
- Tabs and segmented controls: a `bg-surface-subtle` strip, with the current item on `bg-surface` in `font-semibold`.
- Every data view handles loading, empty and error states. Errors use `misinfo-*` or `caution-*` wash panels with a
  "Try again" action.
- Motion: colour transitions only (Tailwind `transition-colors`). Keep page content visible without any animation.

## Before merging a new screen

1. No raw colour classes and no `dark:` in the new code.
2. Check it in light and dark mode at 375, 768 and 1280 px: no sideways scroll, and every page reachable from the
   menu.
3. Tab through it: every control is reachable and shows focus.
4. Run the render checker from the design skill (`.claude/skills/ak-frontend-design/scripts/render-check.mjs <url>`)
   and fix any error or contrast warning.
