# html-mini-tools

Four small browser applications, each of them a single HTML file that runs by double-clicking it.
No build step, no package manager, no server, no network requests. Everything a page needs is inlined;
the only external file is the vendored Three.js build required by the 3D view.

| Folder | Application | Purpose | localStorage key |
| --- | --- | --- | --- |
| `event-matrix/` | Event Matrix | Prioritise tasks on three axes and see them plotted in 3D | `event_matrix_v1` |
| `food-archive/` | Diet Log | Log meals, count how often each dish comes back, rate dishes | `va-diet-log:v1` |
| `time-tracker/` | Time Tracking & Improvement | Record hours per event, compare them against skill goals, import from text | `time-improve.v1` |
| `mood-tracker/` | Mood / Gain / State Tracker | One score per dimension per day, with monthly and yearly summaries | `daily3d_stats_v1` |

## Running any of them

Open the folder and double-click `index.html`. Chrome, Edge, Firefox and Safari all work; there is
nothing to install. Each page lives entirely on the `file://` protocol.

Data is written to that browser's `localStorage`, which is keyed by the exact file URL. Consequences
worth knowing before you start:

- Moving or renaming the HTML file gives it a different URL, and the old data will look gone.
- Clearing site data, using private windows or switching browsers loses the archive.
- Every application therefore ships an export (`.txt` / `.md`) and an import path. Export is the only
  real backup.

## The applications

### event-matrix — Event Matrix

A three-axis priority board. Each event carries urgency (X), willingness (Y) and impact (Z), each an
integer from 0 to 100. Events are grouped into libraries and month ranges, and the ranking is the
magnitude of the cross product of the event vector with a basis vector b that you can edit.

- `score = |v x b|`, with `v = (urgency, willingness, impact)`; ties are broken by name.
- The 3D view maps the logical right-handed frame to Three.js as `(x, y, z) -> (x, z, -y)` so that
  impact stays vertical without mirroring the scene. Drag to orbit, scroll to zoom, hover to inspect.
- Completing an event removes it from the plot and the ranking but keeps it in its library.
- Undo window of 8 seconds for a deleted event.
- Export writes JSON (`.txt`) or JSON inside a fence plus a readable table (`.md`); both import back.
- `three.min.js` (r159 UMD build, MIT) must sit beside `index.html`; without it only the 3D pane fails.

### food-archive — Diet Log

A meal log with a frequency pool. Each dish is counted per day, per meal; submitting the same dish
twice on the same day is skipped instead of inflating the count.

- Primary key is `date + meal + dish name with whitespace removed`.
- Star ratings (0-5) and free-text notes per dish, saved as you type.
- Export and import share one line protocol, so `.txt` and `.md` are interchangeable:
  `[RECORD] date | meal | dish, dish` and `[META] meal | dish | rating | note`.
- Import modes: merge (local metadata wins), update (imported metadata wins), replace (wipe, rebuild).

### time-tracker — Time Tracking & Improvement

Time logging with a text parser, so an existing Markdown journal can be imported rather than retyped.

- Records carry date, event, type, duration and a note.
- Two donut charts: events inside one type, and total time per type.
- Per-event progress against a beginner goal and a proficient goal, with a marker on the bar.
- The parser understands Markdown tables, list lines, `key: value` lines, `[type]` brackets and
  `#tag`s; durations can be written `2h`, `2.5 hours`, `90 min`, `1h30m`, `01:30` or a bare number
  of minutes.
- Exported Markdown has six sections; only section 5 ("Time records") is re-imported, so a round trip
  never double counts the summary.
- The parser still recognises the Chinese field names used by earlier versions of this tool. Those
  keywords are stored as `\uXXXX` escapes so the source file stays pure ASCII; see
  `U()` and `U_RE()` in the script.

### mood-tracker — Mood / Gain / State Tracker

One record per entry, three independent scores in the range -100 to 100, an explicit weight, and
optional keywords. Records are never merged per day: each one is weighted on its own.

- Weighted mean = `sum(score x weight) / sum(weight)`; arithmetic mean = `sum(score) / count`.
- Maxima and minima are taken from the raw score and every tied record is listed.
- Keyword table sorts by weight product, `sum(occurrences x record weight)`.
- Monthly summaries are grouped by `YYYY-MM`, yearly summaries by calendar year; the two never merge.
- Strict import: six pipe-separated fields per line, errors reported with line numbers, and any
  statistics block inside a file is ignored in favour of a local recomputation.

## Data formats at a glance

| Application | Export | Import |
| --- | --- | --- |
| event-matrix | JSON object, optionally wrapped in a Markdown fence | JSON, from the fence or the whole file |
| food-archive | line protocol (`[RECORD]` / `[META]`) | same line protocol, three merge modes |
| time-tracker | Markdown with six sections | section 5 only, plus free-form text parsing |
| mood-tracker | `.txt` / `.md` with `## Daily Records` and `## Statistics` | strict six-field lines, statistics recomputed |

## What is deliberately absent

- No CDN, no font loading, no analytics, no telemetry, no `fetch` of any kind.
- No framework and no bundler: each page is HTML, CSS and one inline script.
- No server component. Import and export go through the local file system or the clipboard.

## Verification

Each page was exercised in headless Microsoft Edge (Chromium) through the DevTools protocol, driving
real clicks and form submissions rather than only checking that the page loads. The suites cover
rendering, form validation, rating and deletion flows, chart output, and export followed by
re-import with field-level comparison.

| Page | Assertions | Page errors |
| --- | --- | --- |
| event-matrix | 14 / 14 | 0 |
| food-archive | 13 / 13 | 0 |
| time-tracker | 14 / 14 | 0 |
| mood-tracker | 10 / 10 | 0 |

Additionally, every inline script passes `node --check`, and each file is verified to contain no
non-ASCII characters other than the `Σ` used in the statistics formulas.

## Third-party code

`event-matrix/three.min.js` is the official Three.js r159 UMD build, MIT licensed; the licence header
is kept intact. The console warning it prints about the deprecated UMD build is upstream and harmless.

## Licence

No licence file is included, which leaves the default of all rights reserved. Add one if you intend
to accept contributions, and note that `three.min.js` stays under MIT regardless.
