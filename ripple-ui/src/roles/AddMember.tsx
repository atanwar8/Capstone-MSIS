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
import { Plus, UserPlus, CalendarDays, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Icon } from "../App";
import * as M from "../model";
import { LEVELS, LEVEL_WORD, PersonRow, REASONS, REASON_WORD, Reason, availabilityRow, defaultShare, personRow, Level } from "./api";
import { Update, addPerson } from "./store";
import { ImportDialog } from "../Intake";
import { Monogram } from "./kit";

interface Form {
  name: string;
  title: string;
  level: Level;
  weeklyHours: number;
  // h78: "Other" chosen on the hours row; weeklyHours is then the typed number.
  otherHours: boolean;
  timeOff: boolean;
  from: string;
  to: string;
  reason: Reason;
  // RF4: the share of the week (%) still available in the period; 0 is away.
  share: number;
}
const blank = (): Form => ({
  name: "",
  title: "",
  level: "mid",
  weeklyHours: 40,
  otherHours: false,
  timeOff: false,
  from: M.addDays(M.SNAPSHOT, 10),
  to: M.addDays(M.SNAPSHOT, 14),
  reason: "PTO",
  share: 0,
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
      // h78: the service's rule for weekly hours (services/intake.py: above 0, at most 40).
      hours: !(f.weeklyHours > 0 && f.weeklyHours <= 40) ? "Between 1 and 40 hours" : "",
      dates: f.timeOff && f.to < f.from ? "Ends before it starts" : "",
      // RF4: the service's rule (services/intake.py add_availability: 0 to 1).
      share: f.timeOff && !(f.share >= 0 && f.share <= 100) ? "Between 0 and 100 %" : "",
    },
    ok = !errs.name && !errs.title && !errs.dates && !errs.hours && !errs.share,
    // The first thing to fix, in the form's order, shown in the foot after a try.
    problem = errs.name || errs.title ? "Add a name and a title" : errs.hours || errs.dates || errs.share;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!ok) return;
    const person = personRow({ name: f.name, title: f.title, level: f.level, weeklyHours: f.weeklyHours }, team.id, actor.id),
      time = f.timeOff ? availabilityRow(person.person_id, { from: f.from, to: f.to, fraction: f.share / 100, reason: f.reason }, actor.id) : null;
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
              {/*
                h78 (round 10): the three common weeks, and "Other" for any
                number from 1 to 40, as the workspace's Add person form takes
                (Intake.tsx AddPersonForm) and the service accepts (40 h is
                100 %, D02). The field opens beside the choices, focused.
              */}
              <div className={"rv-f" + (tried && errs.hours ? " invalid" : "")}>
                <span>Hours a week</span>
                <div className="rv-hours-pick">
                  <div className="rv-seg" role="radiogroup" aria-label="Hours a week">
                    {[40, 32, 20].map((h) => (
                      <button
                        type="button"
                        key={h}
                        role="radio"
                        aria-checked={!f.otherHours && f.weeklyHours === h}
                        className={!f.otherHours && f.weeklyHours === h ? "on" : ""}
                        onClick={() => set({ weeklyHours: h, otherHours: false })}
                      >
                        {h} h{h === 40 ? " · full time" : ""}
                      </button>
                    ))}
                    <button type="button" role="radio" aria-checked={f.otherHours} className={f.otherHours ? "on" : ""} onClick={() => set({ otherHours: true })}>
                      Other
                    </button>
                  </div>
                  {f.otherHours && (
                    <input
                      type="number"
                      min={1}
                      max={40}
                      autoFocus
                      aria-label="Hours a week"
                      value={f.weeklyHours || ""}
                      onChange={(e) => set({ weeklyHours: Number(e.target.value) })}
                    />
                  )}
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
                  {/*
                    RF4 (round 10, D02): the service's six reasons, in the
                    workspace's words, and the share of the week still
                    available (50 % to start for part-time and onboarding, as
                    the workspace's form sets it; 0 is away).
                  */}
                  <div className="rv-seg small" role="radiogroup" aria-label="Reason">
                    {REASONS.map((r) => (
                      <button type="button" key={r} role="radio" aria-checked={f.reason === r} className={f.reason === r ? "on" : ""} onClick={() => set({ reason: r, share: defaultShare(r) })}>
                        {REASON_WORD[r]}
                      </button>
                    ))}
                  </div>
                  <label className={"rv-share" + (errs.share ? " invalid" : "")}>
                    <input type="number" min={0} max={100} step={5} value={f.share} onChange={(e) => set({ share: Number(e.target.value) })} />
                    <span>% of the week available{f.share === 0 ? " · away" : ""}</span>
                  </label>
                  {/* N2 (round 10): the same link, with an icon, as "Add planned time off". */}
                  <button type="button" className="rv-link" onClick={() => set({ timeOff: false })}>
                    <X size={14} />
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
                {/*
                  h62 (round 9): several people at once, from a file, beside
                  the form it replaces, as on the workspace's team sheet (h53,
                  Intake.tsx ImportDialog: the same template, the same check of
                  every row by the service before anything is added). It
                  needs the Ripple service, so the offline build shows no link;
                  the person's rights decide it (edit_plan for this team, D06).
                */}
                <span className="rv-muted">
                  {tried && !ok ? problem : <ImportDialog kind="people" t={team} me={M.personaFor(actor.id)} />}
                </span>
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
 * Saved: the confirmation after a person is added.
 *
 * h62 (round 9): the save confirms the way the workspace confirms one (the
 * toast from store.ts addPerson, "<name> added to <team>"), and the dialog
 * says it in plain words with the next steps, instead of the animated
 * person → team → records diagram and its Replay. The line under the title
 * keeps what the diagram listed (level, weekly hours, planned time off), so
 * nothing the manager entered goes unconfirmed.
 */
function Saved({ person, time, team, onAnother, onView, onDone }: { person: PersonRow; time: boolean; team: any; onAnother: () => void; onView: () => void; onDone: () => void }) {
  return (
    <div className="rv-saved">
      <Monogram name={person.name} size={42} />
      <DialogTitle className="rv-dialog-title">{person.name.split(" ")[0]} is on your team</DialogTitle>
      <DialogDescription className="rv-dialog-sub">
        {person.name}
        {person.title ? ` · ${person.title}` : ""} · {LEVEL_WORD[person.level]} · {person.weekly_hours} h a week
        {time ? " · planned time off saved" : ""}. Their hours now count in {team.name}'s week and the program manager's plan.
      </DialogDescription>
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
