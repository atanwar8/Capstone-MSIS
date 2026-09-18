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
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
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

const ICON = {
  handoff: Handshake,
  contract: Handshake,
  impediment: TriangleAlert,
  gate: Flag,
  forecast: TrendingUp,
  ack: Scale,
  decision: Megaphone,
};

export function NotificationList({ p, state, me, update, openCommit }: any) {
  const feed = useMemo(
      () => M.notificationFeed(p.data, state, p.id),
      [p.data, state.notifications, p.id],
    ),
    [mine, setMine] = useState(me.role === "P2"),
    acks = state.acks || {},
    visible = feed.filter((n) => !mine || M.notifiedTo(n, me)),
    pm = M.personas.find((x) => x.role === "P1"),
    lead = M.personas.find((x) => x.role === "P3"),
    act = (n, kind) =>
      update((s) => {
        s.acks = s.acks || {};
        s.acks[n.id] = { state: kind, by: me.name, at: new Date().toISOString() };
      }, `${kind === "ACKNOWLEDGED" ? "Acknowledged" : "Disputed"}: ${n.title}`);
  return (
    <>
      <div className="attention-tools">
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
        <span className="attention-count">
          {visible.length} of {feed.length} · two weeks before the {M.fmt(M.SNAPSHOT)} snapshot and this session
        </span>
      </div>
      <ItemGroup className="notif-list">
        {visible.map((n, i) => {
          const IconC = ICON[n.kind] || Megaphone,
            teams = n.teamIds.map((id) => M.team(id)).filter(Boolean),
            total = teams.length + (n.pm ? 1 : 0) + (n.leadership ? 1 : 0),
            ack = acks[n.id],
            forMe = M.notifiedTo(n, me),
            canAct = me.role !== "P3" && forMe && !ack;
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
                </ItemContent>
                <ItemActions className="notif-actions">
                  <HoverCard openDelay={100}>
                    <HoverCardTrigger asChild>
                      <button type="button" className="notif-recipients" aria-label="Recipients and routing rule">
                        <span className="flex -space-x-1">
                          {teams.map((t) => (
                            <Avatar key={t.id} className="size-6 border-2 border-card text-[9px]" title={`${t.manager} · ${t.name}`}>
                              <AvatarFallback>{M.initials(t.manager)}</AvatarFallback>
                            </Avatar>
                          ))}
                          {n.pm && pm && (
                            <Avatar className="size-6 border-2 border-card text-[9px]" title={`${pm.name} · Program manager`}>
                              <AvatarFallback>{M.initials(pm.name)}</AvatarFallback>
                            </Avatar>
                          )}
                          {n.leadership && lead && (
                            <Avatar className="size-6 border-2 border-card text-[9px]" title={`${lead.name} · Leadership`}>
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
                      <p className="text-muted-foreground">{n.rule}.</p>
                      <div className="mt-2 divide-y divide-border">
                        {teams.map((t) => (
                          <div key={t.id} className="flex items-center justify-between py-1.5">
                            <span>{t.manager}</span>
                            <span className="text-muted-foreground">{t.name}</span>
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
                  {ack ? (
                    <Badge variant="outline" className="text-[10.5px] font-normal">
                      {ack.state === "ACKNOWLEDGED" ? <CircleCheck /> : <Scale />}
                      {M.stateWord(ack.state)} · {ack.by}
                    </Badge>
                  ) : (
                    <ButtonGroup>
                      {canAct && (
                        <Button size="sm" variant="outline" onClick={() => act(n, "ACKNOWLEDGED")}>
                          Acknowledge
                        </Button>
                      )}
                      {canAct && (
                        <Button size="sm" variant="outline" onClick={() => act(n, "DISPUTED")}>
                          Dispute
                        </Button>
                      )}
                      {n.commitId && (
                        <Button size="sm" variant={canAct ? "ghost" : "outline"} onClick={() => openCommit(n.commitId)}>
                          Open
                        </Button>
                      )}
                    </ButtonGroup>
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
