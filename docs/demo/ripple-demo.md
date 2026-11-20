# The Ripple demo: move someone, take PTO, watch the ripple

Two projects share people: the **Product launch** (go-live Fri 8 Jan 2027) and the **Search refresh** (go-live Fri 26 Feb 2027, already under way). Ripple shows what happens to every date when someone's hours move from one project to the other, or when someone takes time off, and who to ask for help. All data is synthetic; today in the data is Fri 20 Nov 2026.

Every step below is checked in a real browser by `docs/ui-review/tools/rehearse-ripple.mjs` (26 checks). Sign-in takes any password.

## Who plays whom

| Person | Role | Does in the demo |
|---|---|---|
| **Maya Thompson** | Program manager (both projects) | Watches the dates, previews changes, asks for people |
| **Grace Kim** | Team manager, Experience and Platform | Moves her people's hours, approves requests |
| **Will Hastings** | Engineer, Experience | Half on the launch, half on the refresh, then moved |
| **Lena Fischer** | Content producer | Takes PTO during the launch |
| **Elena Vasquez** | Team manager, Content Asset | Approves Lena's PTO and her cover |

## Part 1 — Move someone from the Search refresh to the launch

1. **Sign in as Maya.** Program manager.
2. **Show both tiles.** Launch: On target, Jan 8. Refresh: On target, Feb 26, 10 % done (under way).
3. **Open Search refresh.**
4. **Click What-if scenario.**
5. **Choose Move someone.** Who moves: Will Hastings (from Search refresh to Product launch, Nov 23 – Dec 31, all his hours).
6. **Read the answer.** "...go-live slips 17 days, to Mar 15. Product launch does not change." Close it: a preview saves nothing.
7. **Sign in as Grace.** Team manager.
8. **Open People.**
9. **Click Move (Will).** From: Search refresh. To: Product launch. Keep the dates. **Move hours.** The message says: "Search refresh go-live moves to Mar 15."
10. **Sign in as Maya.**
11. **Check the bell.** "Will Hastings moved to Product launch: go-live moves to Mar 15."
12. **Open Search refresh.** 17d late · Forecast Mar 15 · Will Hastings moved off, was Feb 26.
13. **Open Dependencies.** Status: Waiting on someone. B-06 Filter panel ends Feb 9 (was Dec 31, +40 days) · "Will Hastings moved off · 108 h waiting" · **needed by** B-08 Refresh test exit.
14. **Open Assistant.** Work left by a move: Will Hastings, 108 h on B-06. Recommended: **Yusuf Kaya**, takes 92 h in 5 of 6 weeks.
15. **Request Yusuf.**
16. **Sign in as Grace.** Requests: "Covering Will Hastings, who moved to Product launch". **Approve.**
17. **Sign in as Maya.** Search refresh is back: On target, Feb 26.

## Part 2 — Someone takes PTO during the launch

18. **Sign in as Lena.** Employee (type "Lena" in the filter).
19. **Request time off.** Time off: Dec 7 – Dec 24. **Request time off.**
20. **Sign in as Elena.** Team manager (type "Content"). **Approve** Lena's request.
21. **Sign in as Maya.**
22. **Open Product launch.** 14d late · Forecast Jan 22 · Lena Fischer away, was Jan 8.
23. **Open Dependencies.** Waiting on someone: C-25.1 Content test exit ends Jan 15 (was Dec 24, +22 days) · "Lena Fischer away · 56 h waiting" · At risk · **needed by** C-26 Cutover.
24. **Open Assistant.** Lena Fischer, away, 56 h over 3 weeks. Recommended: **Ivan Petrov**. **Request person.**
25. **Sign in as Elena.** **Approve** Ivan.
26. **Sign in as Maya.** Product launch is back: On target, Jan 8.

Optional at any step: on **Dependencies**, pick a team in **Teams** (for example Search) to see "Search is responsible for C-16, C-17, C-25.4" with the people on each; **Map** shows every team, and hovering one lists what it owns and who works on it.

## The whole flow

```mermaid
flowchart TB
  subgraph P1["Part 1 · move someone"]
    A1["Maya: What-if, Move someone<br/>Will Hastings, refresh → launch"] -->|preview only| A2["Refresh go-live Feb 26 → Mar 15<br/>launch unchanged"]
    A2 --> A3["Grace: People → Move<br/>(their own manager decides)"]
    A3 --> A4["Ripple: Will's refresh hours cut<br/>108 h on B-06 wait for him"]
    A4 --> A5["B-06 → B-08 test exit → B-10 release<br/>→ refresh go-live Mar 15 · Maya alerted"]
    A5 --> A6["Maya: Dependencies shows why<br/>Assistant: request Yusuf Kaya, 92 h"]
    A6 --> A7["Grace approves Yusuf"] --> A8["Refresh back on Feb 26"]
  end
  subgraph P2["Part 2 · PTO during the launch"]
    B1["Lena asks for PTO Dec 7 – 24"] --> B2["Elena approves"]
    B2 --> B3["Ripple: 56 h on C-25.1 wait for her"]
    B3 --> B4["C-25.1 → C-26 cutover → go-live<br/>Jan 8 → Jan 22 · Maya alerted"]
    B4 --> B5["Maya: Dependencies shows why<br/>Assistant: request Ivan Petrov, 56 h"]
    B5 --> B6["Elena approves Ivan"] --> B7["Launch back on Jan 8"]
  end
  A8 --> B1
```

## Who is responsible for what

| Who | Decides | Where |
|---|---|---|
| Employee | Asks for time off | Employee page, Time off |
| Team manager | Approves time off; moves their people's hours between projects; approves or denies a request for one of their people | Team page: Requests, People (Edit schedule, Move) |
| Program manager | Previews changes (What-if: a date, someone away, someone moved); asks for people (Assistant, Request person); accepts plans | Project page: What-if, Dependencies, Assistant; Workload |
| Ripple | Recomputes every date at once, says why, tells the program manager, recommends who could cover | Everywhere; nothing is stored, it is computed from the facts |

## How staffing works

- Each team has a **plan** on each project: who works there, how many hours a week, which weeks.
- The **work breakdown** says which deliverable those hours are for (the launch and the refresh come with one; a project built in the app gets one when the program manager accepts a team's plan).
- When someone has fewer hours for their work than planned (time away, moved to another project, or booked above full time on two projects), the work **waits** for them, and the deliverable, everything that needs it, the checkpoints and go-live move.
- **Cover** never happens by itself: the program manager requests a person, that person's own manager approves, and the forecast comes back by exactly the hours covered.

## Before and after a demo

Locally: `cd backend && .venv/bin/python -m app.cli reset-demo`. Live (Supabase): ask Claude Code to reset it (`/reset-supabase`). Rehearse locally, never on the live site:

```sh
cd ripple-ui
node ../docs/ui-review/tools/rehearse-ripple.mjs --base http://127.0.0.1:5174 --out /tmp/ripple
```
