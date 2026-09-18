/*
 * DesignLab.tsx — variant sheets for the wireframe build (round 0 of the
 * design A/B, 17 Sep 2026).
 *
 * WHY: Aryan's 16 Sep wireframe deck proposes twenty additions; the 17 Sep
 * evaluation (docs/ui-review/22_…) says which to build and where. Before
 * any of them is built, Aneesh wants to choose the *style* of each new
 * element family, the way rounds 1–5 chose between A and B screenshots. This
 * page renders every family in two or three styles over the same real
 * records, so a pick is made on the actual data, in the frozen dark palette
 * (D1), with the app's own type, spacing and components.
 *
 * HOW: opened with ?lab in the URL (App.tsx reads it on first render); no
 * navigation item leads here, so no persona ever meets it by accident. Each
 * <section class="lab-family" data-family="F0n"> is one family; each
 * <div class="lab-variant" data-variant="A|B|C"> one style.
 * docs/ui-review/tools/capture-lab.mjs screenshots every family into
 * docs/ui-review/lab/r0/. The picks go to DECISIONS.md; the chosen style
 * becomes the production component and this page is kept as the catalogue.
 *
 * Data: the baseline project (model.js baseline()) plus the PKG-0002 history
 * joined in src/data/ripple.history.json (gate signers, check-in trail, state
 * changes). Everything shown is computed at render (I-13); the hard stop is
 * read only inside F04, which is the What-if sheet's family, for P1/P3 only
 * (I-09), and never on a first-line surface (Aneesh, 16 Sep).
 */
import React, { useMemo } from "react";
import {
  Table2,
  Map as MapIcon,
  MessageSquare,
  TriangleAlert,
  Plane,
  GraduationCap,
  Sparkles,
  Handshake,
  Scale,
  Send,
  Gauge,
  FileDiff,
  Megaphone,
  Route,
  ArrowRightLeft,
  Hourglass,
  Signature,
  CalendarOff,
  ListChecks,
  ArrowDownRight,
  ArrowUpRight,
  CircleCheck,
  TrendingUp,
  CircleAlert,
  CircleDashed,
  ChevronDown,
  ChevronRight,
  Plus,
  X,
  ListFilter,
  Clock3,
  UserRound,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  HoverCard,
  HoverCardTrigger,
  HoverCardContent,
} from "@/components/ui/hover-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import {
  Item,
  ItemMedia,
  ItemContent,
  ItemTitle,
  ItemDescription,
  ItemActions,
  ItemGroup,
  ItemSeparator,
  ItemFooter,
} from "@/components/ui/item";
import { ButtonGroup } from "@/components/ui/button-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Kbd } from "@/components/ui/kbd";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Icon, Person, Status } from "./App";
import * as M from "./model";
import "./lab.css";

const TONES = ["#5b8def", "#9d8fff", "#4fcb96", "#f08a4b", "#efa520", "#f06a8a"];
const fmtAt = (iso) => M.fmt(iso);
const dayRange = (a, b) => `${M.fmt(a)} – ${M.fmt(b)}`;

// ?lab=F01,F02 limits the sheet to the named families, so a round can be
// judged two pictures at a time (Aneesh, 17 Sep: "2 pictures at a time").
const ONLY = (() => {
  try {
    const v = new URLSearchParams(window.location.search).get("lab") || "";
    return v.split(",").map((x) => x.trim().toUpperCase()).filter(Boolean);
  } catch {
    return [];
  }
})();
function Family({ id, title, where, two = false, stack = false, narrow = false, children }: any) {
  if (ONLY.length && !ONLY.includes(id)) return null;
  return (
    <section className="lab-family" data-family={id}>
      <header>
        <span className="lab-id">{id}</span>
        <h2>{title}</h2>
        <p>{where}</p>
      </header>
      <div className={"lab-variants" + (two ? " two" : "") + (stack ? " stack" : "") + (narrow ? " narrow" : "")}>
        {children}
      </div>
    </section>
  );
}
function Variant({ letter, name, why, note, children }: any) {
  return (
    <div className="lab-variant" data-variant={letter}>
      <div className="lab-variant-head">
        <kbd>{letter}</kbd>
        <div>
          <strong>{name}</strong>
          <small>{why}</small>
        </div>
      </div>
      <div className="lab-stage">{children}</div>
      {note && <p className="lab-note">{note}</p>}
    </div>
  );
}
const stateClass = (s) => s.toLowerCase();


/*
 * F01 / F02 rebuilt on 17 Sep 2026 after Aneesh's note that the first
 * sheet looked hand-drawn: every construction below is a shadcn/ui component
 * pulled with the CLI (Item, Alert, Badge, Table, Collapsible, ButtonGroup,
 * Avatar, Separator) arranged the way the Linear Design System lays out its
 * issue rows, label pills, property rows and filter bar. Nothing is custom
 * beyond a coloured dot and the frozen palette values.
 */
// Linear label dot: a 6 px circle in one of the frozen status colours.
const Dot = ({ color }: { color: string }) => (
  <span
    aria-hidden="true"
    className="inline-block size-1.5 shrink-0 rounded-full"
    style={{ background: color }}
  />
);
const AMBER = "#efa520",
  RED = "#fa4758",
  GREEN = "#4fcb96",
  VIOLET = "#9d8fff",
  GREY = "#737373";

function FamilyF01({ L }: any) {
  const receiver = M.team(L.down?.owner_team_id),
    changer = M.team(L.up?.owner_team_id),
    when = fmtAt(L.changed?.at);
  const rows = [
    {
      id: L.ho2?.id,
      icon: <CircleAlert className="size-4" style={{ color: AMBER }} />,
      title: `Interface contract changed; ${receiver?.name} has not re-agreed`,
      meta: `${L.up?.label} → ${L.down?.label} · v1 → v2`,
      label: "Contract",
      color: AMBER,
      who: changer?.manager,
      when,
    },
    {
      id: "CC-0028",
      icon: <CircleAlert className="size-4" style={{ color: RED }} />,
      title: L.dispute?.title,
      meta: L.dispute?.detail,
      label: "Dispute",
      color: RED,
      who: M.teams.find((t) => t.sourceId === L.dispute?.team_id)?.manager,
      when: fmtAt(L.dispute?.at),
    },
    {
      id: "search",
      icon: <CircleDashed className="size-4 text-muted-foreground" />,
      title: "Request exceeds Search's free capacity",
      meta: `60h / week requested · ${L.searchCap.free}h free of ${L.searchCap.available}h`,
      label: "Capacity",
      color: GREY,
      who: M.team("search")?.manager,
      when: "now",
    },
  ];
  return (
    <Family
      id="F01"
      title="Attention items: contract change, dispute, capacity warning"
      where="Inbox · Needs attention; inline in the Dependencies row and the team sheet. Proposals P10, P13, P20. Built from shadcn Item, Alert, Badge, Table, Collapsible, ButtonGroup. Shown at the Inbox card's real width."
      stack
    >
      <Variant
        letter="A"
        name="Linear issue rows (shadcn Item)"
        why="Status icon, muted identifier, title, label pill, assignee, date; the first row is open on its properties."
      >
        <ItemGroup className="rounded-lg border">
          {rows.map((r, i) => (
            <React.Fragment key={r.id}>
              {i > 0 && <ItemSeparator />}
              <Collapsible defaultOpen={i === 0}>
                <Item size="sm" className="gap-3">
                  <ItemMedia>{r.icon}</ItemMedia>
                  <ItemContent className="gap-0.5">
                    <ItemTitle className="text-[13px]">
                      <span className="text-[11px] whitespace-nowrap text-muted-foreground tabular-nums">
                        {r.id}
                      </span>
                      {r.title}
                    </ItemTitle>
                    <ItemDescription className="text-[11px]">{r.meta}</ItemDescription>
                  </ItemContent>
                  <ItemActions className="gap-3">
                    <Badge variant="outline" className="gap-1.5 text-[11px] font-normal">
                      <Dot color={r.color} />
                      {r.label}
                    </Badge>
                    <Avatar className="avatar small" title={r.who}>
                      <AvatarFallback>{M.initials(r.who || "?")}</AvatarFallback>
                    </Avatar>
                    <span className="text-[11px] text-muted-foreground tabular-nums">{r.when}</span>
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" size="icon-xs" aria-label="Details">
                        <ChevronDown className="size-3.5" />
                      </Button>
                    </CollapsibleTrigger>
                  </ItemActions>
                </Item>
                {i === 0 && (
                  <CollapsibleContent>
                    <div className="grid grid-cols-[96px_1fr] gap-x-3 gap-y-1.5 px-4 pb-3 pl-11 text-[11.5px]">
                      <span className="text-muted-foreground">Changed by</span>
                      <span>{changer?.manager} · {changer?.name} · {when}</span>
                      <span className="text-muted-foreground">Receiver</span>
                      <span>{receiver?.name} · has not re-agreed</span>
                      <span className="text-muted-foreground">Blocks</span>
                      <span>{L.down?.label} {L.down?.name}</span>
                      <span className="text-muted-foreground">v1 · agreed</span>
                      <span className="text-muted-foreground">{L.ho1?.terms_summary}</span>
                      <span className="text-muted-foreground">v2 · proposed</span>
                      <span>{L.ho2?.terms_summary}</span>
                    </div>
                    <div className="px-4 pb-4 pl-11">
                      <ButtonGroup>
                        <Button size="sm">
                          <Send className="size-3.5" />
                          Notify {receiver?.name}
                        </Button>
                        <Button size="sm" variant="outline">
                          Open {L.down?.label}
                        </Button>
                        <Button size="sm" variant="outline">
                          Compare versions
                        </Button>
                      </ButtonGroup>
                    </div>
                  </CollapsibleContent>
                )}
              </Collapsible>
            </React.Fragment>
          ))}
        </ItemGroup>
      </Variant>
      <Variant
        letter="B"
        name="shadcn Alert stack"
        why="The canonical Alert (icon, title, description) per item; destructive variant for the dispute; actions as small buttons."
      >
        <Alert>
          <TriangleAlert style={{ color: AMBER }} />
          <AlertTitle>
            Interface contract changed; {receiver?.name} has not re-agreed
          </AlertTitle>
          <AlertDescription>
            <p>
              {L.up?.label} {L.up?.name} moved to v2 on {when}: {L.ho2?.terms_summary}
            </p>
            <p>Blocks {L.down?.label} {L.down?.name}.</p>
            <div className="mt-2 flex gap-2">
              <Button size="sm">
                <Send className="size-3.5" />
                Notify {receiver?.name}
              </Button>
              <Button size="sm" variant="outline">
                Compare v1 and v2
              </Button>
            </div>
          </AlertDescription>
        </Alert>
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{L.dispute?.title}</AlertTitle>
          <AlertDescription>
            <p>{L.dispute?.detail}</p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="outline" className="text-foreground">
                Open C-07
              </Button>
            </div>
          </AlertDescription>
        </Alert>
        <Alert>
          <Gauge />
          <AlertTitle>Request exceeds Search's free capacity</AlertTitle>
          <AlertDescription>
            60h / week requested · {L.searchCap.free}h free of {L.searchCap.available}h this week.
          </AlertDescription>
        </Alert>
      </Variant>
      <Variant
        letter="C"
        name="Linear filter bar + shadcn Table"
        why="Filter chips above a dense table: type, item, team, when; the row's action is a ghost button."
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="h-7 gap-1.5 rounded-md px-2 text-[11px] font-normal">
            <ListFilter className="size-3" />
            Type
            <span className="text-muted-foreground">is</span>
            Contract, Dispute
            <X className="size-3 text-muted-foreground" />
          </Badge>
          <Badge variant="outline" className="h-7 gap-1.5 rounded-md px-2 text-[11px] font-normal">
            Team
            <span className="text-muted-foreground">is any</span>
            <X className="size-3 text-muted-foreground" />
          </Badge>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px]">
            <Plus className="size-3" />
            Filter
          </Button>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="h-9 px-3 text-[11px]">Type</TableHead>
                <TableHead className="h-9 px-3 text-[11px]">Item</TableHead>
                <TableHead className="h-9 px-3 text-[11px]">Team</TableHead>
                <TableHead className="h-9 px-3 text-right text-[11px]">When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="px-3 py-2.5">
                    <Badge variant="outline" className="gap-1.5 text-[11px] font-normal">
                      <Dot color={r.color} />
                      {r.label}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[260px] truncate px-3 py-2.5 text-[12px]" title={r.title}>
                    {r.title}
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-[11.5px] text-muted-foreground">
                    {r.id === "search" ? "Search" : r.id === "CC-0028" ? "Commerce Experience & Platform" : changer?.name}
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-right text-[11px] text-muted-foreground tabular-nums">
                    {r.when}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Variant>
    </Family>
  );
}

function FamilyF02({ L }: any) {
  const facts = (m) => {
    const skill = m.skills?.[0],
      away = m.availability?.find((a) => a.to >= M.SNAPSHOT),
      awayWord = away
        ? `${M.AVAILABILITY_WORDS[away.reason] || away.reason}${
            away.fraction > 0 ? ` ${Math.round(away.fraction * 100)}%` : ""
          } · ${M.fmt(away.from)}–${M.fmt(away.to)}`
        : null,
      fr = L.free(m);
    return { skill, awayWord, fr };
  };
  const card = (m, body) => (
    <Item key={m.id} variant="outline" size="sm" className="flex-col items-stretch gap-2.5">
      <Person name={m.name} title={`${m.title} · ${m.team.name}`} />
      {body}
    </Item>
  );
  return (
    <Family
      id="F02"
      title="Metadata chips: skill level, leave, free hours, plan state"
      where="Org-chart cards in the team sheet, availability cells in the Workload grid, team nodes in the builder. Proposals P14, P16, P18. Built from shadcn Badge, Item, Separator."
    >
      <Variant
        letter="A"
        name="Linear label pills"
        why="shadcn Badge outline, rounded-full, with Linear's coloured dot for the kind: violet skill, amber away, green free."
      >
        {L.trio.map((m: any) => {
          const { skill, awayWord, fr } = facts(m);
          return card(
            m,
            <div className="flex flex-wrap gap-1.5">
              {skill && (
                <Badge variant="outline" className="gap-1.5 text-[11px] font-normal">
                  <Dot color={VIOLET} />
                  {skill.skill} · {M.stateWord(skill.level)}
                </Badge>
              )}
              {awayWord && (
                <Badge variant="outline" className="gap-1.5 text-[11px] font-normal">
                  <Dot color={AMBER} />
                  {awayWord}
                </Badge>
              )}
              <Badge variant="outline" className="gap-1.5 text-[11px] font-normal">
                <Dot color={fr ? GREEN : GREY} />
                {fr}h free this week
              </Badge>
            </div>,
          );
        })}
      </Variant>
      <Variant
        letter="B"
        name="shadcn Badge with icons"
        why="Badge secondary with a Lucide icon inside, the shadcn docs' own construction; no dots, no colour except amber text for time away."
      >
        {L.trio.map((m: any) => {
          const { skill, awayWord, fr } = facts(m);
          return card(
            m,
            <div className="flex flex-wrap gap-1.5">
              {skill && (
                <Badge variant="secondary" className="text-[11px] font-normal">
                  <GraduationCap />
                  {skill.skill} · {M.stateWord(skill.level)}
                </Badge>
              )}
              {awayWord && (
                <Badge variant="secondary" className="text-[11px] font-normal" style={{ color: AMBER }}>
                  <Plane />
                  {awayWord}
                </Badge>
              )}
              <Badge variant="secondary" className="text-[11px] font-normal">
                <Hourglass />
                {fr}h free this week
              </Badge>
            </div>,
          );
        })}
      </Variant>
      <Variant
        letter="C"
        name="Linear property rows"
        why="The issue side panel's property list: muted label, value; one row per fact, separated by hairlines."
      >
        {L.trio.map((m: any) => {
          const { skill, awayWord, fr } = facts(m);
          const row = (label, value, tone?) => (
            <div className="grid grid-cols-[92px_1fr] items-center gap-2 py-1.5 text-[11.5px]">
              <span className="text-muted-foreground">{label}</span>
              <span style={tone ? { color: tone } : undefined}>{value}</span>
            </div>
          );
          return card(
            m,
            <div className="divide-y divide-border">
              {skill && row("Skill", `${skill.skill} · ${M.stateWord(skill.level)}`)}
              {row("Availability", awayWord || "Full week", awayWord ? AMBER : undefined)}
              {row("Free this week", `${fr}h`)}
            </div>,
          );
        })}
      </Variant>
    </Family>
  );
}


/*
 * F03 / F04, round 2 (17 Sep 2026): shadcn Card (header, title, description,
 * action, content, footer), Table, Progress, HoverCard, Avatar and Badge,
 * arranged as Linear property rows, a signer table, an avatar group with a
 * hover card, the dashboard-01 section cards, and the status-board day bars
 * of the React Bits "Dashboard 4" brief. Palette unchanged.
 */
// Linear-style state icon for a signer: filled check (approved), amber alert
// (qualified), dashed circle (pending). Word beside it, never colour alone.
function SignerState({ state }: any) {
  const s = String(state || "PENDING").toLowerCase();
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px]">
      {s === "approved" ? (
        <CircleCheck className="size-3.5" style={{ color: GREEN }} />
      ) : s === "qualified" ? (
        <CircleAlert className="size-3.5" style={{ color: AMBER }} />
      ) : (
        <CircleDashed className="size-3.5 text-muted-foreground" />
      )}
      <span style={s === "qualified" ? { color: AMBER } : undefined}>{M.stateWord(state)}</span>
    </span>
  );
}
function GateCard({ ms, level, children, action }: any) {
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardDescription className="text-[11px]">
          {ms.label} · {M.fmt(ms.planned_date)}
        </CardDescription>
        <CardTitle className="text-[13px] font-medium">{ms.name}</CardTitle>
        <CardAction>{action || <Status value={level} />}</CardAction>
      </CardHeader>
      <CardContent className="px-4">{children}</CardContent>
    </Card>
  );
}
function BlockedBy({ list }: any) {
  return list.length ? (
    <div className="mt-3 flex items-center gap-1.5 text-[11px]" style={{ color: AMBER }}>
      <Handshake className="size-3.5" />
      Blocked by: contract v2 not re-agreed ({list[0].name})
    </div>
  ) : null;
}
function FamilyF03({ L }: any) {
  return (
    <Family
      id="F03"
      title="Gate sign-offs: who must sign, who has"
      where="Shared checkpoints cards on the Timeline tab; the same block in a gate's detail. Proposal P8, from PKG-0002 role assignments and approvals. Built from shadcn Card, Table, Avatar, HoverCard, Badge."
    >
      <Variant
        letter="A"
        name="Linear property rows in the card"
        why="One row per required signer: state icon, team, person and date; the state word at the right."
      >
        {L.gates.map(({ ms, so, level, blockedBy }: any) => (
          <GateCard key={ms.id} ms={ms} level={level}>
            <div className="divide-y divide-border">
              {so.required.map((r) => (
                <div key={r.id} className="grid grid-cols-[1fr_auto] items-center gap-3 py-2 text-[11.5px]">
                  <div className="min-w-0">
                    <div className="truncate">{r.teamName}</div>
                    <div className="truncate text-[10.5px] text-muted-foreground">
                      {r.name}
                      {r.at ? ` · ${M.fmt(r.at)}` : " · not yet recorded"}
                    </div>
                  </div>
                  <SignerState state={r.state} />
                </div>
              ))}
            </div>
            <BlockedBy list={blockedBy} />
          </GateCard>
        ))}
      </Variant>
      <Variant
        letter="B"
        name="shadcn Table of signers"
        why="A compact table inside the card: signer, team, state, date; the same grammar as the Deliverables tab."
      >
        {L.gates.map(({ ms, so, level, blockedBy }: any) => (
          <GateCard key={ms.id} ms={ms} level={level}>
            <div className="overflow-hidden rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="h-8 px-2.5 text-[10.5px]">Signer</TableHead>
                    <TableHead className="h-8 px-2.5 text-right text-[10.5px]">State · date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {so.required.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="max-w-[170px] px-2.5 py-2 text-[11px]">
                        <div className="truncate">{r.name}</div>
                        <div className="truncate text-[10px] text-muted-foreground">{r.teamName}</div>
                      </TableCell>
                      <TableCell className="px-2.5 py-2 text-right">
                        <SignerState state={r.state} />
                        <div className="text-[10px] text-muted-foreground tabular-nums">
                          {r.at ? M.fmt(r.at) : "not yet recorded"}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <BlockedBy list={blockedBy} />
          </GateCard>
        ))}
      </Variant>
      <Variant
        letter="C"
        name="Avatar group + HoverCard"
        why="The card shows an avatar group and a count badge; the list opens in a hover card (shown open on the last gate)."
      >
        {L.gates.map(({ ms, so, level, blockedBy }: any, i) => (
          <GateCard
            key={ms.id}
            ms={ms}
            level={level}
            action={
              <HoverCard open={i === L.gates.length - 1 ? true : undefined} openDelay={100}>
                <HoverCardTrigger asChild>
                  <button type="button" className="flex items-center gap-2" aria-label="Sign-offs">
                    <span className="flex -space-x-1.5">
                      {so.required.map((r) => (
                        <Avatar key={r.id} className="size-6 border-2 border-card text-[9px]">
                          <AvatarFallback>{M.initials(r.name)}</AvatarFallback>
                        </Avatar>
                      ))}
                    </span>
                    <Badge variant="outline" className="text-[10.5px] font-normal">
                      {so.signed}/{so.total} signed
                    </Badge>
                  </button>
                </HoverCardTrigger>
                <HoverCardContent align="end" className="w-72 p-3">
                  <div className="mb-2 text-[11px] font-medium">
                    {ms.label} {ms.name} · sign-offs
                  </div>
                  <div className="divide-y divide-border">
                    {so.required.map((r) => (
                      <div key={r.id} className="grid grid-cols-[1fr_auto] items-center gap-3 py-1.5 text-[11px]">
                        <div className="min-w-0">
                          <div className="truncate">{r.name}</div>
                          <div className="truncate text-[10px] text-muted-foreground">{r.teamName}</div>
                        </div>
                        <SignerState state={r.state} />
                      </div>
                    ))}
                  </div>
                </HoverCardContent>
              </HoverCard>
            }
          >
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <Status value={level} />
              <span>·</span>
              <span>
                {so.signed} of {so.total} signed
                {so.qualified ? ` · ${so.qualified} qualified` : ""}
                {so.pending ? ` · ${so.pending} pending` : ""}
              </span>
            </div>
            <BlockedBy list={blockedBy} />
          </GateCard>
        ))}
      </Variant>
    </Family>
  );
}

function FamilyF04({ L, canSeeLimit }: any) {
  const over = L.forecast > L.target,
    used = Math.max(0, M.days(L.target, L.forecast)),
    left = Math.max(0, L.bufferDays - used),
    limit = canSeeLimit && L.hardStop,
    toLimit = limit ? M.days(L.forecast, L.hardStop) : null,
    delta = M.days(L.target, L.forecast),
    scenario = <Badge variant="outline" className="text-[10.5px] font-normal">{L.scenarioName}</Badge>;
  const row = (label, value, tone?) => (
    <div className="grid grid-cols-[120px_1fr] items-center gap-2 py-1.5 text-[11.5px]">
      <span className="text-muted-foreground">{label}</span>
      <span style={tone ? { color: tone } : undefined}>{value}</span>
    </div>
  );
  // C: one bar per day from two weeks before the target to a week after the
  // limit, the status-board idiom: green on target, amber inside the buffer,
  // red beyond it (P1/P3 only), grey outside; the forecast day is white.
  const t0 = M.addDays(L.target, -14),
    t1 = M.addDays(limit ? L.hardStop : L.bufferEnd, 7),
    days = Array.from({ length: M.days(t0, t1) + 1 }, (_, i) => M.addDays(t0, i));
  return (
    <Family
      id="F04"
      title="Launch guardrail: target, buffer, internal limit"
      where="Inside the What-if sheet, above the impact list, P1 and P3 only (I-09); replaces the single limit line from h11. Proposal P4 (review R-08). Built from shadcn Card, Progress, Badge; dashboard-01 section cards; dashboard-4 status bars."
    >
      <Variant
        letter="A"
        name="shadcn Progress + Linear property rows"
        why="A progress bar for buffer consumed, then one row per fact: target, forecast, buffer left, internal limit."
      >
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            <CardDescription className="text-[11px]">What-if scenario</CardDescription>
            <CardTitle className="text-[13px] font-medium">Launch guardrail</CardTitle>
            <CardAction>{scenario}</CardAction>
          </CardHeader>
          <CardContent className="px-4">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Buffer consumed</span>
              <span style={over ? { color: AMBER } : undefined}>
                {used} of {L.bufferDays} days
              </span>
            </div>
            <Progress value={Math.min(100, (used / L.bufferDays) * 100)} className={over ? "warn-progress" : ""} />
            <div className="mt-3 divide-y divide-border">
              {row("Target", M.fmt(L.target))}
              {row("Forecast", `${M.fmt(L.forecast)}${delta ? ` (${delta > 0 ? "+" : ""}${delta} days)` : " · on target"}`, over ? AMBER : undefined)}
              {row("Buffer left", `${left} of ${L.bufferDays} days (${L.bufferPct}% policy)`)}
              {limit && row("Internal limit", `${M.fmt(L.hardStop)} · ${toLimit} days after the forecast`)}
            </div>
          </CardContent>
        </Card>
      </Variant>
      <Variant
        letter="B"
        name="Section cards (shadcn dashboard-01)"
        why="Three metric cards with a delta badge in the action slot and a footnote, the dashboard block's own construction."
      >
        <div className="grid grid-cols-1 gap-2">
          <Card className="gap-1 py-3">
            <CardHeader className="px-4">
              <CardDescription className="text-[11px]">Launch forecast</CardDescription>
              <CardTitle className="text-xl font-semibold tabular-nums">{M.fmt(L.forecast)}</CardTitle>
              <CardAction>
                <Badge variant="outline" className="text-[10.5px] font-normal" style={over ? { color: AMBER } : undefined}>
                  <TrendingUp />
                  {delta > 0 ? "+" : ""}
                  {delta} d
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter className="px-4 text-[11px] text-muted-foreground">
              Target {M.fmt(L.target)} · {L.scenarioName}
            </CardFooter>
          </Card>
          <Card className="gap-1 py-3">
            <CardHeader className="px-4">
              <CardDescription className="text-[11px]">Buffer left</CardDescription>
              <CardTitle className="text-xl font-semibold tabular-nums">
                {left} of {L.bufferDays} days
              </CardTitle>
              <CardAction>
                <Badge variant="outline" className="text-[10.5px] font-normal">
                  {L.bufferPct}% policy
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter className="px-4 text-[11px] text-muted-foreground">
              Buffer ends {M.fmt(L.bufferEnd)}
            </CardFooter>
          </Card>
          {limit && (
            <Card className="gap-1 py-3">
              <CardHeader className="px-4">
                <CardDescription className="text-[11px]">Before the internal limit</CardDescription>
                <CardTitle className="text-xl font-semibold tabular-nums">{toLimit} days</CardTitle>
                <CardAction>
                  <Badge variant="outline" className="text-[10.5px] font-normal">
                    {M.fmt(L.hardStop)}
                  </Badge>
                </CardAction>
              </CardHeader>
              <CardFooter className="px-4 text-[11px] text-muted-foreground">
                Visible to program manager and leadership only
              </CardFooter>
            </Card>
          )}
        </div>
      </Variant>
      <Variant
        letter="C"
        name="Status-board day bars (dashboard-4)"
        why="One bar per day, the status board's uptime idiom: green on target, amber in the buffer, red beyond; the forecast day is white."
      >
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            <CardDescription className="text-[11px]">What-if scenario</CardDescription>
            <CardTitle className="text-[13px] font-medium">Launch guardrail</CardTitle>
            <CardAction>{scenario}</CardAction>
          </CardHeader>
          <CardContent className="px-4">
            <div className="flex h-8 items-end gap-[3px]">
              {days.map((d) => {
                const fc = d === L.forecast,
                  color = fc
                    ? "#f4f4f4"
                    : d <= L.target
                      ? GREEN
                      : d <= L.bufferEnd
                        ? AMBER
                        : limit && d <= L.hardStop
                          ? RED
                          : "#2c2c2c";
                return (
                  <span
                    key={d}
                    title={M.fmt(d)}
                    className="flex-1 rounded-[2px]"
                    style={{ background: color, height: fc ? 32 : 22, opacity: fc || d <= L.forecast ? 1 : 0.55 }}
                  />
                );
              })}
            </div>
            <div className="mt-2 flex justify-between text-[10.5px] text-muted-foreground tabular-nums">
              <span>{M.fmt(t0)}</span>
              <span>Target {M.fmt(L.target)}</span>
              <span>Buffer {M.fmt(L.bufferEnd)}</span>
              {limit && <span>Limit {M.fmt(L.hardStop)}</span>}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
              <span className="inline-flex items-center gap-1.5">
                <Dot color="#f4f4f4" />
                Forecast {M.fmt(L.forecast)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Dot color={GREEN} />
                On target
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Dot color={AMBER} />
                Buffer · {used} of {L.bufferDays} days used
              </span>
              {limit && (
                <span className="inline-flex items-center gap-1.5">
                  <Dot color={RED} />
                  Beyond buffer · {toLimit} days to the limit
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      </Variant>
    </Family>
  );
}


/*
 * F05 / F06, round 3 (17 Sep 2026): change display as Linear activity rows
 * (shadcn Item), a check-in table (shadcn Table) or section cards with a
 * delta badge; the team map as the builder's layered layout, a Linear-style
 * hub list with dependency chips, or a radial graph. Palette unchanged.
 */
function changeRows(L) {
  const f0 = L.fh5[0],
    fN = L.fh5.at(-1),
    g0 = L.fh21[0],
    gN = L.fh21.at(-1),
    c5 = L.byId["CMT-0005"],
    c21 = L.byId["CMT-0021"];
  return [
    {
      id: "c5",
      title: `${c5.label} ${c5.name}`,
      kind: "Forecast",
      from: M.fmt(f0.forecast),
      to: M.fmt(fN.forecast),
      delta: `+${M.days(f0.forecast, fN.forecast)} days`,
      good: false,
      reason: M.REASON_WORDS[fN.reason],
      by: M.team(c5.owner_team_id)?.manager,
      when: M.fmt(fN.as_of),
      note: `${L.fh5.length} check-ins since ${M.fmt(f0.as_of)}`,
    },
    {
      id: "c21",
      title: `${c21.label} ${c21.name}`,
      kind: "Progress",
      from: `${g0.done} of ${g0.total}%`,
      to: `${gN.done} of ${gN.total}%`,
      delta: `+${gN.done - g0.done} pts`,
      good: true,
      reason: M.REASON_WORDS[gN.reason],
      by: M.team(c21.owner_team_id)?.manager,
      when: M.fmt(gN.as_of),
      note: `forecast unchanged at ${M.fmt(gN.forecast)}`,
    },
    {
      id: "budget",
      title: "Resource plan · indicative labour",
      kind: "Labour",
      from: M.money(L.budget),
      to: M.money(L.budget + L.pendingCost),
      delta: `+${M.money(L.pendingCost)}`,
      good: false,
      reason: "1 decision pending",
      by: M.personas[0].name,
      when: "now",
      note: "40h × $90 × 2 weeks from the What-if request",
    },
  ];
}
function DeltaBadge({ text, good }: any) {
  return (
    <Badge variant="outline" className="text-[10.5px] font-normal tabular-nums" style={{ color: good ? GREEN : AMBER }}>
      {good ? <TrendingUp /> : <ArrowUpRight />}
      {text}
    </Badge>
  );
}
function FamilyF05({ L }: any) {
  const rows = changeRows(L);
  return (
    <Family
      id="F05"
      title="Change display: forecast moves, progress, budget deltas"
      where="Check-in summary sheet (from the Overview and Deliverables), Resource plan card, Inbox decision row. Proposals P11, P2. Built from shadcn Item, Table, Card, Badge, Avatar. Shown at the sheet's real width."
      stack
      narrow
    >
      <Variant
        letter="A"
        name="Linear activity rows (shadcn Item)"
        why="The issue activity feed: who changed what, before → after, the delta badge and the structured reason; time at the right."
      >
        <ItemGroup className="rounded-lg border">
          {rows.map((r, i) => (
            <React.Fragment key={r.id}>
              {i > 0 && <ItemSeparator />}
              <Item size="sm" className="gap-3">
                <ItemMedia>
                  <Avatar className="avatar small">
                    <AvatarFallback>{M.initials(r.by || "?")}</AvatarFallback>
                  </Avatar>
                </ItemMedia>
                <ItemContent className="gap-0.5">
                  <ItemTitle className="block w-auto text-[12.5px] leading-snug font-normal">
                    <span className="font-medium">{r.by}</span>{" "}
                    <span className="text-muted-foreground">updated the {r.kind.toLowerCase()} of</span>{" "}
                    {r.title}
                  </ItemTitle>
                  <ItemDescription className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="tabular-nums">{r.from}</span>
                    <Icon name="ArrowRight" size={12} />
                    <span className="text-foreground tabular-nums">{r.to}</span>
                    <Badge variant="outline" className="text-[10px] font-normal">
                      {r.reason}
                    </Badge>
                  </ItemDescription>
                </ItemContent>
                <ItemActions className="gap-3">
                  <DeltaBadge text={r.delta} good={r.good} />
                  <span className="text-[11px] text-muted-foreground tabular-nums">{r.when}</span>
                </ItemActions>
              </Item>
            </React.Fragment>
          ))}
        </ItemGroup>
      </Variant>
      <Variant
        letter="B"
        name="Check-in table (shadcn Table)"
        why="One row per change: item, what moved, before, after, delta, reason; the construction picked for F01."
      >
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="h-9 px-3 text-[11px]">Item</TableHead>
                <TableHead className="h-9 px-3 text-[11px]">Before</TableHead>
                <TableHead className="h-9 px-3 text-[11px]">Now</TableHead>
                <TableHead className="h-9 px-3 text-[11px]">Δ</TableHead>
                <TableHead className="h-9 px-3 text-[11px]">Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="max-w-[220px] px-3 py-2.5">
                    <div className="truncate text-[12px]" title={r.title}>
                      {r.title}
                    </div>
                    <div className="text-[10.5px] text-muted-foreground">
                      {r.kind} · {r.when}
                    </div>
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-[11.5px] text-muted-foreground tabular-nums">{r.from}</TableCell>
                  <TableCell className="px-3 py-2.5 text-[11.5px] tabular-nums">{r.to}</TableCell>
                  <TableCell className="px-3 py-2.5">
                    <DeltaBadge text={r.delta} good={r.good} />
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-[11px] whitespace-normal text-muted-foreground">{r.reason}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Variant>
      <Variant
        letter="C"
        name="Section cards with a delta badge"
        why="One dashboard-01 card per change: the new value large, the delta in the action slot, before and reason in the footer."
      >
        <div className="grid gap-2">
          {rows.map((r) => (
            <Card key={r.id} className="gap-1 py-3">
              <CardHeader className="px-4">
                <CardDescription className="truncate text-[11px]" title={r.title}>
                  {r.title}
                </CardDescription>
                <CardTitle className="text-lg font-semibold tabular-nums">{r.to}</CardTitle>
                <CardAction>
                  <DeltaBadge text={r.delta} good={r.good} />
                </CardAction>
              </CardHeader>
              <CardFooter className="px-4 text-[11px] text-muted-foreground">
                {r.kind} was {r.from} · {r.reason} · {r.note}
              </CardFooter>
            </Card>
          ))}
        </div>
      </Variant>
    </Family>
  );
}

function FamilyF06({ L }: any) {
  const ids = M.teams.map((t) => t.id),
    nw = (id) => Math.max(72, String(M.team(id)?.name || "").length * 5.6 + 16),
    hubs = [...ids].sort((a, b) => (L.degree[b] || 0) - (L.degree[a] || 0)).slice(0, 2);
  // Layered: depth by the acyclic subset of links, the builder's rule.
  const acyclic = [];
  for (const l of [...L.links].sort((a, b) => b.n - a.n))
    if (!M.createsCycle(acyclic, l.from, l.to)) acyclic.push([l.from, l.to]);
  const depth = Object.fromEntries(ids.map((id) => [id, 0]));
  for (let i = 0; i < ids.length; i++)
    for (const [a, b] of acyclic) depth[b] = Math.max(depth[b], depth[a] + 1);
  const last = Math.max(...Object.values(depth)),
    rows = Array.from({ length: last + 1 }, (_, d) => ids.filter((id) => depth[id] === d)),
    posL = {},
    LW = 760,
    LH = 70 * (last + 1) + 30;
  rows.forEach((row, d) =>
    row.forEach((id, i) => {
      posL[id] = [((i + 1) / (row.length + 1)) * LW, 30 + d * 70];
    }),
  );
  const W = 700,
    H = 400,
    cx = W / 2,
    cy = H / 2,
    rx = 265,
    ry = 150,
    posR = Object.fromEntries(
      ids.map((id, i) => {
        const a = (i / ids.length) * Math.PI * 2 - Math.PI / 2;
        return [id, [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]];
      }),
    );
  const node = (id, xy: number[]) => (
    <g key={id} transform={`translate(${xy[0] - nw(id) / 2},${xy[1] - 12})`}>
      <rect width={nw(id)} height="24" rx="6" className={"node " + (hubs.includes(id) ? "hub " : "") + (L.health[id] || "")} />
      <text x={nw(id) / 2} y="16" textAnchor="middle">
        {M.team(id)?.name}
      </text>
    </g>
  );
  // Hub list: per team, whom it waits on and whom it owes, as chips.
  const waits = (id) => L.links.filter((l) => l.to === id),
    owes = (id) => L.links.filter((l) => l.from === id),
    listed = [...ids].filter((id) => waits(id).length || owes(id).length).sort((a, b) => (L.degree[b] || 0) - (L.degree[a] || 0));
  return (
    <Family
      id="F06"
      title="Team map: who depends on whom"
      where="Dependencies tab, as a Table · Map toggle with the table as default; a node click filters the table. Proposal P9. Built from the builder's layout, shadcn Item + Badge, and an SVG graph. Shown at the card's real width."
      stack
    >
      <Variant
        letter="A"
        name="Layered flow (the builder's layout)"
        why="Teams in rows by handoff depth; arrows read top to bottom like the plan; a dashed amber edge is the changed contract."
      >
        <div className="lab-map">
          <svg viewBox={`0 0 ${LW} ${LH}`}>
            <defs>
              <marker id="lab-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                <path d="M1,1 L7,4 L1,7" fill="none" stroke="#8f8f8f" strokeWidth="1.2" />
              </marker>
            </defs>
            {L.links.map((l) => {
              const [x1, y1] = posL[l.from],
                [x2, y2] = posL[l.to],
                down = y2 > y1;
              return (
                <path
                  key={l.from + l.to}
                  className={"edge" + (l.unagreed ? " unagreed" : "")}
                  d={`M${x1},${y1 + (down ? 12 : -12)} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2 + (down ? -12 : 12)}`}
                  strokeWidth={Math.min(4, 0.8 + l.n)}
                  markerEnd="url(#lab-arrow)"
                />
              );
            })}
            {ids.map((id) => node(id, posL[id]))}
          </svg>
        </div>
        <div className="lab-map-legend">
          <span>rows: handoff depth from the first supplier</span>
          <span>
            <i className="thick" />3+ handoffs
          </span>
          <span>
            <i className="unagreed" />contract not re-agreed
          </span>
          <span>node border: computed team health</span>
        </div>
      </Variant>
      <Variant
        letter="B"
        name="Hub list with dependency chips (shadcn Item + Badge)"
        why="No graph: one row per team, chips for whom it waits on and whom it owes with the handoff count; amber dot for the changed contract."
      >
        <div className="grid grid-cols-2 gap-2">
          {listed.map((id) => (
            <React.Fragment key={id}>
              <Item size="sm" variant="outline" className="gap-3">
                <ItemMedia>
                  <Icon name={M.team(id)?.icon} size={15} />
                </ItemMedia>
                <ItemContent className="gap-1.5">
                  <ItemTitle className="text-[12.5px]">
                    {M.team(id)?.name}
                    <Status value={L.health[id] || "on_plan"} />
                  </ItemTitle>
                  <div className="flex flex-wrap gap-1.5">
                    {waits(id).map((l) => (
                      <Badge key={"w" + l.from} variant="outline" className="gap-1 text-[10.5px] font-normal">
                        <ArrowDownRight />
                        waits on {M.team(l.from)?.name}
                        {l.n > 1 ? ` ×${l.n}` : ""}
                        {l.unagreed && <Dot color={AMBER} />}
                      </Badge>
                    ))}
                    {owes(id).map((l) => (
                      <Badge key={"o" + l.to} variant="outline" className="gap-1 text-[10.5px] font-normal text-muted-foreground">
                        <ArrowUpRight />
                        owes {M.team(l.to)?.name}
                        {l.n > 1 ? ` ×${l.n}` : ""}
                        {l.unagreed && <Dot color={AMBER} />}
                      </Badge>
                    ))}
                  </div>
                </ItemContent>
              </Item>
            </React.Fragment>
          ))}
        </div>
      </Variant>
      <Variant
        letter="C"
        name="Radial graph"
        why="Fourteen teams on a ring; line weight is the number of handoffs; the hubs stand out, the lines cross."
      >
        <div className="lab-map">
          <svg viewBox={`0 0 ${W} ${H}`}>
            {L.links.map((l) => {
              const [x1, y1] = posR[l.from],
                [x2, y2] = posR[l.to];
              return (
                <line
                  key={l.from + l.to}
                  className={"edge" + (l.unagreed ? " unagreed" : "")}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  strokeWidth={Math.min(4, 0.8 + l.n)}
                />
              );
            })}
            {ids.map((id) => node(id, posR[id]))}
          </svg>
        </div>
        <div className="lab-map-legend">
          <span>
            <i />1 handoff
          </span>
          <span>
            <i className="thick" />3+ handoffs
          </span>
          <span>
            <i className="unagreed" />contract not re-agreed
          </span>
        </div>
      </Variant>
    </Family>
  );
}


/*
 * F07 / F08, round 4 (17 Sep 2026): the phase card's team lanes as the
 * board's own bars, a collapsible shadcn Table, or nested Item rows; the
 * person sheet as Linear property rows with shadcn Progress per deliverable,
 * a shadcn Table of assignments, or dashboard-01 section cards. Palette
 * unchanged.
 */
function PhaseHead({ L, done, teams }: any) {
  return (
    <CardHeader className="px-4">
      <CardDescription className="text-[11px]">
        {dayRange(L.phase.planned_start, L.phase.planned_end)} · {done}/{L.phaseItems.length} complete · {teams} teams
      </CardDescription>
      <CardTitle className="text-[13px] font-medium">{L.phase.name}</CardTitle>
      <CardAction>
        <Badge variant="outline" className="text-[10.5px] font-normal">
          <ChevronDown />
          {L.phaseItems.length} deliverables
        </Badge>
      </CardAction>
    </CardHeader>
  );
}
function FamilyF07({ L }: any) {
  if (!L.phase) return null;
  const t0 = M.addDays(
      [L.phase.planned_start, ...L.phaseItems.map((x) => x.c.planned_start)].reduce((a, b) => (b < a ? b : a)),
      -4,
    ),
    t1 = M.addDays(
      [L.phase.planned_end, ...L.phaseItems.map((x) => x.fc)].reduce((a, b) => (b > a ? b : a)),
      4,
    ),
    span = M.days(t0, t1),
    pos = (d) => (M.days(t0, d) / span) * 100,
    mondays = Array.from({ length: span + 1 }, (_, i) => M.addDays(t0, i)).filter(
      (d) => new Date(d + "T12:00:00Z").getUTCDay() === 1,
    ),
    tone = TONES[L.phaseIndex % TONES.length],
    done = L.phaseItems.filter((x) => M.done(x.c)).length,
    teams = new Set(L.phaseItems.map((x) => x.team?.id)).size,
    weeks = (
      <div className="relative mb-2 h-4 border-b border-border text-[10px] text-muted-foreground">
        {mondays.map((d) => (
          <span key={d} className="absolute" style={{ left: `${pos(d)}%` }}>
            M {new Date(d + "T12:00:00Z").getUTCDate()}
          </span>
        ))}
      </div>
    );
  return (
    <Family
      id="F07"
      title="Team lanes inside a phase card on the timeline"
      where="Timeline board; the current phase opens on its lanes by default, others on click. Proposal P7. Built from the board's own bars (TimelineBoard.tsx), shadcn Card, Collapsible, Table, Item."
      stack
    >
      <Variant
        letter="A"
        name="The board's own bars, one lane per deliverable"
        why="The phase card grows; each team's window is a bar on the board's day scale, striped where the forecast runs late."
      >
        {weeks}
        <Card className="gap-3 py-4" style={{ borderLeft: `3px solid ${tone}` }}>
          <PhaseHead L={L} done={done} teams={teams} />
          <CardContent className="px-4">
            <div className="lab-lanes" style={{ borderTop: 0, paddingTop: 0 }}>
              {L.phaseItems.map(({ c, team, level, fc }: any) => (
                <div className="lab-lane" key={c.id}>
                  <span title={c.name}>
                    {team?.name} · {c.label}
                  </span>
                  <div className="lab-lane-track">
                    <div
                      className={"lab-lane-bar " + level}
                      style={{ left: `${pos(c.planned_start)}%`, width: `${Math.max(1.5, pos(c.planned_end) - pos(c.planned_start))}%` }}
                    >
                      {fc <= c.planned_end && <small>{M.fmt(fc)}</small>}
                    </div>
                    {fc > c.planned_end && (
                      <div
                        className="lab-lane-bar late"
                        style={{ left: `${pos(c.planned_end)}%`, width: `${Math.max(1, pos(fc) - pos(c.planned_end))}%` }}
                      >
                        <small>Forecast {M.fmt(fc)}</small>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </Variant>
      <Variant
        letter="B"
        name="Collapsible card with a shadcn Table"
        why="The card header opens a table beneath it: team · deliverable, window, forecast, status; the F01 and F05 construction."
      >
        {weeks}
        <Collapsible defaultOpen>
          <Card className="gap-3 py-4" style={{ borderLeft: `3px solid ${tone}` }}>
            <CollapsibleTrigger asChild>
              <button type="button" className="w-full text-left">
                <PhaseHead L={L} done={done} teams={teams} />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="px-4">
                <div className="overflow-hidden rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="h-8 px-2.5 text-[10.5px]">Team · deliverable</TableHead>
                        <TableHead className="h-8 px-2.5 text-[10.5px]">Window</TableHead>
                        <TableHead className="h-8 px-2.5 text-[10.5px]">Forecast</TableHead>
                        <TableHead className="h-8 px-2.5 text-[10.5px]">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {L.phaseItems.map(({ c, team, level, fc }: any) => (
                        <TableRow key={c.id}>
                          <TableCell className="px-2.5 py-2 text-[11.5px]">
                            {team?.name} · {c.label}
                          </TableCell>
                          <TableCell className="px-2.5 py-2 text-[11px] text-muted-foreground tabular-nums">
                            {M.fmt(c.planned_start)}–{M.fmt(c.planned_end)}
                          </TableCell>
                          <TableCell className="px-2.5 py-2 text-[11px] tabular-nums" style={fc > c.planned_end ? { color: AMBER } : undefined}>
                            {M.fmt(fc)}
                          </TableCell>
                          <TableCell className="px-2.5 py-2">
                            <Status value={level} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      </Variant>
      <Variant
        letter="C"
        name="Nested Item rows"
        why="A shadcn ItemGroup inside the card: one small row per deliverable with team, window and status; no second scale."
      >
        {weeks}
        <Card className="gap-3 py-4" style={{ borderLeft: `3px solid ${tone}` }}>
          <PhaseHead L={L} done={done} teams={teams} />
          <CardContent className="px-4">
            <ItemGroup className="rounded-md border">
              {L.phaseItems.map(({ c, team, level, fc }: any, i) => (
                <React.Fragment key={c.id}>
                  {i > 0 && <ItemSeparator />}
                  <Item size="sm" className="gap-3 py-2">
                    <ItemContent className="gap-0">
                      <ItemTitle className="text-[11.5px]">
                        {team?.name} · {c.label}
                      </ItemTitle>
                      <ItemDescription className="text-[10.5px]">
                        {dayRange(c.planned_start, c.planned_end)}
                        {fc > c.planned_end ? ` · forecast ${M.fmt(fc)}` : ""}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <Status value={level} />
                    </ItemActions>
                  </Item>
                </React.Fragment>
              ))}
            </ItemGroup>
          </CardContent>
        </Card>
      </Variant>
    </Family>
  );
}

function FamilyF08({ L }: any) {
  if (!L.person) return null;
  const m = L.person,
    free = Math.max(0, L.personCap - L.personHours),
    load = Math.round((L.personHours / L.personCap) * 100),
    header = <Person name={m.name} title={`${m.title} · ${m.team.name} · week of ${M.fmt(L.week0)}`} />,
    actions = (
      <ButtonGroup className="mt-3">
        <Button size="sm" variant="outline">
          <Send className="size-3.5" />
          Offer hours to a project
        </Button>
        <Button size="sm" variant="outline">
          <CalendarOff className="size-3.5" />
          Plan cover for leave
        </Button>
      </ButtonGroup>
    ),
    prow = (label, value, tone?) => (
      <div className="grid grid-cols-[120px_1fr] items-center gap-2 py-1.5 text-[11.5px]">
        <span className="text-muted-foreground">{label}</span>
        <span style={tone ? { color: tone } : undefined}>{value}</span>
      </div>
    );
  return (
    <Family
      id="F08"
      title="Person sheet: where the hours go"
      where="Side sheet from a Workload row or an org-chart node; hours for P2, cost only for P1/P3. Proposals P15, P17. Built from shadcn Card, Progress, Table, Item, ButtonGroup. Shown at the sheet's real width."
      stack
      narrow
    >
      <Variant
        letter="A"
        name="Linear property rows + shadcn Progress per deliverable"
        why="Three facts as property rows, then each deliverable with its hours and a progress bar for its share of the week."
      >
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">{header}</CardHeader>
          <CardContent className="px-4">
            <div className="divide-y divide-border">
              {prow("Free this week", `${free}h of ${L.personCap}h`, free ? undefined : AMBER)}
              {prow("Load", `${load}%`)}
              {prow("Upcoming leave", L.personLeave ? `${M.AVAILABILITY_WORDS[L.personLeave.reason]} · ${M.fmt(L.personLeave.from)}–${M.fmt(L.personLeave.to)}` : "None recorded")}
            </div>
            <div className="mt-3 flex flex-col gap-2.5">
              {L.personRows.map((r) => (
                <div key={r.c.id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="truncate">
                      {r.c.label} {r.c.name}
                      <span className="text-muted-foreground"> · {M.team(r.c.owner_team_id)?.name}</span>
                    </span>
                    <span className="tabular-nums">{r.hours}h</span>
                  </div>
                  <Progress value={(r.hours / L.personCap) * 100} />
                </div>
              ))}
            </div>
            {actions}
          </CardContent>
        </Card>
      </Variant>
      <Variant
        letter="B"
        name="shadcn Table of assignments"
        why="Facts in the header, then a table: deliverable, team, hours, share; the row grammar of the Workload grid."
      >
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            {header}
            <CardAction>
              <Badge variant="outline" className="text-[10.5px] font-normal" style={free ? undefined : { color: AMBER }}>
                {free}h free · {load}% load
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="px-4">
            <div className="overflow-hidden rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="h-8 px-2.5 text-[10.5px]">Deliverable</TableHead>
                    <TableHead className="h-8 px-2.5 text-right text-[10.5px]">Hours</TableHead>
                    <TableHead className="h-8 px-2.5 text-[10.5px]">Share</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {L.personRows.map((r) => (
                    <TableRow key={r.c.id}>
                      <TableCell className="max-w-[190px] px-2.5 py-2">
                        <div className="truncate text-[11.5px]">
                          {r.c.label} {r.c.name}
                        </div>
                        <div className="text-[10px] text-muted-foreground">{M.team(r.c.owner_team_id)?.name}</div>
                      </TableCell>
                      <TableCell className="px-2.5 py-2 text-right text-[11.5px] tabular-nums">{r.hours}h</TableCell>
                      <TableCell className="w-[90px] px-2.5 py-2">
                        <Progress value={(r.hours / L.personCap) * 100} />
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell className="px-2.5 py-2 text-[11.5px] text-muted-foreground">Free · not yet allocated</TableCell>
                    <TableCell className="px-2.5 py-2 text-right text-[11.5px] tabular-nums">{free}h</TableCell>
                    <TableCell className="px-2.5 py-2">
                      <Progress value={(free / L.personCap) * 100} />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
            {actions}
          </CardContent>
        </Card>
      </Variant>
      <Variant
        letter="C"
        name="Section cards + Item list"
        why="Three dashboard-01 metric cards (free, load, leave), then a shadcn ItemGroup of the deliverables with their hours."
      >
        <div className="grid grid-cols-3 gap-2">
          <Card className="gap-1 py-3">
            <CardHeader className="px-3">
              <CardDescription className="text-[10.5px]">Free this week</CardDescription>
              <CardTitle className="text-lg font-semibold tabular-nums" style={free ? undefined : { color: AMBER }}>{free}h</CardTitle>
            </CardHeader>
          </Card>
          <Card className="gap-1 py-3">
            <CardHeader className="px-3">
              <CardDescription className="text-[10.5px]">Load</CardDescription>
              <CardTitle className="text-lg font-semibold tabular-nums">{load}%</CardTitle>
            </CardHeader>
          </Card>
          <Card className="gap-1 py-3">
            <CardHeader className="px-3">
              <CardDescription className="text-[10.5px]">Upcoming leave</CardDescription>
              <CardTitle className="text-lg font-semibold tabular-nums">{L.personLeave ? M.fmt(L.personLeave.from) : "None"}</CardTitle>
            </CardHeader>
          </Card>
        </div>
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">{header}</CardHeader>
          <CardContent className="px-4">
            <ItemGroup className="rounded-md border">
              {L.personRows.map((r, i) => (
                <React.Fragment key={r.c.id}>
                  {i > 0 && <ItemSeparator />}
                  <Item size="sm" className="gap-3 py-2">
                    <ItemMedia>
                      <Icon name={M.team(r.c.owner_team_id)?.icon} size={15} />
                    </ItemMedia>
                    <ItemContent className="gap-0">
                      <ItemTitle className="text-[11.5px]">
                        {r.c.label} {r.c.name}
                      </ItemTitle>
                      <ItemDescription className="text-[10.5px]">{M.team(r.c.owner_team_id)?.name}</ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <Badge variant="outline" className="text-[10.5px] font-normal tabular-nums">
                        {r.hours}h
                      </Badge>
                    </ItemActions>
                  </Item>
                </React.Fragment>
              ))}
            </ItemGroup>
            {actions}
          </CardContent>
        </Card>
      </Variant>
    </Family>
  );
}


/*
 * F09 / F10, round 5 (17 Sep 2026): mode switches as shadcn ToggleGroup,
 * Tabs (line variant, the view bar's own) or a ButtonGroup of icon buttons
 * with a Tooltip; the notification as a shadcn Item with a footer line, an
 * Item with recipient avatars and a HoverCard on the rule, or an Alert with
 * a rule badge. Palette unchanged.
 */
function FamilyF09() {
  const pair = (a, b, active = a) => [a, b].map(([key, label, IconC]) => ({ key, label, IconC, active: key === active[0] }));
  const modes = pair(["form", "Form", ListChecks], ["ask", "Ask Ripple", MessageSquare]),
    views = pair(["table", "Table", Table2], ["map", "Map", MapIcon]);
  const Row = ({ label, children }: any) => (
    <div className="flex items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3">
      <span className="text-[11.5px] text-muted-foreground">{label}</span>
      {children}
    </div>
  );
  return (
    <Family
      id="F09"
      title="Mode switches: Form · Ask, Table · Map"
      where="The What-if sheet header (proposal P5, designed now) and the Dependencies card head (P9). Built from shadcn ToggleGroup, Tabs, ButtonGroup, Tooltip, Kbd."
    >
      <Variant
        letter="A"
        name="shadcn ToggleGroup (outline)"
        why="A single-select toggle group with icon and word; the pressed item is filled with the accent grey."
      >
        <div className="flex flex-col gap-3">
          {[
            ["What-if scenario", modes],
            ["Dependencies · 41 connections", views],
          ].map(([label, items]: any) => (
            <Row key={label} label={label}>
              <ToggleGroup type="single" variant="outline" size="sm" value={items.find((i) => i.active).key}>
                {items.map(({ key, label: l, IconC }) => (
                  <ToggleGroupItem key={key} value={key} aria-label={l} className="gap-1.5 px-2.5 text-[11.5px]">
                    <IconC className="size-3.5" />
                    {l}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Row>
          ))}
        </div>
      </Variant>
      <Variant
        letter="B"
        name="shadcn Tabs, line variant"
        why="The view bar's own tab style reused inside the sheet head and the card head, with the shortcut chip the tabs already carry."
      >
        <div className="flex flex-col gap-3">
          {[
            ["What-if scenario", modes],
            ["Dependencies · 41 connections", views],
          ].map(([label, items]: any) => (
            <Row key={label} label={label}>
              <Tabs value={items.find((i) => i.active).key}>
                <TabsList variant="line" className="h-8">
                  {items.map(({ key, label: l, IconC }, i) => (
                    <TabsTrigger key={key} value={key} className="gap-1.5 text-[11.5px]">
                      <IconC className="size-3.5" />
                      {l}
                      <Kbd className="h-4 min-w-4 text-[9.5px]">{i + 1}</Kbd>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </Row>
          ))}
        </div>
      </Variant>
      <Variant
        letter="C"
        name="shadcn ButtonGroup of icon buttons + Tooltip"
        why="Two joined icon buttons; the word lives in a tooltip with the shortcut (shown open on the first)."
      >
        <TooltipProvider>
          <div className="flex flex-col gap-3">
            {[
              ["What-if scenario", modes, true],
              ["Dependencies · 41 connections", views, false],
            ].map(([label, items, showTip]: any) => (
              <Row key={label} label={label}>
                <ButtonGroup>
                  {items.map(({ key, label: l, IconC, active }, i) => (
                    <Tooltip key={key} open={showTip && i === 1 ? true : undefined}>
                      <TooltipTrigger asChild>
                        <Button variant={active ? "secondary" : "outline"} size="icon-sm" aria-label={l}>
                          <IconC className="size-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="flex items-center gap-1.5 text-[11px]">
                        {l}
                        <Kbd>{i + 1}</Kbd>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </ButtonGroup>
              </Row>
            ))}
          </div>
        </TooltipProvider>
      </Variant>
    </Family>
  );
}

function FamilyF10({ L }: any) {
  const rows = L.notif.map(({ e, r }: any) => {
    const teams = r.teamIds.map((id) => M.team(id)).filter(Boolean),
      all = [...teams.map((t) => t.name), ...(r.pm ? ["the program manager"] : []), ...(r.leadership ? ["leadership"] : [])];
    return { e, r, teams, all, icon: e.kind === "handoff" ? Handshake : e.kind === "impediment" ? TriangleAlert : Megaphone, headline: e.kind === "handoff" ? "Contract changed" : e.kind === "impediment" ? "Escalation" : "Change" };
  });
  const actions = (
    <ButtonGroup>
      <Button size="sm" variant="outline">
        Acknowledge
      </Button>
      <Button size="sm" variant="outline">
        Dispute
      </Button>
      <Button size="sm" variant="ghost">
        Open
      </Button>
    </ButtonGroup>
  );
  return (
    <Family
      id="F10"
      title="Notification with its routing rule"
      where="Inbox · Notifications (new list) and the bell; each item says who else received it and why. Proposal P20, events from PKG-0002 status history. Built from shadcn Item, HoverCard, Alert, Badge, Avatar, ButtonGroup. Shown at the Inbox card's real width."
      stack
    >
      <Variant
        letter="A"
        name="shadcn Item with a footer line"
        why="Icon, title, description, actions; the ItemFooter names the recipients and states the rule in one muted line."
      >
        <ItemGroup className="rounded-lg border">
          {rows.map(({ e, r, all, icon: IconC }, i) => (
            <React.Fragment key={e.id}>
              {i > 0 && <ItemSeparator />}
              <Item size="sm" className="gap-3">
                <ItemMedia variant="icon">
                  <IconC />
                </ItemMedia>
                <ItemContent className="gap-0.5">
                  <ItemTitle className="text-[12.5px]">{e.title}</ItemTitle>
                  <ItemDescription className="text-[11px]">
                    {e.detail} · {e.byName} · {fmtAt(e.at)}
                  </ItemDescription>
                </ItemContent>
                <ItemActions>{actions}</ItemActions>
                <ItemFooter className="pl-11 text-[10.5px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Megaphone className="size-3" />
                    Sent to {all.join(", ")} · {r.rule}.
                  </span>
                </ItemFooter>
              </Item>
            </React.Fragment>
          ))}
        </ItemGroup>
      </Variant>
      <Variant
        letter="B"
        name="Recipient avatars + HoverCard on the rule"
        why="An avatar group of the recipients beside the actions; the rule and the full list open in a hover card (shown open on the last item)."
      >
        <ItemGroup className="rounded-lg border">
          {rows.map(({ e, r, teams, all, icon: IconC }, i) => (
            <React.Fragment key={e.id}>
              {i > 0 && <ItemSeparator />}
              <Item size="sm" className="gap-3">
                <ItemMedia variant="icon">
                  <IconC />
                </ItemMedia>
                <ItemContent className="gap-0.5">
                  <ItemTitle className="text-[12.5px]">{e.title}</ItemTitle>
                  <ItemDescription className="text-[11px]">
                    {e.detail} · {e.byName} · {fmtAt(e.at)}
                  </ItemDescription>
                </ItemContent>
                <ItemActions className="gap-3">
                  <HoverCard open={i === rows.length - 1 ? true : undefined} openDelay={100}>
                    <HoverCardTrigger asChild>
                      <button type="button" className="flex items-center gap-2" aria-label="Recipients">
                        <span className="flex -space-x-1">
                          {teams.map((t) => (
                            <Avatar key={t.id} className="size-6 border-2 border-card text-[9px]" title={`${t.manager} · ${t.name}`}>
                              <AvatarFallback>{M.initials(t.manager)}</AvatarFallback>
                            </Avatar>
                          ))}
                          {r.pm && (
                            <Avatar className="size-6 border-2 border-card text-[9px]" title="Program manager">
                              <AvatarFallback>{M.initials(M.personas[0].name)}</AvatarFallback>
                            </Avatar>
                          )}
                        </span>
                        <Badge variant="outline" className="text-[10.5px] font-normal">
                          {all.length} recipients
                        </Badge>
                      </button>
                    </HoverCardTrigger>
                    <HoverCardContent align="end" className="w-80 p-3 text-[11px]">
                      <div className="mb-2 font-medium">Why they received it</div>
                      <p className="text-muted-foreground">{r.rule}.</p>
                      <div className="mt-2 divide-y divide-border">
                        {teams.map((t) => (
                          <div key={t.id} className="flex items-center justify-between py-1.5">
                            <span>{t.manager}</span>
                            <span className="text-muted-foreground">{t.name}</span>
                          </div>
                        ))}
                        {r.pm && (
                          <div className="flex items-center justify-between py-1.5">
                            <span>{M.personas[0].name}</span>
                            <span className="text-muted-foreground">Program manager</span>
                          </div>
                        )}
                      </div>
                    </HoverCardContent>
                  </HoverCard>
                  {actions}
                </ItemActions>
              </Item>
            </React.Fragment>
          ))}
        </ItemGroup>
      </Variant>
      <Variant
        letter="C"
        name="shadcn Alert with a rule badge"
        why="One Alert per notification; the rule that fired is a badge in the description, followed by the actions."
      >
        <div className="flex flex-col gap-2">
          {rows.map(({ e, r, all, icon: IconC, headline }) => (
            <Alert key={e.id}>
              <IconC />
              <AlertTitle>{e.title}</AlertTitle>
              <AlertDescription>
                <p>
                  {e.detail} · {e.byName} · {fmtAt(e.at)}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-[10.5px] font-normal">
                    <ArrowRightLeft />
                    {headline} → {all.join(" + ")}
                  </Badge>
                </div>
                <div className="mt-2">{actions}</div>
              </AlertDescription>
            </Alert>
          ))}
        </div>
      </Variant>
    </Family>
  );
}

export default function DesignLab({ me }: any) {
  const L = useMemo(() => {
    const p = M.baseline(),
      data = p.data,
      cs = data.commitments,
      byId = Object.fromEntries(cs.map((c) => [c.id, c])),
      state0 = { allocations: {} },
      RL = (window as any).RippleLogic,
      RI = (window as any).RippleImpact;
    // F01 — the changed contract (HO-0014 → HO-0015), the one dispute, and a
    // capacity request that exceeds a team's free hours.
    const ho2 = data.handoffs.find((h) => h.id === "HO-0015"),
      ho1 = data.handoffs.find((h) => h.id === "HO-0014"),
      dep = data.dependencies.find((d) => d.id === ho2.dependency_id),
      up = byId[dep.predecessor],
      down = byId[dep.successor],
      events = M.historyEvents(data),
      changed = events.find((e) => e.kind === "handoff" && e.to === "CHANGED"),
      dispute = events.find((e) => e.kind === "ack" && e.to === "DISPUTED"),
      searchCap = M.capacity("search", state0);
    // F02 — three people with real availability and skill records.
    const people = M.teams.flatMap((t) =>
        t.members.map((m) => ({ ...m, team: t })),
      ),
      free = (m) => {
        const d = M.resourceDay(m, M.SNAPSHOT);
        return Math.max(0, Math.round((d.capacity - d.hours) * 5));
      },
      leaveP = people.find((m) =>
        m.availability?.some((a) => a.fraction === 0 && a.to >= M.SNAPSHOT),
      ),
      partP = people.find((m) =>
        m.availability?.some((a) => a.fraction > 0 && a.fraction < 1),
      ),
      expertP = people.find(
        (m) =>
          m.skills?.[0]?.level === "EXPERT" &&
          !m.availability?.length &&
          m !== leaveP,
      ),
      trio = [leaveP, partP, expertP].filter(Boolean);
    // F03 — three gates with different sign-off shapes.
    const gates = ["MS-G2C", "MS-G4", "MS-G2B"]
      .map((id) => data.milestones.find((m) => m.id === id))
      .filter(Boolean)
      .map((ms) => {
        const deps = Object.fromEntries(data.dependencies.map((d) => [d.id, d]));
        return {
          ms,
          so: M.gateSignoffs(ms),
          level: RL.gateStatus(ms, { data }).level,
          blockedBy: data.handoffs.filter((h) => {
            const d = deps[h.dependency_id];
            return (
              h.contract_changed_unagreed &&
              d &&
              (byId[d.successor]?.feeds_milestones || []).includes(ms.id)
            );
          }),
        };
      });
    // F04 — guardrail inputs: target, buffer policy, internal limit (P1/P3
    // only, What-if sheet only), and a scenario that lands inside the buffer.
    const target = p.target,
      hardStop = data.constraints.find((c) => c.kind === "HARD_STOP")?.date_value,
      bufferPct =
        data.constraints.find((c) => c.kind === "BUFFER_POLICY")?.numeric_value ??
        10,
      bufferDays = Math.round((M.days(p.start, target) * bufferPct) / 100),
      bufferEnd = M.addDays(target, bufferDays);
    let scenario = null;
    for (const id of ["CMT-0026", "CMT-0019", "CMT-0005"]) {
      for (const n of [6, 4, 8, 3, 10, 14]) {
        try {
          const r = RI.simulate(
            data,
            id,
            M.addDays(byId[id].latest_update?.forecast || byId[id].planned_end, n),
          );
          if (r.launchAfter > target && r.launchAfter <= bufferEnd) {
            scenario = { ...r, id, n };
            break;
          }
        } catch {}
      }
      if (scenario) break;
    }
    const forecast = scenario?.launchAfter || M.addDays(target, 6),
      scenarioName = scenario
        ? `${byId[scenario.id].label} slips ${scenario.n} days`
        : "illustrative scenario";
    // F05 — real deltas from the check-in trail and the budget.
    const fh5 = M.forecastHistory("CMT-0005"),
      fh21 = M.forecastHistory("CMT-0021"),
      fh7 = M.forecastHistory("CMT-0007"),
      budget = M.budget(p, state0),
      pendingCost = 40 * 90 * 2;
    // F06 — cross-team links between the fourteen functional teams.
    const ct = RL.connectTeams(data, p.teamIds),
      pairs = {};
    for (const e of ct.betweenDeps) {
      const k = e.from_team + ">" + e.to_team;
      pairs[k] = pairs[k] || { from: e.from_team, to: e.to_team, n: 0, unagreed: false };
      pairs[k].n++;
      if (e.handoffs?.some((h) => h.unagreed)) pairs[k].unagreed = true;
    }
    const links = Object.values(pairs) as any[],
      degree = {};
    for (const l of links) {
      degree[l.from] = (degree[l.from] || 0) + l.n;
      degree[l.to] = (degree[l.to] || 0) + l.n;
    }
    const health = Object.fromEntries(
      p.teamIds.map((id) => [id, M.teamHealth(id, data)]),
    );
    // F07 — the phase that holds the per-team test exits.
    const phase = data.phases.find((ph) => ph.id === byId["CMT-0035"]?.phase_id),
      phaseItems = cs
        .filter((c) => c.phase_id === phase?.id && c.state !== "CANCELLED")
        .map((c) => ({
          c,
          team: M.team(c.owner_team_id),
          level: M.status(c, data).level,
          fc: c.latest_update?.forecast || c.planned_end,
        })),
      phaseIndex = [...data.phases]
        .sort((a, b) => a.planned_start.localeCompare(b.planned_start))
        .findIndex((ph) => ph.id === phase?.id);
    // F08 — the person with the most concurrent deliverables this week.
    const week0 = "2027-03-08",
      week1 = "2027-03-12",
      loads = {};
    for (const a of M.ASSIGNMENTS)
      if (a.effective_from <= week1 && a.effective_to >= week0)
        (loads[a.resource_id] = loads[a.resource_id] || []).push(a);
    const personId = Object.entries(loads).sort(
        (x, y) => (y[1] as any[]).length - (x[1] as any[]).length,
      )[0]?.[0],
      person = people.find((m) => m.id === personId),
      personRows = (loads[personId] || []).map((a, i) => ({
        c: byId[a.commitment_id],
        hours: Math.round(a.effort_fraction * 40),
        tone: TONES[i % TONES.length],
      })),
      personCap = person ? M.resourceDay(person, week0).capacity * 5 : 40,
      personHours = personRows.reduce((s, r) => s + r.hours, 0),
      personLeave = person?.availability?.find(
        (a) => a.fraction < 1 && a.to >= M.SNAPSHOT,
      );
    // F10 — two real events and where the routing rule sends them.
    const notif = [changed, events.find((e) => e.kind === "impediment" && e.to === "ESCALATED")]
      .filter(Boolean)
      .map((e) => ({ e, r: M.eventRecipients(e, data) }));
    return {
      p, data, cs, byId, ho1, ho2, up, down, changed, dispute, searchCap, trio, free,
      gates, target, hardStop, bufferPct, bufferDays, bufferEnd, forecast, scenarioName,
      fh5, fh21, fh7, budget, pendingCost, links, degree, health, phase, phaseItems,
      phaseIndex, person, personRows, personCap, personHours, personLeave, notif, week0,
    };
  }, []);

  const canSeeLimit = me?.role !== "P2";
  return (
    <div className="lab">
      <div className="page-heading">
        <div className="heading-copy">
          <div className="eyebrow">DESIGN LAB · ROUND 0 · 17 SEP 2026</div>
          <h1>Component styles for the wireframe build</h1>
          <p>
            Ten element families, each drawn two or three ways over the same
            real records. Pick one letter per family; the pick becomes the
            production component for every proposal that uses it.
          </p>
        </div>
        <Badge variant="secondary">Synthetic demo data · nothing here is stored</Badge>
      </div>
      <div className="lab-intro">
        <Card>
          <strong>How to judge</strong>
          <p>
            Same data, same palette, same type. Only the construction differs:
            container, density, how state is shown, how much a reader gets
            before clicking.
          </p>
        </Card>
        <Card>
          <strong>What is real</strong>
          <p>
            The changed contract, the dispute, gate signers, forecast moves and
            hours all come from the PKG-0002 records joined to the bundle. No
            row is invented for the sheet.
          </p>
        </Card>
        <Card>
          <strong>What is fixed</strong>
          <p>
            Dark theme and palette (D1), white primary action, amber for
            "changed", red for blocked. The internal limit appears only in F04,
            the What-if family, for P1 and P3.
          </p>
        </Card>
      </div>

      <FamilyF01 L={L} />
      <FamilyF02 L={L} />

      <FamilyF03 L={L} />
      <FamilyF04 L={L} canSeeLimit={canSeeLimit} />

      <FamilyF05 L={L} />
      <FamilyF06 L={L} />

      <FamilyF07 L={L} />
      <FamilyF08 L={L} />

      <FamilyF09 />
      <FamilyF10 L={L} />
      <p className="lab-note">
        Icons in this sheet: <FileDiff size={11} /> diff, <Signature size={11} /> sign-off, <Handshake size={11} /> contract.
        Every family is captured by docs/ui-review/tools/capture-lab.mjs; picks are logged in DECISIONS.md.
      </p>
    </div>
  );
}
