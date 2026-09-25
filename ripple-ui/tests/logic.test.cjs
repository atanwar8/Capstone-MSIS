const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context={};vm.createContext(context);
vm.runInContext(fs.readFileSync(__dirname+'/../public/ripple.logic.js','utf8'),context);
vm.runInContext(fs.readFileSync(__dirname+'/../public/impact.js','utf8'),context);
const L=context.RippleLogic;
const {simulate,schedule}=context.RippleImpact;
const source=JSON.parse(fs.readFileSync(__dirname+'/../src/data/ripple.bundle.json','utf8'));
assert.equal(L.commitmentStatus(source.commitments.find(c=>c.id==='CMT-0008'),{data:source}).level,'on_plan','Accepted future work is not completed work');
assert.equal(L.launchSummary(source,{persona:'P2'}).hardStopDate,null,'Team manager cannot see internal hard stop');
assert.equal(L.launchSummary(source,{persona:'P1'}).hardStopDate,'2027-05-14');
const c=(id,start,end)=>({id,name:id,owner_team_id:'team',planned_start:start,planned_end:end,state:'IN_PROGRESS',latest_update:{forecast:end},feeds_milestones:id==='c'?['live']:[]});
const d={commitments:[c('a','2027-01-01','2027-01-05'),c('b','2027-01-10','2027-01-15'),c('c','2027-01-16','2027-01-20'),c('info','2027-01-01','2027-01-03')],dependencies:[{predecessor:'a',successor:'b',schedule_bearing:true,type:'FINISH_TO_START',lag_days:0},{predecessor:'b',successor:'c',schedule_bearing:true,type:'FINISH_TO_START',lag_days:0},{predecessor:'a',successor:'info',schedule_bearing:false,type:'FINISH_TO_START'}],milestones:[{id:'live',name:'Go-live',planned_date:'2027-01-20'}]};
assert.equal(simulate(d,'a','2027-01-07').affected.length,0,'Schedule slack absorbs a two-day change');
const sim=simulate(d,'a','2027-01-12');assert.equal(sim.affected.length,2);assert.equal(sim.launchAfter,'2027-01-23');assert.equal(sim.after.info.end,'2027-01-03','Informational links never propagate');
assert.equal(simulate(d,'a','2027-01-05').affected.length,0,'Unchanged source produces no ripple');
const applied=structuredClone(d);for(const c of applied.commitments)c.latest_update.forecast=sim.after[c.id].end;
assert.equal(schedule(applied).c.end,'2027-01-23','Applying a result does not double-propagate its delay');
const cycle=structuredClone(d);cycle.dependencies.push({predecessor:'c',successor:'a',schedule_bearing:true,type:'FINISH_TO_START'});assert.throws(()=>schedule(cycle),/cycle/);
const fixed=structuredClone(d);fixed.commitments[1].state='CLOSED';assert.equal(simulate(fixed,'a','2027-01-12').affected.length,0,'Completed work is not rescheduled');
const full=simulate(source,'CMT-0005','2027-03-17');assert.ok(full.affected.length>0);assert.ok(full.launchAfter);
// ERD v2, step 5 (25 Sep 2026): the QA and Security managers sign every deploying gate (11 Sep, 22:44), not only release readiness;
// and the buffer policy is hidden from teams like the hard stop (18 Sep, 29:45): a P2 export keeps only constraints marked ALL.
const history=JSON.parse(fs.readFileSync(__dirname+'/../src/data/ripple.history.json','utf8'));
for(const ms of ['MS-G3A','MS-G3B','MS-G4','MS-G5']){const signers=history.role_assignments.filter(a=>a.role==='GATE_APPROVER'&&a.milestone_id===ms).map(a=>a.user_id);assert.ok(signers.includes('USR-018')&&signers.includes('USR-020'),ms+' is signed by the QA and Security managers');}
const p2Export=source.constraints.filter(c=>c.visibility==='ALL');assert.ok(!p2Export.some(c=>c.kind==='BUFFER_POLICY'||c.kind==='HARD_STOP'),'A team manager export carries neither the buffer policy nor the hard stop');
assert.equal(source.constraints.find(c=>c.kind==='BUFFER_POLICY').visibility,'PRIVILEGED','Buffer policy is privileged (18 Sep, 29:45)');
console.log(JSON.stringify({passed:17,sourceCommitments:source.commitments.length,dependencies:source.dependencies.length,baselineScenario:{affected:full.affected.length,launchBefore:full.launchBefore,launchAfter:full.launchAfter}},null,2));
