/* Calendar-day scenario approximation. No resource optimization or AI inference. */
(function(root){
const DAY=86400000,ts=d=>Date.parse(d.slice(0,10)+'T00:00:00Z'),date=n=>new Date(n).toISOString().slice(0,10);
function schedule(data,override={}){
 const by=new Map(data.commitments.map(c=>[c.id,c])),pending=new Set(by.keys()),result={};
 while(pending.size){let advanced=false;
  for(const id of [...pending]){const c=by.get(id),deps=data.dependencies.filter(e=>e.successor===id&&e.schedule_bearing&&e.type==='FINISH_TO_START'&&by.has(e.predecessor));if(deps.some(e=>!result[e.predecessor]))continue;
   const fixed=['CLOSED','DELIVERED','CANCELLED'].includes(c.state);let start=ts(c.planned_start),originalEnd=ts(c.latest_update?.forecast||c.planned_end);const duration=Math.max(DAY,ts(c.planned_end)-start+DAY);
   if(!fixed)for(const dep of deps)start=Math.max(start,ts(result[dep.predecessor].end)+(1+(dep.lag_days||0))*DAY);
   let end=fixed?originalEnd:Math.max(originalEnd,start+duration-DAY);if(override[id])end=Math.max(start,ts(override[id]));
   result[id]={start:date(start),end:date(end)};pending.delete(id);advanced=true;
  }
  if(!advanced)throw new Error('The dependency graph contains a cycle. Review connections before simulating.');
 }
 return result;
}
/* Checkpoint forecasts (19 Nov 2026, the service's schedule.milestone_forecast rule):
   a checkpoint's planned date, pushed by the latest scheduled finish of the work that
   feeds it, and never before a checkpoint planned earlier (go-live cannot come before
   release readiness). Same-day checkpoints do not wait for each other. */
function gateDates(data,scheduled){const ms=[...(data.milestones||[])].sort((a,b)=>a.planned_date<b.planned_date?-1:a.planned_date>b.planned_date?1:(a.id<b.id?-1:1)),out={};
 for(const m of ms){let v=ts(m.planned_date);for(const c of data.commitments)if((c.feeds_milestones||[]).includes(m.id)&&scheduled[c.id])v=Math.max(v,ts(scheduled[c.id].end));
  for(const e of ms)if(e.planned_date<m.planned_date&&out[e.id])v=Math.max(v,ts(out[e.id]));out[m.id]=date(v);}
 return out;}
function simulate(data,id,newForecast){const source=data.commitments.find(c=>c.id===id);if(!source||!Number.isFinite(ts(newForecast)))throw new Error('Choose a commitment and a valid date.');const before=schedule(data),after=schedule(data,{[id]:newForecast});const affected=data.commitments.filter(c=>c.id!==id&&before[c.id].end!==after[c.id].end).map(c=>({id:c.id,name:c.name,teamId:c.owner_team_id,before:before[c.id].end,after:after[c.id].end,days:Math.round((ts(after[c.id].end)-ts(before[c.id].end))/DAY)}));const gb=gateDates(data,before),ga=gateDates(data,after);const gates=data.milestones.map(m=>({id:m.id,name:m.name,planned:m.planned_date,before:gb[m.id],after:ga[m.id]}));const launch=gates.find(g=>/live|launch/i.test(g.name))||gates.at(-1);return {source:id,newForecast,before,after,affected,gates,launchBefore:launch?.before,launchAfter:launch?.after};}
const api={schedule,simulate,gateDates};root.RippleImpact=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
