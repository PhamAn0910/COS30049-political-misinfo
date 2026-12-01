# Eilo dashboard reference (design system A)

Source: [Eilo - Finance management Dashboard UI](https://dribbble.com/shots/27826935-Eilo-Finance-managment-Dashboard-UI)
by Jack R. for RonDesignLab on Dribbble. It is a concept shot, not a live product, so there is no real page to
inspect. The shot also has a short motion video on the Dribbble page.

The user picked it for its clean design, structure and colour.

## Screenshots

| File | What to look at |
|---|---|
| `01-monitor-full-dashboard.png` | The whole screen: left panel, tabs, stat row, coloured cards |
| `02-dashboard-front-view.jpg` | The most front-on view; best for measuring spacing and type sizes |
| `03-full-layout-with-sidebar.jpg` | Left panel plus main area together |
| `04-chart-card-and-filter-chips.jpg` | Yellow chart card, filter chips with one active pink chip, black square "+" button |
| `05-progress-rows-and-stat-figures.jpg` | Pink panel with thin progress rows and large figures |
| `06-sidebar-title-and-card.jpg` | Two-tone page title and the white card in the left panel |

## What to take from it

- **Colour.** A pale grey page with a soft yellow, pink and lavender gradient across it. Strong colour appears only
  as whole-card fills (one yellow card, one pink panel); everything else is grey, white or near-black. Values sampled
  from `02-dashboard-front-view.jpg`, so treat them as close, not exact:
  - yellow card `#fdf377`
  - pink panel `#f7d1e0`
  - lavender wash `#dcd9ec`
  - page grey `#e9e8ed`
  - muted subtitle grey about `#a4a2a5`
  - near-black buttons about `#1c1c1e` (estimated)
  - small red markers about `#e5484d` (estimated)
- **Two-tone headings.** Every card title is one dark word over a second grey word, such as "Work / Performed" and
  "Interface / Concept". Labels follow the same pattern: "Hours / Spent", "Payment / Total", "State / Tax".
- **Big plain numbers.** Key figures are large and regular weight with plenty of space around them, not bold.
- **Controls.**
  - Segmented tabs (Details, Totals, Payments...) with a white active tab.
  - Filter chips with icons; the active chip turns pink.
  - Square icon buttons, black for the main action and yellow for the secondary one.
- **Charts.** Very thin lines, small red dots and dotted guides. There are no heavy fills, grid boxes or legends.
- **Structure.** A fixed left panel holds context; the main area is a tight grid of cards with almost no gaps and
  small radii.

## Watch out for

- Red is used decoratively in the shot, but in this app red means "misinformation". Keep red and green for verdicts
  only, and use the yellow and pink for emphasis.
- Grey-on-grey subtitles are low contrast. Darken them enough to pass WCAG AA (4.5:1 for body text).
- The shot is light mode only, so a dark variant has to be designed.
- Do not copy the photos, logos or brand names in the shot; take only the patterns and tokens.
