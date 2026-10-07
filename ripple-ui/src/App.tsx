import React, { useState, useEffect, useMemo } from "react";
import AccountMenu from "./roles/AccountMenu";
import { ProfileCard } from "./roles/kit";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Circle,
  CircleCheck,
  Clock3,
  Code2,
  Database,
  Download,
  FileUp,
  Ellipsis,
  FileCheck2,
  Flag,
  GitBranch,
  GitPullRequest,
  Image,
  Inbox,
  Info,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  LockKeyhole,
  LogOut,
  Minus,
  MousePointer2,
  Network,
  OctagonAlert,
  Package,
  PanelLeft,
  PanelsTopLeft,
  Plus,
  Rocket,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  SquarePlus,
  Table2,
  Tags,
  UserPlus,
  UserRound,
  UsersRound,
  Wallet,
  Waves,
  Workflow,
  X,
} from "lucide-react";
const Icons = {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Circle,
  CircleCheck,
  Clock3,
  Code2,
  Database,
  Download,
  FileUp,
  Ellipsis,
  FileCheck2,
  Flag,
  GitBranch,
  GitPullRequest,
  Image,
  Inbox,
  Info,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  LockKeyhole,
  LogOut,
  Minus,
  MousePointer2,
  Network,
  OctagonAlert,
  Package,
  PanelLeft,
  PanelsTopLeft,
  Plus,
  Rocket,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  SquarePlus,
  Table2,
  Tags,
  UserPlus,
  UserRound,
  UsersRound,
  Wallet,
  Waves,
  Workflow,
  X,
};
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import * as M from "./model";
import { act, loadWorkspace, registerAct, savePrefs } from "./api/live";
import { post } from "./api/client";
import Builder, { ProjectPlans } from "./Builder";
import { CostLineForm, CostLineRow, ImportDialog, NewTeamDialog } from "./Intake";
import { TeamPanel, CommitmentPanel, ScenarioPanel } from "./Panels";
import TimelineBoard from "./TimelineBoard";
import DesignLab from "./DesignLab";
import { AttentionTable, ContractDetail } from "./Attention";
import { AnswerNote, NotificationList } from "./Notifications";
import { codeKey } from "./search";
import { CheckinSheet } from "./Checkin";
import { TeamMap } from "./TeamMap";
import { PersonSheet } from "./PersonSheet";
import { BudgetRequest, WorkspaceHub } from "./Workspace";
const labels = {
  done: "Complete",
  on_plan: "On track",
  at_risk: "At risk",
  blocked: "Blocked",
  cancelled: "Cancelled",
};
// h06 (A/B round 2): display order for delivery signals, most severe first.
// A blocker stops a commitment; a risk may (02_… §4.3).
const SIGNAL_ORDER = ["blocked", "at_risk"];
// h24 (A/B round 5): the project views in tab order; the index is also the
// keyboard shortcut (1–6), so the list lives in one place.
// 7 Oct 2026: the Deliverables tab is cut, the Activity tab is replaced by an empty Assistant tab (the slot
// where a chatbot will go), and a Budget revision tab lets the program
// manager ask leadership for a higher or lower budget (Workspace.tsx).
const VIEW_TABS = [
  ["overview", "Overview"],
  ["workload", "Workload"],
  ["timeline", "Timeline"],
  ["dependencies", "Dependencies"],
  ["budget", "Budget revision"],
  ["assistant", "Assistant"],
];
// h02 (A/B round 1): display order for computed team health, most urgent first.
// Used by the Team readiness table on the Overview so a program manager sees the
// teams that need a conversation before the teams that do not.
const HEALTH_ORDER = ["blocked", "at_risk", "on_plan", "done"];
// 7 Oct 2026: the Team readiness table's phase cells. A phase reads as the
// data names it ("L5 · Search & discovery readiness"), and a person's line
// says whether that work is under way, still to start, or finished.
const phaseName = (ph) => (ph ? `${ph.label} · ${ph.name}` : "No phase recorded");
const staffWhen = (s) =>
  s.when === "now"
    ? `Now · until ${M.fmt(s.to)}`
    : s.when === "next"
      ? `Starts ${M.fmt(s.from)}`
      : `Finished ${M.fmt(s.to)}`;
/*
 * A team's phase in the readiness table: the phase its people are working on
 * now (the most common one when they differ), else the next one any of them
 * starts, else the last one they finished. `staff` is one team's list from
 * M.projectStaff.
 */
function teamPhase(staff) {
  if (!staff?.length) return null;
  const now = staff.filter((s) => s.when === "now");
  if (now.length) {
    const count = {};
    for (const s of now) count[s.phase?.id] = (count[s.phase?.id] || 0) + 1;
    const top = now.reduce((a, b) => (count[b.phase?.id] > count[a.phase?.id] ? b : a));
    return { phase: top.phase, line: `${now.length} of ${staff.length} working on it now` };
  }
  const next = staff.filter((s) => s.when === "next").sort((a, b) => a.from.localeCompare(b.from))[0];
  if (next) return { phase: next.phase, line: `Next · starts ${M.fmt(next.from)}` };
  const last = [...staff].sort((a, b) => b.to.localeCompare(a.to))[0];
  return { phase: last.phase, line: `Finished ${M.fmt(last.to)}` };
}
export function Icon({ name, size = 18, ...props }: any) {
  const C = Icons[name] || Icons.Circle;
  return <C size={size} strokeWidth={1.65} {...props} />;
}
export function Person({ name, title, small = false }: any) {
  return (
    <div className="person">
      <Avatar className={small ? "avatar small" : "avatar"}>
        <AvatarFallback>{M.initials(name || "?")}</AvatarFallback>
      </Avatar>
      <span>
        <strong>{name}</strong>
        {title && <small>{title}</small>}
      </span>
    </div>
  );
}
export function Status({ value }: any) {
  return (
    <span className={"status " + value}>
      <i />
      {labels[value] || value.replaceAll("_", " ")}
    </span>
  );
}
/*
 * The Overview's "Delivery pace" chart (cumulative deliverables, plan against
 * forecast, M.effortTrend), as a component.
 */
function DeliveryPaceChart({ p, height }: { p: any; height: number | `${number}%` }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart
        data={M.effortTrend(p)}
        margin={{ top: 12, right: 12, left: -22, bottom: 0 }}
      >
        <defs>
          <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor="#fff"
              stopOpacity={0.1}
            />
            <stop
              offset="100%"
              stopColor="#fff"
              stopOpacity={0}
            />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#292929" vertical={false} />
        <XAxis
          dataKey="date"
          stroke="#777"
          tickLine={false}
          axisLine={false}
          minTickGap={35}
          tick={{ fontSize: 12 }}
          dy={10}
        />
        <YAxis
          stroke="#777"
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12 }}
        />
        <Tooltip
          contentStyle={{
            background: "#202020",
            border: "1px solid #393939",
            borderRadius: 10,
            color: "#eee",
          }}
        />
        <Area
          type="monotone"
          dataKey="planned"
          name="Plan"
          stroke="#eee"
          strokeWidth={2}
          fill="url(#area)"
        />
        <Area
          type="monotone"
          dataKey="forecast"
          name="Forecast"
          stroke="#737373"
          strokeWidth={2}
          fill="transparent"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
export function Head({ title, subtitle, children }: any) {
  return (
    <div className="card-head">
      <div>
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
function Metric({ label, value, detail, icon, extra }: any) {
  return (
    <Card className="metric">
      <div className="metric-label">
        <span>{label}</span>
        <Icon name={icon} />
      </div>
      <strong>{value}</strong>
      <div className="metric-detail">
        <span>{detail}</span>
        {extra}
      </div>
    </Card>
  );
}
/*
 * Role views (29 Sep 2026): the Gateway (roles/Gateway.tsx) renders this
 * workspace for a signed-in program manager and passes who signed in
 * (personaId, a USR-… id) and how to sign out. Both are optional, so the
 * design lab (?lab) and any older entry point still render App on its own.
 */
export default function App({
  personaId,
  onSignOut,
}: { personaId?: string; onSignOut?: () => void } = {}) {
  const [state, setState] = useState<any>(() => {
      const s = M.initial();
      if (personaId) s.personaId = personaId;
      return s;
    }),
    [page, setPage] = useState(() =>
      // Design lab (docs/ui-review/lab): variant sheets for the wireframe
      // build, reachable only through ?lab in the URL. Not a product view.
      // 7 Oct 2026: everyone else lands on the workspace hub of all projects
      // (Workspace.tsx) and opens a project from its tile.
      new URLSearchParams(window.location.search).has("lab") ? "lab" : "workspace",
    ),
    // 7 Oct 2026: budget revision requests sent in this session (not
    // persisted; no email is sent yet, see Workspace.tsx BudgetRequest).
    [budgetRequests, setBudgetRequests] = useState<any[]>([]),
    [view, setView] = useState("overview"),
    [teamId, setTeamId] = useState<any>(null),
    [commitId, setCommitId] = useState<string | null>(null),
    [scenario, setScenario] = useState(false),
    [search, setSearch] = useState(false),
    [mobile, setMobile] = useState(false),
    [reset, setReset] = useState(false),
    // Q10: optional notes leadership types on pending decisions, by request id.
    [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({}),
    // P10: the handoff whose contract change is open in place on the
    // Dependencies tab (null = none).
    [openHandoff, setOpenHandoff] = useState<string | null>(null),
    // P11: the check-in summary sheet, opened from the Overview and from
    // the Deliverables card head.
    [checkin, setCheckin] = useState(false),
    // P9: Table · Map on the Dependencies tab, and the team a map click
    // filtered the table to (null = every team).
    [depView, setDepView] = useState("table"),
    [depTeam, setDepTeam] = useState<string | null>(null),
    // P15/P17: the person whose sheet is open, and the week it reads, so a
    // Workload row opens the week on screen and an org node opens the
    // snapshot week.
    [personSheet, setPersonSheet] = useState<any>(null),
    // 7 Oct 2026: which team statuses the Team readiness table shows; every
    // status is on until the program manager switches one off.
    [readyFilter, setReadyFilter] = useState<string[]>(HEALTH_ORDER);
  /*
   * Role views (29 Sep 2026): people and time off a team manager entered
   * (state.people, state.availability) are laid over the roster before any
   * figure below is computed, so the Workload grid, the person sheet and
   * the capacity cards include them (model.js applyEntered).
   */
  M.applyEntered(state);
  const p =
      state.projects.find((p) => p.id === state.current) || state.projects[0],
    // ERD v2 personas: the person previewing, from the data's users and
    // role assignments; an old saved id ("maya", a team id) is mapped.
    me = M.personaFor(state.personaId),
    cs = p.data.commitments;
  /*
   * Role views: another window (a team manager logging time off, leadership
   * approving a budget) saves the same state; reload it when it does, so
   * the change reaches this workspace without a refresh. The storage event
   * only fires in the other windows. A state loaded that way is not written
   * back (fromStorage), so two open workspaces never re-save each other's
   * copy in a loop.
   */
  const fromStorage = React.useRef(false);
  useEffect(() => {
    // Stage 3: against the backend only the viewer's layout choices are kept in
    // the browser (the facts live in the Ripple service); the offline build
    // keeps its whole state as before.
    if (M.LIVE)
      savePrefs({
        personaId: state.personaId,
        current: state.current,
        timeline: state.timeline,
        draft: state.draft,
        planNote: state.planNote,
      });
    else {
      // Role views: a state reloaded from another window is not written back.
      if (fromStorage.current) {
        fromStorage.current = false;
        return;
      }
      localStorage.setItem("ripple.react.v4", JSON.stringify(state));
    }
  }, [state]);
  /*
   * Stage 3: every change to a server fact goes through act(): the API call,
   * then the acting persona's workspace again (what a person may see depends on
   * their roles, D06), then the confirmation, or the server's own reason when it
   * refused. The layout the viewer arranged (current project, timeline, canvas)
   * survives the reload.
   */
  const keepLayout = (s, next) => ({
    ...next,
    current: next.projects.some((x) => x.id === s.current) ? s.current : next.current,
    timeline: s.timeline,
    draft: s.draft,
    planNote: s.planNote,
    activity: s.activity,
  });
  useEffect(() => {
    registerAct(async (call, message) => {
      try {
        const out = await call();
        await loadWorkspace(M.LIVE_DATA?.actor?.id || state.personaId);
        setState((s) => keepLayout(s, M.initial()));
        if (message) toast.success(typeof message === "function" ? message(out) : message);
        return out;
      } catch (e: any) {
        toast.error(e?.message || "The change was not saved");
        return null;
      }
    });
  }, []);
  const switchPersona = async (id: string) => {
    try {
      await loadWorkspace(id);
      setState((s) => keepLayout(s, M.initial()));
    } catch (e: any) {
      toast.error(e?.message || "That person's workspace could not be loaded");
    }
  };
  useEffect(() => {
    const fn = (e: StorageEvent) => {
      // Connected, the facts live in the Ripple service and the browser keeps
      // no shared copy (src/api/live.ts), so there is nothing to reload.
      if (M.LIVE || e.key !== "ripple.react.v4" || !e.newValue) return;
      fromStorage.current = true;
      setState((s) => ({ ...M.initial(), personaId: s.personaId }));
    };
    window.addEventListener("storage", fn);
    return () => window.removeEventListener("storage", fn);
  }, []);
  useEffect(() => {
    const fn = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  /*
   * h24 (A/B round 5): single-key shortcuts 1–6 switch the project views, the
   * way Linear and Asana users expect (Jakob's law), and the check-in
   * walks all six views. Ignored while typing in a field, while any sheet or
   * dialog is open, with a modifier held, or outside the project pages, so
   * the digits never steal keystrokes from a form. The kbd chips on the tabs
   * make the shortcut discoverable without a help screen (Nielsen #10).
   */
  useEffect(() => {
    const fn = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || page !== "projects") return;
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) ||
          t.isContentEditable)
      )
        return;
      if (document.querySelector("[role=dialog][data-state=open]")) return;
      const i = "123456".indexOf(e.key);
      if (i < 0) return;
      e.preventDefault();
      setView(VIEW_TABS[i][0]);
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [page]);
  function update(fn, message) {
    setState((s) => {
      const next = M.clone(s);
      fn(next);
      if (message)
        next.activity.unshift({
          id: Date.now(),
          text: message,
          person: me.name,
          at: new Date().toISOString(),
          projectId: p.id,
        });
      return next;
    });
    if (message) toast.success(message);
  }
  const choose = (id) => {
    update((s) => (s.current = id), null);
    setPage("projects");
    setView("overview");
    setMobile(false);
  };
  const showTeam = (id) => {
    setTeamId(id);
    setMobile(false);
  };
  const navigate = (v) => {
    setPage(v);
    setMobile(false);
  };
  const active = cs.filter((c) => c.state !== "CANCELLED"),
    complete = active.filter(M.done).length,
    // h06 (A/B round 2): the signal list behind the sidebar's Attention items
    // count (7 Oct 2026: the Overview's Action queue that also read it is cut)
    // is ordered blocked first,
    // then at risk, instead of bundle order. This mirrors the severity ranking
    // RippleLogic.attentionItems already applies (public/ripple.logic.js) and
    // the P2 distinction between a blocker and a risk (02_… §4.3). Measured on
    // Aneesh-branch: the two blocked deliverables sat 5th and 6th of nine in
    // both lists. The sort is stable, so items of equal severity keep their
    // bundle order. Same principle as the round-1 pick on h02 ("ordering by
    // health is a good way to diagnose"). Status is computed live (I-13).
    risks = active
      .filter((c) =>
        ["blocked", "at_risk"].includes(M.status(c, p.data).level),
      )
      .sort(
        (a, b) =>
          SIGNAL_ORDER.indexOf(M.status(a, p.data).level) -
          SIGNAL_ORDER.indexOf(M.status(b, p.data).level),
      )
      // h13 (A/B round 3): for a P2 team manager, the persona's own team's
      // signals come first, keeping the blocked-first order (h06) inside each
      // group, so "my problems" are the first rows of the list instead of somewhere in nine (02_… §4.2: say "I'm causing a
      // problem here" once). M.editable is the ownership test the deliverable
      // sheet uses; for P1 and P3 it is always false, so their order is
      // unchanged. Measured on Aneesh-branch as Amara Diallo (Reliability):
      // her at-risk deliverable was 8th of 9 in the Inbox and absent from the
      // Overview's six. Other teams' signals stay visible (Q5 unchanged).
      .sort(
        (a, b) => (M.editable(b, me) ? 1 : 0) - (M.editable(a, me) ? 1 : 0),
      );
  // P1: how many of this launch's deliverables are blocked and at risk now.
  const signalCounts = risks.reduce((acc, c) => {
    const level = M.status(c, p.data).level;
    acc[level] = (acc[level] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const progress = Math.round(
    active.reduce((s, c) => s + M.pct(c), 0) / Math.max(1, active.length),
  );
  // h01 (A/B round 1): the computed launch forecast shown under the Launch
  // target metric. M.launchForecast runs RippleImpact.schedule over the current
  // project's dependencies, so it moves whenever a team's forecast or a scenario
  // apply changes a date. "Computed" is in the copy on purpose: a reader must be
  // able to tell a derived value from an entered one (P3 trust need, 03_… §1).
  // When the forecast equals the target the line still shows — "on target" is
  // the answer P3 is looking for, not an absence of warnings.
  /*
   * 7 Oct 2026: the Team readiness rows. One row per team (ordered by health,
   * h02), the people from that team who work on this project under it
   * (M.projectStaff), and the status filter applied to the team rows.
   */
  const staff = M.projectStaff(p),
    readinessTeams = [...p.teamIds]
      .map((id) => ({ id, health: M.teamHealth(id, p.data) }))
      .sort((a, b) => HEALTH_ORDER.indexOf(a.health) - HEALTH_ORDER.indexOf(b.health)),
    healthCounts = readinessTeams.reduce((acc, r) => ({ ...acc, [r.health]: (acc[r.health] || 0) + 1 }), {}),
    shownTeams = readinessTeams.filter((r) => readyFilter.includes(r.health));
  const forecast = M.launchForecast(p),
    launchForecastLine = forecast
      ? `Computed forecast ${M.fmt(forecast.date)} · ${
          forecast.days === 0
            ? "on target"
            : forecast.days > 0
              ? `${forecast.days} day${forecast.days === 1 ? "" : "s"} late`
              : `${-forecast.days} day${forecast.days === -1 ? "" : "s"} early`
        }`
      : `${M.days(M.SNAPSHOT, p.target)} days from snapshot`;
  /*
   * h12 (A/B round 3): the Dependencies table grouped by the team that waits,
   * that is the owner of the downstream deliverable, in the sidebar's team
   * order. Each group answers "what does this team wait on, and from whom?"
   * (P2, 02_… §4.4) and, read across groups, P1's "who owes what" (03_… §1).
   * Measured on Aneesh-branch: 41 flat rows over four screens with no grouping.
   * Rows keep their bundle order inside a group; nothing is stored (I-13).
   */
  /*
   * P9: when a map node hands a team back, the table shows the dependencies
   * that team is part of, either end, so the click answers "what does this
   * team wait on and owe?" rather than only what it waits on.
   */
  const visibleDeps = p.data.dependencies.filter((d) => {
    if (!depTeam) return true;
    const a = cs.find((c) => c.id === d.predecessor),
      b = cs.find((c) => c.id === d.successor);
    return a?.owner_team_id === depTeam || b?.owner_team_id === depTeam;
  });
  const depGroups = (() => {
    const byTeam: Record<string, any[]> = {};
    for (const d of visibleDeps) {
      const succ = cs.find((c) => c.id === d.successor);
      const key = succ?.owner_team_id || "other";
      (byTeam[key] = byTeam[key] || []).push(d);
    }
    const ordered: [string, string, any[]][] = M.teams
      .filter((t) => byTeam[t.id])
      .map((t) => [String(t.id), String(t.name), byTeam[t.id]]);
    if (byTeam.other) ordered.push(["other", "Other", byTeam.other]);
    return ordered;
  })();
  // h10 (A/B round 2): computed health per team for the sidebar dot. Only teams
  // that own work in the current project get a dot; a team with nothing to
  // deliver here has no health to show. M.teamHealth rolls up
  // RippleLogic.commitmentStatus over the team's live commitments (I-13).
  const navHealth = Object.fromEntries(
    p.teamIds
      .filter((id) => active.some((c) => c.owner_team_id === id))
      .map((id) => [id, M.teamHealth(id, p.data)]),
  );
  /*
   * P11: the last check-in date in the package's own trail before the
   * snapshot, and how many changes were recorded since. Both drive the
   * links to the check-in summary sheet.
   */
  const lastCheckin =
      M.CHECKINS.filter((d) => d < M.SNAPSHOT).at(-1) || M.CHECKINS[0],
    checkinCount = M.checkinSummary(p.data, lastCheckin).total;
  // P20: unread notifications routed to this persona (bell badge).
  const bellCount = M.notificationFeed(p.data, state, p.id).filter(
    (n) => M.notifiedTo(n, me) && !(state.acks || {})[n.id],
  ).length;
  const exportData = () => {
    const exported = M.clone(p);
    if (!M.can(me, "see_hard_stop"))
      exported.data.constraints = exported.data.constraints.filter(
        (c) => c.visibility === "ALL",
      );
    const blob = new Blob(
        [
          JSON.stringify(
            {
              project: exported,
              allocations: state.allocations,
              decisions:
                !M.can(me, "see_cost")
                  ? []
                  : state.decisions.filter((d) => d.projectId === p.id),
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = p.name.toLowerCase().replaceAll(" ", "-") + ".json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Project exported");
  };
  const nav = (
    <>
      <div className="brand">
        <div className="brand-mark">
          <Icon name="Waves" size={25} />
        </div>
        <span>
          {/*
            h49 (29 Sep 2026): no client name in the product. The repository's
            prohibited-terms list (ripple-data-foundation-v0.3/verification)
            includes it, CLAUDE.md keeps sponsor names out of code, data and
            docs, and a client's name beside "workspace" reads as if this were
            the client's own system. The workspace is synthetic, so it says so.
          */}
          Ripple<small>Synthetic workspace</small>
        </span>
        <Icon name="ChevronsUpDown" size={15} />
      </div>
      <button className="search-button" onClick={() => setSearch(true)}>
        <Icon name="Search" size={17} />
        <span>Search workspace</span>
        <kbd>⌘ K</kbd>
      </button>
      <div className="nav-group">
        {/* 7 Oct 2026: the workspace hub of all projects replaces "Current projects"; a project opens from its tile or from the list below. */}
        <button
          className={page === "workspace" ? "nav-item active" : "nav-item"}
          onClick={() => navigate("workspace")}
        >
          <Icon name="LayoutGrid" />
          All projects<span className="count">{state.projects.length}</span>
        </button>
        <button
          className={page === "builder" ? "nav-item active" : "nav-item"}
          onClick={() => navigate("builder")}
        >
          <Icon name="SquarePlus" />
          Build new project
        </button>
        <button
          className={page === "capacity" ? "nav-item active" : "nav-item"}
          onClick={() => navigate("capacity")}
        >
          <Icon name="UsersRound" />
          People & capacity
        </button>
        <button
          className={page === "inbox" ? "nav-item active" : "nav-item"}
          onClick={() => navigate("inbox")}
        >
          <Icon name="Inbox" />
          {/* 7 Oct 2026: the Inbox page is renamed "Attention items"; the page id stays "inbox". */}
          Attention items
          <span className="count">
            {risks.length +
              state.decisions.filter((d) => d.state === "Pending").length}
          </span>
        </button>
      </div>
      <div className="sidebar-label">
        PROJECTS
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="Build project"
          onClick={() => navigate("builder")}
        >
          <Icon name="Plus" size={14} />
        </Button>
      </div>
      <div className="project-nav">
        {state.projects.map((pr) => (
          <button
            key={pr.id}
            onClick={() => choose(pr.id)}
            className={
              "nav-item " +
              (page === "projects" && p.id === pr.id ? "selected-project" : "")
            }
          >
            <span className="project-dot" />
            {pr.name}
          </button>
        ))}
      </div>
      <div className="sidebar-label">
        TEAMS<span>{M.teams.length}</span>
      </div>
      <div className="team-nav">
        {M.teams.map((t) => (
          <button
            key={t.id}
            className={"nav-item " + (teamId === t.id ? "active" : "")}
            draggable={page === "builder"}
            onDragStart={(e) => e.dataTransfer.setData("team", String(t.id))}
            onClick={() => showTeam(t.id)}
          >
            <Icon name={t.icon} size={17} />
            {/*
              h10 (A/B round 2): a health dot before the team name, so the teams
              that are blocked or at risk can be found from every page without
              opening the Overview and scrolling its readiness table. Same
              Status element and colours as everywhere else, word omitted; the
              word is exposed to assistive technology through the title and
              aria-label. Shows nothing new: the Overview already shows every
              team's health to every persona (Q5 unchanged). P1 opens the app
              to find which team is slipping (02_… §3.4).
            */}
            {navHealth[t.id] && (
              <span
                className={"status " + navHealth[t.id]}
                title={labels[navHealth[t.id]]}
                aria-label={labels[navHealth[t.id]]}
              >
                <i />
              </span>
            )}
            <span>{t.name}</span>
            <small>{t.members.length}</small>
          </button>
        ))}
      </div>
      <div className="sidebar-bottom">
        <div className="demo-note">
          <i />
          Demo workspace · Mar 5, 2027
        </div>
        {!onSignOut && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="profile">
              <Person name={me.name} title={me.title} small />
              <Icon name="ChevronsUpDown" size={15} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="start"
            className="persona-menu"
          >
            <DropdownMenuLabel>Preview as</DropdownMenuLabel>
            {/*
              ERD v2 personas: the list is the data's users with a role active
              at the snapshot (M.people), and each entry shows the roles the
              person holds beyond their title, so "one person, many roles" is
              visible: the product and category manager also owns the launch
              scope, the platform manager is also the cutover lead.
            */}
            {M.personas.map((person) => (
              <DropdownMenuItem
                key={person.id}
                onSelect={() =>
                  M.LIVE ? switchPersona(person.id) : update((s) => (s.personaId = person.id), null)
                }
              >
                <Person
                  name={person.name}
                  title={
                    M.roleLine(person.roles)
                      ? `${person.title} · ${M.roleLine(person.roles)}`
                      : person.title
                  }
                  small
                />
                {person.id === me.id && <Icon name="Check" size={16} />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setReset(true)}>
              <Icon name="RotateCcw" />
              Reset demo changes
            </DropdownMenuItem>
            {onSignOut && (
              <DropdownMenuItem onSelect={onSignOut}>
                <Icon name="LogOut" />
                Sign out
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        )}

      </div>
    </>
  );
  return (
    <div className="app-shell">
      <aside className="sidebar">{nav}</aside>
      <main className="main">
        <header className="topbar">
          <Button
            className="mobile-menu"
            variant="ghost"
            size="icon"
            aria-label="Open navigation"
            onClick={() => setMobile(true)}
          >
            <Icon name="PanelLeft" />
          </Button>
          <span>Workspace</span>
          <Icon name="ChevronRight" size={14} />
          <strong>
            {page === "lab"
              ? "Design lab"
              : page === "workspace"
              ? "All projects"
              : page === "builder"
              ? "New project"
              : page === "capacity"
                ? "People & capacity"
                : page === "inbox"
                  ? "Attention items"
                  : // h49: the project the page shows, not "Launch workspace" on every project.
                    p?.name || "Project"}
          </strong>
          <div className="topbar-right">
            <span className="snapshot-label">
              <span className="long">Synthetic demo data</span>
              <span className="short">Synthetic data</span>
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Search"
              onClick={() => setSearch(true)}
            >
              <Icon name="Search" />
            </Button>
            {/*
              P20: the bell counts the notifications the rule routed to this
              persona that have not been acknowledged or disputed yet.
            */}
            <Button
              variant="ghost"
              size="icon"
              className="bell-button"
              aria-label={`Open inbox${bellCount ? `, ${bellCount} unread notification${bellCount === 1 ? "" : "s"}` : ""}`}
              onClick={() => navigate("inbox")}
            >
              <Icon name="Bell" />
              {bellCount > 0 && <span className="bell-count">{bellCount}</span>}
            </Button>
            {onSignOut && <AccountMenu me={me}>
              <ProfileCard
                name={me.name}
                title={me.title}
                place="Program workspace"
                about="Plan delivery, coordinate teams, and review launch decisions."
                tags={["Program manager"]}
                stats={[
                  { label: "Projects", value: state.projects.length },
                  { label: "Teams", value: M.teams.length },
                  { label: "Decisions", value: state.decisions.filter(d => d.state === "Pending").length },
                ]}
                onSignOut={onSignOut}
              />
              <div className="rv-account-utilities">
                <button className="rv-btn ghost" onClick={() => setReset(true)}><Icon name="RotateCcw" size={15} />Reset demo changes</button>
              </div>
            </AccountMenu>}
          </div>
        </header>
        <div className="content">
          {page === "lab" ? (
            <DesignLab p={p} state={state} me={me} />
          ) : page === "workspace" ? (
            <WorkspaceHub projects={state.projects} onOpen={choose} onBuild={() => navigate("builder")} />
          ) : page === "builder" ? (
            <Builder
              me={me}
              p={p}
              state={state}
              update={update}
              onTeam={showTeam}
              onCreate={(project) => {
                if (M.LIVE) {
                  // Stage 3 (D11): the server creates the project from the
                  // canvas structure and asks each team for its plan; the plans
                  // are then entered and accepted on the project's Overview.
                  act(() => post("/projects", M.projectPayload(project, me)), "Project created").then((out) => {
                    if (!out) return;
                    setState((s) => ({ ...s, current: out.project_id, draft: null, plans: {}, planNote: "" }));
                    setPage("projects");
                    setView("overview");
                  });
                  return;
                }
                update((s) => {
                  // P18: the plans stated on the canvas become the new
                  // project's allocations, then the canvas is cleared.
                  Object.assign(s.allocations, project.allocations || {});
                  delete project.allocations;
                  s.projects.push(project);
                  s.current = project.id;
                  s.plans = {};
                  s.planNote = "";
                  s.draft = null;
                  /*
                   * ERD v2 follow-up (25 Sep 2026): every person the new
                   * project's plans put over their weekly capacity raises a
                   * notification to the program manager and to the team
                   * that named them, with Acknowledge / Dispute in the
                   * Inbox like any other. The plan itself is kept as
                   * entered: the engineering-manager sponsor, 18 Sep, 21:04,
                   * "I wouldn't think it would refuse it. I think it would
                   * flag it and let me choose what to do."
                   */
                  const at = new Date().toISOString();
                  s.notifications = s.notifications || [];
                  M.overCapacity(s, project).forEach((o, i) => {
                    s.notifications.unshift({
                      id: `${Date.now()}-cap-${i}`,
                      projectId: project.id,
                      kind: "capacity",
                      teamIds: [o.teamId],
                      pm: true,
                      leadership: false,
                      by: project.plan?.[o.teamId]?.by || null,
                      at,
                      title: `${o.person.name} planned ${o.over}h over capacity`,
                      detail:
                        `${o.hours}h / week on ${project.name} on top of ${o.load.assigned}h already ` +
                        `${o.load.projects.length === 1 ? "on " + (o.load.projects[0] === "launch-f" ? "the launch" : "another project") : "across " + o.load.projects.length + " projects"}` +
                        ` · ${o.load.capacity}h available`,
                      rule: "the program manager and the owning team because a plan puts a person over their weekly capacity; kept as entered, flagged for a decision",
                    });
                  });
                }, "Project created");
                setPage("projects");
                setView("overview");
              }}
            />
          ) : page === "capacity" ? (
            <>
              <div className="page-heading">
                <div className="heading-copy">
                  <div className="eyebrow">WORKSPACE</div>
                  <h1>People & capacity</h1>
                  <p>
                    A clear view of your teams, their work, and room for what’s
                    next.
                  </p>
                </div>
                <div className="heading-actions">
                  <NewTeamDialog me={me} />
                  {/* h53: the file version of New team, for the program manager. */}
                  <ImportDialog kind="teams" me={me} />
                  <Badge variant="secondary">
                    {M.teams.reduce((s, t) => s + t.members.length, 0)} people &
                    resource units
                  </Badge>
                </div>
              </div>
              <div className="team-card-grid">
                {M.teams.map((t) => {
                  const cap = M.capacity(t.id, state);
                  return (
                    <Card key={t.id} className="team-summary">
                      <Head title={t.name} subtitle={t.purpose}>
                        {/*
                          h22 (A/B round 5): the team's computed health in the
                          card head, so the People & capacity page shows which
                          teams are slipping as well as how loaded they are. P1
                          chases teams from here (02_… §3.5); before, the page
                          carried load only. navHealth is the same live roll-up
                          the sidebar dot uses (h10); teams with no work in the
                          current project show no status.
                        */}
                        <span className="team-summary-health">
                          {navHealth[t.id] && <Status value={navHealth[t.id]} />}
                          <Icon name={t.icon} />
                        </span>
                      </Head>
                      <Person name={t.manager} title={t.title} />
                      <div className="capacity-summary">
                        <span>Weekly allocation</span>
                        <strong>{cap.load}%</strong>
                      </div>
                      <Progress
                        value={Math.min(100, cap.load)}
                        className={cap.load > 100 ? "warn-progress" : ""}
                      />
                      <div className="metric-detail">
                        <span>
                          {Math.round(cap.assigned)}h of {cap.available}h
                        </span>
                        <span>{t.members.length} members</span>
                      </div>
                      <Button variant="outline" onClick={() => showTeam(t.id)}>
                        View team
                        <Icon name="ArrowUpRight" />
                      </Button>
                    </Card>
                  );
                })}
              </div>
            </>
          ) : page === "inbox" ? (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">WORKSPACE</div>
                  <h1>Attention items</h1>
                  <p>Decisions and updates that need a closer look.</p>
                </div>
                <Badge variant="secondary">
                  {risks.length} delivery signals
                </Badge>
              </div>
              <Card className="inbox-card">
                <Head
                  title="Decision requests"
                  subtitle="Scenario approvals stay within this demo."
                />
                {state.decisions.length ? (
                  state.decisions.map((d) => (
                    <div className="inbox-row" key={d.id}>
                      <div className="action-icon">
                        <Icon name="GitPullRequest" />
                      </div>
                      <div className="grow">
                        <strong>{d.name}</strong>
                        {/*
                          P19: a resource plan sent by the program manager
                          reads as what leadership is approving — the rolled-up
                          labour, the teams that are in, and the note the
                          program manager wrote. A scenario support request
                          keeps the cost wording and P2's if-approved total.
                        */}
                        {/*
                          c6-03 (slice 6, 19 Sep 2026): the cost fragment is
                          for the program manager and leadership; a team
                          manager reads who asked and, for a support request,
                          the hours behind it (engineer sponsor, 18 Sep,
                          30:04-30:30).
                        */}
                        <p>
                          {d.kind === "plan"
                            ? `${d.person}${
                                M.can(me, "see_cost")
                                  ? ` · ${M.money(d.cost)} ${M.LIVE ? "forecast total" : "indicative labour"}`
                                  : ""
                              }${d.teams?.length ? ` · ${d.teams.join(" · ")}` : ""}`
                            : !M.can(me, "see_cost")
                              ? `${d.person}${
                                  d.hours
                                    ? ` · ${d.hours}h / week over ${d.weeks} week${d.weeks === 1 ? "" : "s"}`
                                    : ""
                                }`
                              : (() => {
                                  /*
                                    h47 (intuitiveness pass, 29 Sep 2026): leadership
                                    decides here, away from the budget card, so the
                                    if-approved total is read against the approved
                                    budget (decision A; the server's cost block,
                                    p.data.cost.approved_budget), not on its own.
                                    Over the budget reads in the text amber.
                                  */
                                  const total = M.budget(p, state) + d.cost,
                                    approved = M.LIVE ? p.data.cost?.approved_budget : null;
                                  return (
                                    <>
                                      {d.person} · {M.money(d.cost)} estimated additional cost
                                      {d.state === "Pending" && d.projectId === p.id && (
                                        <>
                                          {" "}· if approved {M.money(total)}
                                          {approved != null &&
                                            (total > approved ? (
                                              <span className="amber">
                                                , {M.money(total - approved)} over the {M.money(approved)} budget
                                              </span>
                                            ) : (
                                              `, within the ${M.money(approved)} budget`
                                            ))}
                                        </>
                                      )}
                                    </>
                                  );
                                })()}
                        </p>
                        {d.kind === "plan" && d.note && (
                          <p className="decision-note">“{d.note}”</p>
                        )}
                        {/*
                          Q10 (Aneesh, 28 Sep 2026): leadership may add a note
                          to Decline or Approve; the server keeps it with the
                          decision and sends it to whoever asked. One click
                          still decides without one. The note stays visible on
                          the decided row.
                        */}
                        {M.LIVE && M.can(me, "approve_budget") && d.state === "Pending" && (
                          <AnswerNote
                            value={decisionNotes[d.id]}
                            onChange={(v) => setDecisionNotes({ ...decisionNotes, [d.id]: v })}
                            label="Add a note"
                            placeholder={`Optional; sent to ${d.person || "the requester"} with your decision`}
                          />
                        )}
                        {d.decisionNote && (
                          <p className="decision-note">
                            {d.state}: “{d.decisionNote}”
                          </p>
                        )}
                      </div>
                      <Badge variant="secondary">{d.state}</Badge>
                      {M.can(me, "approve_budget") && d.state === "Pending" && (
                        <>
                          <Button
                            variant="outline"
                            onClick={() =>
                              M.LIVE
                                ? act(
                                    () =>
                                      post(`/decisions/${d.id}`, {
                                        outcome: "REJECTED",
                                        note: (decisionNotes[d.id] || "").trim() || null,
                                      }),
                                    "Decision declined",
                                  )
                                : update(
                                (s) => {
                                  const x = s.decisions.find((y) => y.id === d.id);
                                  x.state = "Declined";
                                  // ERD v2, step 4: who decided, and when,
                                  // on the record itself.
                                  x.decided_by = me.id;
                                  x.decided_at = new Date().toISOString();
                                },
                                "Decision declined",
                              )
                            }
                          >
                            Decline
                          </Button>
                          <Button
                            onClick={() =>
                              M.LIVE
                                ? act(
                                    () =>
                                      post(`/decisions/${d.id}`, {
                                        outcome: "APPROVED",
                                        note: (decisionNotes[d.id] || "").trim() || null,
                                      }),
                                    "Decision approved",
                                  )
                                : update(
                                (s) => {
                                  const x = s.decisions.find((y) => y.id === d.id);
                                  x.state = "Approved";
                                  x.decided_by = me.id;
                                  x.decided_at = new Date().toISOString();
                                },
                                "Decision approved",
                              )
                            }
                          >
                            Approve
                          </Button>
                        </>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="empty-inline">
                    No pending decisions. Run a what-if scenario to prepare one.
                  </div>
                )}
              </Card>
              <Card className="inbox-card">
                <Head
                  title="Notifications"
                  subtitle="Routed by rule: affected managers always; the program manager when a gate, a contract or a gate-feeding forecast moves, or a dispute or escalation is raised; leadership for decisions."
                />
                {/*
                  P20 (wireframe build, 17 Sep 2026): the impact notification
                  feed with its routing rule (Notifications.tsx). key={me.id}
                  resets the "Recipient is me" chip when the persona changes.
                */}
                <NotificationList
                  key={me.id}
                  p={p}
                  state={state}
                  me={me}
                  update={update}
                  openCommit={setCommitId}
                />
              </Card>
              <Card>
                <Head
                  title="Needs attention"
                  subtitle={`${p.name} · blockers, escalations, disputes, contracts, gates, risks and acknowledgements`}
                />
                {/*
                  P10 (wireframe build, 17 Sep 2026; review R-09): the list of
                  at-risk deliverables becomes the typed attention table from
                  Attention.tsx, so the changed-but-unagreed contract, the
                  dispute, the overdue gate and the qualified approval that
                  RippleLogic.attentionItems already computed are finally
                  shown, with a type filter (design-lab pick F01 C). The
                  sidebar count still uses the deliverable-level `risks` list
                  above.
                */}
                <AttentionTable
                  p={p}
                  me={me}
                  update={update}
                  openCommit={setCommitId}
                />
              </Card>
            </>
          ) : (
            <>
              <div className="page-heading">
                <div className="heading-copy">
                  <div className="eyebrow">
                    <span className="project-symbol">
                      <Icon name="Layers" size={13} />
                    </span>
                    {/* h49: the workspace, then this project's own kind (the server's project.kind). */}
                    SYNTHETIC WORKSPACE /{" "}
                    {p.kind === "IMPROVEMENT"
                      ? "IMPROVEMENT PROJECT"
                      : p.kind === "PRODUCT_LAUNCH" || p.isBaseline
                        ? "CROSS-FUNCTIONAL LAUNCH"
                        : "PROJECT"}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="title-button">
                        <h1>{p.name}</h1>
                        <Icon name="ChevronDown" size={20} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      {state.projects.map((pr) => (
                        <DropdownMenuItem
                          key={pr.id}
                          onSelect={() => choose(pr.id)}
                        >
                          {pr.name}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <p>{p.description}</p>
                </div>
                <div className="heading-actions">
                  <Button variant="outline" onClick={exportData}>
                    <Icon name="Download" />
                    Export
                  </Button>
                  <Button onClick={() => setScenario(true)}>
                    <Icon name="GitBranch" />
                    What-if scenario
                  </Button>
                </div>
              </div>
              <div className="view-bar">
                <Tabs value={view} onValueChange={setView}>
                  <TabsList variant="line">
                    {VIEW_TABS.map(([id, label], i) => (
                      <TabsTrigger key={id} value={id}>
                        {label}
                        <kbd aria-hidden="true">{i + 1}</kbd>
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
                <div className="collaborators">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label="Add project"
                    onClick={() => setPage("builder")}
                  >
                    <Icon name="Plus" />
                  </Button>
                  {p.teamIds.slice(0, 3).map((id) => (
                    <Avatar
                      key={id}
                      className="avatar small"
                      title={M.team(id)?.manager}
                    >
                      <AvatarFallback>
                        {M.initials(M.team(id)?.manager || "?")}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                  <span className="avatar-more">
                    +{Math.max(0, p.teamIds.length - 3)}
                  </span>
                </div>
              </div>
              <div className="metrics">
                <Metric
                  label="Project scope"
                  value={p.subtitle.split(" · ")[0]}
                  detail={`${p.teamIds.length} teams · ${active.length} deliverables`}
                  icon="Layers"
                />
                {/*
                  h01 (A/B round 1): the detail line under the launch target now
                  carries the computed launch forecast instead of "N days from
                  snapshot". It is the one line on the landing view that answers
                  P3's "on track or not?" and P1's "does the plan still land?".
                  The value comes from M.launchForecast (RippleImpact.schedule over
                  the bundle's dependencies); it compares to the communicated
                  target only and never reads the privileged hard stop (I-09).
                  Falls back to the previous text if the schedule cannot run.
                */}
                <Metric
                  label="Launch target"
                  value={M.fmt(p.target) + ", " + p.target.slice(0, 4)}
                  detail={launchForecastLine}
                  icon="CalendarDays"
                  extra={<Badge variant="secondary">Target</Badge>}
                />
                {/*
                  P1 (wireframe build, 17 Sep 2026): the deck proposed a second
                  leadership strip under these cards. The 17 Sep evaluation
                  folded it in instead: the counts leadership came for go in
                  the detail line of the card that already carries progress,
                  the labour figure keeps its own card with the pending
                  decision (P2), and "what changed" is a link on the readiness
                  card (P11). No strip, and no hard stop on the landing view
                  (Aneesh, 16 Sep). Counts are computed live from
                  RippleLogic.commitmentStatus (I-13).
                */}
                <Metric
                  label="Delivery progress"
                  value={`${progress}%`}
                  detail={
                    signalCounts.blocked || signalCounts.at_risk
                      ? `${complete} of ${active.length} complete · ${[
                          signalCounts.blocked && `${signalCounts.blocked} blocked`,
                          signalCounts.at_risk && `${signalCounts.at_risk} at risk`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}`
                      : `${complete} of ${active.length} complete · none flagged`
                  }
                  icon="ChartNoAxesCombined"
                  extra={
                    <span className="mini-progress">
                      <Progress value={progress} />
                    </span>
                  }
                />
                <Metric
                  label="Project owner"
                  value={p.owner}
                  detail="Cross-functional delivery"
                  icon="UserRound"
                  extra={
                    <Avatar className="avatar small">
                      <AvatarFallback>{M.initials(p.owner)}</AvatarFallback>
                    </Avatar>
                  }
                />
              </div>
              {view === "overview" && (
                <div className="dashboard-grid">
                  <Card className="readiness">
                    {/*
                      7 Oct 2026: each team is one row with the people from
                      that team who work on this project listed under it
                      (M.projectStaff), so a team with several people shows
                      once. A Phase column says what part of the project each
                      person, and the team as a whole, is on now. The status
                      toggles in the head hide or show teams by computed
                      health; every status is on by default.
                    */}
                    <Head
                      title="Team readiness"
                      subtitle={`${p.teamIds.length} teams · delivery health and who is working on what`}
                    >
                      <ToggleGroup
                        type="multiple"
                        variant="outline"
                        size="sm"
                        value={readyFilter}
                        onValueChange={setReadyFilter}
                        aria-label="Show teams by status"
                      >
                        {HEALTH_ORDER.map((h) => (
                          <ToggleGroupItem key={h} value={h} className="gap-1.5 px-2.5 text-[11.5px]">
                            <Status value={h} />
                            <span className="muted">{healthCounts[h] || 0}</span>
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    </Head>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Team / people</TableHead>
                          <TableHead className="readiness-progress">
                            Progress
                          </TableHead>
                          {/*
                            h20 (A/B round 4): "Work" was the one column label in
                            this table a reader had to infer (it is the count of
                            the team's deliverables in this launch). Refactoring UI:
                            label only where the value is ambiguous, and then
                            with the word the rest of the product uses.
                          */}
                          <TableHead>Deliverables</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Phase</TableHead>
                          <TableHead />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {/*
                          h02 (A/B round 1): rows are ordered by computed team
                          health (blocked, then at risk, then on track, then
                          complete) instead of by the team definition order in
                          model.js. Health comes from M.teamHealth, which rolls up
                          RippleLogic.commitmentStatus over the team's live
                          commitments, so the order follows the data and is never
                          stored (invariant I-13). P1 opens this table to find
                          which team is slipping (02_… §3.4). The sort is stable,
                          so teams with equal health keep their order.
                        */}
                        {shownTeams.flatMap(({ id, health }) => {
                          const t = M.team(id),
                            items = active.filter((c) => c.owner_team_id === id),
                            pc = Math.round(
                              items.reduce((s, c) => s + M.pct(c), 0) /
                                Math.max(1, items.length),
                            ),
                            people = staff[id] || [],
                            tp = teamPhase(people);
                          return [
                            <TableRow
                              key={id}
                              onClick={() => showTeam(id)}
                              className="clickable readiness-team"
                            >
                              <TableCell>
                                <button
                                  className="team-cell"
                                  onClick={() => showTeam(id)}
                                >
                                  <Person
                                    name={t.name}
                                    title={`${t.manager} · ${people.length} ${people.length === 1 ? "person" : "people"} on this project`}
                                  />
                                </button>
                              </TableCell>
                              <TableCell>
                                <div className="progress-label">
                                  <strong>{pc}%</strong>
                                  <small>
                                    {items.filter(M.done).length} complete
                                  </small>
                                </div>
                                <Progress
                                  value={pc}
                                  className={
                                    health === "blocked"
                                      ? "danger-progress"
                                      : health === "at_risk"
                                        ? "warn-progress"
                                        : ""
                                  }
                                />
                              </TableCell>
                              <TableCell className="muted">
                                {items.length}
                              </TableCell>
                              <TableCell>
                                <Status value={health} />
                              </TableCell>
                              <TableCell>
                                {tp ? (
                                  <span className="phase-cell">
                                    <strong>{phaseName(tp.phase)}</strong>
                                    <small>{tp.line}</small>
                                  </span>
                                ) : (
                                  <span className="muted">No one staffed</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <Icon name="ChevronRight" size={15} />
                              </TableCell>
                            </TableRow>,
                            /*
                              The team's people on this project, each with the
                              deliverable they work on now (or next, or last),
                              its computed status and its phase. A row opens
                              the person sheet, as a Workload row does.
                            */
                            ...people.map((s) => (
                              <TableRow
                                key={id + ":" + s.person.id}
                                onClick={() => setPersonSheet({ person: s.person })}
                                className="clickable readiness-person"
                              >
                                <TableCell>
                                  <Person name={s.person.name} title={s.person.title} small />
                                </TableCell>
                                <TableCell colSpan={2}>
                                  <span className="phase-cell">
                                    <small>{s.when === "done" ? "Last worked on" : s.when === "next" ? "Up next" : "Working on"}</small>
                                    <strong>
                                      {s.commitment.label} · {s.commitment.name}
                                    </strong>
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <Status value={M.status(s.commitment, p.data).level} />
                                </TableCell>
                                <TableCell>
                                  <span className="phase-cell">
                                    <strong>{phaseName(s.phase)}</strong>
                                    <small>{staffWhen(s)}</small>
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <Icon name="ChevronRight" size={15} />
                                </TableCell>
                              </TableRow>
                            )),
                          ];
                        })}
                        {!shownTeams.length && (
                          <TableRow>
                            <TableCell colSpan={6}>
                              <div className="empty-inline">
                                No teams with the selected statuses.
                                <button className="text-action" onClick={() => setReadyFilter(HEALTH_ORDER)}>
                                  Show all teams
                                </button>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                    <div className="card-foot">
                      <span>
                        <i className="live-dot" />
                        Computed from team updates
                      </span>
                      {/*
                        P11 (wireframe build, 17 Sep 2026): the link to the
                        check-in summary. The 17 Sep evaluation kept the
                        leadership strip off the Overview but said this one
                        element deserved a place: P3's second question is
                        "what changed since I last looked?" (02_… §5.4) and
                        nothing answered it. The count is the recorded
                        changes since the last check-in in the package
                        history, computed live (I-13).
                      */}
                      <button onClick={() => setCheckin(true)}>
                        What changed since {M.fmt(lastCheckin)} ({checkinCount})
                        <Icon name="ArrowRight" size={14} />
                      </button>
                    </div>
                  </Card>
                  <Card className="delivery-chart">
                    <Head
                      title="Delivery pace"
                      subtitle="Cumulative deliverables · planned and forecast"
                    >
                      <div className="chart-legend">
                        <span>
                          <i />
                          Plan
                        </span>
                        <span>
                          <i />
                          Forecast
                        </span>
                      </div>
                    </Head>
                    <DeliveryPaceChart p={p} height={260} />
                    <div className="card-foot">
                      <span>Schedule forecast, not actual throughput</span>
                      <span>{active.length} deliverables</span>
                    </div>
                  </Card>
                  <Card className="budget-card">
                    {/*
                      c6-01 (slice 6, 19 Sep 2026): the labour figure and the
                      cost of pending decisions are for the program manager
                      and leadership. On the 18 Sep sync the engineer sponsor
                      said budgeting means nothing to the teams (30:04-30:30)
                      and that budget belongs with the program or portfolio
                      manager and leadership (28:44-29:45); the formula
                      itself, rate times hours, was confirmed by the
                      cybersecurity sponsor (17:11) and the engineering-manager
                      sponsor (17:15), so P1 and P3 keep it unchanged. A team
                      manager sees the same card slot as their own team's
                      hours this week (M.capacity, the figures the team sheet
                      already shows), with no money anywhere on the Overview.
                      Computed at render, nothing stored (I-13).
                    */}
                    {me.view === "P2" ? (
                      (() => {
                        const mine = me.teams.find((id) => p.teamIds.includes(id)),
                          own = mine
                          ? M.capacity(mine, state)
                          : null;
                        return (
                          <>
                            <Head
                              title="Team hours"
                              subtitle="Your team's planned hours this week"
                            >
                              <Icon name="Clock3" />
                            </Head>
                            {own ? (
                              <>
                                <div className="big-number">
                                  {Math.round(own.assigned)}h of {Math.round(own.available)}h
                                </div>
                                <p>
                                  Planned across current work, from your team's own
                                  allocations.
                                </p>
                                <div className="budget-line">
                                  <span>Free</span>
                                  <strong className={own.free ? "" : "amber"}>
                                    {Math.round(own.free)}h / week
                                  </strong>
                                </div>
                              </>
                            ) : (
                              <p>Hours are stated per team on the team sheet.</p>
                            )}
                          </>
                        );
                      })()
                    ) : (
                      <>
                        {/*
                          h36 (A/B round 6): against the backend the card reads as
                          the sponsors framed project budget on 25 Sep (24:46-25:19):
                          the forecast (planned hours × each person's rate, plus
                          tools, licenses, consultants and overhead) against the
                          approved budget, and the outcome, under, at or over
                          (D03: exact equality is "at"). The server computes every
                          figure (services/cost.py); the card only reads them. The
                          offline build keeps its labour estimate.
                        */}
                        <Head
                          title={M.LIVE ? "Budget" : "Resource plan"}
                          subtitle={M.LIVE ? "Forecast against the approved budget" : "Indicative labor estimate"}
                        >
                          <Icon name="Wallet" />
                        </Head>
                        <div className="big-number">
                          {M.money(M.budget(p, state))}
                        </div>
                        {M.LIVE && p.data.cost ? (
                          (() => {
                            const c = p.data.cost,
                              gap = c.approved_budget != null ? c.approved_budget - c.forecast_total : null,
                              outcome =
                                c.budget_outcome === "UNDER"
                                  ? `Under by ${M.money(gap)}`
                                  : c.budget_outcome === "OVER"
                                    ? `Over by ${M.money(-gap)}`
                                    : c.budget_outcome === "MET"
                                      ? "At budget"
                                      : "No approved budget yet";
                            return (
                              <>
                                <p>
                                  Forecast from planned hours × rates
                                  {c.non_labour ? " and other cost lines" : ""}; not actual spend.
                                </p>
                                <div className="budget-line">
                                  <span>Approved budget</span>
                                  <strong>{c.approved_budget != null ? M.money(c.approved_budget) : "—"}</strong>
                                </div>
                                <div className="budget-line">
                                  <span>Outcome</span>
                                  <strong className={c.budget_outcome === "OVER" ? "amber" : c.budget_outcome === "NO_APPROVED_BUDGET" ? "muted" : ""}>
                                    {outcome}
                                  </strong>
                                </div>
                                <div className="budget-line">
                                  <span>Labour · other costs</span>
                                  <strong>
                                    {M.money(c.labour)} · {M.money(c.non_labour || 0)}
                                  </strong>
                                </div>
                                {c.labour_estimated_part ? (
                                  <p className="budget-note">
                                    Includes {M.money(c.labour_estimated_part)} estimated for hours not yet assigned to a person.
                                  </p>
                                ) : null}
                                {/* h40 (R6): the other cost lines behind the total, and the program manager's entry. */}
                                {(c.non_labour_items || []).map((ci) => (
                                  <CostLineRow key={ci.cost_item_id} ci={ci} me={me} />
                                ))}
                                <CostLineForm p={p} me={me} />
                              </>
                            );
                          })()
                        ) : (
                          <p>Based on planned allocations and demo role rates.</p>
                        )}
                        {/*
                          P2 (wireframe build, 17 Sep 2026): the budget impact of
                          the decisions waiting in the Inbox, inside the card that
                          already carries the labour figure instead of a second
                          panel over the readiness table. Each pending decision
                          carries the cost the What-if sheet estimated (hours ×
                          rate × weeks); "If approved" is the labour figure plus
                          that sum. P3 approves in the Inbox, where the same
                          figure is repeated on the row (sponsors, 11 Sep).
                        */}
                        {(() => {
                          const pending = state.decisions.filter(
                              (d) => d.projectId === p.id && d.state === "Pending",
                            ),
                            extra = pending.reduce((sum, d) => sum + (d.cost || 0), 0);
                          return pending.length ? (
                            <>
                              <div className="budget-line">
                                <span>
                                  Pending decision{pending.length === 1 ? "" : "s"} ({pending.length})
                                </span>
                                <strong className="amber">+{M.money(extra)}</strong>
                              </div>
                              <div className="budget-line">
                                <span>If approved</span>
                                <strong>{M.money(M.budget(p, state) + extra)}</strong>
                              </div>
                            </>
                          ) : null;
                        })()}
                      </>
                    )}
                    <div className="budget-line">
                      <span>Next checkpoint</span>
                      <strong>
                        {M.fmt(
                          p.data.milestones.find((g) => g.state !== "PASSED")
                            ?.planned_date,
                        )}
                      </strong>
                    </div>
                    <div className="budget-line">
                      <span>Participating teams</span>
                      <strong>{p.teamIds.length}</strong>
                    </div>
                    <div className="budget-line">
                      <span>Project dependencies</span>
                      <strong>{p.data.dependencies.length}</strong>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => setView("workload")}
                    >
                      Review allocations
                      <Icon name="ArrowRight" />
                    </Button>
                  </Card>
                </div>
              )}
              {/*
                Stage 3: a project that is still being planned shows its teams'
                resource plans on the Overview (Builder.tsx ProjectPlans): the
                program manager requests and accepts, each team manager names
                people and hours for their own team.
              */}
              {view === "overview" && M.LIVE && !p.isBaseline && <ProjectPlans p={p} me={me} />}
              {view === "workload" && (
                <Workload
                  p={p}
                  state={state}
                  showTeam={showTeam}
                  me={me}
                  openPerson={(person, week) => setPersonSheet({ person, week })}
                />
              )}
              {view === "timeline" && (
                <Timeline
                  p={p}
                  open={setCommitId}
                  state={state}
                  update={update}
                  me={me}
                />
              )}
              {view === "dependencies" && (
                <Card>
                  <Head
                    title="Dependencies"
                    subtitle="Handoffs and contracts between participating teams"
                  >
                    {/*
                      P9 (wireframe build, 17 Sep 2026): Table · Map, the
                      toggle group Aneesh picked in design-lab round 5 (F09 A).
                      The table stays the default working surface; the map is
                      the shape of the launch and a way in (17 Sep evaluation,
                      screen 6), so a node click filters the table to that team.
                    */}
                    <div className="dep-tools">
                      {depTeam && (
                        <Badge variant="secondary" className="filter-chip">
                          {M.team(depTeam)?.name}
                          <button
                            type="button"
                            aria-label="Show all teams"
                            onClick={() => setDepTeam(null)}
                          >
                            <Icon name="X" size={12} />
                          </button>
                        </Badge>
                      )}
                      <Badge variant="secondary">
                        {visibleDeps.length} connections
                      </Badge>
                      <ToggleGroup
                        type="single"
                        variant="outline"
                        size="sm"
                        value={depView}
                        onValueChange={(v) => v && setDepView(v)}
                      >
                        <ToggleGroupItem value="table" aria-label="Table" className="gap-1.5 px-2.5 text-[11.5px]">
                          <Icon name="Table2" size={14} />
                          Table
                        </ToggleGroupItem>
                        <ToggleGroupItem value="map" aria-label="Map" className="gap-1.5 px-2.5 text-[11.5px]">
                          <Icon name="Network" size={14} />
                          Map
                        </ToggleGroupItem>
                      </ToggleGroup>
                    </div>
                  </Head>
                  {depView === "map" ? (
                    <TeamMap
                      p={p}
                      onTeam={(id) => {
                        setDepTeam(id);
                        setDepView("table");
                      }}
                    />
                  ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Upstream deliverable</TableHead>
                        <TableHead />
                        <TableHead>Downstream deliverable</TableHead>
                        <TableHead>Relationship</TableHead>
                        <TableHead>Handoff</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {/*
                        h12: one header row per waiting team ("Search · waits on
                        5"), then that team's dependency rows, unchanged. The
                        header uses the sheet-eyebrow grey; no new colour.
                      */}
                      {depGroups.flatMap(([teamId, teamName, deps]) => [
                        <TableRow key={"group-" + teamId} className="group-row">
                          <TableCell colSpan={5}>
                            {teamName} · waits on {deps.length}
                          </TableCell>
                        </TableRow>,
                        ...deps.map((d) => {
                        const a = cs.find((c) => c.id === d.predecessor),
                          b = cs.find((c) => c.id === d.successor),
                          h = M.latestHandoff(p.data, d.id);
                        return (
                          <React.Fragment key={d.id}>
                          <TableRow>
                            <TableCell>
                              {/*
                                h04 (A/B round 1): each end of a dependency now
                                carries the computed status of that deliverable
                                (RippleLogic.commitmentStatus via M.status), so
                                a reader can see whether the upstream is late
                                without opening it. Measured on Aneesh-branch:
                                41 rows, 0 status cues, one sheet per row to
                                find out. This is P2's "what am I waiting on,
                                from whom, and has it slipped?" (02_… §4.4) and
                                P1's "who owes what" (03_… §1). Level only; the
                                reason text stays in the sheet (review R-03).
                              */}
                              <button
                                className="text-link"
                                onClick={() => setCommitId(a.id)}
                              >
                                {a?.name}
                                <small className="dep-meta">
                                  {M.team(a?.owner_team_id)?.name}
                                  {a && (
                                    <Status value={M.status(a, p.data).level} />
                                  )}
                                </small>
                              </button>
                            </TableCell>
                            <TableCell>
                              <Icon name="ArrowRight" size={16} />
                            </TableCell>
                            <TableCell>
                              <button
                                className="text-link"
                                onClick={() => setCommitId(b.id)}
                              >
                                {b?.name}
                                <small className="dep-meta">
                                  {M.team(b?.owner_team_id)?.name}
                                  {b && (
                                    <Status value={M.status(b, p.data).level} />
                                  )}
                                </small>
                              </button>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {d.schedule_bearing
                                  ? "Schedule"
                                  : "Informational"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {/*
                                P10 (wireframe build): "Review required" opens
                                the contract change in place under the row
                                (who changed it, the receiver, v1 and v2 terms,
                                Notify), the same detail the Inbox row opens.
                              */}
                              {h?.contract_changed_unagreed ? (
                                <button
                                  type="button"
                                  className="amber review-toggle"
                                  aria-expanded={openHandoff === h.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenHandoff(openHandoff === h.id ? null : h.id);
                                  }}
                                >
                                  Review required
                                  <Icon name="ChevronDown" size={13} />
                                </button>
                              ) : (
                                h?.state?.replaceAll("_", " ") || "—"
                              )}
                            </TableCell>
                          </TableRow>
                          {h?.contract_changed_unagreed && openHandoff === h.id && (
                            <TableRow className="detail-row">
                              <TableCell colSpan={5}>
                                <ContractDetail
                                  contract={M.contractChange(p.data, h.id)}
                                  p={p}
                                  me={me}
                                  update={update}
                                  openCommit={setCommitId}
                                />
                              </TableCell>
                            </TableRow>
                          )}
                          </React.Fragment>
                        );
                        }),
                      ])}
                    </TableBody>
                  </Table>
                  )}
                  {depView === "table" && !visibleDeps.length && (
                    <div className="empty-inline">
                      {M.team(depTeam)?.name} has no cross-team dependencies in this launch.
                    </div>
                  )}
                </Card>
              )}
              {view === "budget" && (
                <BudgetRequest
                  key={p.id}
                  p={p}
                  state={state}
                  me={me}
                  sent={budgetRequests}
                  onSent={(r) => setBudgetRequests((list) => [r, ...list])}
                />
              )}
              {/*
                7 Oct 2026: the Assistant tab replaces the Activity tab and is
                intentionally empty for now; a chatbot will be built here.
              */}
              {view === "assistant" && <Card className="assistant-panel" />}
            </>
          )}
          <footer className="workspace-footer">
            <span>
              <Icon name="Waves" size={15} />
              Ripple · capstone proof of concept
            </span>
            <span>
              {M.LIVE
                ? "Connected to the Ripple service · synthetic data"
                : "Frontend preview · Changes saved on this browser"}
            </span>
          </footer>
        </div>
      </main>
      <TeamPanel
        id={teamId}
        openPerson={(person, week) => {
          setTeamId(null);
          setPersonSheet({ person, week });
        }}
        onClose={() => setTeamId(null)}
        state={state}
        me={me}
        p={p}
        update={update}
        openCommit={(id) => {
          setTeamId(null);
          setCommitId(id);
        }}
      />
      <CommitmentPanel
        id={commitId}
        onClose={() => setCommitId(null)}
        p={p}
        me={me}
        update={update}
      />
      <PersonSheet
        person={personSheet?.person}
        week={personSheet?.week}
        onClose={() => setPersonSheet(null)}
        p={p}
        state={state}
        me={me}
        update={update}
        openCommit={(id) => {
          setPersonSheet(null);
          setCommitId(id);
        }}
      />
      <CheckinSheet
        open={checkin}
        onClose={() => setCheckin(false)}
        p={p}
        openCommit={(id) => {
          setCheckin(false);
          setCommitId(id);
        }}
      />
      <ScenarioPanel
        open={scenario}
        onClose={() => setScenario(false)}
        p={p}
        me={me}
        update={update}
      />
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent side="left" className="mobile-sidebar">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
            <SheetDescription>Workspace navigation and teams</SheetDescription>
          </SheetHeader>
          {nav}
        </SheetContent>
      </Sheet>
      <CommandDialog open={search} onOpenChange={setSearch}>
        <CommandInput placeholder="Find a project, team, or deliverable by name or code…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Projects">
            {state.projects.map((pr) => (
              <CommandItem
                key={pr.id}
                onSelect={() => {
                  choose(pr.id);
                  setSearch(false);
                }}
              >
                <Icon name="Layers" />
                {pr.name}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Teams">
            {M.teams.map((t) => (
              <CommandItem
                key={t.id}
                onSelect={() => {
                  showTeam(t.id);
                  setSearch(false);
                }}
              >
                <Icon name={t.icon} />
                {t.name}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Deliverables">
            {cs.map((c) => (
              <CommandItem
                key={c.id}
                // 29 Sep 2026: the code is on the row and a keyword in its
                // normalised form (src/search.js codeKey), so "C-16", "c16"
                // and "C-5" find the deliverable here as in the Deliverables list.
                keywords={[codeKey(c.label)]}
                onSelect={() => {
                  setCommitId(c.id);
                  setSearch(false);
                }}
              >
                <Icon name="CircleCheck" />
                <span className="item-code">{c.label}</span>
                {c.name}
                {/*
                  h21 (A/B round 5): the owning team and the computed status
                  beside each deliverable in the search palette, so a result can
                  be chosen without opening it (Nielsen #6, recognition over
                  recall; the Linear reference file's command-bar rows carry
                  status). Because cmdk matches on the row's text, typing a team
                  name now also finds that team's deliverables, the same rule the
                  Deliverables search already applies. Status is computed live
                  by M.status (RippleLogic, I-13).
                */}
                <span className="cmdk-meta">
                  {M.team(c.owner_team_id)?.name}
                  <Status value={M.status(c, p.data).level} />
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
      <Dialog open={reset} onOpenChange={setReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset this demo?</DialogTitle>
            <DialogDescription>
              {M.LIVE
                ? "The demo data lives in the Ripple service. This clears the layout saved in this browser; to restore the data itself, run python -m app.cli reset in backend/."
                : "This removes projects and changes saved in this browser and restores the original launch data."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReset(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (M.LIVE) {
                  try {
                    localStorage.removeItem("ripple.api.v1");
                  } catch {}
                  setState((s) => ({ ...M.initial(), personaId: s.personaId, timeline: {}, draft: null, planNote: "" }));
                  setReset(false);
                  setPage("projects");
                  toast.success("Layout cleared");
                  return;
                }
                localStorage.removeItem("ripple.react.v4");
                localStorage.removeItem("ripple.frontend.v3");
                // Role views: people and time off added on the team page.
                localStorage.removeItem("ripple.team.v1");
                setState(M.initial());
                setReset(false);
                setPage("projects");
                toast.success("Demo restored");
              }}
            >
              Reset demo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Toaster theme="dark" position="bottom-right" richColors closeButton />
    </div>
  );
}
function Workload({ p, state, showTeam, me, openPerson }: any) {
  /*
   * h26 (A/B round 4): the team filter opens on the P2 persona's own team, the
   * same default the Deliverables tab adopted in round 1 (h03). A team manager
   * comes here to check "is my capacity statement still true?" (02_… §4.4);
   * before, the table opened on all 43 people and units across 14 teams and
   * the persona had to pick her team from the dropdown. "All teams" is one
   * pick away in the same dropdown. P1 and P3 keep the full list. Re-derived
   * when the persona changes; not persisted.
   */
  const ownTeam = () =>
    (me?.view === "P2" && me.teams.find((id) => p.teamIds.includes(id))) || "all";
  const [week, setWeek] = useState("2027-03-01"),
    [selected, setSelected] = useState(ownTeam);
  useEffect(() => setSelected(ownTeam()), [me?.id]);
  const dates = Array.from({ length: 7 }, (_, i) => M.addDays(week, i)),
    list = M.teams
      .filter(
        (t) =>
          p.teamIds.includes(t.id) && (selected === "all" || t.id === selected),
      )
      .flatMap((t) => t.members.map((r) => ({ ...r, functionalTeam: t })));
  // The working-week rule now lives in model.js, so the Workload grid and
  // the person sheet (P15/P17) cannot drift apart.
  const workday = (r, d) => M.isWorkday(r.functionalTeam.id, d);
  /*
   * ERD v2, step 2 (25 Sep 2026): a day's hours come from the allocation
   * rows (M.allocationRows through M.resourceDay with the app state), so a
   * person named on the plan of a project built in Ripple shows as booked
   * here from that project's start, not only on their person sheet. The
   * baseline launch's rows reproduce the old assignment figures exactly.
   */
  const value = (r, d) => (workday(r, d) ? M.resourceDay(r, d, state).hours : 0);
  const total = list.reduce(
    (s, r) => s + dates.reduce((sum, d) => sum + value(r, d), 0),
    0,
  );
  return (
    <Card className="worklogs">
      <Head
        title="Workload"
        subtitle={`${total.toLocaleString(undefined, { maximumFractionDigits: 1 })}h planned · Workspace allocations for these teams`}
      >
        <div className="table-tools">
          <Select value={selected} onValueChange={setSelected}>
            <SelectTrigger aria-label="Filter workload by team">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All teams</SelectItem>
              {p.teamIds.map((id) => (
                <SelectItem key={id} value={id}>
                  {M.team(id).name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="week-picker">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous week"
              onClick={() => setWeek(M.addDays(week, -7))}
            >
              <Icon name="ChevronLeft" />
            </Button>
            <span>
              {M.fmt(week)} – {M.fmt(dates[6])}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next week"
              onClick={() => setWeek(M.addDays(week, 7))}
            >
              <Icon name="ChevronRight" />
            </Button>
          </div>
        </div>
      </Head>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>People</TableHead>
            {dates.map((d) => (
              <TableHead key={d}>
                {new Date(d + "T12:00:00").toLocaleDateString("en-US", {
                  weekday: "short",
                })}
                , {M.fmt(d)}
              </TableHead>
            ))}
            <TableHead className="right">Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[...list]
            .sort((a, b) =>
              dates.reduce((s, d) => s + value(b, d) - value(a, d), 0),
            )
            .map((r) => {
              const sum = dates.reduce((s, d) => s + value(r, d), 0),
                cap = dates.reduce(
                  (s, d) =>
                    s + (workday(r, d) ? M.resourceDay(r, d).capacity : 0),
                  0,
                );
              return (
                <TableRow key={r.id}>
                  <TableCell>
                    {/*
                      P15 (wireframe build, 18 Sep 2026): the row opens the
                      person, not their team. "Can I move this person?" is the
                      question the grid raises and the team sheet could not
                      answer; the team is still one click away from the sheet.
                    */}
                    <button
                      className="team-cell"
                      onClick={() => openPerson(r, week)}
                      aria-label={`Open ${r.name}'s week`}
                    >
                      <Person name={r.name} title={r.title} />
                      {/*
                        P14: the availability record that touches this week,
                        once. c6-09 (slice 6, 19 Sep 2026): when no record
                        touches the week, the same line reads the person's
                        state in the sponsors' three words (M.personState,
                        shared with the person sheet): Assigned with the
                        hours of capacity, or Unassigned with the free hours.
                        The engineering-manager sponsor, 18 Sep, 34:39-35:09;
                        the engineer sponsor, 37:09: the grid exists so a
                        manager knows who is available.
                      */}
                      {(() => {
                        const a = r.availability?.find(
                          (x) => x.from <= dates[6] && x.to >= dates[0],
                        );
                        if (a)
                          return (
                            <small className={"person-avail" + (a.fraction === 0 ? " amber" : "")}>
                              {M.availabilityWord(a)} · {M.fmt(a.from)}–{M.fmt(a.to)}
                            </small>
                          );
                        const st = M.personState({
                          assigned: Math.round(sum),
                          capacity: Math.round(cap),
                          away: null,
                          // ERD v2: the projects behind the hours, so the
                          // word reads "40h across 2 projects" when a plan
                          // built in Ripple names this person as well.
                          projects: M.personProjects(state, r, dates).length,
                        });
                        // ERD v2 follow-up: over 100 % reads amber, the
                        // colour the app already uses for "at risk", so the
                        // flag is seen and not only computed (18 Sep, 21:04).
                        return (
                          <small className={"person-avail" + (sum > cap ? " amber" : "")}>
                            {st.word} · {st.detail}
                          </small>
                        );
                      })()}
                    </button>
                  </TableCell>
                  {dates.map((d) => {
                    const h = value(r, d),
                      /*
                       * P14 (wireframe build, 17 Sep 2026): a day covered by an
                       * availability record says "Away" (fraction 0) or its
                       * percentage instead of a silent "0h · Available"; the
                       * record itself (kind and dates) is shown once under the
                       * person's name in the People column (Aneesh's pick from
                       * three in-place alternatives: least repetition, and the
                       * dates are the fact a manager needs). Six kinds exist in
                       * the bundle (PTO, leave, training, onboarding, part-time,
                       * other), via M.availabilityOn. Also closes review R-06:
                       * "Off" no longer relies on opacity alone. P2 reads the
                       * grid to check "is my capacity statement still true?"
                       * (02_… §4.4).
                       */
                      av = workday(r, d) ? M.availabilityOn(r, d) : null,
                      away = av && av.fraction === 0;
                    return (
                      <TableCell
                        key={d}
                        className={"day-cell" + (!workday(r, d) ? " off" : "") + (away ? " away" : "")}
                      >
                        <strong>{h ? `${Number(h.toFixed(1))}h` : "–"}</strong>
                        <Progress value={Math.min(100, (h / 8) * 100)} />
                        <small>
                          {!workday(r, d)
                            ? "Off"
                            : av
                              ? away
                                ? "Away"
                                : `${Math.round(av.fraction * 100)}%`
                              : h
                                ? "Assigned"
                                : "Available"}
                        </small>
                      </TableCell>
                    );
                  })}
                  <TableCell className="right">
                    <strong className={sum > cap ? "amber" : undefined}>{Number(sum.toFixed(1))}h</strong>
                    <small className={"block " + (sum > cap ? "amber" : "muted")}>
                      {cap ? Math.round((sum / cap) * 100) : 0}% of {cap}h
                      {sum > cap ? " · over capacity" : ""}
                    </small>
                  </TableCell>
                </TableRow>
              );
            })}
        </TableBody>
      </Table>
      <div className="card-foot">
        <span>
          <i className="legend-line" />
          Planned hours · resource pools included
        </span>
        <span>
          {list.length} people & units · {Number(total.toFixed(1))}h this week
        </span>
      </div>
    </Card>
  );
}
// P8: the signers a gate requires, and where each one stands.
function GateSignoffs({ ms, p, state, me, update }: any) {
  const so = M.gateSignoffs(ms, state);
  if (!so.total) return null;
  // A handoff whose contract changed without the receiver re-agreeing, on a
  // deliverable that feeds this gate: a blocker on the gate, not a sign-off.
  const deps = Object.fromEntries(p.data.dependencies.map((d) => [d.id, d])),
    cs = Object.fromEntries(p.data.commitments.map((c) => [c.id, c])),
    blocked = (p.data.handoffs || []).filter((h) => {
      const d = deps[h.dependency_id];
      return (
        h.contract_changed_unagreed &&
        d &&
        (cs[d.successor]?.feeds_milestones || []).includes(ms.id)
      );
    });
  return (
    <div className="gate-signoffs">
      <div className="gate-signoff-head">
        <span>Sign-offs</span>
        <strong>
          {so.signed} of {so.total} signed
          {so.qualified ? ` · ${so.qualified} qualified` : ""}
        </strong>
      </div>
      {so.required.map((r) => (
        <div className="gate-signoff-row" key={r.id}>
          <span>
            <strong>{r.teamName}</strong>
            <small>{r.name}</small>
          </span>
          <span className={"signoff-state " + r.state.toLowerCase()}>
            <Icon
              name={
                r.state === "APPROVED"
                  ? "CircleCheck"
                  : r.state === "QUALIFIED"
                    ? "OctagonAlert"
                    : "Circle"
              }
              size={13}
            />
            {M.stateWord(r.state)}
            {r.at ? <small>{M.fmt(r.at)}</small> : null}
            {/*
              ERD v2 personas: the approver previewing signs their own row.
              The click records an APPROVAL (target the gate, kind
              GATE_OUTCOME, outcome APPROVED, approver = the role assignment)
              in the app state beside the package's approvals; the gate's
              "signed" count is computed from both (M.gateSignoffs), never
              stored (I-13). Deploying gates need QA and Security to sign
              (engineering-manager sponsor, 11 Sep, 22:44).
            */}
            {me && update && r.state === "PENDING" && r.user_id === me.id && M.can(me, "sign_gate", ms.id) && (
              <Button
                size="sm"
                variant="outline"
                className="signoff-button"
                onClick={() =>
                  M.LIVE
                    ? act(
                        () =>
                          post(`/milestones/${ms.id}/signoffs`, {
                            outcome: "APPROVED",
                            rationale: `Signed in Ripple by ${me.name}`,
                          }),
                        `${ms.name} signed by ${me.name}`,
                      )
                    : update((s) => {
                    s.approvals = s.approvals || [];
                    s.approvals.push({
                      id: `APR-APP-${Date.now()}`,
                      target_type: "MILESTONE",
                      target_id: ms.id,
                      kind: "GATE_OUTCOME",
                      outcome: "APPROVED",
                      approver: r.id,
                      by: me.id,
                      as_of: new Date().toISOString(),
                      rationale: `Signed in Ripple by ${me.name}`,
                    });
                  }, `${ms.name} signed by ${me.name}`)
                }
              >
                Sign
              </Button>
            )}
          </span>
        </div>
      ))}
      {blocked.length > 0 && (
        <div className="gate-blocked-by">
          <Icon name="GitPullRequest" size={12} />
          Blocked by: contract v{blocked[0].version_no} not re-agreed
        </div>
      )}
    </div>
  );
}
function Timeline({ p, open, state, update, me }: any) {
  return (
    <Card className="timeline-card">
      <Head
        title="Launch timeline"
        subtitle="Planned windows and current forecast dates"
      >
        <Badge variant="secondary">{p.data.phases.length} phases</Badge>
      </Head>
      <TimelineBoard p={p} state={state} update={update} open={open} />
      <Head
        title="Shared checkpoints"
        subtitle="Formal criteria for moving into the next stage"
      />
      <div className="milestone-grid">
        {p.data.milestones.map((g) => (
          <div key={g.id}>
            <Icon
              name={g.state === "PASSED" ? "CircleCheck" : "Flag"}
              size={18}
            />
            <small>{M.fmt(g.planned_date)}</small>
            <strong>{g.name}</strong>
            <Status value={M.gateStatus(g, p.data).level} />
            {/*
              P8 (wireframe build, 18 Sep 2026): who must sign this gate and
              who has. The required signers are the GATE_APPROVER role
              assignments PKG-0002 records against the milestone (one per
              accountable team; G4 needs three, G2C two, most gates one), and
              a signer's state is the outcome of their own GATE_OUTCOME
              approval, or pending when they have not recorded one
              (M.gateSignoffs). Construction is the design-lab pick F03 A:
              Linear property rows inside the card, team and person on the
              left, state word and date at the right, so "who has not signed"
              is readable without opening anything. A contract that changed
              without the receiver re-agreeing is shown as a separate
              "Blocked by" line, because a handoff is not an approval (17 Sep
              evaluation, screen 5). Computed on every render (I-13); no
              sponsor approval is implied by any synthetic row.
            */}
            <GateSignoffs ms={g} p={p} state={state} me={me} update={update} />
            <details className="gate-criteria">
              <summary>View criteria ({g.criteria?.length || 0})</summary>
              {g.criteria?.map((ac, i) => (
                <p key={ac.id || i}>
                  <Icon
                    name={ac.state === "MET" ? "CircleCheck" : "Circle"}
                    size={12}
                  />
                  {ac.text}
                </p>
              ))}
            </details>
          </div>
        ))}
      </div>
    </Card>
  );
}
