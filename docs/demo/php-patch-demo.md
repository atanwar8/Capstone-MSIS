# PHP security patch demo — the steps

> **Retired on 19 Nov 2026** (Aryan: the team now builds its own scenario around someone being away). Kept for history; the dates are from before the calendar moved to autumn 2026 (AM-35).

One laptop, one browser window, https://msis-capstone.vercel.app. Password for every account: `demo`.

| Presenter | Persona | Account |
|---|---|---|
| **Gotham** | Program manager | Maya Thompson |
| **Aryan** | Employee | Bruno Almeida |
| **Sergey** | Team manager | Grace Kim (Platform) |

Order: **Gotham → Aryan → Sergey → Gotham.** Each presenter signs out at the end of their turn: your name (top right) → **Sign out**.

Dates: click the **month** part of a date box first, then type the digits (`04052027` for 04/05/2027).

---

## Before you start (Aryan)

1. Ask Claude Code in this repository: **reset the demo** (or type `/reset-supabase`), and say **yes** when it asks.
2. Wait for `"ok": true`.
3. Open https://msis-capstone.vercel.app in a new tab (or reload the open one).

## Gotham — Program manager, turn 1

1. Click **Program manager** → password `demo` → Enter.
2. Click **Product launch** in the left sidebar.
3. Click the **Dependencies** tab → **Map** (top right of the card) → point the mouse at **Platform**.
4. Click **Build new project** in the left sidebar.
5. Project name `PHP security patch` · Launch target `04/05/2027`.
6. In the team picker above the canvas choose **Security** → **Add team**. Then **Platform** → **Add team**, **Experience** → **Add team**, **Q&A** → **Add team**.
7. Click a small circle on the edge of **Security**, then click the **Platform** card.
8. Click a small circle on **Security**, then click **Experience**.
9. Click a small circle on **Platform**, then click **Q&A**.
10. Click a small circle on **Experience**, then click **Q&A**. **Q&A** now says **2 upstream**.
11. Click **Create project**. You see **On target**.
12. Sign out.

## Aryan — Employee

1. Click **Employee** → type `Bruno` in **Filter** → password `demo` → Enter.
2. Click **Dependencies** in the left sidebar.
3. Click **Time off** in the left sidebar.
4. From `03/22/2027` · To `03/23/2027` · Reason **PTO**.
5. Click **Request time off**. You see **Request sent to Grace Kim**.
6. Sign out.

## Sergey — Team manager

1. Click **Team manager** → type `Platform` in **Filter** → password `demo` → Enter.
2. On **Requests**, click **Approve** on Bruno Almeida's request.
3. Click **People** in the left sidebar.
4. On **Zoe Bennett**'s row click **Edit schedule**.
5. From `03/08/2027` · To `03/19/2027` · Reason **Other** · Share of the week available `0` → **Save**. You see **Away recorded for Zoe Bennett, Mar 8 – Mar 19**.
6. Sign out.

## Gotham — Program manager, turn 2

1. Click **Program manager** → password `demo` → Enter.
2. Click **Attention items** in the left sidebar → click **Product launch** in the row under the title.
3. On **Zoe Bennett is away with hours planned**, click **Acknowledge**.
4. Click **Product launch** in the left sidebar → **Assistant** tab → next to **Jonas Berg** click **Request person**.
5. Click **What-if scenario** (under the project title).
6. Starting deliverable **C-21** · Proposed forecast `04/02/2027`. You see **go-live slips 7 days, to Apr 30**. Scroll down to **The ripple**.
7. Change Proposed forecast to `03/26/2027`. You see **go-live holds at Apr 23**.
8. Click **Apply forecast**. You see **Scenario applied · 3 forecasts moved**. End.

## To run it again

Aryan: do **Before you start** again.

---

## If something looks wrong

| You see | Do this |
|---|---|
| **Create project** says "Connect every team…" | A team has no handoff yet: do steps 7–10 again for the team without one |
| Signed in as the wrong person | Sign out; click the person's row in the list, then sign in |
| Attention items is empty | Click **Product launch** in the row under the title |
| What-if shows other dates | Choose **C-21** again and retype the date |
| The page will not load | Open `/api/health`; it must say `"ok": true`, then reload |
| Anything else | Aryan: **Before you start**, then start from Gotham turn 1 |

A full rehearsal of these steps on a local build, with checks and screenshots: `docs/ui-review/tools/rehearse-demo.mjs` (never against the live site).
