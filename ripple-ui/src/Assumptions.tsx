/*
 * h39 (A/B round 6; decision C, 29 Sep 2026): the assumptions Ripple calculates
 * with, readable by everyone on the Activity tab, and the ramp-up ones editable
 * by the program manager.
 *
 * The sponsors asked for assumptions that are documented and easy to change
 * (18 Sep, 19:39; 25 Sep, 2:22 and the W5 minutes: "documented and
 * configurable"). Golden rule D12 keeps them versioned on the server: a change
 * writes a new version that supersedes the old one, which stays in the record
 * (services/admin.py update_assumption), and the program manager maintains
 * them (the server's PM-only right edit_assumptions). What each person may see
 * is already decided by the server (D06: the rates assumption is not in a team
 * manager's workspace at all).
 *
 * Only the two assumptions the server validates on change are editable here:
 * the ramp-up curve (ASM-A05, the same rule as a curve set for one change) and
 * what a blank familiarity means (ASM-A06). The others are shown as fixed for
 * the POC. Built from the plan-row layout, the app's Input, Select and Button.
 */
import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Head, Icon } from "./App";
import * as M from "./model";
import { act } from "./api/live";
import { put } from "./api/client";

const TITLES: Record<string, string> = {
  "calendar.observance": "Holiday observance",
  "capacity.base_week_hours": "A full week",
  "rates.synthetic_levels": "Hourly rates",
  "cost.unnamed_estimate": "Hours not yet assigned to a person",
  "ramp.new_to_project": "Ramp-up when new to a project",
  "ramp.default_familiarity": "Familiarity left blank",
  "health.precedence": "Deliverable health order",
  "notifications.slip_threshold_working_days": "Slip notifications",
};
const EDITABLE = new Set(["ramp.new_to_project", "ramp.default_familiarity"]);
/*
 * h46 (intuitiveness pass, 29 Sep 2026): what a change does, said where the
 * program manager makes it. Both defaults are read only when a re-forecast is
 * computed (services/effort.py ramp_curve, default_familiarity); forecasts
 * already saved are stored dates and do not move, and a curve a manager sets
 * for one resource change (Q11) still wins over the default.
 */
const EFFECT: Record<string, string> = {
  "ramp.new_to_project":
    "Used for every re-forecast from now on, unless a manager sets a curve for one change; dates already saved stay as they are.",
  "ramp.default_familiarity":
    "Used from now on whenever a manager leaves familiarity blank; dates already saved stay as they are.",
};
const pct = (x: number) => Math.round(x * 100);

// The value in words, as the rest of the app writes figures.
function valueWords(a: any): string {
  const v = a.value;
  switch (a.key) {
    case "calendar.observance":
      return "Saturday → Friday · Sunday → Monday";
    case "capacity.base_week_hours":
      return `${v} h = 100 %`;
    case "rates.synthetic_levels":
      return Object.entries(v || {})
        .map(([k, r]) => `${k.charAt(0) + k.slice(1).toLowerCase()} $${r}`)
        .join(" · ");
    case "cost.unnamed_estimate":
      return "Team mean rate, as an estimate";
    case "ramp.new_to_project":
      return `${(v || []).map(pct).join(" → ")} % by week`;
    case "ramp.default_familiarity":
      return v === "NEW_TO_PROJECT" ? "New to the project" : "Familiar";
    case "notifications.slip_threshold_working_days":
      return Number(v) === 0 ? "Every slip" : `Slips of ${v}+ working days`;
    default:
      return "";
  }
}

export function AssumptionsCard({ me }: any) {
  const [editing, setEditing] = useState<string | null>(null),
    [draft, setDraft] = useState<any>(null);
  if (!M.LIVE) return null;
  // h50: the week to fix, while the ramp-up is being edited.
  const problem = editing === "ramp.new_to_project" && Array.isArray(draft) ? M.curveProblem(draft) : null;
  const rows = (M.LIVE_DATA?.assumptions || [])
      .filter((a: any) => a.key && a.state !== "SUPERSEDED")
      .sort((a: any, b: any) => String(a.key).localeCompare(String(b.key))),
    canEdit = M.can(me, "edit_assumptions");
  const start = (a: any) => {
    setEditing(a.key);
    setDraft(a.key === "ramp.new_to_project" ? (a.value || []).slice(0, -1).map((x: number) => String(pct(x))) : a.value);
  };
  const save = (a: any) => {
    const value =
      a.key === "ramp.new_to_project" ? [...draft.map((x: string) => Number(x) / 100), 1] : draft;
    // The statement is rewritten with the new value, so the record reads true.
    const statement =
      a.key === "ramp.new_to_project"
        ? `A person new to a project contributes ${value
            .slice(0, -1)
            .map(pct)
            .join(" %, ")} % and then 100 % of their allocated hours in successive working weeks; paid hours and cost do not change`
        : `When a manager leaves familiarity blank, the person is treated as ${
            value === "NEW_TO_PROJECT" ? "new to the project" : "already familiar with the project"
          }, and the default is shown`;
    act(() => put(`/assumptions/${a.key}`, { value, statement }), `${TITLES[a.key]} changed; the previous version is kept`).then(
      (out) => out && setEditing(null),
    );
  };
  return (
    <Card>
      {/*
        h46: the subtitle in the reader's words. "Versioned on the server" and
        "fixed for the POC" were the builder's words; the reader needs what the
        list is, who can change what, and that nothing is lost.
      */}
      <Head
        title="Assumptions Ripple calculates with"
        subtitle={`What Ripple assumes when it works out dates, hours and cost. ${
          canEdit ? "You can change" : "The program manager can change"
        } the two ramp-up assumptions, and earlier versions are kept.`}
      />
      <div className="plan-rows assumption-rows">
        {rows.map((a: any) => (
          <div className="plan-row" key={a.assumption_id}>
            <span>
              <strong>{TITLES[a.key] || a.key}</strong>
              <small>
                {a.statement} · {a.assumption_id}
                {a.supersedes_id ? `, replaces ${a.supersedes_id}` : ""}
              </small>
              {editing === a.key && (
                <span className="assumption-edit">
                  {a.key === "ramp.new_to_project" ? (
                    /*
                      h50 (29 Sep 2026): the same labelled week fields as the
                      resource change (h42), so the curve reads the same in both
                      places, with the same rule naming the week to fix.
                    */
                    <fieldset className="ramp-weeks" aria-label="Ramp-up by working week">
                      <div>
                        {draft.map((v: string, i: number) => (
                          <label key={i}>
                            <Input
                              type="number"
                              min="5"
                              max="100"
                              step="5"
                              aria-label={`Week ${i + 1} (%)`}
                              aria-invalid={problem?.week === i || undefined}
                              value={v}
                              onChange={(e) => {
                                const next = [...draft];
                                next[i] = e.target.value;
                                setDraft(next);
                              }}
                            />
                            <small>Week {i + 1}</small>
                          </label>
                        ))}
                        <span className="ramp-last">
                          100 %<small>Week {draft.length + 1} on</small>
                        </span>
                      </div>
                    </fieldset>
                  ) : (
                    <Select value={draft} onValueChange={setDraft}>
                      <SelectTrigger aria-label="What a blank familiarity means">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="FAMILIAR">Familiar</SelectItem>
                        <SelectItem value="NEW_TO_PROJECT">New to the project</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                  <Button size="sm" onClick={() => save(a)} disabled={!!problem}>
                    Save
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                </span>
              )}
              {editing === a.key && problem && <span className="assumption-problem amber">{problem.text}.</span>}
              {editing === a.key && EFFECT[a.key] && (
                <span className="permission-note tight">
                  <Icon name="Info" size={15} />
                  <span>{EFFECT[a.key]}</span>
                </span>
              )}
            </span>
            <span className="assumption-value">
              {valueWords(a)}
              {canEdit && EDITABLE.has(a.key) && editing !== a.key && (
                <Button size="sm" variant="outline" onClick={() => start(a)}>
                  Change
                </Button>
              )}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
