# Ripple: project closeout

Ripple is a proof of concept built for the IU Kelley MSIS Capstone (S546, Fall
2026) with an industry sponsor. It helps the people running a cross-team product
launch answer one question at the level of **team commitments**, above tasks and
tickets: *when one team's plan changes, what happens to the launch date, and
why?*

**All data in Ripple is synthetic.** No team, person, system, date or number
describes the sponsor or any real organisation, and nothing here implies the
sponsor's approval.

This folder is the closeout set: eight guides that explain the whole project to
someone meeting it for the first time, eight architecture diagrams, and the
screens of the finished app. The same material is in the handoff package (a ZIP)
as PDFs, next to the presentation recordings and decks.

## Try it in five minutes

- **Live:** <https://msis-capstone.vercel.app>. Pick a role (program manager,
  team manager or employee), pick a person, type any password. The demo story is
  in [guide 5](5-demo-walkthrough.md).
- **On your own machine** (Python 3.12, and Node 22.12 or later):

  ```sh
  cd backend
  python3.12 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
  python -m app.cli reset            # builds the local database from the synthetic data
  uvicorn app.main:app --port 8000   # leave running

  cd ripple-ui                        # in a second terminal
  npm ci && npm run dev               # open http://127.0.0.1:5174
  ```

  Full instructions, the cloud setup and troubleshooting: [guide 2](2-run-ripple.md).

## The guides

| # | Guide | Read it to learn |
|---|---|---|
| 1 | [Product overview](1-product-overview.md) | The problem, what Ripple does, the roles, every screen, what it is not |
| 2 | [Run Ripple](2-run-ripple.md) | Local setup, the offline build, tests, the cloud (Vercel and Supabase), resets, troubleshooting |
| 3 | [Architecture](3-architecture.md) | The three parts, how a request flows, where each rule lives, the design choices |
| 4 | [Data model](4-data-model.md) | The synthetic data package, how it is loaded, all 49 tables |
| 5 | [Demo walkthrough](5-demo-walkthrough.md) | The 14-step story with a screen for each step, and two more scenarios |
| 6 | [Project record](6-project-record.md) | Timeline, the 24 pull requests, the 14 design rounds, the decks |
| 7 | [Status and next steps](7-status-and-next-steps.md) | What works, known limits, what to build next, how to take ownership |
| 8 | [Tools and AI assistance](8-tools-and-ai.md) | Every library, service and tool, and how AI coding agents were used |

## The diagrams

Each one is an SVG (sharp at any size, editable in any vector tool) with a PNG
next to it, in [`diagrams/`](diagrams/).

| # | Diagram | Shows |
|---|---|---|
| 1 | [System context](diagrams/1-system-context.svg) | Who uses Ripple and where each part runs |
| 2 | [Components](diagrams/2-components.svg) | The modules in the frontend, backend and data package |
| 3 | [Request lifecycle](diagrams/3-request-lifecycle.svg) | One read and one write, end to end |
| 4 | [Data pipeline](diagrams/4-data-pipeline.svg) | From the data package to the live database |
| 5 | [Data model](diagrams/5-data-model.svg) | The 25 core tables and how they link |
| 6 | [Roles and rights](diagrams/6-roles-and-rights.svg) | Who may do what |
| 7 | [Release flow](diagrams/7-release-flow.svg) | From a change to the live site, resets, rollback, secrets |
| 8 | [Demo ripple](diagrams/8-demo-ripple.svg) | The demo story as one flow across three people |

## The handoff package

The ZIP given to the sponsor is laid out so it can be read without Git:

| Folder | Contents |
|---|---|
| `START HERE.pdf` | This page |
| `1 Videos` | The final presentation recording (7 Dec 2026) and the 60-second intro |
| `2 Presentations` | Every deck presented, in order, and the final presentation |
| `3 Code` | A full copy of this repository, history included (`git log` works) |
| `4 Guides` | The eight guides as PDFs |
| `5 Diagrams` | The eight diagrams (SVG and PNG) and the earlier ERDs |
| `6 App screens` | Every screen as of 8 Dec 2026, and each demo story step by step |
| `7 Design history` | Earlier mockups and before-and-after screens |

## Where everything else is

- [`docs/README.md`](../README.md) indexes every document in the repository and
  says which are authoritative and which are history.
- [`AGENTS.md`](../../AGENTS.md) holds the working rules for people and AI agents.
- [`docs/glossary.md`](../glossary.md) explains every ID (D01, AM-32, P2, C-25.4 …).
- The source repository is `github.com/atanwar8/Capstone-MSIS`, public since
  9 Dec 2026 (see [guide 7](7-status-and-next-steps.md) for ownership and transfer).
- [`tools/`](tools/) rebuilds this set: `build-handoff.py` turns the guides into
  the package's PDFs and copies the diagrams; `gen-data-model.py` and
  `render-svg.sh` redraw diagram 5 and render any diagram to PNG.
