/* Shared, additive Rush reward rules. No purchases, coins or progress resets. */
(function(root){
 'use strict';
 const cars=['classic','offroad','new','retro','turbo','epic','rally','ion','dune','luna','crown'];
 const rewards=[
  {id:'rush_gp6',stat:'gp6',asset:'fasia_rush_hulk',family:'gos',name:'Hulk Fàsia Rush',title:'GP6 COMPLETAT',condition:'Completa el GP6.',icon:'🏁'},
  {id:'rush_gp7',stat:'gp7',asset:'fasia_rush_serp_desert',family:'serp',name:'Serp pilot del desert',title:'GP7 COMPLETAT',condition:'Completa el GP7.',icon:'🏁'},
  {id:'rush_gp8',stat:'gp8',asset:'fasia_rush_panda',family:'panda',name:'Ós panda Fàsia Rush',title:'GP8 COMPLETAT',condition:'Completa el GP8.',icon:'🏁'},
  {id:'rush_gp9',stat:'gp9',asset:'fasia_rush_gat_nocturn',family:'gat',name:'Gat pilot nocturn',title:'GP9 COMPLETAT',condition:'Completa el GP9.',icon:'🏁'},
  {id:'rush_all_cars',stat:'allCars',asset:'fasia_rush_guepard_mecanic',family:'guepard',name:'Guepard mecànic',title:'GARATGE COMPLET',condition:'Desbloqueja els 11 cotxes (fins al GP10).',icon:'🚗'},
  {id:'rush_gp10',stat:'gp10',asset:'fasia_rush_lleo_campio',family:'lleo',name:'Lleó campió de campions',title:'GP10 COMPLETAT',condition:'Completa el GP10.',icon:'🏆'}
 ];
 const array=x=>Array.isArray(x)?x:[];
 const num=x=>Number.isFinite(Number(x))&&Number(x)>0?Number(x):0;
 function stats(saved={},progress={}){
  const out={...saved};
  const first=new Set(array(progress.firstGpRewards).map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=10));
  const highest=Math.max(0,...Array.from({length:10},(_,i)=>num(saved['gp'+(i+1)])>=1?i+1:0));
  const completed=Math.max(highest,Number.isInteger(Number(progress.garage?.completedGP))&&Number(progress.garage.completedGP)<=10?num(progress.garage.completedGP):0,Number.isInteger(Number(saved.completedGP))&&Number(saved.completedGP)<=10?num(saved.completedGP):0,...first);
  for(let n=1;n<=10;n++)out['gp'+n]=Math.max(num(saved['gp'+n]),completed>=n?1:0);
  const fields={km3:progress.thresholdRuns?.km3,km5:progress.thresholdRuns?.km5,km75:progress.thresholdRuns?.km75,gpCompletions:progress.gpCompletions,totalKm:progress.totalKm,extremePB:progress.extremeRecordBeats,extremeLaps:Math.max(num(progress.extremeRewardedLaps),num(progress.extremeCompletedLapsTotal))};
  for(const [k,v] of Object.entries(fields))out[k]=Math.max(num(saved[k]),num(v));
  out.completedGP=completed;
  // Colour/paint unlocks and selected models are never evidence of owning cars.
  out.allCars=Math.max(num(saved.allCars),completed>=10?1:0);
  return out;
 }
 function localSources(storage,id){
  let progress={},state={};
  try{progress=JSON.parse(storage.getItem('fasia_rush_progress_v1_'+id)||'{}')||{}}catch(_){}
  if(progress.profileId!=null&&String(progress.profileId)!==String(id))progress={};
  try{state=JSON.parse(storage.getItem('fv_challenge_state_'+id)||'{}')||{}}catch(_){}
  return {progress,state};
 }
 function plan(profile,sources={},now=Date.now(),seen=false){
  if(profile.role!=='student')return null;
  const original=profile.challenge_state||{};
  const state=JSON.parse(JSON.stringify(original));
  const saved=state.stats?.rush||{},local=sources.state?.stats?.rush||{};
  const joined={...saved};for(const [k,v] of Object.entries(local))if(typeof v==='number')joined[k]=Math.max(num(saved[k]),num(v));
  const merged=stats(joined,sources.progress||{});
  // Store new evidence only when present; don't touch empty or unrelated profiles.
  if(Object.keys(merged).some(k=>num(merged[k])>num(saved[k]))){state.stats={...state.stats,rush:merged}}
  const completed=array(state.completed).slice(),unlocked=array(state.unlockedExclusives).slice(),owned=array(profile.owned_skins).slice(),pending=array(state.pending).slice();
  let awarded=0,repaired=0;
  for(const r of rewards){
   if(num(merged[r.stat])<1)continue;
   const done=completed.includes(r.id),has=owned.includes(r.asset),unlockedAlready=unlocked.includes(r.asset);
   if(!done){completed.push(r.id);if(!has&&!unlockedAlready&&!pending.some(x=>x.rewardId===r.asset)){pending.push({kind:'challenge',icon:r.icon,title:r.title,text:'Recompensa: '+r.name,rewardId:r.asset,image:'assets/avatars/exclusius/'+r.asset+'.webp',at:now});awarded++}}
   if(!unlockedAlready)unlocked.push(r.asset);
   if(!has){owned.push(r.asset);if(done)repaired++}
  }
  if(JSON.stringify(completed)!==JSON.stringify(array(state.completed)))state.completed=completed;
  if(JSON.stringify(unlocked)!==JSON.stringify(array(state.unlockedExclusives)))state.unlockedExclusives=unlocked;
  if(JSON.stringify(pending)!==JSON.stringify(array(state.pending)))state.pending=pending;
  if(seen)state.rushExpansionNewsSeen=true;
  const body={};if(JSON.stringify(state)!==JSON.stringify(original))body.challenge_state=state;
  if(JSON.stringify(owned)!==JSON.stringify(array(profile.owned_skins)))body.owned_skins=owned;
  return {body,awarded,repaired,state,owned};
 }
 function filter(column,value){return column+'='+(value==null?'is.null':'eq.'+encodeURIComponent(JSON.stringify(value)))}
 async function sync(api,id,sources,seen=false){
  for(let attempt=0;attempt<3;attempt++){
   const rows=await api('profiles?id=eq.'+encodeURIComponent(id)+'&select=id,role,challenge_state,owned_skins');
   const profile=rows?.[0];if(!profile||profile.role!=='student')return null;
   const change=plan(profile,sources,Date.now(),seen);if(!Object.keys(change.body).length)return profile;
   const path='profiles?id=eq.'+encodeURIComponent(id)+'&'+filter('challenge_state',profile.challenge_state)+'&'+filter('owned_skins',profile.owned_skins);
   const updated=await api(path,{method:'PATCH',prefer:'return=representation',body:JSON.stringify(change.body)});
   if(updated?.length)return updated[0];
   // A concurrent write changed the row: reread and rebuild the additive patch.
  }
  throw new Error('El perfil ha canviat durant la sincronització Rush; es tornarà a provar en entrar.');
 }
 const api={cars,rewards,stats,localSources,plan,sync};root.FasiaRushRewards=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
