"""
The business rules. Each module implements one part of the golden rules
(docs/backend-w4-w5/decisions.md, D01-D12) and is tested in backend/tests.

Reading (pure calculations over one facts snapshot, services.data.Data):
    calendar.py      D01  working weeks, company holidays, dependency timing
    capacity.py      D02  capacity, availability, demand across projects
    cost.py          D03  rate x dated hours, estimates, budget outcome
    ramp.py          D04  the ramp-up curve for someone new to a project
    effort.py        D04  remaining effort and the re-forecast a resource change suggests
    rights.py        D06  who may do and see what; what is restricted
    schedule.py      D01, D07  the forecast in working days and the what-if simulation
    gates.py         D08  gate sign-off roll-up and handoff agreement per version
    health.py        D09  derived health, attention items, project completion
    events.py        P11, P20  the change log as readable events
    suggestions.py   D12  deterministic options (who has room, what to change)
    workspace.py     D06, D11  one person's redacted read model for the screens

Writing (one transaction per call; every change is logged, services.audit):
    checkins.py      F2, D07, D09, D12  check-ins, state changes, slip notifications
    plans.py         D02, D03, D06  resource plans and allocations
    scenarios.py     D07  what-ifs: propose, decide, apply
    approvals.py     D06, D07  leadership budget decisions
    workflow.py      D08  sign-offs, contracts, acknowledgements, impediments
    intake.py        D11  teams, people, availability, projects
    admin.py         D03, D12  assumptions, rates, non-labour cost lines
    notifications.py D12  who is told, deduplicated; acknowledge or dispute
    audit.py         D10  IDs, the demo clock, the change log
"""
