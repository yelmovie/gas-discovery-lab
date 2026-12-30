import {STAGES} from './data.js';
import {BATHS,filmObservations} from './workshop/rules.js';
const BASE={straight:[1,3],elbow:[0,1]};
const STEPS=[[-1,0],[0,1],[1,0],[0,-1]];
function routePattern(path){
 const types=Array.from({length:9},(_,i)=>i%2?'straight':'elbow'),solved=Array(9).fill(0);
 for(let i=0;i<path.length;i++){
  const cell=path[i],row=Math.floor(cell/3),col=cell%3;
  const side=other=>{const dr=Math.floor(other/3)-row,dc=other%3-col;return STEPS.findIndex(([r,c])=>r===dr&&c===dc);};
  const ends=[i?side(path[i-1]):3,i<path.length-1?side(path[i+1]):1];
  const type=(ends[0]+2)%4===ends[1]?'straight':'elbow';types[cell]=type;
  solved[cell]=[0,1,2,3].find(rotation=>BASE[type].every(port=>ends.includes((port+rotation)%4)));
 }
 return {types,solved};
}
export const PIPE_PATTERNS=[
 {types:['straight','straight','elbow','elbow','straight','straight','elbow','elbow','elbow'],solved:[0,0,2,0,0,1,0,0,0]},
 {types:['elbow','straight','elbow','straight','elbow','elbow','elbow','straight','straight'],solved:[2,0,0,1,0,0,0,0,0]},
 {types:['straight','elbow','straight','straight','elbow','elbow','elbow','straight','elbow'],solved:[0,2,0,0,0,2,0,0,0]},
 {types:['elbow','straight','elbow','elbow','elbow','straight','straight','elbow','straight'],solved:[2,0,0,0,2,0,0,0,0]},
 routePattern([0,1,2,5,4,7,8]),
 routePattern([0,3,6,7,4,5,8]),
 routePattern([0,1,4,3,6,7,8]),
 routePattern([0,3,4,1,2,5,8])
];
export function ports(type,rotation){return BASE[type]?.map(p=>(p+rotation)%4)||[];}
export function createPipePuzzle(pattern){const p=PIPE_PATTERNS[pattern]||PIPE_PATTERNS[0];return p.types.map((type,i)=>({type,rotation:(p.solved[i]+[1,2,1,0,1,2,0,1,1][i])%4}));}
export function tracePipe(cells){
 if(!Array.isArray(cells)||cells.length!==9||cells.some(c=>!BASE[c?.type]||!Number.isInteger(c.rotation)))return {ok:false,path:[],stop:0};
 let cell=0,enter=3;const visited=[];
 for(let count=0;count<20;count++){
  if(visited.includes(cell))return {ok:false,path:visited,stop:cell};
  const connections=ports(cells[cell].type,cells[cell].rotation);
  if(!connections.includes(enter))return {ok:false,path:visited,stop:cell};
  visited.push(cell);const exit=connections.find(d=>d!==enter);
  if(cell===8&&exit===1)return {ok:true,path:visited};
  const row=Math.floor(cell/3),col=cell%3;const [dr,dc]=STEPS[exit];
  const r=row+dr,c=col+dc;if(r<0||r>2||c<0||c>2)return {ok:false,path:visited,stop:cell};
  cell=r*3+c;enter=(exit+2)%4;
 }
 return {ok:false,path:visited,stop:cell};
}
/** 이어진 칸마다 공기가 나가는 쪽(0 위·1 오른쪽·2 아래·3 왼쪽). 바람 방향 화살표에 쓴다(2026-12-22). */
export function flowExits(cells,path){const exits=new Map();let enter=3;for(const cell of path){const exit=ports(cells[cell].type,cells[cell].rotation).find(d=>d!==enter);exits.set(cell,exit);enter=(exit+2)%4;}return exits;}
/** 이어진 관의 이음매 자리(칸 단위: 왼쪽 위 0,0 ~ 오른쪽 아래 3,3). 새는 틈은 이 가운데 한 곳이다(2026-12-25). */
export function pipeJoints(cells,path){const at=(cell,side)=>({x:cell%3+[.5,1,.5,0][side],y:Math.floor(cell/3)+[0,.5,1,.5][side]}),exits=flowExits(cells,path);return [at(path[0],3),...path.map(cell=>at(cell,exits.get(cell)))];}
/** 깃털이 흔들리는 세기(0~1). 틈에서 반 칸 안쪽일 때만 흔들려서 옆 이음매와 헷갈리지 않는다. */
export function leakPull(tip,joint){return Math.max(0,1-Math.hypot(tip.x-joint.x,tip.y-joint.y)/.5);}
// 회차별 증거(2026-12-22): 무게는 넣기(빼기) 전·후, 부피는 처음 조건·바꾼 조건을 잰 순서대로 1회차·2회차…로 읽는다.
// 옛 저장의 증거도 같은 모양(before/after, records)이라 고치지 않고 그대로 읽힌다.
// 공기 공작소(2026-12-24)는 장치를 시험한 차례가 회차다: 무엇을 바꾸었고(label) 어떻게 되었는지(value).
const BOTTLES={S:'작은 병',M:'중간 병',L:'큰 병'},SIDES={left:'왼쪽',right:'오른쪽',front:'우리 쪽'},DEVICES={lift:'풍선 승강기',cannon:'공기 대포',cart:'바람 수레'};
const list=value=>Array.isArray(value)?value.filter(v=>v&&typeof v==='object'):[],turnOf=(n,i)=>Number.isInteger(n)&&n>0?n:i+1;
const ventSeen=({noon,night})=>noon===undefined?`밤에 ${night?'닫혔어요':'열려 있었어요'}`:noon?night===undefined?'한낮에 열렸어요':night?'한낮에 열리고 밤에 닫혔어요':'한낮에 열리고 밤에도 열려 있었어요':`한낮에 덜 열${night===undefined?'렸어요':night?'리고 밤에 닫혔어요':'리고 밤에도 열려 있었어요'}`;
const DEVICE_ROUNDS={
 rocket:d=>list(d.shots).map((s,i)=>({round:turnOf(s.trial,i),label:s.island==='far'?'포포의 섬':'루미의 섬',value:`공기를 ${s.cells}칸까지 누르고 ${s.angle}도로 쏘았어요`})).sort((a,b)=>a.round-b.round),
 film:d=>filmObservations(list(d.observations).map(o=>o.bath)).map(({bath,water,shape},i)=>({round:i+1,label:BATHS[bath].label+' '+water+'℃',value:shape==='out'?'비눗막이 바깥으로 부풀었어요':'비눗막이 안으로 들어갔어요'})),
 vent:d=>list(d.tries).map((t,i)=>({round:turnOf(t.n,i),label:`${BOTTLES[t.bottle]} · 밀대 ${t.rod}cm`,value:ventSeen(t)})),
 car:d=>list(d.runs).map((r,i)=>({round:turnOf(r.n,i),label:`공기 ${r.air}칸 · ${SIDES[r.out]}`,value:r.moved?`자동차가 ${r.moved>0?'오른쪽':'왼쪽'}으로 ${Math.abs(r.moved)}칸 갔어요`:'자동차가 움직이지 않았어요'})),
 core:d=>Array.isArray(d.design?.sites)?[{round:turnOf(d.trials,0),label:'구슬이 코어에 닿은 차례',value:d.design.sites.map(id=>id==='lift'&&d.design.sensor?'센서 승강기':DEVICES[id]).join(' → ')}]:[]
};
const CONDITION_LABELS={temperature:['차가운 곳','보통 온도','따뜻한 곳'],pressure:['낮은 압력','보통 압력','높은 압력']};
export function evidenceRounds(task,details){
 if(!task||!details||typeof details!=='object')return [];
 if(details.device)return DEVICE_ROUNDS[details.device]?.(details)||[];
 const {before,after}=details;
 if(Number.isFinite(before?.mass)&&Number.isFinite(after?.mass)){
  const round=(record,fallback)=>Number.isInteger(record.round)&&record.round>0?record.round:fallback,value=record=>`${record.mass.toFixed(2)} g · 공기 ${record.air}칸`;
  return [{round:round(before,1),label:`공기 ${task.direction>0?'넣기':'빼기'} 전`,value:value(before)},{round:round(after,2),label:`공기 ${task.direction>0?'넣은':'뺀'} 뒤`,value:value(after)}];
 }
 const labels=CONDITION_LABELS[task.mode],baseline=task.baseline??1;
 if(!labels||!Array.isArray(details.records))return [];
 const at=condition=>details.records.findIndex(r=>r?.condition===condition),first=at(baseline),changed=at(task.target);
 if(first<0||changed<0)return [];
 const ratio=Math.round(volumeFor(task.mode,task.target)/volumeFor(task.mode,baseline)*100)/100,place=task.runStage?['산 아래 · ','산꼭대기 · ']:['',''];
 return [{round:first+1,label:place[0]+labels[baseline],value:'처음 부피'},{round:changed+1,label:place[1]+labels[task.target],value:`처음의 ${ratio}배로 ${ratio>1?'커졌어요':'작아졌어요'}`}];
}
export function massFor(air,offset=0){return Math.round((150+air*.08+offset)*100)/100;}
export function compareMeasurements(a,b,task){
 if(!a||!b)return {ok:false,message:'비교할 기록을 두 개 골라 주세요.'};
 if(!a.valid||!b.valid)return {ok:false,message:'수평과 0점을 확인하고 다시 측정해요. 조건이 맞는 기록끼리 골라 주세요.'};
 if(a.jar!==b.jar||a.tare!==b.tare)return {ok:false,message:'같은 용기, 같은 0점에서 측정한 기록을 골라요.'};
 const delta=b.air-a.air;
 if(delta*task.direction<task.minDelta)return {ok:false,message:task.direction>0?'처음 기록을 남긴 뒤 공기를 더 넣고 다시 재어 보아요.':'처음 기록을 남긴 뒤 공기를 빼고 다시 재어 보아요.'};
 return {ok:true,delta:Math.round((b.mass-a.mass)*100)/100};
}
export function volumeFor(mode,condition){return mode==='temperature'?[.72,1,1.3][condition]:[1.35,1,.66][condition];}
export function validVolumePair(records,task){const baseline=task.baseline??1;return baseline!==task.target&&Array.isArray(records)&&records.some(r=>r.condition===baseline)&&records.some(r=>r.condition===task.target);}
// 이전에 고른 기체만 이어서 보여 준다. 이유는 학생이 직접 확인해야 한다.
export function resumeDelivery(task,draft){
 return {selected:draft?.selected===task.gas?task.gas:null,misses:Number.isSafeInteger(draft?.misses)&&draft.misses>0?draft.misses:0};
}
export function validateDelivery(gas,reason,task){if(gas!==task.gas)return {ok:false,kind:'gas'};if(reason!==task.reason)return {ok:false,kind:'reason'};return {ok:true};}
export function completeStage(save,id){const stage=STAGES.find(s=>s.id===id);if(!stage)return false;const ids=new Set((save.evidence?.[id]||[]).map(e=>e.taskId));return stage.tasks.every(t=>ids.has(t.id));}
// 마지막 번호만으로 완료를 판단하지 않는다. 저장된 모든 의뢰가 처음 갖춰진 순간에만 자동 재생한다.
export function stageOutcome(save,stage,index,wasComplete){
 const finished=completeStage(save,stage.id);
 const justFinished=finished&&!wasComplete;
 const nextIndex=finished
  ? (!justFinished&&index+1<stage.tasks.length?index+1:-1)
  : stage.tasks.findIndex(task=>!save.evidence[stage.id].some(record=>record.taskId===task.id));
 const reviewTask=finished&&nextIndex<0?stage.tasks.at(-1):null;
 return {finished,justFinished,nextIndex,reviewTask};
}
export function isStageOpen(save,index){if(!Number.isInteger(index)||index<0||index>=STAGES.length)return false;return save.settings?.adminUnlockAll===true||index===0||completeStage(save,STAGES[index-1].id);}
// Teacher shortcuts: map → (facility intro → 4 tasks) × 5 → finale, one flat path.
export function teacherRoute(route,move){
 const path=[{screen:'map'},...STAGES.flatMap(s=>[{screen:'stage',stageId:s.id},...s.tasks.map((t,index)=>({screen:'activity',stageId:s.id,index}))]),{screen:'finale'}];
 const at=Math.max(0,path.findIndex(p=>p.screen===route.screen&&p.stageId===route.stageId&&(p.index===undefined||p.index===route.index)));
 const stageAt=i=>STAGES.findIndex(s=>s.id===path[i].stageId);
 if(move==='next')return path[Math.min(path.length-1,at+1)];
 if(move==='prev')return path[Math.max(0,at-1)];
 const stage=stageAt(at);
 if(move==='nextStage')return stage+1<STAGES.length?{screen:'stage',stageId:STAGES[stage+1].id}:{screen:'finale'};
 if(move==='prevStage'){if(path[at].screen==='finale')return {screen:'stage',stageId:STAGES.at(-1).id};if(stage<0)return path[0];return {screen:'stage',stageId:STAGES[Math.max(0,stage-1)].id};}
 return route;
}
