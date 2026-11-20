# Someone goes on leave — the demo steps

One laptop, one browser window, https://msis-capstone.vercel.app. Password for every account: `demo`.

| Presenter | Persona | Account |
|---|---|---|
| **Gotham** | Program manager | Maya Thompson |
| **Aryan** | Employee | Lena Fischer |
| **Sergey** | Team manager | Elena Vasquez (Content & Digital Assets) |

Order: **Gotham → Aryan → Sergey → Gotham → Sergey → Gotham.** Each presenter signs out at the end of their turn: your name (top right) → **Sign out**.

Dates: click the **month** part of a date box first, then type the digits (`11232026` for 11/23/2026).

---

## Before you start (Aryan)

1. Ask Claude Code in this repository: **reset the demo** (or type `/reset-supabase`), and say **yes** when it asks.
2. Wait for `"ok": true`.
3. Open https://msis-capstone.vercel.app in a new tab (or reload the open one).

## Gotham — Program manager, turn 1

1. Click **Program manager** → password `demo` → Enter.
2. Click **Product launch**. The launch target card reads **Jan 8, 2027 · On target**.
3. Click **What-if scenario** → **Someone is away**.
4. Who is away **Lena Fischer** · First day away `11/23/2026` · Last day away `02/12/2027` · Cover found `0`.
5. You see **go-live slips 68 days, to Mar 17**. Scroll down to **The ripple**.
6. Change Cover found to `40`. You see **go-live slips 54 days, to Mar 3**.
7. Close the sheet. Sign out.

## Aryan — Employee

1. Click **Employee** → Filter `Lena` → password `demo` → Enter.
2. Click **Time off** in the left sidebar.
3. From `11/23/2026` · To `02/12/2027` · Reason **Leave** → **Request time off**. You see **Request sent to Elena Vasquez**.
4. Sign out.

## Sergey — Team manager, turn 1

1. Click **Team manager** → Filter `Content` → password `demo` → Enter.
2. Under Time-off requests, on Lena Fischer's request click **Approve**.
3. Sign out.

## Gotham — Program manager, turn 2

1. Click **Program manager** → password `demo` → Enter.
2. The bell shows **Lena Fischer is away: go-live moves to Mar 17**.
3. Click **Product launch**. The card reads **68d late · Forecast Mar 17 · Lena Fischer away, was Jan 8**.
4. Click the **Assistant** tab. Under **Lena Fischer** (72h booked · away · 4 weeks from Nov 23), next to **Julia Moreau** (takes 72h in all 4 weeks) click **Request person**.
5. Sign out.

## Sergey — Team manager, turn 2

1. Click **Team manager** → Filter `Content` → password `demo` → Enter.
2. Under Staffing requests, on **Julia Moreau · 72h over 4 weeks** click **Approve**.
3. Sign out.

## Gotham — Program manager, turn 3

1. Click **Program manager** → password `demo` → Enter.
2. Click **Product launch**. The card reads **Jan 8, 2027 · On target** again.

## To run it again

Aryan: do **Before you start** again.

---

## If something looks wrong

| You see | Do this |
|---|---|
| Signed in as the wrong person | Sign out; type the name or team in Filter again, then sign in |
| The What-if shows other dates | Retype the first and last day away |
| Lena is not under Over 1 FTE | Her time off is not approved yet: Sergey, turn 1 |
| Julia's request will not approve | Someone else was approved for her hours those weeks; reset the demo |
| The page will not load | Open `/api/health`; it must say `"ok": true`, then reload |
| Anything else | Aryan: **Before you start**, then start from Gotham turn 1 |
