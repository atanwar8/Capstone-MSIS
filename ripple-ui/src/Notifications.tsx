/*
 * Notifications.tsx — impact notifications with their routing rule
 * (wireframe proposal P20; built 17 Sep 2026).
 *
 * WHY: the sponsors' worked example (28 Aug) is a team manager who changes a
 * forecast or a contract and the dependent manager who finds out too late.
 * The package already records every such event (PKG-0002 status history and
 * the check-in trail) and carries the consumer acknowledgement states the
 * wireframe's Acknowledge / Dispute buttons write to; what was missing was
 * the feed and the rule that decides who is told.
 *
 * HOW: M.notificationFeed merges the events the history records with the
 * notifications raised in this session (Notify on a contract change …), and
 * M.eventRecipients gives each one its recipients and the reason. The rule
 * (17 Sep evaluation, §3 screen 12): affected managers always; the program
 * manager when a gate, a contract or a gate-feeding forecast moves, or a
 * dispute or escalation is raised; leadership only for decisions. The
 * construction is Aneesh's design-lab pick F10 B: a shadcn Item per
 * notification, the recipients as an avatar group with a count badge, the
 * rule and the full list in a HoverCard. A "Recipient is me" chip shows what
 * the rule routed to the current persona (default on for a team manager).
 * Acknowledge and Dispute are offered to a recipient (P1, P2); P3 is
 * read-only; the answer is stored in state.acks and in the activity log.
 */
import React, { useMemo, useState } from "react";
import {
  Handshake,
  TriangleAlert,
  Flag,
  TrendingUp,
  Scale,
  Megaphone,
  ListFilter,
  CircleCheck,
  CalendarOff,
  Plus,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  HoverCard,
  HoverCardTrigger,
  HoverCardContent,
} from "@/components/ui/hover-card";
import {
  Item,
  ItemMedia,
  ItemContent,
  ItemTitle,
  ItemDescription,
  ItemActions,
  ItemGroup,
  ItemSeparator,
} from "@/components/ui/item";
import * as M from "./model";
import { act as serverAct } from "./api/live";
import { post } from "./api/client";

const ICON = {
  handoff: Handshake,
  contract: Handshake,
  impediment: TriangleAlert,
  gate: Flag,
  forecast: TrendingUp,
  ack: Scale,
  decision: Megaphone,
  // ERD v2 follow-up: a plan that puts a person over capacity.
  capacity: TriangleAlert,
  // Role views: time off a team manager logged (AVAILABILITY change).
  availability: CalendarOff,
};

/*
 * Q10 (Aneesh, 28 Sep 2026): an optional note with an answer. Disputing a
 * notification or declining a budget request stays one click (the accepted
 * Inbox design); "Add a note" opens a one-line field in the row's text
 * column, so the fixed button columns of the c6-11 fix do not move. The note
 * goes with whichever answer is clicked next: the server keeps it with the
 * answer (notifications.respond, approvals.decide_budget), a dispute passes
 * it to the program manager, and a decision passes it to whoever asked.
 * Without a note the recipient reads "No reason given" / "No note given".
 */
export function AnswerNote({ value, onChange, label, placeholder }: any) {
  const [open, setOpen] = useState(!!value);
  if (!open)
    return (
      <button type="button" className="text-action small" onClick={() => setOpen(true)}>
        <Plus size={13} />
        {label}
      </button>
    );
  return (
    <Input
      className="answer-note"
      autoFocus
      maxLength={500}
      value={value || ""}
      placeholder={placeholder}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function NotificationList({ p, state, me, update, openCommit }: any) {
  const feed = useMemo(
      () => M.notificationFeed(p.data, state, p.id),
      [p.data, state.notifications, p.id],
    ),
    [mine, setMine] = useState(me.view === "P2"),
    acks = state.acks || {},
    visible = feed.filter((n) => !mine || M.notifiedTo(n, me)),
    pm = M.personas.find((x) => x.roles.some((r) => r.role === "PROGRAM_MANAGER")),
    lead = M.personas.find((x) => x.roles.some((r) => r.role === "LEADERSHIP")),
    [notes, setNotes] = useState<Record<string, string>>({}),
    act = (n, kind) => {
      // Q10: the optional note typed in the row, if any, travels with the answer.
      const note = (notes[n.id] || "").trim() || null;
      // Stage 3 (D12): acknowledging or disputing is recorded by the server with
      // who and when; a dispute is shown to the program manager and undoes nothing.
      return M.LIVE
        ? serverAct(
            () => post(`/notifications/${n.id}/respond`, { state: kind, note }),
            `${kind === "ACKNOWLEDGED" ? "Acknowledged" : "Disputed"}: ${n.title}`,
          )
        : update((s) => {
            s.acks = s.acks || {};
            s.acks[n.id] = { state: kind, by: me.name, at: new Date().toISOString(), note };
          }, `${kind === "ACKNOWLEDGED" ? "Acknowledged" : "Disputed"}: ${n.title}`);
    };
  return (
    <>
      <div className="attention-tools">
        {/*
          Stage 3 (D12): against the backend the feed is this person's own
          notifications (the server routes and stores one per recipient), so
          the "Recipient" chip has nothing to filter and is not shown.
        */}
        {!M.LIVE && (
        <button
          type="button"
          className={"filter-chip-btn" + (mine ? " active" : "")}
          aria-pressed={mine}
          onClick={() => setMine((v) => !v)}
        >
          <ListFilter className="size-3.5" />
          Recipient
          <small>{mine ? "is" : "is any"}</small>
          {mine && <span>me</span>}
        </button>
        )}
        <span className="attention-count">
          {M.LIVE
            ? `${feed.length} routed to you · from two weeks before the ${M.fmt(M.SNAPSHOT)} snapshot`
            : `${visible.length} of ${feed.length} · two weeks before the ${M.fmt(M.SNAPSHOT)} snapshot and this session`}
        </span>
      </div>
      <ItemGroup className="notif-list">
        {visible.map((n, i) => {
          const IconC = ICON[n.kind] || Megaphone,
            teams = n.teamIds.map((id) => M.team(id)).filter(Boolean),
            // One avatar per person: a manager who runs two functional
            // teams (model.js R-04 split) is one recipient, both teams named.
            people = Object.values(
              teams.reduce((acc, t) => {
                (acc[t.manager] = acc[t.manager] || { name: t.manager, teams: [] }).teams.push(t.name);
                return acc;
              }, {} as Record<string, { name: string; teams: string[] }>),
            ) as { name: string; teams: string[] }[],
            total = people.length + (n.pm ? 1 : 0) + (n.leadership ? 1 : 0),
            shown = people.slice(0, 3),
            more = people.length - shown.length,
            ack = acks[n.id],
            forMe = M.notifiedTo(n, me),
            canAct = M.can(me, "acknowledge") && forMe && !ack;
          return (
            <React.Fragment key={n.id}>
              {i > 0 && <ItemSeparator />}
              <Item size="sm" className="notif-item">
                <ItemMedia variant="icon">
                  <IconC />
                </ItemMedia>
                <ItemContent className="gap-0.5">
                  <ItemTitle className="notif-title">{n.title}</ItemTitle>
                  <ItemDescription className="notif-desc">
                    {[n.detail, n.byName, M.fmt(n.at)].filter(Boolean).join(" · ")}
                  </ItemDescription>
                  {canAct && (
                    <AnswerNote
                      value={notes[n.id]}
                      onChange={(v) => setNotes({ ...notes, [n.id]: v })}
                      label="Add a note"
                      // h48 (intuitiveness pass, 29 Sep 2026): where the note goes for
                      // either answer. services/notifications.py respond keeps it with
                      // the answer (ack_note, shown on this row) and, on a dispute,
                      // sends it to the program manager as the reason.
                      placeholder="Optional; kept with your answer, and sent to the program manager if you dispute"
                    />
                  )}
                  {ack?.note && <p className="decision-note">“{ack.note}”</p>}
                </ItemContent>
                <ItemActions className="notif-actions">
                  <HoverCard openDelay={100}>
                    <HoverCardTrigger asChild>
                      <button type="button" className="notif-recipients" aria-label="Recipients and routing rule">
                        {/*
                          h52 (30 Sep 2026): each recipient is a filled circle with
                          a border in the row's colour, built like the "+N" chip
                          beside it and the Timeline's avatar stack, so the
                          initials read as separate people, not as one word.
                        */}
                        <span className="flex -space-x-1">
                          {shown.map((x) => (
                            <Avatar key={x.name} className="notif-avatar" title={`${x.name} · ${x.teams.join(", ")}`}>
                              <AvatarFallback>{M.initials(x.name)}</AvatarFallback>
                            </Avatar>
                          ))}
                          {more > 0 && (
                            <span className="notif-more" title={people.slice(3).map((x) => x.name).join(", ")}>
                              +{more}
                            </span>
                          )}
                          {n.pm && pm && (
                            <Avatar className="notif-avatar" title={`${pm.name} · Program manager`}>
                              <AvatarFallback>{M.initials(pm.name)}</AvatarFallback>
                            </Avatar>
                          )}
                          {n.leadership && lead && (
                            <Avatar className="notif-avatar" title={`${lead.name} · Leadership`}>
                              <AvatarFallback>{M.initials(lead.name)}</AvatarFallback>
                            </Avatar>
                          )}
                        </span>
                        <Badge variant="outline" className="text-[10.5px] font-normal">
                          {total} recipient{total === 1 ? "" : "s"}
                          {forMe ? " · you" : ""}
                        </Badge>
                      </button>
                    </HoverCardTrigger>
                    <HoverCardContent align="end" className="w-80 p-3 text-[11px]">
                      <div className="mb-2 font-medium">Why they received it</div>
                      <p className="text-muted-foreground">
                        {n.rule.charAt(0).toUpperCase() + n.rule.slice(1)}.
                      </p>
                      <div className="mt-2 divide-y divide-border">
                        {people.map((x) => (
                          <div key={x.name} className="flex items-center justify-between gap-3 py-1.5">
                            <span>{x.name}</span>
                            <span className="text-right text-muted-foreground">{x.teams.join(", ")}</span>
                          </div>
                        ))}
                        {n.pm && pm && (
                          <div className="flex items-center justify-between py-1.5">
                            <span>{pm.name}</span>
                            <span className="text-muted-foreground">Program manager</span>
                          </div>
                        )}
                        {n.leadership && lead && (
                          <div className="flex items-center justify-between py-1.5">
                            <span>{lead.name}</span>
                            <span className="text-muted-foreground">Leadership</span>
                          </div>
                        )}
                      </div>
                    </HoverCardContent>
                  </HoverCard>
                  {/*
                    c6-11 fix (21 Sep 2026, Aneesh's live check): the row is a
                    grid of fixed columns (recipients, then actions) so the
                    badges and the buttons line up down the list whatever the
                    number of avatars or buttons. "Open" sits first in the
                    group at a fixed width and is hidden, not removed, when
                    there is no deliverable to open, so Acknowledge and
                    Dispute keep the same place on every row.
                  */}
                  {ack ? (
                    <Badge variant="outline" className="notif-ack text-[10.5px] font-normal">
                      {ack.state === "ACKNOWLEDGED" ? <CircleCheck /> : <Scale />}
                      {M.stateWord(ack.state)} · {ack.by}
                    </Badge>
                  ) : (
                    <div className="notif-buttons">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="notif-open"
                        style={{ visibility: n.commitId ? "visible" : "hidden" }}
                        onClick={() => n.commitId && openCommit(n.commitId)}
                      >
                        Open
                      </Button>
                      {canAct && (
                        <Button size="sm" variant="secondary" onClick={() => act(n, "ACKNOWLEDGED")}>
                          Acknowledge
                        </Button>
                      )}
                      {canAct && (
                        <Button size="sm" variant="outline" onClick={() => act(n, "DISPUTED")}>
                          Dispute
                        </Button>
                      )}
                    </div>
                  )}
                </ItemActions>
              </Item>
            </React.Fragment>
          );
        })}
      </ItemGroup>
      {!visible.length && (
        <div className="empty-inline">
          {mine
            ? "Nothing was routed to you in this window. Switch the chip to see every notification."
            : "No notifications in this window."}
        </div>
      )}
    </>
  );
}
