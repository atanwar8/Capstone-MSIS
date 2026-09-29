# Role-view consistency pass

Branch: `codex/role-views-polish`, based on local `claude/role-views` at `aabea1a`.

This pass standardizes the existing frontend. It leaves data, calculations,
demo credentials, API placeholders, and backend integration unchanged.

- All three signed-in roles use `AccountMenu.tsx` at the top right, with the
  existing shared profile card and Sign out action. The program manager keeps
  Reset demo changes there. The legacy persona menu remains available when the
  original app is opened without the role gateway, including the design lab.
- Ripple's original dark logo, Inter 400/500/600, page and card heading scale,
  neutral surfaces, borders, buttons, and synthetic-data labels are shared.
- Decorative yellow chart series, card edges, budget washes, and profile washes
  are neutral. Sidebar at-risk dots are neutral with their existing accessible
  status labels. Explicit risk badges, blocked indicators, and PTO/calendar
  states still carry their existing meaning and color.
- Mobile headers preserve the synthetic-data marker and account control without
  page-level horizontal overflow. The full program navigation remains in its
  mobile menu.

## Run and review

From `ripple-ui`, run `npm run dev` and open the printed URL. The current review
server is at `http://127.0.0.1:5187/`.

Demo sign-ins: Program manager **P**, Leadership **L**, or select Merchandising
and enter **M**. These are frontend demonstration credentials, not authentication.

Validation: TypeScript and production build pass; 71 existing logic/allocation/
rights checks pass. Browser checks covered sign-in and sign-out for all three
roles, shared profile menus, Merchandising member profiles, calendar and reporting
tabs, add-member cancellation, and 390px program/leadership layouts. No browser
console errors were observed in the reviewed session. The existing large-JS-chunk
build warning remains.

The obsolete local `Capstone-MSIS-three-views` worktree and
`codex/three-view-previews` branch were removed at the user's request after
confirming they held no newer or uncommitted work. Its preview server was stopped.
The main repository, `claude/role-views` source branch, and W4/W5 foundation remain.
No remote branches were deleted, and nothing was merged or pushed.
