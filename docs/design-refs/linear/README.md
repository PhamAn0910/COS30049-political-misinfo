# Linear reference (design system B)

Source: [linear.app](https://linear.app), the marketing site, which shows the product UI inside it. Screenshots
`01` to `07` were taken by the user on 2026-12-01; `08` was captured the same day.

The user picked it for its animation and its clean structure.

## Screenshots

| File | What to look at |
|---|---|
| `01-hero-nav-and-app-sidebar.png` | Top nav, huge tight headline, and the app sidebar (icon + label rows) |
| `02-statement-and-line-illustrations.png` | Two-tone statement text (white, then grey) and thin line illustrations with mono "FIG 0.1" labels |
| `03-board-cards-and-labels.png` | Board columns with counts, cards with small coloured-dot labels (Bug, Design) |
| `04-timeline-and-dot-chart.png` | Timeline and a dark chart: dot clusters in teal, thin red step lines |
| `05-grouped-list-and-diff.png` | Collapsible grouped list ("In Review 3") with status icons and an ID column |
| `06-colour-quote-cards.png` | The only big colour moments: pastel blue and acid yellow cards on black |
| `07-cta-and-footer.png` | Centred call to action with pill buttons; five-column footer |
| `08-app-sidebar-and-activity-feed.jpg` | App window: sidebar favourites and an activity feed with small avatars and timestamps |

## Tokens read from linear.app (2026-12-01)

- **Font:** `"Inter Variable"`, falling back to SF Pro Display and system-ui.
  - Weights: 400 normal, 510 medium, 590 semibold, 680 bold.
  - The 64 px headline is weight 510 with letter-spacing -1.408 px (about -0.022em).
- **Backgrounds** (layered near-blacks): `#08090a` page, `#0f1011` panel, `#141516`, `#191a1b`, `#1c1c1f`, `#232326`.
- **Text:** `#f7f8f8` primary, `#d0d6e0` secondary, `#8a8f98` tertiary, `#62666d` quaternary.
- **Borders:** `#23252a`, `#34343a`, plus translucent white `#ffffff0d` / `#ffffff14`.
- **Accent:** `#7170ff` (hover `#828fff`); brand indigo `#5e6ad2`.
- **Status colours:** green `#27a644`, red `#eb5757`, orange `#fc7840`, yellow `#f0bf00`, blue `#4ea7fc`.
- **Radii:** 4, 6, 8, 12, 16, 24, 32 px, and 9999 px for pills.

## Motion (what the user loves)

Read from the live site's CSS:

- **Speeds:** quick 0.1 s, regular 0.25 s; highlights fade out over 0.15 s.
- **Hover colour change:** 0.1 s with `cubic-bezier(.25, .46, .45, .94)` (ease-out-quad). This is the most common
  transition on the page.
- **Scroll-in reveals:** `filter` (blur) plus `transform` over 0.16 s with the same curve, so elements sharpen and
  slide in.
- **Panels and drawers:** `transform` over 0.7 s with `cubic-bezier(.32, .72, 0, 1)`, a soft spring-like settle.
- **Keyframes in use:** `fadeIn` / `fadeOut`, `scaleIn` / `scaleOut`, `slideFromLeft` / `slideFromRight`,
  `dialogBounce`, `tooltipOpen`, `shimmerSweep`, `cursorBlink`, `dotIn`.

The app already has `framer-motion`, so these can be reproduced without new dependencies. Respect
`prefers-reduced-motion`.

## What to take from it

- **Restraint.** Almost everything is grey on near-black. Colour is limited to tiny status dots and labels, plus one
  or two large pastel cards.
- **Sidebar navigation** with an icon and label per page. This directly answers the tutor's "clear navigation" point.
- **Two-tone text.** The key phrase is bright and the rest of the sentence is grey.
- **Grouped lists with counts and status icons.** These suit the "Recent checks" table and batch results.
- **Charts** with thin lines, dots and very faint dashed grids.

## Watch out for

- The site is dark-first; a light variant has to be designed for the existing theme toggle.
- The tutor asked for "friendlier". Pure Linear can feel cold, so warm it with the pastel cards from
  `06-colour-quote-cards.png` and plainer wording.
- Do not copy the Linear logo, the isometric illustrations or customer logos; take only the patterns and tokens.
