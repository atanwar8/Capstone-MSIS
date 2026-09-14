/*
 * ripple.logic.js — honest, live-computed status + what-if ripple.
 * Reference implementation by Juno (regulator). Pure functions, no framework.
 *
 * WHY THIS EXISTS: invariant I-13 forbids any STORED on-track/red/green field.
 * The product's whole reason to exist is the "status light that never turns red."
 * So status MUST be derived in the browser from dates, states, forecasts and
 * impediments — and labelled "computed", never presented as stored data.
 *
 * Usage:
 *   const L = window.RippleLogic;
 *   const status = L.commitmentStatus(cmt, { data, asOf });  // -> {level, reason, computed:true}
 *   const gate   = L.gateStatus(milestone, { data, asOf });
 *   const sim    = L.whatIf(data, { commitmentId, newForecast, asOf }); // downstream ripple
 */
(function (root) {
  "use strict";

  var LEVELS = { DONE: "done", ON_PLAN: "on_plan", AT_RISK: "at_risk", BLOCKED: "blocked", CANCELLED: "cancelled" };

  function d(x) { return x ? new Date(x + (x.length === 10 ? "T00:00:00Z" : "")) : null; }
  function byId(list, key) { var m = {}; (list || []).forEach(function (r) { m[r[key]] = r; }); return m; }

  // Index helpers over the bundle ------------------------------------------
  function indexes(data) {
    return {
      cmt: byId(data.commitments, "id"),
      ms: byId(data.milestones, "id"),
      imp: byId(data.impediments, "id"),
      depsBySucc: group(data.dependencies, "successor"),
      depsByPred: group(data.dependencies, "predecessor"),
      impByCmt: group(data.impediments, "commitment_id"),
      cmtsByMs: feedersByMilestone(data.commitments),
    };
  }
  function group(list, key) {
    var m = {}; (list || []).forEach(function (r) { (m[r[key]] = m[r[key]] || []).push(r); }); return m;
  }
  function feedersByMilestone(cmts) {
    var m = {};
    (cmts || []).forEach(function (c) {
      (c.feeds_milestones || []).forEach(function (msId) { (m[msId] = m[msId] || []).push(c); });
    });
    return m;
  }

  // Per-commitment computed status -----------------------------------------
  // asOf defaults to the package snapshot date.
  function commitmentStatus(cmt, ctx) {
    var data = ctx.data, asOf = d(ctx.asOf || data.meta.snapshot_at);
    var ix = ctx.ix || indexes(data);

    if (cmt.state === "CANCELLED") return mk(LEVELS.CANCELLED, "Commitment cancelled");
    if (cmt.state === "CLOSED") return mk(LEVELS.DONE, "Closed");

    var imps = ix.impByCmt[cmt.id] || [];
    var openBlocker = imps.filter(function (i) { return i.state === "OPEN" && i.kind === "BLOCKER"; });
    if (openBlocker.length) return mk(LEVELS.BLOCKED, "Open blocker: " + openBlocker[0].name, { impediments: openBlocker });

    var reasons = [];
    // forecast slippage
    var fc = cmt.latest_update && cmt.latest_update.forecast ? d(cmt.latest_update.forecast) : null;
    var end = d(cmt.planned_end);
    if (fc && end && fc > end) reasons.push("Forecast " + cmt.latest_update.forecast + " past planned end " + cmt.planned_end);
    // open/escalated risk impediments
    var openRisk = imps.filter(function (i) { return (i.state === "OPEN" || i.state === "ESCALATED") && i.kind === "RISK"; });
    if (openRisk.length) reasons.push("Open risk: " + openRisk[0].name);
    // feeds an overdue, unpassed gate
    (cmt.feeds_milestones || []).forEach(function (msId) {
      var ms = ix.ms[msId];
      if (ms && ms.kind === "GATE" && ms.planned_date && d(ms.planned_date) < asOf && ms.state !== "PASSED") {
        reasons.push("Feeds overdue gate " + (ms.label || ms.id));
      }
    });
    // overdue itself and not delivered/accepted
    if (end && end < asOf && cmt.state !== "DELIVERED" && cmt.state !== "ACCEPTED") {
      reasons.push("Past planned end, not delivered");
    }
    if (reasons.length) return mk(LEVELS.AT_RISK, reasons.join("; "), { impediments: openRisk });

    if (cmt.state === "DELIVERED" || (cmt.state === "ACCEPTED" && cmt.latest_update && cmt.latest_update.total > 0 && cmt.latest_update.done >= cmt.latest_update.total)) return mk(LEVELS.DONE, "Delivered / accepted-and-complete on plan");
    return mk(LEVELS.ON_PLAN, "In window, forecast within planned end");

    function mk(level, reason, extra) { return Object.assign({ level: level, reason: reason, computed: true }, extra || {}); }
  }

  // Gate rollup: worst of its feeder commitments, plus the gate's own overdue state
  function gateStatus(ms, ctx) {
    var data = ctx.data, asOf = d(ctx.asOf || data.meta.snapshot_at);
    var ix = ctx.ix || indexes(data);
    if (ms.state === "PASSED") return { level: LEVELS.DONE, reason: "Passed", computed: true };
    var feeders = ix.cmtsByMs[ms.id] || [];
    var worst = LEVELS.ON_PLAN, worstReason = "All feeders on plan";
    var order = [LEVELS.ON_PLAN, LEVELS.DONE, LEVELS.AT_RISK, LEVELS.BLOCKED];
    feeders.forEach(function (c) {
      var s = commitmentStatus(c, { data: data, asOf: ctx.asOf, ix: ix });
      if (order.indexOf(s.level) > order.indexOf(worst)) { worst = s.level; worstReason = c.label + ": " + s.reason; }
    });
    if (ms.kind === "GATE" && ms.planned_date && d(ms.planned_date) < asOf && ms.state !== "PASSED") {
      return { level: LEVELS.BLOCKED === worst ? LEVELS.BLOCKED : LEVELS.AT_RISK, reason: "Gate overdue (" + ms.planned_date + "); " + worstReason, computed: true, overdue: true };
    }
    return { level: worst, reason: worstReason, computed: true };
  }

  // Launch banner: forecast vs target, vs hard stop (only if persona may see it)
  function launchSummary(data, ctx) {
    ctx = ctx || {};
    var ix = indexes(data), asOf = ctx.asOf || data.meta.snapshot_at;
    var blocked = 0, atRisk = 0, done = 0, onPlan = 0, cancelled = 0;
    data.commitments.forEach(function (c) {
      var s = commitmentStatus(c, { data: data, asOf: asOf, ix: ix });
      if (s.level === LEVELS.BLOCKED) blocked++;
      else if (s.level === LEVELS.AT_RISK) atRisk++;
      else if (s.level === LEVELS.DONE) done++;
      else if (s.level === LEVELS.CANCELLED) cancelled++;
      else onPlan++;
    });
    var target = (data.constraints || []).find(function (c) { return c.kind === "TARGET_DATE"; });
    var hardStop = (data.constraints || []).find(function (c) { return c.kind === "HARD_STOP"; });
    var canSeeHardStop = ctx.persona === "P1" || ctx.persona === "P3";
    return {
      computed: true,
      counts: { blocked: blocked, atRisk: atRisk, onPlan: onPlan, done: done, cancelled: cancelled, total: data.commitments.length },
      targetDate: target ? target.date_value : null,
      hardStopDate: canSeeHardStop && hardStop ? hardStop.date_value : null, // redacted for P2
      hardStopRedacted: !canSeeHardStop,
      asOf: asOf,
    };
  }

  // WHAT-IF: nudge one commitment's forecast; ripple FINISH_TO_START through
  // schedule-bearing dependencies. Returns affected commitments with pushed dates.
  function whatIf(data, opts) {
    var ix = indexes(data);
    var start = ix.cmt[opts.commitmentId];
    if (!start) return { error: "unknown commitment" };
    var newEnd = d(opts.newForecast);
    var origEnd = d(start.planned_end);
    var slipDays = newEnd && origEnd ? Math.round((newEnd - origEnd) / 86400000) : 0;

    var affected = {}; // id -> {pushDays, via}
    var queue = [{ id: opts.commitmentId, end: newEnd, push: slipDays }];
    var guard = 0;
    while (queue.length && guard++ < 5000) {
      var cur = queue.shift();
      (ix.depsByPred[cur.id] || []).forEach(function (dep) {
        if (dep.schedule_bearing === false) return;
        var succ = ix.cmt[dep.successor];
        if (!succ) return;
        var lag = dep.lag_days || 0;
        var push = cur.push; // simple model: full slip + lag propagates
        var prev = affected[succ.id];
        if (!prev || push > prev.pushDays) {
          affected[succ.id] = { pushDays: push + 0, via: dep.id, lag: lag };
          queue.push({ id: succ.id, end: null, push: push });
        }
      });
    }

    // which gates / constraints are threatened
    var threatenedGates = [];
    data.milestones.forEach(function (ms) {
      var feeders = ix.cmtsByMs[ms.id] || [];
      var maxPush = 0;
      feeders.forEach(function (c) { if (affected[c.id]) maxPush = Math.max(maxPush, affected[c.id].pushDays); });
      if (maxPush > 0 && ms.planned_date) {
        threatenedGates.push({ id: ms.id, label: ms.label, name: ms.name, plannedDate: ms.planned_date, pushDays: maxPush });
      }
    });

    var target = (data.constraints || []).find(function (c) { return c.kind === "TARGET_DATE"; });
    var hardStop = (data.constraints || []).find(function (c) { return c.kind === "HARD_STOP"; });
    var canSeeHardStop = opts.persona === "P1" || opts.persona === "P3";
    var maxDownstreamPush = Object.keys(affected).reduce(function (m, k) { return Math.max(m, affected[k].pushDays); }, 0);

    return {
      computed: true,
      source: opts.commitmentId,
      slipDays: slipDays,
      affectedCount: Object.keys(affected).length,
      affected: affected,
      threatenedGates: threatenedGates,
      targetThreatened: slipDays > 0, // any positive slip erodes buffer against target
      hardStopThreatened: canSeeHardStop ? slipDays > 0 : undefined,
      hardStopRedacted: !canSeeHardStop,
      targetDate: target ? target.date_value : null,
      hardStopDate: canSeeHardStop && hardStop ? hardStop.date_value : null,
    };
  }

  // "Needs your attention" — the anti-"green light that never turns red".
  // Returns computed, severity-ranked frictions from the live data.
  function attentionItems(data, ctx) {
    ctx = ctx || {};
    var asOf = ctx.asOf || data.meta.snapshot_at;
    var ix = indexes(data);
    var out = [];
    // open blockers
    (data.impediments || []).forEach(function (im) {
      if (im.kind === "BLOCKER" && im.state === "OPEN")
        out.push({ severity: 3, type: "blocker", ref: im.commitment_id, title: im.name, detail: im.description });
      if (im.kind === "RISK" && im.state === "ESCALATED")
        out.push({ severity: 3, type: "escalated_risk", ref: im.commitment_id, title: im.name, detail: im.description });
      if (im.kind === "RISK" && im.state === "OPEN")
        out.push({ severity: 2, type: "risk", ref: im.commitment_id, title: im.name, detail: im.description });
    });
    // overdue gates
    (data.milestones || []).forEach(function (ms) {
      if (ms.kind === "GATE" && ms.planned_date && d(ms.planned_date) < d(asOf) && ms.state !== "PASSED")
        out.push({ severity: 3, type: "gate_overdue", ref: ms.id, title: "Gate " + (ms.label || ms.id) + " overdue", detail: ms.name + " — due " + ms.planned_date });
    });
    // interface contract changed without re-agreement
    (data.handoffs || []).forEach(function (h) {
      if (h.contract_changed_unagreed)
        out.push({ severity: 3, type: "contract_unagreed", ref: h.id, title: "Interface contract changed, receiver has not re-agreed", detail: h.terms_summary });
    });
    // disputed / pending consumer acknowledgements
    (data.commitments || []).forEach(function (c) {
      (c.consumers || []).forEach(function (cc) {
        if (cc.ack_state === "DISPUTED")
          out.push({ severity: 3, type: "handoff_disputed", ref: c.id, title: (cc.team_name || cc.team_id) + " disputes " + (c.label || c.id), detail: c.name });
        else if (cc.ack_state === "PENDING")
          out.push({ severity: 1, type: "ack_pending", ref: c.id, title: (cc.team_name || cc.team_id) + " has not acknowledged " + (c.label || c.id), detail: c.name });
      });
    });
    // qualified / waived gate outcomes
    (data.approvals || []).forEach(function (a) {
      if (a.outcome === "QUALIFIED" || a.outcome === "WAIVED")
        out.push({ severity: 2, type: "approval_" + a.outcome.toLowerCase(), ref: a.target_id, title: a.outcome + " approval: " + (a.kind || ""), detail: a.rationale });
    });
    out.sort(function (a, b) { return b.severity - a.severity; });
    return { computed: true, asOf: asOf, items: out };
  }

  // CONNECT TEAMS — the core board interaction: pick N teams, see (a) who they
  // are, (b) what they're doing now, (c) how they'd work on a new project.
  // Pure/derived; nothing invented beyond clearly-labelled DRAFT suggestions.
  function connectTeams(data, teamIds, ctx) {
    ctx = ctx || {};
    var ix = indexes(data);
    var set = {}; (teamIds || []).forEach(function (t) { set[t] = true; });
    var teamById = byId(data.teams, "id");

    var teams = (teamIds || []).map(function (id) {
      var t = teamById[id] || { id: id };
      return { id: id, name: t.name, label: t.label, manager: t.manager, capability: t.capability };
    });

    // (b) what each selected team is doing now: its commitments + computed status
    var currentWork = teams.map(function (t) {
      var cmts = data.commitments.filter(function (c) { return c.owner_team_id === t.id; })
        .map(function (c) {
          var s = commitmentStatus(c, { data: data, asOf: ctx.asOf, ix: ix });
          return { id: c.id, label: c.label, name: c.name, state: c.state,
                   window: [c.planned_start, c.planned_end], status: s.level, statusReason: s.reason };
        });
      var imps = data.impediments.filter(function (im) {
        var oc = ix.cmt[im.commitment_id]; return oc && oc.owner_team_id === t.id && (im.state === "OPEN" || im.state === "ESCALATED");
      }).map(function (im) { return { id: im.id, kind: im.kind, name: im.name, state: im.state }; });
      return { team: t, commitments: cmts, openImpediments: imps,
               load: { total: cmts.length,
                       active: cmts.filter(function (c) { return c.state === "IN_PROGRESS" || c.state === "ACCEPTED"; }).length,
                       blocked: cmts.filter(function (c) { return c.status === LEVELS.BLOCKED; }).length,
                       atRisk: cmts.filter(function (c) { return c.status === LEVELS.AT_RISK; }).length } };
    });

    // cross-team links. Resolve each dep -> commitment.owner_team for BOTH ends,
    // then split into INTERNAL (both ends in the picked set) and BOUNDARY (exactly
    // one end in the set) — boundary edges are what this group owes to / waits on
    // teams OUTSIDE the selection (the granularity pain the charter names).
    function edge(dep) {
      var p = ix.cmt[dep.predecessor], s = ix.cmt[dep.successor];
      if (!p || !s) return null;
      var ho = data.handoffs.filter(function (h) { return h.dependency_id === dep.id; });
      return { id: dep.id, from_team: p.owner_team_id, to_team: s.owner_team_id,
               from: dep.predecessor, to: dep.successor, type: dep.type, state: dep.state,
               schedule_bearing: dep.schedule_bearing,
               handoffs: ho.map(function (h) { return { id: h.id, kind: h.kind, state: h.state, unagreed: h.contract_changed_unagreed, terms: h.terms_summary }; }) };
    }
    var betweenDeps = [], boundaryDeps = [];
    data.dependencies.forEach(function (dep) {
      var p = ix.cmt[dep.predecessor], s = ix.cmt[dep.successor];
      if (!p || !s) return;
      var pin = set[p.owner_team_id], sin = set[s.owner_team_id];
      if (pin && sin && p.owner_team_id !== s.owner_team_id) { var e = edge(dep); if (e) betweenDeps.push(e); }
      else if (pin !== sin) {  // exactly one endpoint inside -> boundary
        var b = edge(dep); if (b) { b.direction = sin ? "waiting_on" : "owes_to"; b.outside_team = sin ? p.owner_team_id : s.owner_team_id; boundaryDeps.push(b); }
      }
    });

    // gates fed by 2+ of the selected teams (shared commitments)
    var sharedGates = [];
    data.milestones.forEach(function (ms) {
      var feederTeams = {};
      (ix.cmtsByMs[ms.id] || []).forEach(function (c) { if (set[c.owner_team_id]) feederTeams[c.owner_team_id] = true; });
      if (Object.keys(feederTeams).length >= 2)
        sharedGates.push({ id: ms.id, label: ms.label, name: ms.name, planned_date: ms.planned_date, teams: Object.keys(feederTeams) });
    });

    // (c) how they can work on a NEW project: a labelled DRAFT scaffold.
    var domains = (data.reference.readiness_domains || []).map(function (d2) { return d2.label; });
    var composerDraft = {
      draft: true,
      synthetic: true,
      name: ctx.draftName || "New cross-team workstream",
      team_ids: teamIds,
      suggested_owner_team: teamIds[0] || null,
      // suggested handoffs: a chain across the picked teams (draft only)
      suggested_handoffs: teamIds.slice(0, -1).map(function (t, i) {
        return { from_team: t, to_team: teamIds[i + 1], kind: "INTERFACE_CONTRACT", state: "DRAFT" };
      }),
      note: "Draft only — synthetic. Not a real commitment; demonstrates how the picked teams would connect.",
      readiness_domains_available: domains,
    };

    return { computed: true, teams: teams, currentWork: currentWork,
             betweenDeps: betweenDeps, boundaryDeps: boundaryDeps,
             sharedGates: sharedGates, composerDraft: composerDraft };
  }

  var api = {
    LEVELS: LEVELS,
    indexes: indexes,
    commitmentStatus: commitmentStatus,
    gateStatus: gateStatus,
    launchSummary: launchSummary,
    attentionItems: attentionItems,
    connectTeams: connectTeams,
    whatIf: whatIf,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.RippleLogic = api;
})(typeof window !== "undefined" ? window : this);
