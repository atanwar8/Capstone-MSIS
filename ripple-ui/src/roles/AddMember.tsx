/*
 * AddMember.tsx — the team manager adds a person to their team.
 *
 * WHY: adding people is core MVP (engineer sponsor, 25 Sep, 17:01), through
 * a structured form that always captures the fields the model needs (18:59:
 * "a form that gives me a guarantee of certain characteristics ... role"),
 * and with as little typing as possible (05:18: managers should not become
 * a bottleneck; default what can be defaulted).
 *
 * FIELDS: exactly ERD v2 PERSON: name, title, level (junior · mid · senior ·
 * lead; the rate card prices by level) and weekly hours (40 = 100 %). The
 * team and the manager come from who is signed in; has_login is false
 * (engineers do not log in). Planned time off is optional and writes an
 * AVAILABILITY row. Saved through store.ts, so the person is on the
 * program manager's Workload grid at once.
 */
import React, { useEffect, useState } from "react";
import { Check, Plus, RotateCcw, UserPlus, Workflow, CalendarDays } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Icon } from "../App";
import * as M from "../model";
import { LEVELS, LEVEL_WORD, PersonRow, REASONS, REASON_WORD, Reason, availabilityRow, personRow, Level } from "./api";
import { Update, addPerson } from "./store";
import { Monogram } from "./kit";

interface Form {
  name: string;
  title: string;
  level: Level;
  weeklyHours: number;
  timeOff: boolean;
  from: string;
  to: string;
  reason: Reason;
}
const blank = (): Form => ({
  name: "",
  title: "",
  level: "mid",
  weeklyHours: 40,
  timeOff: false,
  from: M.addDays(M.SNAPSHOT, 10),
  to: M.addDays(M.SNAPSHOT, 14),
  reason: "PTO",
});

export default function AddMember({
  open,
  onClose,
  team,
  manager,
  update,
  actor,
  onOpenMember,
}: {
  open: boolean;
  onClose: () => void;
  team: any;
  manager: { name: string; title: string };
  update: Update;
  actor: { id: string; name: string };
  onOpenMember: (id: string) => void;
}) {
  const [f, setF] = useState<Form>(blank),
    [tried, setTried] = useState(false),
    [saved, setSaved] = useState<{ person: PersonRow; time: boolean } | null>(null);
  useEffect(() => {
    if (open) {
      setF(blank());
      setTried(false);
      setSaved(null);
    }
  }, [open, team?.id]);
  const set = (patch: Partial<Form>) => setF((x) => ({ ...x, ...patch }));
  const titles = [...new Set<string>((team?.members || []).filter((m: any) => !m.is_unit).map((m: any) => m.title))].slice(0, 4),
    errs = {
      name: !f.name.trim() ? "Required" : "",
      title: !f.title.trim() ? "Required" : "",
      dates: f.timeOff && f.to < f.from ? "Ends before it starts" : "",
    },
    ok = !errs.name && !errs.title && !errs.dates;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!ok) return;
    const person = personRow({ name: f.name, title: f.title, level: f.level, weeklyHours: f.weeklyHours }, team.id, actor.id),
      time = f.timeOff ? availabilityRow(person.person_id, { from: f.from, to: f.to, fraction: 0, reason: f.reason }, actor.id) : null;
    // Connected, the service issues the person's id; a refused save keeps the form as typed.
    const id = await addPerson(update, person, time);
    if (!id) return;
    setSaved({ person: { ...person, person_id: id }, time: !!time });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rv-dialog rv-form-dialog">
        {saved ? (
          <Saved
            person={saved.person}
            time={saved.time}
            team={team}
            onAnother={() => {
              setF(blank());
              setTried(false);
              setSaved(null);
            }}
            onView={() => {
              onClose();
              onOpenMember(saved.person.person_id);
            }}
            onDone={onClose}
          />
        ) : (
          <>
            <div className="rv-form-title">
              <span className="rv-form-icon">
                <Icon name={team?.icon} size={16} />
              </span>
              <div>
                <DialogTitle className="rv-dialog-title">Add a person</DialogTitle>
                <DialogDescription className="rv-dialog-sub">
                  {team?.name} · reports to {manager.name}
                </DialogDescription>
              </div>
            </div>
            <form className="rv-form" onSubmit={submit} noValidate>
              <div className="rv-grid2">
                <label className={"rv-f" + (tried && errs.name ? " invalid" : "")}>
                  <span>Name</span>
                  <input autoFocus value={f.name} placeholder="Full name" onChange={(e) => set({ name: e.target.value })} />
                </label>
                <label className={"rv-f" + (tried && errs.title ? " invalid" : "")}>
                  <span>Title</span>
                  <input value={f.title} placeholder="Job title" onChange={(e) => set({ title: e.target.value })} />
                </label>
              </div>
              {titles.length > 0 && (
                <div className="rv-suggest" aria-label="Titles on this team">
                  {titles.map((t) => (
                    <button type="button" key={t} className={f.title === t ? "on" : ""} onClick={() => set({ title: t })}>
                      {t}
                    </button>
                  ))}
                </div>
              )}
              <div className="rv-f">
                <span>Level</span>
                <div className="rv-seg" role="radiogroup" aria-label="Level">
                  {LEVELS.map((l) => (
                    <button type="button" key={l} role="radio" aria-checked={f.level === l} className={f.level === l ? "on" : ""} onClick={() => set({ level: l })}>
                      {LEVEL_WORD[l]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rv-f">
                <span>Hours a week</span>
                <div className="rv-seg" role="radiogroup" aria-label="Hours a week">
                  {[40, 32, 20].map((h) => (
                    <button type="button" key={h} role="radio" aria-checked={f.weeklyHours === h} className={f.weeklyHours === h ? "on" : ""} onClick={() => set({ weeklyHours: h })}>
                      {h} h{h === 40 ? " · full time" : ""}
                    </button>
                  ))}
                </div>
              </div>
              {f.timeOff ? (
                <div className="rv-inset">
                  <div className="rv-grid2">
                    <label className="rv-f">
                      <span>Away from</span>
                      <input type="date" value={f.from} onChange={(e) => set({ from: e.target.value })} />
                    </label>
                    <label className={"rv-f" + (errs.dates ? " invalid" : "")}>
                      <span>Until</span>
                      <input type="date" value={f.to} onChange={(e) => set({ to: e.target.value })} />
                    </label>
                  </div>
                  <div className="rv-seg small" role="radiogroup" aria-label="Reason">
                    {REASONS.map((r) => (
                      <button type="button" key={r} role="radio" aria-checked={f.reason === r} className={f.reason === r ? "on" : ""} onClick={() => set({ reason: r })}>
                        {REASON_WORD[r]}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="rv-link" onClick={() => set({ timeOff: false })}>
                    Remove time off
                  </button>
                </div>
              ) : (
                <button type="button" className="rv-link" onClick={() => set({ timeOff: true })}>
                  <Plus size={14} />
                  Add planned time off
                </button>
              )}
              <div className="rv-form-foot">
                <span className="rv-muted">{tried && !ok ? "Add a name and a title" : ""}</span>
                <button type="button" className="rv-btn ghost" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="rv-btn primary">
                  <UserPlus size={15} />
                  Add to team
                </button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/*
 * Saved (bento-4): the person, then the team, then the records written,
 * each lighting in turn, with Replay.
 */
function Saved({ person, time, team, onAnother, onView, onDone }: { person: PersonRow; time: boolean; team: any; onAnother: () => void; onView: () => void; onDone: () => void }) {
  const [step, setStep] = useState(0),
    [run, setRun] = useState(1);
  useEffect(() => {
    setStep(0);
    const t = [1, 2, 3].map((n) => window.setTimeout(() => setStep(n), n * 340));
    return () => t.forEach(clearTimeout);
  }, [run]);
  const records = [
    { table: "person", detail: `${LEVEL_WORD[person.level]} · ${person.weekly_hours} h a week` },
    ...(time ? [{ table: "availability", detail: "Planned time off" }] : []),
  ];
  return (
    <div className="rv-saved">
      <div className="rv-flow">
        <div className={"rv-flow-node" + (step >= 1 ? " lit" : "")}>
          <Monogram name={person.name} size={30} />
          <span>
            <strong>{person.name}</strong>
            <small>{person.title}</small>
          </span>
        </div>
        <span className={"rv-flow-stem" + (step >= 2 ? " lit" : "")} />
        <div className={"rv-flow-node hub" + (step >= 2 ? " lit" : "")}>
          <Workflow size={16} />
          <span>
            <strong>{team.name}</strong>
            <small>{step >= 3 ? "Saved" : "Saving"}</small>
          </span>
        </div>
        <span className={"rv-flow-stem" + (step >= 3 ? " lit" : "")} />
        <div className="rv-flow-targets" style={{ gridTemplateColumns: `repeat(${records.length}, 1fr)` }}>
          {records.map((r) => (
            <div key={r.table} className={"rv-flow-node target" + (step >= 3 ? " lit" : "")}>
              <span className="rv-flow-tick">
                <Check size={12} />
              </span>
              <span>
                <strong>{r.table}</strong>
                <small>{r.detail}</small>
              </span>
            </div>
          ))}
        </div>
        <button className="rv-link rv-flow-replay" onClick={() => setRun((x) => x + 1)}>
          <RotateCcw size={13} />
          Replay
        </button>
      </div>
      <DialogTitle className="rv-dialog-title">{person.name.split(" ")[0]} is on your team</DialogTitle>
      <DialogDescription className="rv-dialog-sub">Their hours now count in your week and the program manager's plan.</DialogDescription>
      <div className="rv-saved-actions">
        <button className="rv-btn ghost" onClick={onAnother}>
          <UserPlus size={15} />
          Add another
        </button>
        <button className="rv-btn ghost" onClick={onDone}>
          Done
        </button>
        <button className="rv-btn primary" onClick={onView}>
          <CalendarDays size={15} />
          Open profile
        </button>
      </div>
    </div>
  );
}
