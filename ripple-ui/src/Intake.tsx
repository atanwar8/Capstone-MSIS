/*
 * Structured entry (Stage 3; golden rule D11; charter F1 and N4). Three small
 * forms inside the panels that already exist, built from the same primitives
 * as every other form in the app:
 *
 * - AddPersonForm (team sheet): the team's own manager adds a person with a
 *   name, title, level and weekly hours. Level selects the rate on the server
 *   without showing it (D03); no role or login is granted by this form (D11).
 * - AvailabilityForm (person sheet): the person's manager records PTO, leave,
 *   training, onboarding or part-time with the share of the week that remains.
 *   Overlapping periods are refused; planned hours on those days stay visible
 *   as a conflict and the program manager is told (D02, D12).
 * - NewTeamDialog (People & capacity): the program manager creates a team with
 *   its type, working week and manager.
 * - ImportDialog (h53, 30 Sep 2026): the file version of the first and last,
 *   beside each: a team's manager imports people, the program manager imports
 *   teams. The server checks every row with the same rules as the forms.
 *
 * The server checks every right (D06); the forms only appear to the people
 * who may use them, and only when the app runs against the backend.
 */
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Head, Icon } from "./App";
import * as M from "./model";
import { act } from "./api/live";
import { del, post } from "./api/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { readCsv, templateCsv } from "./csv";

const LEVELS = [
  ["JUNIOR", "Junior"],
  ["MID", "Mid"],
  ["SENIOR", "Senior"],
  ["LEAD", "Lead"],
];

export function AddPersonForm({ t, me }: any) {
  const [name, setName] = useState(""),
    [title, setTitle] = useState(""),
    [level, setLevel] = useState("MID"),
    [hours, setHours] = useState(40);
  if (!M.LIVE || !t || !M.can(me, "edit_plan", t.id)) return null;
  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Enter the person's name.");
      return;
    }
    act(
      () => post(`/teams/${t.sourceId}/people`, { name: name.trim(), title: title.trim() || null, level, weekly_hours: Number(hours) }),
      `${name.trim()} added to ${t.name}`,
    ).then((out) => {
      if (out) {
        setName("");
        setTitle("");
      }
    });
  };
  return (
    <>
      <Head title="Add a person" subtitle={`A new member of ${t.name}; hours are planned in the team's resource plans`} />
      <form className="intake-form" onSubmit={submit}>
        <div className="form-grid">
          <label>
            Name
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
          </label>
          <label>
            Title
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Job title" />
          </label>
          <label>
            Level
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LEVELS.map(([v, l]) => (
                  <SelectItem key={v} value={v}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label>
            Weekly hours
            <Input type="number" min="1" max="40" value={hours} onChange={(e) => setHours(Number(e.target.value))} />
          </label>
        </div>
        <div className="intake-actions">
          <Button type="submit" variant="outline">
            <Icon name="UserPlus" size={15} />
            Add person
          </Button>
          {/* h53: several people at once, from a file, for the same manager. */}
          <ImportDialog kind="people" t={t} me={me} />
        </div>
      </form>
    </>
  );
}

const REASONS = [
  ["PTO", "PTO"],
  ["LEAVE", "Leave"],
  ["TRAINING", "Training"],
  ["ONBOARDING", "Onboarding"],
  ["PARTIAL_ALLOCATION", "Part-time"],
  ["OTHER", "Other"],
];

export function AvailabilityForm({ person, me }: any) {
  const team = person ? M.personTeam(person) : null,
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [reason, setReason] = useState("PTO"),
    [share, setShare] = useState(0);
  if (!M.LIVE || !person || !team || !M.can(me, "edit_plan", team.id)) return null;
  const submit = (e) => {
    e.preventDefault();
    if (!from || !to || to < from) {
      toast.error("Choose a start and an end on or after it.");
      return;
    }
    act(
      () =>
        post(`/people/${person.id}/availability`, {
          from_date: from,
          to_date: to,
          fraction: Math.max(0, Math.min(100, Number(share))) / 100,
          reason,
        }),
      (out) =>
        `${M.AVAILABILITY_WORDS[reason] || reason} recorded for ${person.name}` +
        (out?.conflict_days ? ` · ${out.conflict_days} working days with planned hours, flagged` : ""),
    );
  };
  return (
    <>
      <Head title="Record availability" subtitle="Time away or a reduced week; planned hours stay visible as a conflict" />
      <form className="intake-form" onSubmit={submit}>
        <div className="form-grid">
          <label>
            From
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            To
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <label>
            Reason
            <Select value={reason} onValueChange={(v) => { setReason(v); setShare(v === "PARTIAL_ALLOCATION" || v === "ONBOARDING" ? 50 : 0); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REASONS.map(([v, l]) => (
                  <SelectItem key={v} value={v}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label>
            Share of the week available (%)
            <Input type="number" min="0" max="100" step="5" value={share} onChange={(e) => setShare(Number(e.target.value))} />
          </label>
        </div>
        <Button type="submit" variant="outline">
          Record
        </Button>
      </form>
    </>
  );
}

export function NewTeamDialog({ me }: any) {
  const [open, setOpen] = useState(false),
    [name, setName] = useState(""),
    [type, setType] = useState("DELIVERY"),
    [calendar, setCalendar] = useState("MON_FRI"),
    managers = M.personas.filter((p) => p.roles.some((r) => r.role === "TEAM_MANAGER")),
    [manager, setManager] = useState("");
  if (!M.LIVE || !M.can(me, "request_plan")) return null;
  const submit = () => {
    const chosen = managers.find((p) => p.id === manager);
    if (!name.trim() || !chosen) {
      toast.error("Name the team and choose its manager.");
      return;
    }
    act(
      () => post("/teams", { name: name.trim(), team_type: type, calendar_id: calendar, manager_person_id: (chosen as any).person_id }),
      `${name.trim()} created`,
    ).then((out) => {
      if (out) {
        setOpen(false);
        setName("");
      }
    });
  };
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Icon name="Plus" size={15} />
        New team
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New team</DialogTitle>
            <DialogDescription>
              The manager staffs the team; its people are added from the team sheet.
            </DialogDescription>
          </DialogHeader>
          <div className="form-grid intake-form">
            <label>
              Name
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Team name" />
            </label>
            <label>
              Type
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DELIVERY">Delivery team</SelectItem>
                  <SelectItem value="SIGN_OFF">Sign-off team</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label>
              Working week
              <Select value={calendar} onValueChange={setCalendar}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MON_FRI">Monday to Friday</SelectItem>
                  <SelectItem value="SUN_THU">Sunday to Thursday</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label>
              Manager
              <Select value={manager} onValueChange={setManager}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a manager" />
                </SelectTrigger>
                <SelectContent>
                  {managers.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit}>Create team</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/*
 * h40 (A/B round 6; decision D, 29 Sep 2026): a non-labour cost line (tool,
 * license, consultant, overhead) entered by the program manager in the budget
 * card. The sponsors counted these in a project's budget (25 Sep, 25:19); D03
 * keeps them as explicit lines, so a consultant is not also a person with
 * hours. The server checks the right and the values (services/admin.py
 * add_cost_item, PM only) and logs the line; the card's totals then come back
 * from the server with it. Opened from a text action, so the card stays short.
 */
const COST_KINDS = [
  ["TOOL", "Tool"],
  ["LICENSE", "License"],
  ["CONSULTANT", "Consultant"],
  ["OVERHEAD", "Overhead"],
];
export const COST_KIND_WORDS = Object.fromEntries(COST_KINDS);

export function CostLineForm({ p, me }: any) {
  const [open, setOpen] = useState(false),
    [kind, setKind] = useState("TOOL"),
    [description, setDescription] = useState(""),
    [amount, setAmount] = useState(""),
    [date, setDate] = useState("");
  if (!M.LIVE || !M.can(me, "edit_cost_items")) return null;
  if (!open)
    return (
      <button type="button" className="text-action small" onClick={() => setOpen(true)}>
        <Icon name="Plus" size={13} />
        Add a cost line
      </button>
    );
  const submit = (e) => {
    e.preventDefault();
    if (!description.trim() || !(Number(amount) >= 0) || amount === "") {
      toast.error("Describe the cost and enter an amount of zero or more.");
      return;
    }
    act(
      () =>
        post(`/projects/${p.id}/cost-items`, {
          kind,
          description: description.trim(),
          amount: Number(amount),
          planned_on: date || null,
        }),
      `${COST_KIND_WORDS[kind]} line added: ${M.money(Number(amount))}`,
    ).then((out) => {
      if (out) {
        setOpen(false);
        setDescription("");
        setAmount("");
        setDate("");
      }
    });
  };
  return (
    <form className="cost-line-form" onSubmit={submit}>
      <label>
        Type of cost
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {COST_KINDS.map(([v, l]) => (
              <SelectItem key={v} value={v}>
                {l}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
      <label>
        Description
        <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What it pays for" />
      </label>
      <div className="form-grid">
        <label>
          Amount ($)
          <Input type="number" min="0" step="100" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label>
          Date (optional)
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <div className="cost-line-actions">
        <Button type="submit" size="sm">
          Add line
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/*
 * h45 (intuitiveness pass, 29 Sep 2026): a cost line the program manager can
 * take back. h40 let the program manager add a line but not remove one, so a
 * mistyped amount stayed in the forecast; the server already removes a line
 * for the program manager only and logs it (services/admin.py
 * remove_cost_item, DELETE /cost-items/{id}). The × asks first, in the row
 * itself: "Remove this line?" with Remove and Keep, because the forecast and
 * the outcome change the moment it goes. Other roles see the plain row.
 */
export function CostLineRow({ ci, me }: any) {
  const [asking, setAsking] = useState(false),
    words = `${COST_KIND_WORDS[ci.kind] || ci.kind} · ${ci.description}`,
    canRemove = M.LIVE && M.can(me, "edit_cost_items");
  if (asking)
    return (
      <div className="budget-line cost-line-confirm">
        <span>
          Remove this line? {words}, {M.money(ci.amount)}
        </span>
        <div className="cost-line-actions">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              act(() => del(`/cost-items/${ci.cost_item_id}`), `${COST_KIND_WORDS[ci.kind] || ci.kind} line removed: ${M.money(ci.amount)}`)
            }
          >
            Remove
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setAsking(false)}>
            Keep
          </Button>
        </div>
      </div>
    );
  return (
    <div className="budget-line">
      <span>{words}</span>
      <strong>{M.money(ci.amount)}</strong>
      {canRemove && (
        <button type="button" className="text-action cost-line-remove" aria-label={`Remove ${words}`} onClick={() => setAsking(true)}>
          <Icon name="X" size={14} />
        </button>
      )}
    </div>
  );
}

/*
 * h53 (30 Sep 2026; decided by Aneesh: two entry points, golden rules D06/D11
 * unchanged). W5 14:51-17:01: the sponsor asked how data ingest starts, "a file
 * load" or "something on the UI side", and called adding people with their
 * attributes MVP work. Each import is the file version of an existing form and
 * sits beside it, for the same person: a team's own manager imports people
 * (AddPersonForm, add_person), the program manager imports teams (NewTeamDialog,
 * create_team). The browser only reads the file (csv.js); the server checks
 * every row (services/intake.py import_people, import_teams) and adds nothing
 * until every row passes, in one transaction.
 */
const IMPORTS = {
  people: {
    columns: ["name", "title", "level", "weekly_hours"],
    required: ["name", "level"],
    example: ["Lena Ortiz", "Search Analyst", "Senior", "40"],
    columnsNote:
      "One person per row. Name and level (Junior, Mid, Senior or Lead) are required; title and weekly hours are optional, and blank weekly hours mean a full week.",
    heads: ["Line", "Name", "Level", "Weekly hours"],
    cells: (r) => [r.name || "—", (LEVELS.find(([v]) => v === r.level) || [, "—"])[1], r.weekly_hours ?? "—"],
    noun: (n) => `${n} ${n === 1 ? "person" : "people"}`,
  },
  teams: {
    columns: ["name", "type", "working_week", "manager"],
    required: ["name", "manager"],
    example: ["Localization", "Delivery", "Monday to Friday", ""],
    columnsNote:
      "One team per row. Name and manager (the name of someone who can log in) are required; type is Delivery or Sign-off, and working week is Monday to Friday or Sunday to Thursday (the defaults are Delivery and Monday to Friday). People are then added from each team's sheet.",
    heads: ["Line", "Name", "Type", "Working week", "Manager"],
    cells: (r) => [
      r.name || "—",
      r.type === "SIGN_OFF" ? "Sign-off" : r.type === "DELIVERY" ? "Delivery" : "—",
      r.calendar_id === "SUN_THU" ? "Sunday to Thursday" : r.calendar_id === "MON_FRI" ? "Monday to Friday" : "—",
      r.manager || "—",
    ],
    noun: (n) => `${n} ${n === 1 ? "team" : "teams"}`,
  },
};

export function ImportDialog({ kind, t, me }: any) {
  const cfg = IMPORTS[kind],
    [open, setOpen] = useState(false),
    [file, setFile] = useState(""),
    [parsed, setParsed] = useState<any>(null),
    [result, setResult] = useState<any>(null),
    [error, setError] = useState("");
  const allowed = kind === "people" ? t && M.can(me, "edit_plan", t.id) : M.can(me, "request_plan");
  if (!M.LIVE || !allowed) return null;
  const endpoint = kind === "people" ? `/teams/${t.sourceId}/people/import` : "/teams/import",
    reset = () => {
      setFile("");
      setParsed(null);
      setResult(null);
      setError("");
    },
    example = kind === "teams"
      ? [...cfg.example.slice(0, 3), (M.personas.find((p) => p.roles.some((r) => r.role === "TEAM_MANAGER")) as any)?.name || ""]
      : cfg.example,
    download = () => {
      const url = URL.createObjectURL(new Blob([templateCsv(cfg.columns, example)], { type: "text/csv" })),
        a = document.createElement("a");
      a.href = url;
      a.download = kind === "people" ? `people-${t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv` : "teams.csv";
      a.click();
      URL.revokeObjectURL(url);
    },
    choose = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const read = readCsv(await f.text(), { required: cfg.required, known: cfg.columns });
      setFile(f.name);
      setParsed(read);
      setResult(null);
      setError("");
      if (read.missing.length || !read.rows.length) return;
      try {
        setResult(await post(endpoint, { rows: read.rows, apply: false }));
      } catch (err: any) {
        setError(err.message);
      }
    },
    rows = result?.rows || [],
    toFix = rows.filter((r) => r.problems.length).length,
    add = () =>
      act(
        () => post(endpoint, { rows: parsed.rows, apply: true }),
        kind === "people" ? `${cfg.noun(rows.length)} added to ${t.name}` : `${cfg.noun(rows.length)} created`,
      ).then((out) => {
        if (out) {
          setOpen(false);
          reset();
        }
      });
  return (
    <>
      {kind === "people" ? (
        <button type="button" className="text-action" onClick={() => setOpen(true)}>
          <Icon name="FileUp" size={14} />
          Import people from a file
        </button>
      ) : (
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          <Icon name="FileUp" size={15} />
          Import teams
        </Button>
      )}
      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) reset();
        }}
      >
        <DialogContent className="import-dialog">
          <DialogHeader>
            <DialogTitle>{kind === "people" ? `Import people into ${t.name}` : "Import teams"}</DialogTitle>
            <DialogDescription>
              Choose a CSV file. Every row is checked before anything is added, and nothing is added until every row is ready.
            </DialogDescription>
          </DialogHeader>
          <div className="import-body">
            <p className="permission-note tight">
              <Icon name="Info" size={15} />
              <span>{cfg.columnsNote}</span>
            </p>
            <button type="button" className="text-action small" onClick={download}>
              <Icon name="Download" size={13} />
              Download a template
            </button>
            <label className="import-file">
              File
              <Input type="file" accept=".csv,text/csv" onChange={choose} aria-label="CSV file to import" />
            </label>
            {parsed && parsed.missing.length > 0 && (
              <p className="import-summary amber">
                {file} has no {parsed.missing.join(" or ")} column. The first row names the columns, as in the template.
              </p>
            )}
            {parsed && !parsed.missing.length && !parsed.rows.length && (
              <p className="import-summary amber">{file} has no rows under its header.</p>
            )}
            {error && <p className="import-summary amber">{error}.</p>}
            {result && (
              <>
                <p className={toFix ? "import-summary amber" : "import-summary"}>
                  {toFix
                    ? `${toFix} of ${rows.length} rows need fixing. Correct them in the file and choose it again; nothing has been added.`
                    : `${cfg.noun(rows.length)} ready to add from ${file}.`}
                </p>
                {parsed.unused.length > 0 && (
                  <p className="permission-note tight">
                    <Icon name="Info" size={15} />
                    <span>Not used: {parsed.unused.join(", ")}.</span>
                  </p>
                )}
                <div className="import-rows">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {cfg.heads.map((h) => (
                          <TableHead key={h}>{h}</TableHead>
                        ))}
                        <TableHead>Check</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((r) => (
                        <TableRow key={r.line}>
                          <TableCell className="muted">{r.line}</TableCell>
                          {cfg.cells(r).map((v, i) => (
                            <TableCell key={i}>{v}</TableCell>
                          ))}
                          <TableCell className={r.problems.length ? "amber" : "muted"}>
                            {r.problems.length ? r.problems.join("; ") : "Ready"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={add} disabled={!result?.ready}>
              {kind === "people" ? "Add" : "Create"} {result ? cfg.noun(rows.length) : kind}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
