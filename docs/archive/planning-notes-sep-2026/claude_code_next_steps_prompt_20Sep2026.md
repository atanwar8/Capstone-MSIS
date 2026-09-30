> **Archived 30 Sep 2026 — planning notes, not requirements.** Working prompts and a validation note from 19–21 Sep 2026, moved here from `Claude outputs/`. Superseded by the decision logs; see `docs/archive/README.md`.

# Ripple - close out slice 6 and hand over to the data model (20 Sep 2026)

## What this session is

Slice 6 is built and committed (`bb25843` to `d83ad69` on `Annesh-proposed-changes-development`). I have clicked through it live. This session does four things, in this order, and stops after each for my confirmation: (1) log my picks and fix what I flag, (2) get the branch ready to push and draft the pull request, (3) draft the register lines and the sponsor email for me, (4) plan the data-model work the sponsors asked for. Parts 1 to 3 are mechanical and you may edit files after I say "go" on each. Part 4 is **plan only**: no file is created or edited in part 4 until a later session.

Read `CLAUDE.md`, `docs/ui-review/DECISIONS.md`, `docs/ui-review/build/s6/README.md` and `docs/ui-review/build/s6/PLAN.md` before doing anything. Every rule in CLAUDE.md still applies.

## Pre-flight (read-only, report before touching anything)

1. `git status`, `git log --oneline origin/main..HEAD | wc -l`, `git log -1`. Confirm HEAD is `d83ad69`, the tree is clean, and the count is 57. If not, stop and tell me what differs.
2. Confirm the folder `Claude outputs/` is **gone** from the repo root. I have moved it out myself. If it is still there, stop and tell me; do not move, delete or ignore it yourself. Your earlier report said it contained no sponsor names; that was wrong, one of the two files named them 49 times, which is why it must never be staged.
3. Run `git grep -l -i -E "<name1>|<name2>|<name3>" -- ripple-ui docs .claude CLAUDE.md README.md` where the three names are the sponsors' surnames as they appear in the transcript in `../ripple-sync-18sep/` (read them from there; do not write them into any file in the repo, not even this command's output in a doc). Expected result: no hits. Then run the same grep over `ripple-data-foundation-v0.2/` and report the file count only. I already know there are hits there (16 files on `origin/main`); part 2 asks you to propose what to do about the rule.
4. `cd ripple-ui && npm run build && npm test && npx tsc --noEmit` must be green.

Report the four results in five lines and wait.

## Part 1 - my picks from the live walkthrough

Log these in `DECISIONS.md` under the slice-6 entry, in the same table shape as rounds 1 to 5 (change id, pick, my one-line reason, outcome, date). Where a pick is "change", make the change as one commit `c6-NN fix: <one line> (WF)`, re-run build, tests and tsc, recapture only that change's pictures into `docs/ui-review/build/s6/`, and update the s6 README row.

My picks (I will fill this in; keep the format):

- c6-01 Overview card: **[keep / change: ...]**
- c6-02 New-project roll-up: **[keep / change: ...]**
- c6-03 What-if resource option and Inbox row: **[keep / change: ...]**
- c6-04 One rates table and blended team rate: **[keep / change: ...]**
- c6-05 Cover factor editable, "rule" wording: **[keep / change: ...]**
- c6-06 Over-capacity saves with the warning: **[keep / change: ...]** (I tested that a figure above free hours actually saves; result: **[saved / did not save]**)
- c6-07 Person sheet by project: **[keep / change: ...]**
- c6-08 State fact: **[keep / change: ...]**
- c6-09 Workload state line: **[keep / change: ...]**
- c6-10 Slip notification, PM told of every slip: **[keep / change: ...]**
- c6-11 Apply notifies owners: **[keep / change: ...]**
- c6-12 Docs and deck-status regeneration: **[keep / change: ...]**

Two of your F decisions need an explicit line in `DECISIONS.md` because they change something previously logged or introduce a new assumption, and I want them visible as **TEAM DECISION (Aneesh, 20 Sep)**, not as defaults you took:

- c6-10 changed the P20 routing rule logged on 17 Sep (program manager notified only when a gate, a contract or a gate-feeding forecast moves) to "every forecast slip". Record the old rule, the new rule, the evidence (engineering-manager sponsor, 18 Sep, 21:48) and that the threshold question is OPEN with the sponsors. My decision: **[keep every slip / revert to gate-feeding only / threshold of N days]**.
- c6-04 introduced a blended team rate (plain mean of the members' seniority rates, not weighted by hours). Record it as a team assumption with no sponsor evidence, and that it feeds a figure leadership sees. My decision: **[keep the plain mean / weight by each member's stated hours / use the mid rate as before]**.

After part 1, stop and show me the DECISIONS diff before committing it.

## Part 2 - ready to push, and the pull request

1. Propose, do not apply, a resolution for the sponsor-name rule. CLAUDE.md says names never enter the repo; 16 tracked files under `ripple-data-foundation-v0.2/docs/foundation/` on `origin/main` already name them by design (they cite transcripts). Give me two options with cost: (a) scope the CLAUDE.md rule to `ripple-ui/`, `docs/`, `.claude/` and the root files, leaving the foundation docs as they are; (b) scrub the foundation docs to roles before the December handover, as a separate task on the data workstream. My decision: **[a / b]**. If (a), make the one-line CLAUDE.md edit as its own commit after I confirm.
2. Write the pull-request body in the chat, not to a file. Base `main`, head `Annesh-proposed-changes-development`. Content: what the branch carries (slices 1 to 6, 18 of 20 proposals plus the 18 Sep correction pass), where to read (the s1 to s6 READMEs, the deck-status page, DECISIONS.md), what is deliberately not built (P3, P5, the hard stop on first-line surfaces), what needs Aryan's eye specifically (the persona gating of cost, the builder draft kept in app state, the notification sort order, the shared working-week rule), and the standing note that nothing merges without him. Plain corporate English, longer sentences, no em dashes, no sponsor names, no wording that implies sponsor approval of any individual design (the honest phrase is "accepted as a foundation on 18 Sep").
3. Do not push and do not open the PR yourself. Give me the two commands (`git push -u origin Annesh-proposed-changes-development` and the `gh pr create` line with the body in a heredoc) and I will run them.

## Part 3 - two drafts for me, in the chat only

1. **Assumption-register lines.** Draft the six entries from the s6 README in the exact row format `ripple-data-foundation-v0.2/docs/foundation/13_assumption_register.md` uses (read it first to copy the columns and the id pattern; do not edit it). Include for each: the value, where it lives in code (file and export name), what it affects on screen, the evidence or the lack of it, and who can change it. Add a seventh line for the item that is not an assumption but an ERD requirement: allocation modelled as person x project x hours per week, with the two places the frontend holds partial versions today (`M.ASSIGNMENTS` keyed by commitment; `state.allocations` per team per project) and why they do not join.
2. **Sponsor follow-up email.** Short, plain, matching the register of the team's earlier emails (no agenda format, no bullets, under 150 words). It thanks them for Friday, says the team has moved to the ERD as asked, and puts exactly three questions, the three whose answers change the data model: which roles must sign off at each gate; whether a person's allocation to a project needs start and end dates or is a standing weekly figure; and whether the program manager should be told of every forecast slip or only slips beyond a threshold. Address them by role in your draft; I will put the names in when I send it. The other nine open questions from PLAN.md section G are not sent; list them for me in one line each so I can decide later.

## Part 4 - plan the data-model work (PLAN ONLY, no edits)

The sponsors made the ERD the priority ("if that gets messed up 8 weeks down the line, you are going to be in a tough situation", engineering-manager sponsor, 18 Sep, 42:50). The data package is my workstream and you will not edit it in this session. What I want from you is a plan I can take into the next session, written in the chat.

Read first: `ripple-data-foundation-v0.2/docs/foundation/07_conceptual_data_model.md`, `08_relationship_catalog.md`, `09_logical_data_model.md`, `10_data_dictionary.md`, `11_business_and_validation_rules.md`, `12_synthetic_universe_specification.md` (§4.1 team topology and §7 resources), `13_assumption_register.md`, and `ripple-ui/src/model.js` (how the frontend actually joins the bundle today, in particular `budget`, `capacity`, `personCapacity`, `assignmentHours`, `ASSIGNMENTS`, `allocations`).

Then answer, with file and section citations, and with CONFIRMED / TEAM DECISION / INFERENCE labels:

1. **Gap between the sponsors' ERD sketch and the 36-entity model.** The sponsor sketch (23:16) is project, team, personnel, manager relationship, allocation; the PM creates a project and staffs teams; the team manager staffs people from their team. Map each of those onto the existing entities. Name what is missing outright (my reading: a person x project x hours-per-week allocation with a state, and a project entity that is not the single launch), what exists under another name, and what exists but the frontend does not read.
2. **Team count.** The data foundation has ten teams (`12_` §4.1), the frontend splits them into fourteen by an alternating member index (`model.js:59`, review R-04, decision D2), the team map shows twelve. The sponsors accepted seeded teams (18 Sep, 10:19-10:59) but were never asked which count. Give me the three options (ten in data and UI; fourteen recorded as deliberate membership in the data package; ten with sub-teams as an attribute) with what each costs in the data package, in `model.js`, and in every screenshot and deck figure that says "14 teams". Recommend one. This is the first decision on the critical path and I want it argued, not defaulted.
3. **The three-state person model.** Assigned (to one or more projects at some allocation), unassigned, PTO (34:39-35:09). Say how the six availability kinds in the bundle (PTO, LEAVE, TRAINING, ONBOARDING, PARTIAL_ALLOCATION, OTHER) collapse onto those three without losing the record, and whether that collapse belongs in the data package as a derived field or stays a render-time rule as c6-08 built it.
4. **Budget as derived, never entered.** Rate per level x hours (17:11, 17:15, 17:37), cost restricted to P1/P3 (28:44-30:30). State which entities need a rate attribute, where the demo rates should live (data package, not `model.js`), and how the P2/P19 pending-decision cost and the new-project roll-up would read from the package instead of the frontend constants.
5. **Two projects inside Ripple.** The demo case is a second project drawing on the same team (37:28-38:47). List what the package needs so the person sheet can attribute hours to both projects (today a builder project carries team-level hours only, s6 README c6-07) and what the smallest honest synthetic fixture for that is: one extra project, which teams, which people, which weeks.
6. **Order of work and gates.** A sequence for the next two weeks against the deck's own plan (Model by 25 Sep, Calculate by 9 Oct): what is decided first, what is authored next, what the frontend changes only after the package changes, and what each step needs from the sponsors' three email answers. Nothing in the UI changes before its data exists; that is the rule from 17 Sep and it holds.
7. **Questions for me**, only where the answer changes the plan.

Write parts 1 to 6 as one document in the chat, headed so I can paste it into the project as the next numbered note. Then stop. I will decide the team count and the allocation shape before any data file changes.

## Ground rules, repeated

- One change per commit, message pattern `c6-NN fix: ... (WF)` for part 1, `docs: ...` for CLAUDE.md or PR-related edits. Build, 11 tests and tsc green after every commit.
- Nothing pushed, nothing to `main`, nothing in `ripple-data-foundation-v0.2/` edited.
- No sponsor names in any file. Roles and timestamps only.
- Plain corporate English, flowing sentences, no em dashes (hyphen with spaces instead), no wording that implies sponsor approval where there is only acceptance as a foundation.
- Stop at the end of each part and wait for me.
