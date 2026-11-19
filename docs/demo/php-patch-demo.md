# PHP security patch demo — the steps

One laptop, one browser window. Three presenters take turns at the keyboard in
this order: **Program manager → Employee → Team manager → Program manager**.
The password for every account is `demo`. All names and data are synthetic.

These steps are for the build on branch `codex/ripple-clarity` (round 13).
If you present the older build that is live today, see the last section.

---

## Before the room fills (driver, 2 minutes)

1. The data is at the starting point: 2 projects, **Attention items 9**, no
   requests waiting. (After any rehearsal, ask for a reset first: Maya → your
   name, top right → **Reset demo changes**, plus the database reset in
   `docs/runbooks/reset-supabase.md`.)
2. Open `/api/health` on the site you will use; it must say `"ok": true`.
3. One browser window, full screen, zoom 100%, no other tabs. Leave it on the
   sign-in page.
4. Dates: click the **month** part of a date box first, then type the digits
   (`04052027` for 04/05/2027).

---

## Program manager — turn 1 (Maya Thompson)

1. Click **Program manager** → password `demo` → Enter.
2. Click **Product launch** in the left sidebar.
3. Click the **Dependencies** tab → **Map** (top right of the card) → point the mouse at **Platform**.
4. Click **Build new project** in the left sidebar.
5. Project name `PHP security patch` · Launch target `04/05/2027`.
6. In the team picker above the canvas choose **Security** → **Add team**. Do the same for **Platform**, **Experience**, **Q&A**.
7. Connect the handoffs: click a small circle on the edge of **Security**, then click the **Platform** card. Then Security → **Experience**, Platform → **Q&A**, Experience → **Q&A**.
   (A missed connection does not break anything later; carry on.)
8. Click **Create project**. You should see **On target**.
9. Sign out: your name (top right) → **Sign out**.

## Employee — turn 2 (Bruno Almeida)

1. Click **Employee** → type `Bruno` in **Filter** → password `demo` → Enter.
2. Click **Dependencies** in the left sidebar.
3. Click **Time off** in the left sidebar.
4. From `03/22/2027` · To `03/23/2027` · Reason **PTO** · Note `Recovery days after the patch`.
5. Click **Request time off**. You should see **Request sent to Grace Kim**.
6. Sign out.

## Team manager — turn 3 (Grace Kim)

1. Click **Team manager** → type `Platform` in **Filter** → password `demo` → Enter.
2. On **Requests**, click **Approve** on Bruno Almeida's request.
3. Click **People** in the left sidebar.
4. On **Zoe Bennett**'s row click **Edit schedule**.
5. From `03/08/2027` · To `03/19/2027` · Reason **Other** · Share of the week available `0` → **Save**.
   You should see **Away recorded for Zoe Bennett, Mar 8 – Mar 19**.
6. Sign out.

## Program manager — turn 4 (Maya Thompson)

1. Click **Program manager** → password `demo` → Enter.
2. Click **Attention items** in the left sidebar → click **Product launch** in the row under the title.
3. On the top item, **Zoe Bennett is away with hours planned**, click **Acknowledge**.
4. Click **Product launch** in the left sidebar → **Assistant** tab → next to **Jonas Berg** click **Request person**.
5. Click **What-if scenario** (under the project title).
6. Starting deliverable **C-21** · Proposed forecast `04/02/2027`.
   You should see **go-live slips 7 days, to Apr 30**. Scroll down to **The ripple**.
7. Change Proposed forecast to `03/26/2027`. You should see **go-live holds at Apr 23**.
8. Click **Apply forecast**. You should see **Scenario applied · 3 forecasts moved**. End.

---

## If something looks wrong

| You see | Do this |
|---|---|
| Signed in as the wrong person | Sign out; click the person's row in the list, then sign in |
| Attention items is empty | Click **Product launch** in the row under the title |
| What-if shows other dates | Choose C-21 again and retype the date |
| Assistant says "Not connected" | Ignore it; the chat is not used in this demo |

## If you present the older build (live today, `codex/ui-polish`)

The story and the numbers are the same; four clicks differ.

- After typing in **Filter**, also **click the person's row** before Enter
  (Bruno; for Grace click the row ending **· Platform**).
- There is no left sidebar for Bruno and Grace: **scroll down** to Time off,
  Requests and People instead.
- Program manager turn 4, step 2: click **Product launch** in the sidebar
  **first**, then **Attention items**.
- The What-if list is called **Downstream impact** instead of **The ripple**.

A local rehearsal of every step, with checks and screenshots:
`node ../docs/ui-review/tools/rehearse-demo.mjs --base http://127.0.0.1:5174 --out /tmp/demo`
from `ripple-ui/` (see the header of that file). Never run it against the live site.
