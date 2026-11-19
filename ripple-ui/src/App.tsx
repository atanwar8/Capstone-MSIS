import React, { useState, useEffect } from "react";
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
  CalendarClock,
  ChevronsDownUp,
  Handshake,
  ChevronsUpDown,
  Circle,
  CircleCheck,
  CircleHelp,
  Clock3,
  Code2,
  Database,
  Download,
  FileUp,
  Ellipsis,
  FileCheck2,
  FolderKanban,
  Flag,
  KeyRound,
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
  PanelLeftClose,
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
  KeyRound,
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
  CalendarClock,
  ChevronsDownUp,
  Handshake,
  ChevronsUpDown,
  Circle,
  CircleCheck,
  CircleHelp,
  Clock3,
  Code2,
  Database,
  Download,
  FileUp,
  Ellipsis,
  FileCheck2,
  FolderKanban,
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
  PanelLeftClose,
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
import { TeamPanel, ScenarioPanel } from "./Panels";
import TimelineBoard from "./TimelineBoard";
import DesignLab from "./DesignLab";
import { AttentionTable, ContractDetail } from "./Attention";
import { NotificationList } from "./Notifications";
import { CheckinSheet } from "./Checkin";
import { TeamMap } from "./TeamMap";
import { PersonSheet } from "./PersonSheet";
import { BudgetRequest, WorkspaceHub } from "./Workspace";
import { HelpDialog } from "./Help";
import { clearRequests } from "./timeoff";
import { clearStaffing } from "./staffing";
import { AssistantPanel } from "./Assistant";
import { ThemeToggle, grey, useTheme } from "./theme";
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
/*
 * A phase name in Team progress is a link to the phase on the Timeline. It
 * stops the click from also opening the row's team or person sheet.
 */
function PhaseLink({ phase, onOpen }: any) {
  if (!phase) return <strong>{phaseName(phase)}</strong>;
  return (
    <button
      className="phase-link"
      title={`Show ${phase.label} on the timeline`}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(phase.id);
      }}
    >
      {phaseName(phase)}
    </button>
  );
}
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
/*
 * 16 Oct 2026 (product owner: "this is the icon I want everywhere"): a team is
 * drawn with its own sidebar icon (model.js team.icon), never its initial, so
 * Search looks the same in the sidebar, Team progress, Workload, Dependencies
 * and the map.
 */
export function TeamIcon({ id, size = 15, className = "" }: any) {
  return (
    <span className={"team-icon " + className} aria-hidden="true">
      <Icon name={M.team(id)?.icon || "UsersRound"} size={size} />
    </span>
  );
}
// `teamId` draws the team's icon in place of the initials (a team row).
export function Person({ name, title, small = false, teamId }: any) {
  return (
    <div className="person">
      {teamId != null ? (
        <TeamIcon id={teamId} size={small ? 13 : 15} className={small ? "avatar small" : "avatar"} />
      ) : (
        <Avatar className={small ? "avatar small" : "avatar"}>
          <AvatarFallback>{M.initials(name || "?")}</AvatarFallback>
        </Avatar>
      )}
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
 * h80 (A/B round 13, 19 Nov 2026): the Overview opens on one sentence.
 *
 * WHY: the program manager's first question each morning is "does the launch
 * still land, and what is in the way?" (P1, 02_… §3.1). The page answered it
 * across three cards and a fourteen-row table, so the reader assembled the
 * story. Reference: the briefing line of the Reeve and Atrium dashboards
 * ("one late VIP shipment and two money decisions need you"), rebuilt in
 * Ripple's own type and colours.
 *
 * HOW: three clauses, each from a value the page already computes: the launch
 * forecast against the target (M.launchForecast, h01), the teams by rolled-up
 * health (M.teamHealth, the Team progress chips) and, for a blocked team, the
 * flagged upstream work it waits for (M.upstreamCause over the project's
 * dependencies), which is the ripple itself. The open signals count is the
 * sidebar's Attention items count. Team names open the team; the count opens
 * Attention items. Nothing is stored (I-13).
 */
function Briefing({
  p,
  forecast,
  teams,
  signals,
  onTeam,
  onSignals,
}: {
  p: any;
  forecast: any;
  teams: { id: string; health: string }[];
  signals: number;
  onTeam: (id: string) => void;
  onSignals: () => void;
}) {
  const blocked = teams.filter((t) => t.health === "blocked").map((t) => t.id),
    atRisk = teams.filter((t) => t.health === "at_risk").length,
    plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`,
    teamLink = (id: string) => (
      <button key={id} className="brief-link" onClick={() => onTeam(id)}>
        {M.team(id)?.name}
      </button>
    );
  // The ripple behind the first blocked team: what it waits for upstream.
  const why = blocked.length ? M.teamReason(blocked[0], p.data) : null,
    cause = why ? M.upstreamCause(why.id, p.data) : null,
    // A late forecast reads "12 days late" here; any other reason as worded.
    lateBy = cause?.text.match(/(\d+) days? after plan/),
    causeText = cause
      ? lateBy
        ? `${lateBy[1]} day${lateBy[1] === "1" ? "" : "s"} late`
        : cause.text.charAt(0).toLowerCase() + cause.text.slice(1)
      : "";
  return (
    <p className="heading-brief" aria-live="polite">
      {forecast &&
        (forecast.days === 0 ? (
          <>
            Go-live is <b>on target</b> for {M.fmt(p.target)}.{" "}
          </>
        ) : forecast.days > 0 ? (
          <>
            Go-live is forecast <b className="late">{M.fmt(forecast.date)}</b>,{" "}
            {plural(forecast.days, "day", "days")} after the {M.fmt(p.target)} target.{" "}
          </>
        ) : (
          <>
            Go-live is forecast <b>{M.fmt(forecast.date)}</b>, {plural(-forecast.days, "day", "days")} before
            target.{" "}
          </>
        ))}
      {blocked.length === 0 && atRisk === 0 && <>No team is blocked or at risk. </>}
      {blocked.length === 1 && (
        <>
          {teamLink(blocked[0])} is <b className="blocked">blocked</b>
          {cause ? (
            <>
              , waiting on {teamLink(cause.teamId)}'s {cause.label} ({causeText})
            </>
          ) : null}
          {atRisk ? <>, and {plural(atRisk, "team is", "teams are")} at risk. </> : <>. </>}
        </>
      )}
      {blocked.length === 2 && (
        <>
          {teamLink(blocked[0])} and {teamLink(blocked[1])} are <b className="blocked">blocked</b>
          {atRisk ? <>, and {plural(atRisk, "team is", "teams are")} at risk. </> : <>. </>}
        </>
      )}
      {blocked.length > 2 && (
        <>
          <b className="blocked">{blocked.length} teams are blocked</b>
          {atRisk ? <> and {plural(atRisk, "team is", "teams are")} at risk. </> : <>. </>}
        </>
      )}
      {blocked.length === 0 && atRisk > 0 && <>{plural(atRisk, "team is", "teams are")} at risk. </>}
      {signals > 0 && (
        <button className="brief-link" onClick={onSignals}>
          See {plural(signals, "open signal", "open signals")}
        </button>
      )}
    </p>
  );
}
/*
 * The Overview's "Delivery pace" chart (cumulative deliverables, plan against
 * forecast, M.effortTrend), as a component.
 */
function DeliveryPaceChart({ p, height }: { p: any; height: number | `${number}%` }) {
  // 7 Oct 2026: the chart's greys follow the theme (theme.tsx grey).
  const t = useTheme(),
    g = (hex) => grey(hex, t);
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
              stopColor={g("#fff")}
              stopOpacity={0.1}
            />
            <stop
              offset="100%"
              stopColor={g("#fff")}
              stopOpacity={0}
            />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={g("#292929")} vertical={false} />
        <XAxis
          dataKey="date"
          stroke={g("#777")}
          tickLine={false}
          axisLine={false}
          minTickGap={35}
          tick={{ fontSize: 12 }}
          dy={10}
        />
        <YAxis
          stroke={g("#777")}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12 }}
        />
        <Tooltip
          contentStyle={{
            background: g("#202020"),
            border: `1px solid ${g("#393939")}`,
            borderRadius: 10,
            color: g("#eee"),
          }}
        />
        <Area
          type="monotone"
          dataKey="planned"
          name="Plan"
          stroke={g("#eee")}
          strokeWidth={2}
          fill="url(#area)"
        />
        <Area
          type="monotone"
          dataKey="forecast"
          name="Forecast"
          stroke={g("#737373")}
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
/*
 * 16 Oct 2026 (UI polish): a headline card in the dashboard style the product
 * owner chose (studio-admin, Apple): a small icon tile and the label, the value
 * with an optional badge beside it (tone: ok, warn, danger), then one short
 * detail line and an optional full-width extra (the progress bar). The long
 * "Computed forecast … · on target" sentence became value + badge + detail.
 */
function Metric({ label, value, detail, icon, extra, badge, tone }: any) {
  return (
    <Card className="metric">
      <div className="metric-label">
        <span className="metric-icon">
          <Icon name={icon} size={14} />
        </span>
        <span>{label}</span>
      </div>
      <div className="metric-value">
        <strong>{value}</strong>
        {badge && <span className={"metric-badge " + (tone || "")}>{badge}</span>}
      </div>
      {detail && <div className="metric-detail">{detail}</div>}
      {extra}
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
    // 7 Oct 2026: the "How to use this tool" dialog (Help.tsx).
    [help, setHelp] = useState(false),
    theme = useTheme(),
    // The phase a Team progress click hands to the Timeline tab, outlined
    // there until the cursor moves (TimelineBoard highlight; 9 Oct 2026: the
    // separate Phases tab is removed).
    [phaseFocus, setPhaseFocus] = useState<string | null>(null),
    [view, setView] = useState("overview"),
    [teamId, setTeamId] = useState<any>(null),
    [scenario, setScenario] = useState(false),
    [search, setSearch] = useState(false),
    [mobile, setMobile] = useState(false),
    // 7 Oct 2026: the sidebar can be collapsed on a desktop screen; the
    // choice is a per-browser convenience kept in localStorage.
    [navCollapsed, setNavCollapsed] = useState(() => {
      try {
        return localStorage.getItem("ripple.nav.collapsed") === "1";
      } catch {
        return false;
      }
    }),
    [reset, setReset] = useState(false),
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
    // 16 Oct 2026: Dependencies groups (one per waiting team) start collapsed.
    [openDepGroups, setOpenDepGroups] = useState<string[]>([]),
    // P15/P17: the person whose sheet is open, and the week it reads, so a
    // Workload row opens the week on screen and an org node opens the
    // snapshot week.
    [personSheet, setPersonSheet] = useState<any>(null),
    // 7 Oct 2026: which team statuses the Team readiness table shows; every
    // status is on until the program manager switches one off.
    [readyFilter, setReadyFilter] = useState<string[]>(HEALTH_ORDER),
    // 16 Oct 2026: Team progress shows teams collapsed; a team opens to its people.
    [openTeams, setOpenTeams] = useState<string[]>([]);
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
  useEffect(() => {
    try {
      localStorage.setItem("ripple.nav.collapsed", navCollapsed ? "1" : "0");
    } catch {}
  }, [navCollapsed]);
  // A phase clicked in Team progress opens the Timeline with that phase's
  // card outlined and its team lanes open (9 Oct 2026).
  const openPhase = (id) => {
    setPhaseFocus(id);
    setView("timeline");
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
        {/* 7 Oct 2026: collapses the sidebar (desktop); the top bar's panel button opens it again. */}
        <button
          className="nav-collapse"
          aria-label="Collapse sidebar"
          title="Collapse sidebar"
          onClick={() => setNavCollapsed(true)}
        >
          <Icon name="PanelLeftClose" size={16} />
        </button>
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
          <span className="count">{risks.length}</span>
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
        {/* 7 Oct 2026: a help link, as on most websites: pages, tabs and shortcuts. */}
        <button className="help-link" onClick={() => setHelp(true)}>
          <Icon name="CircleHelp" size={14} />
          How to use this tool
        </button>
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
    <div className={"app-shell" + (navCollapsed ? " nav-collapsed" : "")}>
      <aside className="sidebar">{nav}</aside>
      <main className="main">
        <header className="topbar">
          <Button
            className="mobile-menu"
            variant="ghost"
            size="icon"
            aria-label="Open navigation"
            title="Open navigation"
            // On a phone the navigation slides in; on a wider screen this
            // button only shows while the sidebar is collapsed, and docks it again.
            onClick={() =>
              window.matchMedia("(max-width: 800px)").matches ? setMobile(true) : setNavCollapsed(false)
            }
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
            <ThemeToggle />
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
                tags={["Program manager"]}
                stats={[
                  { label: "Projects", value: state.projects.length },
                  { label: "Teams", value: M.teams.length },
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
                  <h1>People & capacity</h1>
                  <p>Each team's people and their weekly hours.</p>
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
                {/*
                  7 Oct 2026: a status view. The decision requests and their
                  approve / decline controls are removed; budget changes go
                  through a project's Budget revision tab.
                */}
                <h1>Attention items</h1>
                <Badge variant="secondary">
                  {risks.length} delivery signals
                </Badge>
              </div>
              {/*
                h85 (A/B round 13, 19 Nov 2026): which project this page shows,
                switched in place. The page reads the current project (the last
                one opened), so after building "PHP security patch" the program
                manager signed back in to an empty page while the clash she came
                for sat under Product launch (rehearsal of the 19 Nov demo
                script). Each project shows how many notifications it holds
                (M.notificationFeed, the list below); choosing one keeps this
                page open. Nothing is stored beyond the current project.
              */}
              {state.projects.length > 1 && (
                <ToggleGroup
                  type="single"
                  size="sm"
                  value={p.id}
                  onValueChange={(v) => v && update((s) => (s.current = v), null)}
                  aria-label="Project shown"
                  className="status-filter inbox-projects"
                >
                  {state.projects.map((pr) => {
                    const n = M.notificationFeed(pr.data, state, pr.id).length;
                    return (
                      <ToggleGroupItem key={pr.id} value={pr.id} aria-label={`${pr.name}: ${n} notifications`}>
                        <span>{pr.name}</span>
                        <span className="sf-count">{n}</span>
                      </ToggleGroupItem>
                    );
                  })}
                </ToggleGroup>
              )}
              <Card className="inbox-card">
                <Head
                  title="Notifications"
                  subtitle="Routed by rule: affected managers always; the program manager when a gate, a contract or a gate-feeding forecast moves, or a dispute or escalation is raised."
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
                />
              </Card>
            </>
          ) : (
            <>
              <div className="page-heading">
                {/*
                  7 Oct 2026: the "SYNTHETIC WORKSPACE / CROSS-FUNCTIONAL
                  LAUNCH" eyebrow is removed as filler; the top bar's
                  "Synthetic demo data" marker stays on every screen.
                */}
                <div className="heading-copy">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="title-button" title={p.description || undefined}>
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
                  {/* 16 Oct 2026: the description paragraph is removed (product owner: "remove and make it look cleaner"); it is the title's tooltip. */}
                  {/* h80 (round 13): the one-sentence briefing (Briefing, above). */}
                  <Briefing
                    p={p}
                    forecast={forecast}
                    teams={readinessTeams}
                    signals={risks.length}
                    onTeam={showTeam}
                    onSignals={() => navigate("inbox")}
                  />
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
                {/*
                  7 Oct 2026: the headline cards sit to the right of the title,
                  compact, instead of filling a full-width row under the tabs.
                  The "Project scope" card (Family F → Channel W, a data code)
                  is removed; the target, progress and owner cards remain.
                */}
                <div className="header-metrics">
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
                    badge={forecast ? (forecast.days === 0 ? "On target" : forecast.days > 0 ? `${forecast.days}d late` : `${-forecast.days}d early`) : null}
                    tone={forecast ? (forecast.days > 0 ? "danger" : "ok") : ""}
                    detail={forecast ? `Forecast ${M.fmt(forecast.date)}` : launchForecastLine}
                    icon="CalendarDays"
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
                    badge={`${complete} / ${active.length}`}
                    detail={
                      signalCounts.blocked || signalCounts.at_risk ? (
                        <span className="metric-flags">
                          {signalCounts.blocked > 0 && (
                            <span className="metric-flag blocked">
                              <i />
                              {signalCounts.blocked} blocked
                            </span>
                          )}
                          {signalCounts.at_risk > 0 && (
                            <span className="metric-flag at_risk">
                              <i />
                              {signalCounts.at_risk} at risk
                            </span>
                          )}
                        </span>
                      ) : (
                        "None flagged"
                      )
                    }
                    icon="ChartNoAxesCombined"
                    extra={<Progress className="metric-bar" value={progress} />}
                  />
                  <Metric label="Project owner" value={p.owner} detail="Program manager" icon="UserRound" />
                </div>
              </div>
              <div className="view-bar">
                <Tabs value={view} onValueChange={setView}>
                  <TabsList variant="line">
                    {/* 7 Oct 2026: the 1–6 number chips are removed from the tabs; the keys still switch tabs. */}
                    {VIEW_TABS.map(([id, label]) => (
                      <TabsTrigger key={id} value={id}>
                        {label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
                {/*
                  7 Oct 2026: the "Add project" plus and the team-manager
                  initials beside the tabs are removed; new projects start
                  from the sidebar or the workspace page.
                */}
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
                    {/*
                      16 Oct 2026 (product owner's notes): the sentence under the
                      title becomes a compact summary of how many teams are on
                      the project (and how many people), the status toggles
                      become Kibo-style status chips (dot, label, count; the
                      blocked dot pulses while something is blocked), and teams
                      start collapsed with Expand all beside the chips.
                    */}
                    <Head
                      title="Team progress"
                      subtitle={
                        <span className="team-summary">
                          <span className="team-stack" aria-hidden="true">
                            {p.teamIds.slice(0, 4).map((id) => (
                              <TeamIcon key={id} id={id} size={11} />
                            ))}
                          </span>
                          <span>
                            <b>{p.teamIds.length}</b> teams active
                          </span>
                          <span className="dot-sep" />
                          <span>
                            <b>{Object.values(staff).reduce((n: number, l: any) => n + l.length, 0) as number}</b> people staffed
                          </span>
                        </span>
                      }
                    >
                      <div className="readiness-tools">
                        <button
                          className="text-action"
                          onClick={() => setOpenTeams(openTeams.length ? [] : shownTeams.map((r) => r.id))}
                        >
                          <Icon name={openTeams.length ? "ChevronsDownUp" : "ChevronsUpDown"} size={14} />
                          {openTeams.length ? "Collapse all" : "Expand all"}
                        </button>
                        {/*
                          16 Oct 2026: the chips count teams by their rolled-up
                          health (M.teamHealth): a team is Complete only when
                          every one of its deliverables is, so the launch can
                          have 14 complete deliverables and 0 complete teams.
                          The "Teams" label and the tooltips say so.
                        */}
                        <span className="chip-label">Teams</span>
                        <ToggleGroup
                          type="multiple"
                          size="sm"
                          value={readyFilter}
                          onValueChange={setReadyFilter}
                          aria-label="Show teams by status"
                          className="status-filter"
                        >
                          {HEALTH_ORDER.map((h) => (
                            <ToggleGroupItem
                              key={h}
                              value={h}
                              aria-label={`${labels[h]}: ${healthCounts[h] || 0} teams`}
                              title={
                                h === "done"
                                  ? "Teams whose every deliverable is complete"
                                  : h === "on_plan"
                                    ? "Teams with nothing blocked or at risk"
                                    : `Teams with at least one deliverable ${labels[h].toLowerCase()}`
                              }
                            >
                              <i className={"sf-dot " + h} />
                              <span>{labels[h]}</span>
                              <span className="sf-count">{healthCounts[h] || 0}</span>
                            </ToggleGroupItem>
                          ))}
                        </ToggleGroup>
                      </div>
                    </Head>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Team / people</TableHead>
                          <TableHead className="readiness-progress">
                            Progress
                          </TableHead>
                          {/* 7 Oct 2026: the Deliverables count column is removed. */}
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
                          const open = openTeams.includes(id),
                            toggle = () => setOpenTeams(open ? openTeams.filter((x) => x !== id) : [...openTeams, id]);
                          return [
                            <TableRow
                              key={id}
                              onClick={toggle}
                              className={"clickable readiness-team" + (open ? " open" : "")}
                            >
                              <TableCell>
                                <button
                                  className="team-cell team-toggle"
                                  aria-expanded={open}
                                  aria-label={`${open ? "Hide" : "Show"} ${t.name}'s people`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggle();
                                  }}
                                >
                                  <Icon name="ChevronRight" size={14} className="disclosure" />
                                  <Person
                                    name={t.name}
                                    teamId={id}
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
                              <TableCell>
                                {/*
                                  h79 (round 13): a Blocked or At-risk team says
                                  why under its pill, from the computed status
                                  of the deliverable that gives it that health
                                  (M.teamReason, the same reason the deliverable
                                  sheet shows), so the program manager reads the
                                  cause without opening the team. The full text
                                  is in the tooltip when two lines cut it.
                                */}
                                {(() => {
                                  const why = M.teamReason(id, p.data);
                                  return why ? (
                                    <span className="phase-cell status-why">
                                      <Status value={health} />
                                      <small title={`${why.label} ${why.name}: ${why.text}`}>
                                        {why.label} · {why.text}
                                        {why.more > 0 ? ` · +${why.more} more` : ""}
                                      </small>
                                    </span>
                                  ) : (
                                    <Status value={health} />
                                  );
                                })()}
                              </TableCell>
                              <TableCell>
                                {tp ? (
                                  <span className="phase-cell">
                                    <PhaseLink phase={tp.phase} onOpen={openPhase} />
                                    <small>{tp.line}</small>
                                  </span>
                                ) : (
                                  <span className="muted">No one staffed</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <button
                                  className="row-open"
                                  aria-label={`Open ${t.name}`}
                                  title={`Open ${t.name}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    showTeam(id);
                                  }}
                                >
                                  <Icon name="ArrowUpRight" size={15} />
                                </button>
                              </TableCell>
                            </TableRow>,
                            /*
                              The team's people on this project, each with the
                              deliverable they work on now (or next, or last),
                              its computed status and its phase. A row opens
                              the person sheet, as a Workload row does.
                            */
                            ...(open ? people : []).map((s) => (
                              <TableRow
                                key={id + ":" + s.person.id}
                                onClick={() => setPersonSheet({ person: s.person })}
                                className="clickable readiness-person"
                              >
                                <TableCell>
                                  <Person name={s.person.name} title={s.person.title} small />
                                </TableCell>
                                <TableCell>
                                  <span className="phase-cell">
                                    <small>{s.when === "done" ? "Last worked on" : s.when === "next" ? "Up next" : "Working on"}</small>
                                    <strong>
                                      {s.commitment
                                        ? `${s.commitment.label} · ${s.commitment.name}`
                                        : "No deliverable of the team in this period"}
                                    </strong>
                                  </span>
                                </TableCell>
                                <TableCell>
                                  {s.commitment && <Status value={M.status(s.commitment, p.data).level} />}
                                </TableCell>
                                <TableCell>
                                  <span className="phase-cell">
                                    <PhaseLink phase={s.phase} onOpen={openPhase} />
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
                            <TableCell colSpan={5}>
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
                    {/* 16 Oct 2026: the chart fills the card, so Delivery pace and the budget card stand the same height. */}
                    <div className="chart-fill">
                      <DeliveryPaceChart p={p} height="100%" />
                    </div>
                    <div className="card-foot">
                      <span>Schedule forecast, not actual throughput</span>
                      <span>{active.length} deliverables</span>
                    </div>
                  </Card>
                  <Card className="budget-card">
                    {/*
                      c6-01 (slice 6, 19 Sep 2026): the labour figure is for
                      the program manager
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
                  state={state}
                  update={update}
                  me={me}
                  highlight={phaseFocus}
                  onClearHighlight={() => setPhaseFocus(null)}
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
                  <Table className="dep-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Upstream deliverable</TableHead>
                        <TableHead className="dep-flow-head">
                          <button
                            className="text-action"
                            onClick={() => setOpenDepGroups(openDepGroups.length ? [] : depGroups.map(([id]) => id))}
                          >
                            <Icon name={openDepGroups.length ? "ChevronsDownUp" : "ChevronsUpDown"} size={13} />
                            {openDepGroups.length ? "Collapse all" : "Expand all"}
                          </button>
                        </TableHead>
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
                      {/*
                        16 Oct 2026 (product owner's notes): each waiting team is
                        a collapsible group, closed until selected, with a summary
                        of its links (how many upstreams are blocked or at risk,
                        how many handoffs are agreed). Filtering from the map
                        opens that team's group.
                      */}
                      {depGroups.flatMap(([teamId, teamName, deps]) => {
                        const open = openDepGroups.includes(teamId) || !!depTeam,
                          toggle = () =>
                            setOpenDepGroups(open ? openDepGroups.filter((x) => x !== teamId) : [...openDepGroups, teamId]),
                          ups = deps.map((d) => cs.find((c) => c.id === d.predecessor)).filter(Boolean),
                          upBlocked = ups.filter((c) => M.status(c, p.data).level === "blocked").length,
                          upRisk = ups.filter((c) => M.status(c, p.data).level === "at_risk").length,
                          agreed = deps.filter((d) => /AGREED|ACCEPTED|DELIVERED|RECEIVED/.test(M.latestHandoff(p.data, d.id)?.state || "")).length;
                        return [
                        <TableRow key={"group-" + teamId} className={"group-row dep-group clickable" + (open ? " open" : "")} onClick={toggle}>
                          <TableCell colSpan={5}>
                            <div className="dep-group-head">
                              <button
                                className="team-toggle"
                                aria-expanded={open}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggle();
                                }}
                              >
                                <Icon name="ChevronRight" size={14} className="disclosure" />
                                <TeamIcon id={teamId} size={13} className="dep-team-avatar" />
                                <strong>{teamName}</strong>
                                <span className="muted">waits on {deps.length}</span>
                              </button>
                              <span className="dep-group-stats">
                                {upBlocked > 0 && (
                                  <span className="metric-flag blocked">
                                    <i />
                                    {upBlocked} blocked
                                  </span>
                                )}
                                {upRisk > 0 && (
                                  <span className="metric-flag at_risk">
                                    <i />
                                    {upRisk} at risk
                                  </span>
                                )}
                                <span className="dep-agreed">
                                  {agreed} of {deps.length} agreed
                                </span>
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>,
                        ...(open ? deps : []).map((d) => {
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
                              <span className="dep-end">
                                {a?.name}
                                <small className="dep-meta">
                                  {M.team(a?.owner_team_id)?.name}
                                  {a && (
                                    <Status value={M.status(a, p.data).level} />
                                  )}
                                </small>
                              </span>
                            </TableCell>
                            <TableCell>
                              {/*
                                16 Oct 2026: the plain arrow becomes a flow
                                connector: the dot takes the upstream's status
                                colour, the line is solid once the handoff is
                                agreed and dashed while it is not.
                              */}
                              <span
                                className={
                                  "dep-flow " +
                                  (a ? M.status(a, p.data).level : "") +
                                  (/AGREED|ACCEPTED|DELIVERED|RECEIVED/.test(h?.state || "") ? " agreed" : "")
                                }
                                aria-hidden="true"
                              >
                                <i />
                                <span />
                                <Icon name="ChevronRight" size={13} />
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className="dep-end">
                                {b?.name}
                                <small className="dep-meta">
                                  {M.team(b?.owner_team_id)?.name}
                                  {b && (
                                    <Status value={M.status(b, p.data).level} />
                                  )}
                                </small>
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className="dep-kind">
                                <Icon name={d.schedule_bearing ? "CalendarClock" : "Info"} size={13} />
                                {d.schedule_bearing ? "Schedule" : "Informational"}
                              </span>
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
                              ) : h?.state ? (
                                <span className={"handoff-pill" + (/AGREED|ACCEPTED|DELIVERED|RECEIVED/.test(h.state) ? " ok" : "")}>
                                  {/AGREED|ACCEPTED|DELIVERED|RECEIVED/.test(h.state) && <Icon name="Check" size={12} />}
                                  {h.state.charAt(0) + h.state.slice(1).toLowerCase().replaceAll("_", " ")}
                                </span>
                              ) : (
                                <span className="muted">No handoff yet</span>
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
                                />
                              </TableCell>
                            </TableRow>
                          )}
                          </React.Fragment>
                        );
                        }),
                      ];
                      })}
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
                9 Oct 2026: the Assistant tab, the interface for the AI
                assistant (Assistant.tsx, assistant.ts); not connected yet.
              */}
              {view === "assistant" && <AssistantPanel p={p} state={state} me={me} />}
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
      />
      <PersonSheet
        person={personSheet?.person}
        week={personSheet?.week}
        onClose={() => setPersonSheet(null)}
        p={p}
        state={state}
        me={me}
        update={update}
      />
      <CheckinSheet
        open={checkin}
        onClose={() => setCheckin(false)}
        p={p}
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
        <CommandInput placeholder="Find a project or team…" />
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
        </CommandList>
      </CommandDialog>
      <HelpDialog open={help} onOpenChange={setHelp} />
      <Dialog open={reset} onOpenChange={setReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset this demo?</DialogTitle>
            <DialogDescription>
              {M.LIVE
                ? "This clears what is kept in this browser: the layout, time-off requests and staffing requests, so none are left. The records themselves live in the Ripple service; to restore them, run python -m app.cli reset-cloud in backend/ (docs/runbooks/reset-supabase.md)."
                : "This removes projects and changes saved in this browser and restores the original launch data."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReset(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                // 23 Oct 2026: time-off and staffing requests are kept in this
                // browser in both builds (timeoff.ts, staffing.ts), so a reset
                // before a demo clears them too and the demo starts with no requests.
                clearRequests();
                clearStaffing();
                if (M.LIVE) {
                  try {
                    localStorage.removeItem("ripple.api.v1");
                  } catch {}
                  setState((s) => ({ ...M.initial(), personaId: s.personaId, timeline: {}, draft: null, planNote: "" }));
                  setReset(false);
                  setPage("projects");
                  toast.success("Layout and requests cleared");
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
      <Toaster theme={theme} position="bottom-right" richColors closeButton />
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
  /*
   * 16 Oct 2026 (product owner's note): the grid is grouped by team. Each team
   * gets one summary row (its hours per day against the team's capacity that
   * day, the week's total and how many people are over capacity); its people
   * show only when the team is opened. Teams with someone over capacity come
   * first, then by hours; inside a team, people over capacity first. Picking a
   * team in the filter opens it. Same figures as before (M.resourceDay), only
   * summed per team; nothing is stored.
   */
  const [openTeams, setOpenTeams] = useState<string[]>(() => (selected !== "all" ? [String(selected)] : []));
  useEffect(() => {
    if (selected !== "all") setOpenTeams([String(selected)]);
  }, [selected]);
  const capOf = (r, d) => (workday(r, d) ? M.resourceDay(r, d).capacity : 0);
  const groups = M.teams
    .filter((t) => p.teamIds.includes(t.id) && (selected === "all" || t.id === selected))
    .map((t) => {
      const members = list
        .filter((r) => r.functionalTeam.id === t.id)
        .map((r) => {
          const sum = dates.reduce((n, d) => n + value(r, d), 0),
            cap = dates.reduce((n, d) => n + capOf(r, d), 0);
          return { r, sum, cap, over: sum > cap + 0.5 };
        })
        .sort((a, b) => Number(b.over) - Number(a.over) || b.sum - a.sum);
      const day = dates.map((d) => ({
        hours: members.reduce((n, m) => n + value(m.r, d), 0),
        cap: members.reduce((n, m) => n + capOf(m.r, d), 0),
      }));
      return {
        team: t,
        members,
        day,
        sum: members.reduce((n, m) => n + m.sum, 0),
        cap: members.reduce((n, m) => n + m.cap, 0),
        over: members.filter((m) => m.over).length,
      };
    })
    .sort((a, b) => b.over - a.over || b.sum - a.sum);
  const teamRow = (g) => {
    const id = String(g.team.id),
      open = openTeams.includes(id),
      toggle = () => setOpenTeams(open ? openTeams.filter((x) => x !== id) : [...openTeams, id]);
    return (
      <TableRow key={"team-" + g.team.id} className={"clickable workload-team" + (open ? " open" : "")} onClick={toggle}>
        <TableCell>
          <button
            className="team-cell team-toggle"
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} ${g.team.name}'s people`}
            onClick={(e) => {
              e.stopPropagation();
              toggle();
            }}
          >
            <Icon name="ChevronRight" size={14} className="disclosure" />
            <Person name={g.team.name} teamId={g.team.id} title={`${g.members.length} ${g.members.length === 1 ? "person" : "people"} · ${g.team.manager}`} />
          </button>
        </TableCell>
        {g.day.map((x, i) => (
          <TableCell key={dates[i]} className={"day-cell team-day" + (!x.cap ? " off" : "")}>
            <strong className={x.hours > x.cap + 0.5 ? "amber" : undefined}>{x.hours ? `${Number(x.hours.toFixed(1))}h` : "–"}</strong>
            <Progress value={x.cap ? Math.min(100, (x.hours / x.cap) * 100) : 0} />
            <small>{x.cap ? `of ${Number(x.cap.toFixed(1))}h` : "Off"}</small>
          </TableCell>
        ))}
        <TableCell className="right">
          <strong className={g.over ? "amber" : undefined}>{Number(g.sum.toFixed(1))}h</strong>
          <small className={"block " + (g.over ? "amber" : "muted")}>
            {g.cap ? Math.round((g.sum / g.cap) * 100) : 0}% of {Math.round(g.cap)}h{g.over ? ` · ${g.over} over` : ""}
          </small>
        </TableCell>
      </TableRow>
    );
  };
  return (
    <Card className="worklogs">
      <Head
        title="Workload"
        subtitle={`${groups.length} ${groups.length === 1 ? "team" : "teams"} · ${total.toLocaleString(undefined, { maximumFractionDigits: 1 })}h planned this week`}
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
          {groups.flatMap((g) => [
            teamRow(g),
            ...(openTeams.includes(String(g.team.id)) ? g.members : []).map(({ r }) => {
              const sum = dates.reduce((s, d) => s + value(r, d), 0),
                cap = dates.reduce(
                  (s, d) =>
                    s + (workday(r, d) ? M.resourceDay(r, d).capacity : 0),
                  0,
                );
              return (
                <TableRow key={r.id} className="workload-person">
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
                              : h > 8.5
                                ? "Over"
                                : h
                                  ? "\u00a0"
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
            }),
          ])}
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
/*
 * 16 Oct 2026 (product owner's note: the checkpoint cards were "very
 * cluttered"): the shared checkpoints as one quiet list, in date order, in the
 * manner of the Kibo UI Gantt sidebar. A row reads date, name, computed status
 * (M.gateStatus, never stored, I-13), a sign-off meter (M.gateSignoffs) and
 * how many criteria are met; a "Today" rule separates passed from upcoming.
 * Opening a row shows what the cards showed before, unchanged: the sign-off
 * panel (with Sign for the approver previewing, P8) and the criteria.
 */
function CheckpointList({ p, state, me, update }: any) {
  const [open, setOpen] = useState<string | null>(null);
  const gates = [...p.data.milestones].sort((a, b) => String(a.planned_date).localeCompare(String(b.planned_date))),
    firstUpcoming = gates.findIndex((g) => g.planned_date >= M.SNAPSHOT);
  return (
    <div className="checkpoints" role="list">
      {gates.map((g, i) => {
        const so = M.gateSignoffs(g, state),
          level = M.gateStatus(g, p.data).level,
          criteria = g.criteria || [],
          met = criteria.filter((c) => c.state === "MET").length,
          isOpen = open === g.id,
          passed = g.state === "PASSED";
        return (
          <React.Fragment key={g.id}>
            {i === firstUpcoming && (
              <div className="checkpoint-today" role="presentation">
                <span>Today · {M.fmt(M.SNAPSHOT)}</span>
              </div>
            )}
            <div role="listitem" className={"checkpoint" + (isOpen ? " open" : "") + (passed ? " passed" : "")}>
              <button className="checkpoint-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.id)}>
                <Icon name="ChevronRight" size={14} className="disclosure" />
                <span className={"checkpoint-mark " + level}>
                  <Icon name={passed ? "Check" : "Flag"} size={11} />
                </span>
                <span className="checkpoint-date">{M.fmt(g.planned_date)}</span>
                <strong className="checkpoint-name">{g.name}</strong>
                <Status value={level} />
                <span className="checkpoint-meta checkpoint-signed">
                  {so.total > 0 ? (
                    <>
                      <span className="mini-meter" aria-hidden="true">
                        <i style={{ width: `${(so.signed / so.total) * 100}%` }} />
                      </span>
                      {so.signed}/{so.total} signed
                    </>
                  ) : (
                    "No sign-off"
                  )}
                </span>
                <span className="checkpoint-meta">
                  {met}/{criteria.length} criteria
                </span>
              </button>
              {isOpen && (
                <div className="checkpoint-detail">
                  <GateSignoffs ms={g} p={p} state={state} me={me} update={update} />
                  {criteria.length > 0 && (
                    <div className="checkpoint-criteria">
                      <span className="checkpoint-label">Criteria</span>
                      {criteria.map((ac, k) => (
                        <p key={ac.id || k}>
                          <Icon name={ac.state === "MET" ? "CircleCheck" : "Circle"} size={13} />
                          {ac.text}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}
function Timeline({ p, state, update, me, highlight, onClearHighlight }: any) {
  return (
    <Card className="timeline-card">
      <Head
        title="Launch timeline"
        subtitle="Planned windows and current forecast dates"
      >
        <Badge variant="secondary">{p.data.phases.length} phases</Badge>
      </Head>
      <TimelineBoard p={p} state={state} update={update} highlight={highlight} onClearHighlight={onClearHighlight} />
      <Head
        title="Shared checkpoints"
        subtitle="Formal criteria for moving into the next stage"
      />
      <CheckpointList p={p} state={state} me={me} update={update} />
    </Card>
  );
}
