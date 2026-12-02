# The Ripple demo: a team manager's decision, and the program manager who sees its ripple

One story, told one person at a time, as the sponsor asked in the W13 review: a team manager new to the launch finds her team behind and approves a time-off request; the program manager sees what that does to go-live, finds why, previews the fix, and asks for the right person. The data is modeled on the environment the sponsor described; Ripple does not connect to their tools. Today in the data is Fri 20 Nov 2026; the launch goes live Fri 8 Jan 2027.

Every step is checked in a real browser by `docs/ui-review/tools/rehearse-w13.mjs` (20 checks). Sign-in takes any password.

## Who plays whom

| Person | Role | In the story |
|---|---|---|
| **Grace Kim** | Team manager, Experience (also Platform) | Just handed the launch; approves Anika's time off, later approves the cover |
| **Anika Rao** | Engineer, Experience | Asked for PTO Dec 7 – 18 before the demo starts |
| **Maya Thompson** | Program manager | Sees the launch slip, finds why, previews the fix, requests cover |
| **Yusuf Kaya** | Engineer, Experience | The cover the Assistant recommends |

## Before you start

Sign in once per role. To show another team manager or another employee, open the name at the top right (the up/down arrow) and pick them under **Switch team manager** or **Switch employee**; no sign-out. Changing role (team manager to program manager) is Sign out and the sign-in page.

Reset the data: locally `cd backend && .venv/bin/python -m app.cli reset-demo`; the live site, ask Claude Code (`/reset-supabase`). Anika's request is then waiting.

## The story

**Opening (slides).** Many teams, many dates, dependencies between them; plans in Excel, status in PowerPoint, delivery in Jira, pulled together by hand.

### 1. Grace, the team manager (one sign-in)

1. **Sign in as Grace.** Team manager, type "Experience".
2. **Timeline.** Her phase C4 has grown past its window: "Won't fit · forecast Dec 9 (+5d)". She is already behind.
3. **Dependencies.** It opens on Experience. C-19 ends Dec 9 (+5d) and is **needed by** C-25.5, the test exit before the cutover.
4. **People.** Her four engineers; Anika Rao is on the launch.
5. **Requests.** Anika Rao: PTO Dec 7 – Dec 18, "Family trip". **Approve.**

### 2. Maya, the program manager (one sign-in)

6. **Sign in as Maya.**
7. **All projects.** Product launch: **10d late**, completion Jan 18. The bell: "Anika Rao is away: go-live moves to Jan 18".
8. **Open Product launch.** "10d late · Forecast Jan 18 · Anika Rao away, was Jan 8".
9. **Timeline.** Phase D won't fit: "forecast Jan 11 (+11d)".
10. **Dependencies.** Status: **Waiting on someone**. C-25.5 ends Jan 11 (+18d), alert "Anika Rao away" (80 h waiting), **needed by** C-26 Cutover.
11. **What-if scenario.** Someone is away: Anika Rao, Dec 7 – Dec 18, Cover found **80**. "go-live holds at Jan 8". Close it: a preview saves nothing.
12. **Assistant.** Anika Rao, 80 h over 2 weeks. Recommended: **Yusuf Kaya**, same team, takes all 80 h. **Request person.**

### 3. Close the loop

13. **Sign in as Grace.** Requests: Yusuf Kaya, "Covering Anika Rao, who is away those weeks". **Approve.**
14. **Sign in as Maya.** Product launch: **On target, Jan 8**. Phase D fits again.

**Closing (slides).** Back to the opening: one view of every team's dates and dependencies, the ripple of one decision computed at once, and the person to ask, instead of spreadsheets, slides and manual pulls.

## The whole flow

```mermaid
flowchart TB
  subgraph TM["Grace · team manager"]
    A1["Timeline: C4 won't fit, +5 days"] --> A2["Dependencies: C-19 needed by C-25.5"]
    A2 --> A3["People, then Requests"]
    A3 --> A4["Approves Anika's PTO, Dec 7 – 18"]
  end
  subgraph R["Ripple"]
    B1["80 h on C-25.5 wait for Anika"] --> B2["C-25.5, then C-26 cutover, then go-live: Jan 8 to Jan 18"]
  end
  subgraph PM["Maya · program manager"]
    C1["Alert and card: 10 days late"] --> C2["Timeline and Dependencies: why"]
    C2 --> C3["What-if: 80 h cover holds Jan 8"]
    C3 --> C4["Assistant: request Yusuf Kaya"]
  end
  A4 --> B1
  B2 --> C1
  C4 --> D1["Grace approves Yusuf"]
  D1 --> D2["Launch back on Jan 8"]
```

## Who decides what

| Who | Decides | Where |
|---|---|---|
| Engineer | Asks for time off | Employee page, Time off |
| Team manager | Approves or denies time off; moves their people's hours between projects; approves or denies a request for one of their people | Team page: Requests, People |
| Program manager | Previews changes (What-if: a date, someone away, someone moved); asks for people (Assistant); accepts plans | Project page: Timeline, Dependencies, What-if, Assistant |
| Ripple | Recomputes every date at once, says why, alerts the program manager, recommends who could cover | Everywhere; status is computed, never stored |

## More scenarios

Each is checked by its own rehearsal. Reset between runs.

**Move someone between projects** (`rehearse-ripple.mjs`, part 1). Maya: Search refresh → What-if → Move someone: Will Hastings, refresh to launch, Nov 23 – Dec 31: the refresh slips 17 days, to Mar 15. Grace: People → Move (Will) → Move hours. Maya: the refresh is 17d late; Dependencies → Waiting on someone: B-06 "Will Hastings moved off"; Assistant → request Yusuf Kaya (92 h). Grace approves; the refresh is back on Feb 26.

**Time off sent from the employee page** (`rehearse-ripple.mjs`, part 2). Lena Fischer (Employee, type "Lena") → Time off Dec 7 – 24 → Request. Elena Vasquez (Team manager, type "Content") approves. Maya: the launch is 14d late (Jan 22); C-25.1 "Lena Fischer away"; Assistant → request the top recommendation; Elena approves; back on Jan 8.

## Rehearse

Locally, never on the live site:

```sh
cd ripple-ui
node ../docs/ui-review/tools/rehearse-w13.mjs --base http://127.0.0.1:5174 --out /tmp/w13
```

Each rehearsal resets the local database when it ends.
