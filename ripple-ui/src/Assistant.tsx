/*
 * Assistant.tsx — a project's Assistant tab (9 Oct 2026). The interface for
 * the AI assistant described in assistant-client.ts; questions go to the
 * backend (POST /api/assistant), which calls an OpenAI-compatible model.
 *
 * Model settings (15 Oct 2026, bring your own key): "Model settings" in the
 * header opens a small form (provider, address, model, API key). What a visitor
 * enters is kept in this browser tab only and sent with each question; "Forget
 * key" removes it. With no key entered, the deployment's own key is used if it
 * has one.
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
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Head, Icon, Person } from "./App";
import * as M from "./model";
import { toast } from "sonner";
import {
  AssistantMessage,
  AssistantStatus,
  ModelSettings,
  PROVIDERS,
  askAssistant,
  assistantStatus,
  movedOff,
  overAllocated,
  readModelSettings,
  saveModelSettings,
} from "./assistant-client";
import { coverSpan, recommendCoverWeeks, requestStaffing, useStaffing } from "./staffing";

export function AssistantPanel({ p, state, me }: any) {
  const over = useMemo(() => overAllocated(p, state), [p, state]),
    // 20 Nov 2026: work a move left waiting on this project (assistant-client.ts movedOff).
    left = useMemo(() => movedOff(p, state), [p, state]),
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
    [status, setStatus] = useState<AssistantStatus>({ configured: false, connected: false, model: null, problem: null }),
    [checking, setChecking] = useState(true),
    [settingsOpen, setSettingsOpen] = useState(false);
  // Whether a model answers, with this tab's key or the deployment's; offline, never.
  const check = async () => {
    setChecking(true);
    const s = await assistantStatus();
    setStatus(s);
    setChecking(false);
    return s;
  };
  useEffect(() => {
    check().then((s) => {
      // No key works yet (none entered, or it was refused): open the settings so
      // the visitor sees where to enter or correct one.
      if (M.LIVE && !s.connected) setSettingsOpen(true);
    });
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
          <div className="assistant-head-tools">
            <span className={"assistant-status" + (status.connected ? " on" : "")}>
              <i />
              {checking
                ? "Checking…"
                : status.connected
                  ? `Connected${status.model ? ` · ${status.model}` : ""}${status.source === "visitor" ? " · your key" : ""}`
                  : "Not connected"}
            </span>
            {M.LIVE && (
              <button className="text-action" aria-expanded={settingsOpen} onClick={() => setSettingsOpen(!settingsOpen)}>
                <Icon name="KeyRound" size={14} />
                Model settings
              </button>
            )}
          </div>
        </Head>
        {settingsOpen && (
          <ModelSettingsForm
            onSaved={async () => {
              const s = await check();
              if (s.connected) {
                toast.success(`Connected${s.model ? ` to ${s.model}` : ""}`);
                setSettingsOpen(false);
              }
            }}
            onForget={() => check()}
          />
        )}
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
        {left.length > 0 && (
          <Card>
            {/*
              20 Nov 2026 (Aryan: "this is moved there, so why don't you request X person
              for X hours"): the work someone's move left waiting here, with the people
              who could take it and one request for every week.
            */}
            <Head title="Work left by a move" subtitle={`${left.length} on this project`} />
            {left.map((o) => (
              <CoverCard
                key={o.person.id}
                p={p}
                state={state}
                me={me}
                requests={requests}
                person={o.person}
                teamId={o.teamId}
                teamName={o.teamName}
                weeks={o.weeks}
                figure={`${o.hours}h on ${o.labels.join(", ")} wait`}
                when={`${o.movedTo ? `Moved to ${o.movedTo}` : "Moved off"} · ${o.weeks.length === 1 ? `week of ${M.fmt(o.week)}` : `${o.weeks.length} weeks from ${M.fmt(o.week)}`}`}
                reason="moved off"
                movedTo={o.movedTo}
              />
            ))}
          </Card>
        )}
        <Card>
          <Head
            title="Over 1 FTE"
            subtitle={over.length ? `${over.length} on this project, next 8 weeks` : "Nobody on this project in the next 8 weeks"}
          />
          {over.map((o) => {
            // 19 Nov 2026 (Aryan): every week this person is over, earliest first, in one request.
            const booked = o.weeks.reduce((n, w) => n + w.booked, 0),
              available = o.weeks.reduce((n, w) => n + w.available, 0);
            return (
              <CoverCard
                key={o.person.id}
                p={p}
                state={state}
                me={me}
                requests={requests}
                person={o.person}
                teamId={o.teamId}
                teamName={o.teamName}
                weeks={o.weeks}
                figure={`${booked}h booked · ${available ? `${available}h available` : "away"}`}
                when={o.weeks.length === 1 ? `Week of ${M.fmt(o.week)}` : `${o.weeks.length} weeks from ${M.fmt(o.week)}`}
              />
            );
          })}
          {!over.length && <div className="empty-inline">Everyone's booked hours fit their available hours.</div>}
        </Card>
        <Card>
          <Head title="How a staffing request works" />
          <ol className="assistant-steps">
            <li>Recommended people have enough free hours in those weeks to take the extra work without going above 1 FTE themselves.</li>
            <li>"Request person" sends a staffing request to that person's team manager, under Staffing requests on their team page.</li>
            <li>Once approved, the person joins the project team for those weeks and their hours show in Team progress and Workload.</li>
          </ol>
        </Card>
      </div>
    </div>
  );
}

/*
 * The visitor's own model settings. Choosing a provider fills its address and
 * a default model; both stay editable. The key field is a password field and
 * the key is never shown again once saved (only "a key is saved for this tab").
 * "Save and connect" stores the settings for this tab and re-checks the
 * connection; the result (connected, or the reason it is not) shows in the
 * header. "Forget key" removes them.
 */
function ModelSettingsForm({ onSaved, onForget }: { onSaved: () => void; onForget: () => void }) {
  const saved = readModelSettings(),
    // The saved key is never put back into the form: the field stays empty
    // and says a key is saved; leaving it empty keeps that key.
    [form, setForm] = useState<ModelSettings>(
      saved ? { ...saved, key: "" } : { provider: PROVIDERS[0].id, base: PROVIDERS[0].base, model: PROVIDERS[0].model, key: "" },
    ),
    provider = PROVIDERS.find((x) => x.id === form.provider) || PROVIDERS[PROVIDERS.length - 1],
    [hasSaved, setHasSaved] = useState(!!saved);
  return (
    <form
      className="assistant-settings"
      onSubmit={(e) => {
        e.preventDefault();
        saveModelSettings({ ...form, key: form.key.trim() || readModelSettings()?.key || "" });
        setForm({ ...form, key: "" });
        setHasSaved(true);
        onSaved();
      }}
    >
      <div className="form-grid">
        <label>
          Provider
          <Select
            value={form.provider}
            onValueChange={(id) => {
              const x = PROVIDERS.find((y) => y.id === id)!;
              setForm({ ...form, provider: id, base: x.base, model: x.model });
            }}
          >
            <SelectTrigger aria-label="Model provider">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PROVIDERS.map((x) => (
                <SelectItem key={x.id} value={x.id}>
                  {x.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label>
          Model
          <Input
            placeholder="The service's model id"
            value={form.model}
            onChange={(e) => setForm({ ...form, model: e.target.value })}
          />
        </label>
      </div>
      <label>
        Address (OpenAI-compatible API)
        <Input
          placeholder="https://…/v1"
          value={form.base}
          onChange={(e) => setForm({ ...form, base: e.target.value })}
        />
      </label>
      <label>
        API key
        <Input
          type="password"
          autoComplete="off"
          placeholder={hasSaved && !form.key ? "A key is saved for this tab" : "Paste your API key"}
          value={form.key}
          onChange={(e) => setForm({ ...form, key: e.target.value })}
        />
      </label>
      <p className="permission-note tight">
        <Icon name="ShieldCheck" size={14} />
        <span>
          {provider.keyHelp}{" "}
          {provider.keyUrl && (
            <>
              <a href={provider.keyUrl} target="_blank" rel="noreferrer">
                Get a key
              </a>
              .{" "}
            </>
          )}
          Your key stays in this browser tab and is sent only with your questions; Ripple never stores it. Closing the tab forgets it.
        </span>
      </p>
      <div className="assistant-settings-actions">
        <Button type="submit" size="sm" disabled={(!form.key.trim() && !hasSaved) || !form.base.trim()}>
          Save and connect
        </Button>
        {hasSaved && (
          <button
            type="button"
            className="text-action"
            onClick={() => {
              saveModelSettings(null);
              setHasSaved(false);
              setForm({ ...form, key: "" });
              onForget();
            }}
          >
            Forget key
          </button>
        )}
      </div>
    </form>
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

/*
 * One person who needs cover (over 1 FTE, away, or moved off; 20 Nov 2026), the
 * people recommended to take their hours across every week (staffing.ts
 * recommendCoverWeeks: none goes above 1 FTE), and "Request person", which sends
 * one staffing request for all those weeks to that person's team manager.
 */
function CoverCard({ p, state, me, requests, person, teamId, teamName, weeks, figure, when, reason, movedTo }: any) {
  const cover = recommendCoverWeeks(person, teamId, weeks, state),
    approved = requests.filter((r: any) => r.forId === person.id && r.projectId === p.id && r.state === "APPROVED");
  return (
    <div className="assistant-over">
      <div className="assistant-over-head">
        <Person name={person.name} title={teamName} small />
        <div className="assistant-over-figures">
          <strong className="amber">{figure}</strong>
          <small>{when}</small>
        </div>
      </div>
      {approved.map((r: any) => (
        <p className="assistant-approved" key={r.id}>
          <Icon name="CircleCheck" size={14} />
          {r.personName} approved for {r.hours}h {coverSpan(r)} by {r.decidedBy}
        </p>
      ))}
      <h4>Recommended to take the {reason === "moved off" ? "waiting" : "extra"} hours</h4>
      {cover.length ? (
        cover.map((c) => {
          const sent = requests.find((r: any) => r.personId === c.person.id && r.forId === person.id && r.projectId === p.id
              && r.from === c.weeks[0].from && r.state !== "DENIED"),
            span = { from: c.weeks[0].from, to: c.weeks[c.weeks.length - 1].to, hours: c.hours, weeks: c.weeks },
            manager = M.team(c.teamId)?.manager;
          return (
            <div className="assistant-candidate" key={c.person.id}>
              <Person
                name={c.person.name}
                title={`${c.person.title} · ${c.teamName}${c.relation ? ` · ${c.relation.toLowerCase()}` : ""}`}
                small
              />
              <small className="assistant-candidate-hours">
                {weeks.length === 1
                  ? `${c.available - c.booked}h free that week · takes ${c.hours}h`
                  : `takes ${c.hours}h in ${c.weeks.length === weeks.length ? `all ${weeks.length} weeks` : `${c.weeks.length} of ${weeks.length} weeks`}`}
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
                      forId: person.id,
                      forName: person.name,
                      ...span,
                      reason,
                      movedTo,
                      requestedBy: me?.name || "The program manager",
                    });
                    toast.success(`Request sent to ${manager}: ${c.person.name}, ${c.hours}h ${coverSpan(span)}`);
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
        <p className="assistant-none">Nobody has enough free hours in those weeks without going above 1 FTE.</p>
      )}
    </div>
  );
}

