/*
 * Help.tsx — "How to use this tool": a small link at the bottom of the
 * program manager's sidebar that opens a plain reference of the pages, the
 * project tabs and buttons, and the keyboard shortcuts (7 Oct 2026).
 *
 * Every entry describes something the app does today; when a view or a
 * shortcut changes, change its line here too. The shortcuts come from:
 * App.tsx (Ctrl/⌘ K search, 1–6 tabs), TimelineBoard.tsx (Enter, arrows,
 * Shift + arrows on a focused phase), Builder.tsx (Esc cancels a
 * connection) and the dialogs and sheets (Esc closes them).
 */
import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PAGES: [string, string][] = [
  ["All projects", "Every project as a tile. Click one to open it."],
  ["Build new project", "Add teams to the canvas, connect their handoffs, then create the project."],
  ["People & capacity", "Each team's people and their weekly hours."],
  ["Attention items", "Notifications and the items that need attention in the open project."],
  ["Projects and Teams lists", "Open a project, or a team's details, from the sidebar."],
  ["Sidebar", "Collapse it with the button beside Ripple; open it again with the button at the top left."],
  ["Light or dark", "The sun or moon button at the top right switches the theme."],
];

const TABS: [string, string][] = [
  ["Overview", "Launch target, progress and owner; each team with its people and their phase; delivery pace; budget."],
  ["Workload", "Each person's planned hours by day, one week at a time."],
  ["Timeline", "Phases on a calendar; phases that run in parallel share a letter (C1, C2). Click a phase to see its teams; drag a phase to move it or its edge to resize it. A phase clicked in Team progress opens here, outlined."],
  ["Dependencies", "Which deliverables wait on which, as a table or a map of teams."],
  ["Budget revision", "Ask leadership for a higher or lower budget, with a preview of the email. No email is sent yet."],
  ["Assistant", "Lists who is booked above 1 FTE and recommends people with free hours to take the extra work; \"Request person\" sends a staffing request to that person's team manager. The conversation (what-if questions such as time off) is not connected yet."],
  ["Export", "Downloads the open project as a JSON file."],
  ["What-if scenario", "Move a deliverable's date and see what else moves before you apply it."],
];

const KEYS: [string[], string][] = [
  [["Ctrl", "K"], "Search projects and teams (⌘ K on a Mac)"],
  [["1", "–", "6"], "Switch between a project's tabs"],
  [["Esc"], "Close a dialog or panel; cancel a connection on the build canvas"],
  [["Enter"], "Timeline: show the teams of the selected phase"],
  [["←", "→"], "Timeline: move the selected phase by a day"],
  [["Shift", "←", "→"], "Timeline: change the selected phase's end date"],
];

function List({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section>
      <h4>{title}</h4>
      <dl>
        {rows.map(([name, text]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function HelpDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="help-dialog">
        <DialogHeader>
          <DialogTitle>How to use this tool</DialogTitle>
          <DialogDescription>Pages, project tabs and keyboard shortcuts.</DialogDescription>
        </DialogHeader>
        <div className="help-body">
          <List title="Pages" rows={PAGES} />
          <List title="In a project" rows={TABS} />
          <section>
            <h4>Keyboard shortcuts</h4>
            <dl>
              {KEYS.map(([keys, text]) => (
                <div key={text}>
                  <dt>
                    {keys.map((k, i) =>
                      k === "–" ? (
                        <span key={i}>–</span>
                      ) : (
                        <kbd key={i}>{k}</kbd>
                      ),
                    )}
                  </dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
            <p className="help-note">
              The number keys and the timeline keys work when the cursor is not in a text field. Timeline
              keys act on a phase selected with Tab.
            </p>
          </section>
          <p className="help-note">
            Employees sign in to a separate view with their team's projects, timelines and dependencies, and ask
            for time off there. Team managers sign in to their team's page: they approve or deny those requests and
            edit their people's schedules, which shows here in Workload, the person sheet and People &amp; capacity.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
