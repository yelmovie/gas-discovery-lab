import {STAGES} from './data.js';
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
// 회차별 증거(2026-12-22): 무게는 넣기(빼기) 전·후, 부피는 처음 조건·바꾼 조건을 잰 순서대로 1회차·2회차…로 읽는다.
// 옛 저장의 증거도 같은 모양(before/after, records)이라 고치지 않고 그대로 읽힌다.
const CONDITION_LABELS={temperature:['차가운 곳','보통 온도','따뜻한 곳'],pressure:['낮은 압력','보통 압력','높은 압력']};
export function evidenceRounds(task,details){
 if(!task||!details||typeof details!=='object')return [];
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
export function validateDelivery(gas,reason,task){if(gas!==task.gas)return {ok:false,kind:'gas'};if(reason!==task.reason)return {ok:false,kind:'reason'};return {ok:true};}
export function validateDevice(design,task){
 if(!['balloon','pump'].includes(design.source))return {ok:false,kind:'source',message:'공기를 보낼 공급부를 골라요.'};
 if(task.requireSource&&design.source!==task.requireSource)return {ok:false,kind:'source',message:'공급부 칸을 살펴봐요. 지금 부품이 공기를 보내는 방식과 의뢰의 조건을 비교해요.'};
 if(!['straight','elbow'].includes(design.pipe))return {ok:false,kind:'pipe',message:'관 그림에서 양끝을 따라가 봐요. 입구에서 출구까지 이어지는지 확인해요.'};
 if(task.requireElbow&&design.pipe!=='elbow')return {ok:false,kind:'route',message:'관 칸의 양끝과 의뢰 그림의 길을 비교해요. 어디에서 방향이 바뀌는지 살펴봐요.'};
 if(!design.nozzle)return {ok:false,kind:'nozzle',message:'공기가 나갈 노즐을 연결해요.'};
 if(design.direction!==task.nozzle)return {ok:false,kind:'direction',message:'시험 그림에서 바람이 나간 방향과 장치가 움직이길 바라는 방향을 비교해요. 방향 버튼을 누르면 바로 다시 시험돼요.'};
 if(!design.valve)return {ok:false,kind:'valve',message:'밸브가 닫혀 있어요. 공기 길을 열어 주세요.'};
 return {ok:true};
}
export function completeStage(save,id){const stage=STAGES.find(s=>s.id===id);if(!stage)return false;const ids=new Set((save.evidence?.[id]||[]).map(e=>e.taskId));return stage.tasks.every(t=>ids.has(t.id));}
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
