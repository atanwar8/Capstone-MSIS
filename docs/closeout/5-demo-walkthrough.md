# 5. Demo walkthrough

The demo tells one story, one person at a time: a team manager new to the launch
finds her team behind and approves a time-off request; the program manager sees
what that does to go-live, finds out why, previews a fix and asks for the right
person; the team manager approves the cover and the launch is back on its date.

It is the story shown at the final presentation on 7 December 2026, and every
step is checked in a real browser by `docs/ui-review/tools/rehearse-w13.mjs`
(20 checks). The source script is [`docs/demo/ripple-demo.md`](../demo/ripple-demo.md).

![The demo as one flow](diagrams/8-demo-ripple.png)

## Before you start

1. **Reset the data** so the launch is on target and Anika's request is waiting.
   Locally: `cd backend && .venv/bin/python -m app.cli reset-demo`. Live site:
   `python -m app.cli reset-demo --cloud --yes` from a developer machine
   (guide 2, section 5).
2. **Sign in once**, as anyone, with any password. To become someone else, open
   your name at the top right; under **Switch to**, pick the role tab and the
   person. Their page opens at once.

**Who plays whom**

| Person | Role | In the story |
|---|---|---|
| Grace Kim | Team manager, Experience (also Platform) | New to the launch; approves Anika's time off, later approves the cover |
| Anika Rao | Engineer, Experience | Asked for time off, 7 – 18 December, before the demo starts |
| Maya Thompson | Program manager | Sees the launch slip, finds why, previews the fix, asks for cover |
| Yusuf Kaya | Engineer, Experience | The cover the Assistant recommends |

Today in the data is Friday 20 November 2026; the launch goes live Friday
8 January 2027.

## Part 1: Grace, the team manager

**Step 1. Sign in as Grace Kim** (Team manager; type "Experience" to find her).

**Step 2. Timeline.** Her phase C4 has grown past its window: "Won't fit ·
forecast Dec 9 (+5d)". Her team is already behind.

![Grace's timeline](screens/demo-story/01-grace-team-manager-timeline-phase-c4-won-t-fit.png)

**Step 3. Dependencies.** It opens on Experience. C-19 ends Dec 9 (+5d) and is
needed by C-25.5, the test exit before the cutover.

![Grace's dependencies](screens/demo-story/02-grace-dependencies-c-19-is-needed-by-c-25-5.png)

**Step 4. People.** Her four engineers; Anika Rao is on the launch.

![Grace's people](screens/demo-story/03-grace-people-anika-rao-on-the-launch.png)

**Step 5. Requests.** Anika Rao: time off Dec 7 – Dec 18, "Family trip".
**Approve.** A fair decision for her team, made in one click.

![Anika's request waiting](screens/demo-story/04-grace-requests-anika-s-pto-waiting.png)

![The request approved](screens/demo-story/05-grace-pto-approved.png)

## Part 2: Maya, the program manager

**Step 6. Switch to Maya Thompson** (Program manager).

**Step 7. All projects.** Product launch: **10d late**, completion Jan 18. The
bell: "Anika Rao is away: go-live moves to Jan 18".

![All projects, the launch 10 days late](screens/demo-story/06-maya-program-manager-all-projects-launch-10-days-late.png)

**Step 8. Open Product launch.** "10d late · Forecast Jan 18 · Anika Rao away,
was Jan 8".

![The launch overview](screens/demo-story/07-maya-product-launch-forecast-jan-18.png)

**Step 9. Timeline.** Phase D won't fit: "forecast Jan 11 (+11d)".

![Maya's timeline](screens/demo-story/08-maya-timeline-phase-d-won-t-fit.png)

**Step 10. Dependencies.** Status: **Waiting on someone**. C-25.5 ends Jan 11
(+18d), with the alert "Anika Rao away" (80 h waiting), and is needed by C-26
Cutover. This is the cause, in one line.

![Waiting on Anika](screens/demo-story/09-maya-dependencies-waiting-on-anika.png)

**Step 11. What-if scenario.** Someone is away: Anika Rao, Dec 7 – Dec 18,
cover found **80 h**: "go-live holds at Jan 8". Close it; a preview saves
nothing.

![The What-if](screens/demo-story/10-maya-what-if-80-h-of-cover-holds-jan-8.png)

**Step 12. Assistant.** Anika Rao, 80 h over 2 weeks. Recommended: **Yusuf
Kaya**, same team, takes all 80 h. **Request person.** The request goes to
Grace.

![The Assistant's recommendation](screens/demo-story/11-maya-assistant-request-yusuf-kaya.png)

## Part 3: close the loop

**Step 13. Switch to Grace.** Requests: Yusuf Kaya, "Covering Anika Rao, who is
away those weeks". **Approve.**

![Grace approves the cover](screens/demo-story/12-grace-yusuf-kaya-approved-as-cover.png)

**Step 14. Switch to Maya.** Product launch: **On target, Jan 8**. Phase D fits
again.

![Back on Jan 8](screens/demo-story/13-maya-launch-back-on-jan-8.png)

## What the story shows

| Who | Decided | Where |
|---|---|---|
| Employee | Asks for time off | Employee page, Time off |
| Team manager | Approves or declines time off; moves their people's hours between projects; approves or declines a request for one of their people | Team page: Requests, People |
| Program manager | Previews changes (someone away, someone moved, a new date); asks for people; accepts plans | Project page: Timeline, Dependencies, What-if, Assistant |
| Ripple | Recomputes every date at once, says why, alerts the program manager, recommends who could cover | Everywhere; status is computed, never stored |

## Two more scenarios

Each is checked by `docs/ui-review/tools/rehearse-ripple.mjs`. Reset the data
between runs.

### Moving someone between projects

Maya opens the Search refresh → What-if → Move someone: Will Hastings, from the
refresh to the launch, Nov 23 – Dec 31. The preview shows the refresh slipping
17 days, to Mar 15. Grace moves Will's hours on her People page. Maya sees the
refresh 17 days late; Dependencies shows B-06 waiting because "Will Hastings
moved off". The Assistant recommends Yusuf Kaya (92 h); Grace approves, and the
refresh is back on Feb 26.

| | |
|---|---|
| ![](screens/move-between-projects/02-maya-what-if-move-will-hastings-to-the-launch.png) | ![](screens/move-between-projects/03-grace-move-will-s-hours.png) |
| ![](screens/move-between-projects/06-maya-dependencies-b-06-waits-for-will.png) | ![](screens/move-between-projects/09-maya-search-refresh-back-on-feb-26.png) |

All nine steps: [`screens/move-between-projects/`](screens/move-between-projects/).

### Time off sent from the employee page

Lena Fischer (Employee; type "Lena") asks for Dec 7 – 24 off. Elena Vasquez
(Team manager, Content) approves. Maya sees the launch 14 days late (Jan 22),
with C-25.1 waiting because "Lena Fischer away". She requests the Assistant's top
recommendation; Elena approves; the launch is back on Jan 8.

| | |
|---|---|
| ![](screens/time-off-from-employee/01-lena-employee-time-off-request.png) | ![](screens/time-off-from-employee/02-maya-launch-14-days-late.png) |
| ![](screens/time-off-from-employee/03-maya-dependencies-lena-away.png) | ![](screens/time-off-from-employee/04-maya-launch-back-on-jan-8.png) |

## Rehearse it yourself

Locally, never against the live site (guide 2, section 3):

```sh
cd ripple-ui
node ../docs/ui-review/tools/rehearse-w13.mjs --base http://127.0.0.1:5174 --out /tmp/w13
```

Each rehearsal signs in as each person, takes every step, checks every number
above, saves a screenshot per step, and resets the local database at the end.
