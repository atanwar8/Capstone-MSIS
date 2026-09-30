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
function simulate(data,id,newForecast){const source=data.commitments.find(c=>c.id===id);if(!source||!Number.isFinite(ts(newForecast)))throw new Error('Choose a commitment and a valid date.');const before=schedule(data),after=schedule(data,{[id]:newForecast});const affected=data.commitments.filter(c=>c.id!==id&&before[c.id].end!==after[c.id].end).map(c=>({id:c.id,name:c.name,teamId:c.owner_team_id,before:before[c.id].end,after:after[c.id].end,days:Math.round((ts(after[c.id].end)-ts(before[c.id].end))/DAY)}));const gateDates=data.milestones.map(m=>{const feeders=data.commitments.filter(c=>(c.feeds_milestones||[]).includes(m.id));return {id:m.id,name:m.name,planned:m.planned_date,before:date(Math.max(ts(m.planned_date),...feeders.map(c=>ts(before[c.id].end)))),after:date(Math.max(ts(m.planned_date),...feeders.map(c=>ts(after[c.id].end))))};});const launch=gateDates.find(g=>/live|launch/i.test(g.name))||gateDates.at(-1);return {source:id,newForecast,before,after,affected,gates:gateDates,launchBefore:launch?.before,launchAfter:launch?.after};}
const api={schedule,simulate};root.RippleImpact=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
