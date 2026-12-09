"""
Draws diagram 5 (docs/closeout/diagrams/5-data-model.svg): 25 of Ripple's core
tables on a 5 x 5 grid, with a crow's-foot line for each foreign key between them.

The tables, their grid cells and their two-line captions are in `boxes`; the
links are the calls after it (h = horizontal neighbours, v = vertical, d = a
short diagonal between corner neighbours). Captions quote baseline row counts
from `python -m app.cli report`, so update them after a data change.

Usage, from the repository root:
    python3 docs/closeout/tools/gen-data-model.py docs/closeout/diagrams/5-data-model.svg
    docs/closeout/tools/render-svg.sh docs/closeout/diagrams/5-data-model.svg
"""
import sys
X=[40,275,510,745,980]; Y=[100,220,340,460,580]; W=190; H=68
boxes={  # name: (col,row,line1,line2,key)
 'scenarios':(0,0,'What-if plans; nothing','changes until applied',0),
 'projects':(1,0,'2 · Product launch and','Search refresh',0),
 'phases':(2,0,'14 · stages of a project','',0),
 'milestones':(3,0,'15 · gates and milestones;','the launch is one',0),
 'gate_policies':(4,0,'13 · what a gate needs','before it can pass',0),
 'scenario_changes':(0,1,'The edits inside one','scenario (D07)',0),
 'resource_plans':(1,1,"22 · a team's staffing",'for one project',0),
 'deliverables':(2,1,'50 · team commitments;','parent_id = sub-items',1),
 'dependencies':(3,1,'61 · two links each:','upstream and downstream',1),
 'handoffs':(4,1,'19 · what one team hands','the next, versioned',1),
 'staffing_requests':(0,2,'Ask a manager for a','person (D11)',0),
 'allocations':(1,2,'80 · hours a week per','person on a plan (D02)',0),
 'assignments':(2,2,'78 · who works on which','deliverable',0),
 'progress_updates':(3,2,'36 · check-ins; status is','computed, never stored',0),
 'impediments':(4,2,'7 · blockers raised in','a check-in',0),
 'time_off_requests':(0,3,'Ask, then approve or','decline (D11)',0),
 'availability':(1,3,'11 · approved time off','and other absences',0),
 'persons':(2,3,'56 · 55 people and one','capacity pool; the actor',0),
 'role_assignments':(3,3,'54 · who holds which role,','where: the basis of rights',0),
 'approvals':(4,3,'53 · sign-offs by role;','corrections keep history',0),
 'change_log':(0,4,'Every write: who, what','and when (audit trail)',0),
 'person_skills':(1,4,'83 · skills per person','(21 skills)',0),
 'teams':(2,4,'14 · each works to a','calendar',0),
 'calendars':(3,4,'2 · working weeks,','+ 18 holidays (D01)',0),
 'notifications':(4,4,'69 · messages to a','person (D12)',0),
}
def L(n):x,y=X[boxes[n][0]],Y[boxes[n][1]];return x
def T(n):return Y[boxes[n][1]]
def cx(n):return X[boxes[n][0]]+W/2
def cy(n):return Y[boxes[n][1]]+H/2
edges=[]  # (path d, label, lx, ly)
def h(child,parent,dy=0,label=None):  # horizontal neighbours
    y=cy(child)+dy
    if X[boxes[child][0]]>X[boxes[parent][0]]: a,b=L(child),L(parent)+W
    else: a,b=L(child)+W,L(parent)
    edges.append((f'M{a},{y} L{b},{y}',label,(a+b)/2,y-6))
def v(child,parent,dx=0):
    x=cx(child)+dx
    if T(child)>T(parent): a,b=T(child),T(parent)+H
    else: a,b=T(child)+H,T(parent)
    edges.append((f'M{x},{a} L{x},{b}',None,0,0))
def d(child,parent):  # diagonal between corner-adjacent boxes
    cx1,cy1,cx2,cy2=cx(child),cy(child),cx(parent),cy(parent)
    ax=L(child)+(W if cx2>cx1 else 0); ay=T(child)+(H if cy2>cy1 else 0)
    bx=L(parent)+(W if cx1>cx2 else 0); by=T(parent)+(H if cy1>cy2 else 0)
    ax+= -30 if cx2>cx1 else 30; bx+= 30 if cx2>cx1 else -30
    edges.append((f'M{ax},{ay} L{bx},{by}',None,0,0))
h('scenarios','projects'); h('phases','projects'); h('milestones','phases'); h('gate_policies','milestones')
v('scenario_changes','scenarios'); v('resource_plans','projects'); v('deliverables','phases')
h('dependencies','deliverables',-12); h('dependencies','deliverables',4); h('handoffs','dependencies')
d('staffing_requests','resource_plans'); v('allocations','resource_plans'); v('assignments','deliverables')
d('progress_updates','deliverables'); h('impediments','progress_updates')
h('time_off_requests','availability'); h('availability','persons'); d('allocations','persons')
v('assignments','persons'); h('role_assignments','persons'); h('approvals','role_assignments')
d('person_skills','persons'); v('persons','teams'); h('teams','calendars',-10)
# deliverables -> owner team: down the lane between columns 2 and 3
lx=722; y0=T('deliverables')+H-12; y1=T('teams')+H-14
edges.append((f'M{L("deliverables")+W},{y0} L{lx},{y0} L{lx},{y1} L{L("teams")+W},{y1}','owner team',lx+6,437))
o=[]
o.append(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 740" width="1200" height="740" font-family="Inter, -apple-system, 'Helvetica Neue', Arial, sans-serif">
  <defs>
    <marker id="many" viewBox="0 0 12 12" refX="12" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0,6 L12,0 M0,6 L12,6 M0,6 L12,12" stroke="#6f6f6f" stroke-width="1.3" fill="none"/></marker>
    <marker id="one" viewBox="0 0 12 12" refX="12" refY="6" markerWidth="12" markerHeight="12" orient="auto" markerUnits="userSpaceOnUse"><path d="M6,0 L6,12" stroke="#6f6f6f" stroke-width="1.5"/></marker>
    <style>
      .title{{font-size:22px;font-weight:700;fill:#111}}
      .sub{{font-size:13px;fill:#6b6b6b}}
      .n{{font-size:12.5px;font-weight:700;fill:#111;font-family:'SF Mono',Menlo,Consolas,monospace}}
      .s{{font-size:11.5px;fill:#5c5c5c}}
      .l{{font-size:10.5px;fill:#6b6b6b}}
      .box{{fill:#fff;stroke:#cdcdcd;stroke-width:1.2}}
      .key{{fill:#fff8e9;stroke:#efa520;stroke-width:1.3}}
      .e{{stroke:#8a8a8a;stroke-width:1.3;fill:none;marker-start:url(#many);marker-end:url(#one)}}
    </style>
  </defs>
  <rect width="1200" height="740" fill="#fff"/>
  <text x="30" y="40" class="title">Ripple: data model (core tables)</text>
  <text x="30" y="62" class="sub">25 of the 49 tables and how they link. Numbers are baseline row counts. Every table, with its purpose, is listed in guide 4 (Data model).</text>''')
for p,lab,lx_,ly_ in edges:
    o.append(f'  <path d="{p}" class="e"/>')
for n,(c,r,a,b,k) in boxes.items():
    x,y=X[c],Y[r]
    o.append(f'  <rect x="{x}" y="{y}" width="{W}" height="{H}" rx="9" class="{"key" if k else "box"}"/>')
    o.append(f'  <text x="{x+12}" y="{y+23}" class="n">{n}</text>')
    o.append(f'  <text x="{x+12}" y="{y+43}" class="s">{a}</text>')
    if b: o.append(f'  <text x="{x+12}" y="{y+59}" class="s">{b}</text>')
for p,lab,lx_,ly_ in edges:
    if lab: o.append(f'  <text x="{lx_}" y="{ly_}" class="l" text-anchor="{"start" if lab=="owner team" else "middle"}">{lab}</text>')
# legend
o.append('''  <g transform="translate(40,690)">
    <path d="M0,10 L60,10" class="e"/>
    <text x="72" y="14" class="s">many (crow's foot) to one (bar): e.g. many persons belong to one team</text>
    <rect x="560" y="0" width="22" height="20" rx="5" class="key"/>
    <text x="592" y="14" class="s">The commitment graph: the forecast walks it from each team's work to the launch gate</text>
  </g>
</svg>''')
open(sys.argv[1],'w').write('\n'.join(o))
