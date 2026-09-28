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
import { post } from "./api/client";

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
        <Button type="submit" variant="outline">
          <Icon name="UserPlus" size={15} />
          Add person
        </Button>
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
