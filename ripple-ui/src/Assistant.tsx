/*
 * Assistant.tsx — a project's Assistant tab (9 Oct 2026). The interface for
 * the AI assistant described in assistant.ts; the model is not connected
 * yet, so a question gets a plain "not connected" reply.
 *
 * Left: the conversation, with example questions. Right: who on this project
 * is booked above 1 FTE (assistant.ts overAllocated) with the people
 * recommended to take the extra hours (staffing.ts recommendCover: none of
 * them goes above 1 FTE), each with "Request person", which sends a staffing
 * request to that person's team manager; and how a request is approved.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Head, Icon, Person } from "./App";
import * as M from "./model";
import { toast } from "sonner";
import { AssistantMessage, AssistantStatus, askAssistant, assistantStatus, overAllocated } from "./assistant-client";
import { recommendCover, requestStaffing, useStaffing } from "./staffing";

export function AssistantPanel({ p, state, me }: any) {
  const over = useMemo(() => overAllocated(p, state), [p, state]),
    first = over[0],
    // A person for the time-off example who is working, not over 1 FTE.
    overIds = new Set(over.map((o) => o.person.id)),
    someone = (Object.values(M.projectStaff(p)) as any[][])
      .flat()
      .find((s) => s.when === "now" && !overIds.has(s.person.id))?.person,
    examples = [
      first
        ? `Who could take some of ${first.person.name}'s work in the week of ${M.fmt(first.week)}?`
        : "Is anyone on this project booked above 1 FTE in the next two months?",
      `What happens if ${someone?.name || "someone on this project"} takes two weeks of PTO from ${M.fmt(M.addDays(M.weekStart(M.SNAPSHOT), 14))}?`,
      "Which phase is most likely to delay the launch, and why?",
    ],
    [messages, setMessages] = useState<AssistantMessage[]>([]),
    [draft, setDraft] = useState(""),
    [busy, setBusy] = useState(false),
    requests = useStaffing().filter((r) => r.projectId === p.id),
    [status, setStatus] = useState<AssistantStatus>({ configured: false, connected: false, model: null, problem: null });
  // Whether the service has a model configured (backend/.env); offline, never.
  useEffect(() => {
    assistantStatus().then(setStatus);
  }, []);

  const send = async (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    const history = [...messages, { role: "user" as const, text: q }];
    setMessages(history);
    setDraft("");
    const reply = await askAssistant(p, state, q, messages);
    setMessages([...history, { role: "assistant", text: reply.text }]);
    setBusy(false);
  };

  return (
    <div className="assistant-layout">
      <Card className="assistant-chat">
        <Head
          title="Assistant"
          subtitle={
            status.connected
              ? `Answers about ${p.name} from its people, hours, phases and dependencies.`
              : status.problem || "Checking the connection…"
          }
        >
          <span className={"assistant-status" + (status.connected ? " on" : "")}>
            <i />
            {status.connected ? `Connected${status.model ? ` · ${status.model}` : ""}` : "Not connected"}
          </span>
        </Head>
        <div className="assistant-thread" aria-live="polite">
          <div className="assistant-msg assistant">
            <p>Ask me about {p.name}, for example:</p>
            <ul>
              <li>who could take the extra hours of someone booked above 1 FTE (the list on the right has the recommendations);</li>
              <li>what happens if someone takes time off or a deliverable slips: the deliverables, phases and dates that move.</li>
            </ul>
          </div>
          {messages.map((m, i) => (
            <div key={i} className={"assistant-msg " + m.role}>
              {m.role === "assistant" ? <Answer text={m.text} /> : <p>{m.text}</p>}
            </div>
          ))}
        </div>
        <div className="assistant-examples">
          {examples.map((e) => (
            <button key={e} className="assistant-example" onClick={() => send(e)} disabled={busy}>
              {e}
            </button>
          ))}
        </div>
        <form
          className="assistant-input"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <Textarea
            id="assistant-question"
            rows={2}
            placeholder="Ask about this project's people, hours or timeline"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(draft);
              }
            }}
          />
          <Button type="submit" disabled={!draft.trim() || busy}>
            <Icon name="Send" />
            Send
          </Button>
        </form>
      </Card>

      <div className="assistant-side">
        <Card>
          <Head
            title="Over 1 FTE"
            subtitle={over.length ? `${over.length} on this project, next 8 weeks` : "Nobody on this project in the next 8 weeks"}
          />
          {over.map((o) => {
            const friday = M.addDays(o.week, 4),
              cover = recommendCover(o.person, o.teamId, o.week, o.booked - o.available, state),
              approved = requests.filter((r) => r.forId === o.person.id && r.from === o.week && r.state === "APPROVED");
            return (
              <div className="assistant-over" key={o.person.id}>
                <div className="assistant-over-head">
                  <Person name={o.person.name} title={o.teamName} small />
                  <div className="assistant-over-figures">
                    <strong className="amber">
                      {o.booked}h booked · {o.available ? `${o.available}h available` : "away"}
                    </strong>
                    <small>
                      Week of {M.fmt(o.week)}
                      {o.weeksOver > 1 ? ` · ${o.weeksOver} weeks over` : ""}
                    </small>
                  </div>
                </div>
                {approved.map((r) => (
                  <p className="assistant-approved" key={r.id}>
                    <Icon name="CircleCheck" size={14} />
                    {r.personName} approved for {r.hours}h that week by {r.decidedBy}
                  </p>
                ))}
                <h4>Recommended to take the extra hours</h4>
                {cover.length ? (
                  cover.map((c) => {
                    const sent = requests.find((r) => r.personId === c.person.id && r.forId === o.person.id && r.from === o.week),
                      manager = M.team(c.teamId)?.manager;
                    return (
                      <div className="assistant-candidate" key={c.person.id}>
                        <Person
                          name={c.person.name}
                          title={`${c.person.title} · ${c.teamName}${c.relation ? ` · ${c.relation.toLowerCase()}` : ""}`}
                          small
                        />
                        <small className="assistant-candidate-hours">
                          {c.available - c.booked}h free that week · takes {c.hours}h
                        </small>
                        <Button
                          size="sm"
                          variant={sent ? "secondary" : "outline"}
                          disabled={!!sent}
                          title={sent ? undefined : `Sends a staffing request to ${manager}`}
                          onClick={async () => {
                            try {
                              await requestStaffing({
                                projectId: p.id,
                                projectName: p.name,
                                personId: c.person.id,
                                personName: c.person.name,
                                teamId: c.teamId,
                                forId: o.person.id,
                                forName: o.person.name,
                                from: o.week,
                                to: friday,
                                hours: c.hours,
                                requestedBy: me?.name || "The program manager",
                              });
                              toast.success(`Request sent to ${manager}: ${c.person.name}, ${c.hours}h in the week of ${M.fmt(o.week)}`);
                            } catch (e: any) {
                              toast.error(e?.message || "The request could not be sent");
                            }
                          }}
                        >
                          {!sent ? "Request person" : sent.state === "PENDING" ? "Requested" : sent.state === "APPROVED" ? "Approved" : "Denied"}
                        </Button>
                      </div>
                    );
                  })
                ) : (
                  <p className="assistant-none">Nobody has enough free hours that week without going above 1 FTE.</p>
                )}
              </div>
            );
          })}
          {!over.length && <div className="empty-inline">Everyone's booked hours fit their available hours.</div>}
        </Card>
        <Card>
          <Head title="How a staffing request works" />
          <ol className="assistant-steps">
            <li>Recommended people have enough free hours that week to take the extra work without going above 1 FTE themselves.</li>
            <li>"Request person" sends a staffing request to that person's team manager, under Staffing requests on their team page.</li>
            <li>Once approved, the person joins the project team for that week and their hours show in Team progress and Workload.</li>
          </ol>
        </Card>
      </div>
    </div>
  );
}

/*
 * A model answer as paragraphs and lists: lines starting with "- ", "* " or
 * "1. " become list items, blank lines separate paragraphs, **text** is bold
 * and *text* italic. Built from text nodes only (no HTML from the model is
 * rendered).
 */
function Answer({ text }: { text: string }) {
  // **bold** and *italic* (or _italic_); everything else stays plain text.
  const bold = (line: string) =>
    line.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\b_[^_]+_\b)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : /^(\*[^*].*\*|_.+_)$/.test(part) ? (
        <em key={i}>{part.slice(1, -1)}</em>
      ) : (
        part
      ),
    );
  // Some answers put list items inline (" * item * item"); start each on its own line.
  const lines = text.replace(/\s+\*\s+(?=\S)/g, "\n* ").split("\n");
  const blocks: React.ReactNode[] = [];
  let list: string[] = [],
    para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push(<p key={blocks.length}>{bold(para.join(" "))}</p>);
    if (list.length)
      blocks.push(
        <ul key={blocks.length}>
          {list.map((l, i) => (
            <li key={i}>{bold(l)}</li>
          ))}
        </ul>,
      );
    para = [];
    list = [];
  };
  for (const raw of lines) {
    const line = raw.trim(),
      item = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (!line) flush();
    else if (item) {
      if (para.length) {
        blocks.push(<p key={blocks.length}>{bold(para.join(" "))}</p>);
        para = [];
      }
      list.push(item[1]);
    } else {
      if (list.length) flush();
      para.push(line);
    }
  }
  flush();
  return <>{blocks}</>;
}
