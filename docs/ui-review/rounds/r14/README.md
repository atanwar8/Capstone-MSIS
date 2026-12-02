# Round 14 — a cleaner dashboard for the final demo (1 Dec 2026)

Product owner: Aryan. Asked for on 1 Dec 2026, after the W13 sponsor review: clean the dashboard, make Dependencies read like the planning tool's report he showed (stages, schedule, alerts, dependencies, in different colours), make the timeline cards grow when a forecast moves, and remove "text within text". Board UI's data table was the table reference.

Work branch `codex/w13-demo` (from `main` b7b4cc9). Variant A is the work branch; each B is one branch with one commit. All captures: the connected app at 1440 × 900, the local database freshly reset (`python -m app.cli reset-demo`), Maya Thompson (program manager) or Grace Kim (team manager, Experience).

Board UI was used as a reference, not installed: its components need React Aria and TanStack Table beside Ripple's Radix and shadcn, two component systems in one app. The B variants rebuild the patterns (tinted header row, one-line rows, lozenges, filter dropdowns) from the existing primitives and theme tokens; no dependency was added.

| Item | Branch | Change | How to reach it | Screenshot |
|---|---|---|---|---|
| h86 | `ab/r14-h86` | Dependencies: one line per link; team icon, code and name (team and people in the tooltip); scheduled date with a red `+Nd` chip; outlined stage lozenges (To do grey, In progress blue, Done green); the "needed by" link turns red when it makes the dependent start late; an Alert pill naming the cause (Blocked, Lena Fischer away, Waits for C-05, At risk). The handoff column becomes a "Review handoff" alert. | Maya → Product launch → Dependencies → Status: Late | `h86-dependencies.png` |
| h87 | `ab/r14-h87` | Timeline: a phase forecast past its window is drawn to its forecast end; the extra days are striped, the card takes an amber outline (red when blocked) and reads "Won't fit · forecast Dec 9 (+5d)". The forecast is the service's computed one, so someone away or moved off grows the card at once. | Maya → Product launch → Timeline (also the team manager's Timeline) | `h87-timeline.png` |
| h88 | `ab/r14-h88` | One thing per line: Team progress rows lose their second lines (head count, "N complete", the reason under the status, "2 of 2 working on it now", all now tooltips); the timeline how-to line, "10 phases", the checkpoints subtitle, "None flagged" and the repeated forecast line go. | Maya → Product launch → Overview; any Timeline | `h88-overview.png`, `h88-tm-timeline.png` |
| h89 | `ab/r14-h89` | The team manager gets **Dependencies** after Timeline: the project's report filtered to their team, with what the team is responsible for. Structure change, so it is asked here. | Grace → Dependencies | `h89-tm-dependencies.png` |

Sizes: `git diff --stat codex/w13-demo ab/r14-h<id>`.

The one question per item: does B do what you asked better than A?

## Picks (Aryan, 1 Dec 2026)

- h86 **B**, h87 **B**, h89 **yes**: cherry-picked onto `codex/w13-demo` (`3319bf0`, `5b2cf23`, `26c1251`). h89 uses the same report component as the program manager's tab, so it has h86's look ("standardization is key").
- h88 **A**: rejected; the second lines and how-to text stay. Branch `ab/r14-h88` is kept.
- After the picks: `npm test` (516 checks), `npx tsc --noEmit` and `npm run build` pass.
