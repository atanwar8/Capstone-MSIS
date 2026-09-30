# Slice 1 — alternative constructions, judged in place (17 Sep 2026)

Aneesh asked for other options for the three built changes. Each option is rendered on the real screen through a temporary `?v=` switch (`p10:b` … `p16:c`); "a" is what is currently built. The unpicked constructions are removed after the picks.

| Change | a (built) | b | c | d |
|---|---|---|---|---|
| **P10** Inbox · Needs attention | Type · Item · Team · When table; contract detail opens inside the Item column | **Grouped by type**: group header per kind, no Type column (the h12 grouped-table grammar) | **Split pane**: compact list on the left, the selected item's detail on the right (Linear list + side detail) | **Incident cards**: one card per item (the dashboard-4 incident list); the contract card opens beneath its title |
| **P14** Workload grid | Kind word under the bar, amber when fully away | **Tinted cell**: away and partial days get a tinted, outlined cell | **Label pill**: a Linear label pill in the cell, bar hidden when away | **Once per person**: the record under the name in the People column, cells say only "Away" |
| **P16** Org-chart node | Three property rows | **Label pills**: skill, level, availability, free hours as pills | **Two lines**: availability first (amber when away), then free hours and skill level | — |

Pictures: `p10-b.png` `p10-c.png` `p10-d.png` · `p14-b.png` `p14-c.png` `p14-d.png` · `p16-b.png` `p16-c.png`; the built "a" pictures are in `../s1/`.

Picks (Aneesh, 17 Sep 2026): **P10 d** (corrected from c with the picture) · **P14 d** · **P16** availability pill only, amber, with one muted line (a merge of b and c). Applied on the branch; the `?v=` switch and the unpicked constructions were removed.
