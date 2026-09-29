/*
 * AddMember.tsx — the team manager's "Add member" pop-up.
 *
 * Construction: contact-10 (a dark enterprise form: what happens next on the
 * left, a dense form on the right), then bento-4 once saved (the new person
 * flows through "team onboarding" into the tables that hold them, with a
 * replay), so the manager sees exactly what was stored.
 *
 * The fields map one-to-one to the database (api.ts): name, seniority,
 * capacity and focus → `resources`; each skill and level → `resource_skills`;
 * each planned absence → `availability_periods`; title, email, location,
 * start date, employment type, working pattern, day hours and start time →
 * the proposed `resource_profiles` row. Department and reporting line are
 * fixed to the signed-in manager's team: a team manager adds people to their
 * own team only (rights.js edit_plan).
 */
import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Database,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  Workflow,
  CalendarDays,
  Sparkles,
  Clock3,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Icon } from "../App";
import * as M from "../model";
import {
  AVAILABILITY_REASONS,
  EMPLOYMENT,
  MemberForm,
  MemberRows,
  PKG3_TEAM,
  SENIORITY,
  SKILLS,
  SKILL_LEVELS,
  WORDS,
  WORK_PATTERNS,
  createTeamMember,
} from "./api";
import { Monogram } from "./kit";

const blank = (team: any): MemberForm => ({
  name: "",
  title: "",
  email: "",
  location: "",
  startDate: M.addDays(M.SNAPSHOT, 3),
  seniority: "MID",
  employment: "EMPLOYEE",
  capacity: 1,
  pattern: team?.id === "reliability" ? "SUN_THU" : "MON_FRI",
  dayHours: 8,
  dayStart: "09:00",
  skills: [],
  timeOff: [],
  focus: "",
});

export default function AddMember({
  open,
  onClose,
  team,
  manager,
  byUserId,
  onOpenMember,
}: {
  open: boolean;
  onClose: () => void;
  team: any;
  manager: { name: string; title: string };
  byUserId: string;
  onOpenMember: (id: string) => void;
}) {
  const [form, setForm] = useState<MemberForm>(() => blank(team)),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [saving, setSaving] = useState(false),
    [saved, setSaved] = useState<MemberRows | null>(null);
  useEffect(() => {
    if (open) {
      setForm(blank(team));
      setErrors({});
      setSaved(null);
    }
  }, [open, team?.id]);

  const set = <K extends keyof MemberForm>(k: K, v: MemberForm[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => {
      const { [k as string]: _, ...rest } = e;
      return rest;
    });
  };
  // Skills the team already has come first: that is what this manager staffs by.
  const teamSkills = useMemo(() => {
    const have = new Set<string>(team?.members.flatMap((m: any) => m.skills.map((s: any) => s.skill)) || []);
    return [...SKILLS].sort((a, b) => Number(have.has(b.label)) - Number(have.has(a.label)));
  }, [team?.id]);
  const weekly = Math.round(
    (form.pattern === "MON_SAT" ? 6 : 5) * form.dayHours * form.capacity * 10,
  ) / 10;

  function validate() {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Enter their full name.";
    if (!form.title.trim()) e.title = "Enter their job title.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "Enter a work email like name@company.com.";
    if (!form.startDate) e.startDate = "Choose a start date.";
    if (!(form.dayHours >= 1 && form.dayHours <= 12)) e.dayHours = "Between 1 and 12 hours.";
    form.timeOff.forEach((t, i) => {
      if (!t.from || !t.to) e[`timeOff${i}`] = "Choose both dates.";
      else if (t.to < t.from) e[`timeOff${i}`] = "The last day is before the first.";
    });
    setErrors(e);
    return !Object.keys(e).length;
  }
  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate()) {
      toast.error("Check the highlighted fields.");
      return;
    }
    setSaving(true);
    try {
      const rows = await createTeamMember(form, team.id, byUserId);
      setSaved(rows);
    } catch (err: any) {
      toast.error(err.message || "Could not save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rv-dialog rv-add-dialog" showCloseButton>
        {saved ? (
          <Saved
            rows={saved}
            team={team}
            onAnother={() => {
              setForm(blank(team));
              setSaved(null);
            }}
            onView={() => {
              onClose();
              onOpenMember(saved.resource.resource_id);
            }}
            onDone={onClose}
          />
        ) : (
          <div className="rv-add">
            <aside className="rv-add-side">
              <DialogTitle className="rv-add-title">
                Add someone to
                <br />
                {team?.name}
              </DialogTitle>
              <DialogDescription className="rv-add-sub">
                Tell Ripple who they are, when they work and what they are good at. They join your team the moment you save,
                and every figure on your page includes them.
              </DialogDescription>
              <ul className="rv-benefits">
                <li>
                  <strong>A resource on your team</strong>
                  <span>Seniority and capacity set the hours they add to your week and the rate their time is priced at.</span>
                </li>
                <li>
                  <strong>Skills you can staff by</strong>
                  <span>Each skill and level is searchable when a deliverable needs cover.</span>
                </li>
                <li>
                  <strong>Time off on the calendar</strong>
                  <span>Planned absences show as blocked days before anyone plans against them.</span>
                </li>
                <li>
                  <strong>Reporting line from day one</strong>
                  <span>
                    They report to {manager.name}, {manager.title.replace(/^Manager, /, "manager of ")}.
                  </span>
                </li>
              </ul>
              <div className="rv-writes">
                <Database size={14} />
                <span>Saves to</span>
                <code>resources</code>
                <code>resource_skills</code>
                <code>availability_periods</code>
                <code>resource_profiles*</code>
                <small>* proposed table, see docs/role-views</small>
              </div>
            </aside>
            <form className="rv-add-form" onSubmit={submit} noValidate>
              <fieldset>
                <legend>About them</legend>
                <div className="rv-grid2">
                  <Field label="Full name" required error={errors.name}>
                    <input value={form.name} placeholder="e.g. Jordan Ellis" onChange={(e) => set("name", e.target.value)} />
                  </Field>
                  <Field label="Job title" required error={errors.title}>
                    <input value={form.title} placeholder="e.g. Merchandising Analyst" onChange={(e) => set("title", e.target.value)} />
                  </Field>
                  <Field label="Work email" required error={errors.email}>
                    <input type="email" value={form.email} placeholder="name@company.com" onChange={(e) => set("email", e.target.value)} />
                  </Field>
                  <Field label="Location">
                    <input value={form.location} placeholder="City or remote" onChange={(e) => set("location", e.target.value)} />
                  </Field>
                  <Field label="Start date" required error={errors.startDate}>
                    <input type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
                  </Field>
                  <Field label="Department">
                    <span className="rv-fixed">
                      <Icon name={team?.icon} size={14} />
                      {team?.name}
                      <small>{PKG3_TEAM[team?.id]}</small>
                    </span>
                  </Field>
                </div>
              </fieldset>
              <fieldset>
                <legend>Role & hours</legend>
                <Field label="Seniority" required>
                  <div className="rv-seg" role="radiogroup" aria-label="Seniority">
                    {SENIORITY.map((s) => (
                      <button type="button" key={s} role="radio" aria-checked={form.seniority === s} className={form.seniority === s ? "on" : ""} onClick={() => set("seniority", s)}>
                        {WORDS[s]}
                      </button>
                    ))}
                  </div>
                </Field>
                <div className="rv-grid3">
                  <Field label="Employment">
                    <Select value={form.employment} onChange={(v) => set("employment", v as any)} options={EMPLOYMENT.map((e) => [e, WORDS[e]])} />
                  </Field>
                  <Field label="Capacity">
                    <Select
                      value={String(form.capacity)}
                      onChange={(v) => set("capacity", Number(v))}
                      options={[1, 0.8, 0.6, 0.5, 0.4, 0.2].map((c) => [String(c), `${Math.round(c * 100)}% of the week`])}
                    />
                  </Field>
                  <Field label="Working week">
                    <Select value={form.pattern} onChange={(v) => set("pattern", v as any)} options={WORK_PATTERNS.filter((p) => p !== "CUSTOM").map((p) => [p, WORDS[p]])} />
                  </Field>
                  <Field label="Hours per day" error={errors.dayHours}>
                    <input type="number" min={1} max={12} step={0.5} value={form.dayHours} onChange={(e) => set("dayHours", Number(e.target.value))} />
                  </Field>
                  <Field label="Day starts">
                    <input type="time" value={form.dayStart} onChange={(e) => set("dayStart", e.target.value)} />
                  </Field>
                  <Field label="Reports to">
                    <span className="rv-fixed">
                      <Monogram name={manager.name} size={20} />
                      {manager.name}
                    </span>
                  </Field>
                </div>
                <div className="rv-computed">
                  <Clock3 size={14} />
                  {weekly} hours a week · {WORDS[form.pattern]} · {form.dayStart} start
                </div>
              </fieldset>
              <fieldset>
                <legend>
                  Skills <small>{form.skills.length} chosen</small>
                </legend>
                <div className="rv-skillpick">
                  {teamSkills.map((s) => {
                    const on = form.skills.find((k) => k.skill_id === s.id);
                    return (
                      <button
                        type="button"
                        key={s.id}
                        className={"rv-skillchip" + (on ? " on" : "")}
                        aria-pressed={!!on}
                        onClick={() =>
                          set(
                            "skills",
                            on ? form.skills.filter((k) => k.skill_id !== s.id) : [...form.skills, { skill_id: s.id, level_code: "WORKING" }],
                          )
                        }
                      >
                        {on ? <Check size={12} /> : <Plus size={12} />}
                        {s.label}
                      </button>
                    );
                  })}
                </div>
                {form.skills.map((k) => (
                  <div className="rv-skillrow" key={k.skill_id}>
                    <span>{SKILLS.find((s) => s.id === k.skill_id)?.label}</span>
                    <div className="rv-seg small" role="radiogroup" aria-label="Level">
                      {SKILL_LEVELS.map((l) => (
                        <button
                          type="button"
                          key={l}
                          role="radio"
                          aria-checked={k.level_code === l}
                          className={k.level_code === l ? "on" : ""}
                          onClick={() => set("skills", form.skills.map((x) => (x.skill_id === k.skill_id ? { ...x, level_code: l } : x)))}
                        >
                          {WORDS[l]}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </fieldset>
              <fieldset>
                <legend>
                  Planned time off <small>optional</small>
                </legend>
                {form.timeOff.map((t, i) => (
                  <div className="rv-toff" key={i}>
                    <input type="date" aria-label="First day" value={t.from} onChange={(e) => set("timeOff", form.timeOff.map((x, j) => (j === i ? { ...x, from: e.target.value } : x)))} />
                    <input type="date" aria-label="Last day" value={t.to} onChange={(e) => set("timeOff", form.timeOff.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)))} />
                    <Select
                      value={t.reason}
                      onChange={(v) => set("timeOff", form.timeOff.map((x, j) => (j === i ? { ...x, reason: v as any } : x)))}
                      options={AVAILABILITY_REASONS.map((r) => [r, WORDS[r]])}
                    />
                    <Select
                      value={String(t.fraction)}
                      onChange={(v) => set("timeOff", form.timeOff.map((x, j) => (j === i ? { ...x, fraction: Number(v) } : x)))}
                      options={[
                        ["0", "Away all day"],
                        ["0.5", "Half days"],
                      ]}
                    />
                    <button type="button" className="rv-icon-btn" aria-label="Remove period" onClick={() => set("timeOff", form.timeOff.filter((_, j) => j !== i))}>
                      <Trash2 size={14} />
                    </button>
                    {errors[`timeOff${i}`] && <span className="rv-error">{errors[`timeOff${i}`]}</span>}
                  </div>
                ))}
                <button
                  type="button"
                  className="rv-btn ghost sm"
                  onClick={() =>
                    set("timeOff", [
                      ...form.timeOff,
                      { from: M.addDays(M.SNAPSHOT, 10), to: M.addDays(M.SNAPSHOT, 14), reason: "PTO", fraction: 0, note: "" },
                    ])
                  }
                >
                  <CalendarDays size={14} />
                  Add a period
                </button>
              </fieldset>
              <fieldset>
                <legend>Focus</legend>
                <Field label="What will they work on?">
                  <textarea rows={2} value={form.focus} placeholder="A line for their profile, e.g. owns navigation placement for new families" onChange={(e) => set("focus", e.target.value)} />
                </Field>
              </fieldset>
              <div className="rv-add-foot">
                <span>
                  <Sparkles size={14} />
                  Adds {weekly}h to {team?.name}'s week from {M.fmt(form.startDate)}
                </span>
                <button type="button" className="rv-btn ghost" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="rv-btn primary" disabled={saving}>
                  <UserPlus size={15} />
                  {saving ? "Saving…" : "Add to team"}
                </button>
              </div>
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <label className={"rv-f" + (error ? " invalid" : "")}>
      <span>
        {label}
        {required && <b aria-hidden="true">*</b>}
      </span>
      {children}
      {error && <em role="alert">{error}</em>}
    </label>
  );
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[][] }) {
  return (
    <span className="rv-select">
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
      <ChevronDown size={14} />
    </span>
  );
}

/*
 * The saved view (bento-4): the person → team onboarding → one node per
 * table written, each lighting in turn, with Replay. Below it, the rows
 * themselves, for whoever connects the backend.
 */
function Saved({ rows, team, onAnother, onView, onDone }: { rows: MemberRows; team: any; onAnother: () => void; onView: () => void; onDone: () => void }) {
  const [step, setStep] = useState(0),
    [run, setRun] = useState(1),
    [showRows, setShowRows] = useState(false);
  useEffect(() => {
    setStep(0);
    const t = [1, 2, 3, 4].map((n) => window.setTimeout(() => setStep(n), n * 380));
    return () => t.forEach(clearTimeout);
  }, [run]);
  const targets = [
    { table: "resources", detail: "1 row · capacity & seniority" },
    { table: "resource_skills", detail: `${rows.resource_skills.length} row${rows.resource_skills.length === 1 ? "" : "s"}` },
    { table: "availability_periods", detail: `${rows.availability_periods.length} row${rows.availability_periods.length === 1 ? "" : "s"}` },
  ];
  const first = rows.resource.display_name.split(" ")[0];
  return (
    <div className="rv-saved">
      <div className="rv-flow">
        <div className={"rv-flow-node is-person" + (step >= 1 ? " lit" : "")}>
          <Monogram name={rows.resource.display_name} size={34} />
          <span>
            <strong>{rows.resource.display_name} joined</strong>
            <small>{rows.resource_profile.work_email}</small>
          </span>
          <Check size={15} className="rv-flow-check" />
        </div>
        <span className={"rv-flow-stem" + (step >= 2 ? " lit" : "")} />
        <div className={"rv-flow-node hub" + (step >= 2 ? " lit" : "")}>
          <Workflow size={17} />
          <span>
            <strong>{team.name} onboarding</strong>
            <small>{step >= 4 ? "Run complete" : "Running…"}</small>
          </span>
        </div>
        <span className={"rv-flow-fork" + (step >= 3 ? " lit" : "")} />
        <div className="rv-flow-targets">
          {targets.map((t, i) => (
            <div key={t.table} className={"rv-flow-node target" + (step >= 3 + (i ? 1 : 0) ? " lit" : "")}>
              <span className="rv-flow-tick">
                <Check size={13} />
              </span>
              <span>
                <strong>{t.table}</strong>
                <small>{t.detail}</small>
              </span>
            </div>
          ))}
        </div>
        <div className="rv-flow-foot">
          <span>
            <i className={step >= 4 ? "ok" : ""} />
            Run {String(run).padStart(3, "0")} {step >= 4 ? "completed" : "running"} · {rows.resource.resource_id}
          </span>
          <button className="rv-link" onClick={() => setRun((r) => r + 1)}>
            <RotateCcw size={13} />
            Replay
          </button>
        </div>
      </div>
      <DialogTitle className="rv-saved-title">{first} is on your team</DialogTitle>
      <DialogDescription className="rv-saved-sub">
        {rows.resource.display_name} now counts toward {team.name}'s week, shows on the team page and has a calendar. Saved in this
        browser until the backend is connected; the same rows are what the API receives.
      </DialogDescription>
      <button className="rv-link rv-rows-toggle" onClick={() => setShowRows((v) => !v)} aria-expanded={showRows}>
        <Database size={13} />
        {showRows ? "Hide" : "Show"} the saved rows
      </button>
      {showRows && <pre className="rv-code">{JSON.stringify(rows, null, 2)}</pre>}
      <div className="rv-saved-actions">
        <button className="rv-btn ghost" onClick={onAnother}>
          <UserPlus size={15} />
          Add another
        </button>
        <button className="rv-btn ghost" onClick={onDone}>
          Done
        </button>
        <button className="rv-btn primary" onClick={onView}>
          View profile
        </button>
      </div>
    </div>
  );
}
