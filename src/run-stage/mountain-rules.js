// 산길 달리기의 규칙. 화면(three.js)과 떨어진 순수 함수만 둔다.
// 기록되는 부피는 기존 모형 volumeFor의 값뿐이고, 걷는 계산은 결과를 정하지 않는다.
import {volumeFor,validVolumePair} from '../model.js';

/** 산 아래(보통 압력)에서 산꼭대기(낮은 압력)로 가는 의뢰에만 쓴다. 높은 압력은 걸어서 갈 수 있는 높이가 아니다. */
export function supportsRun(task){return task?.runStage===true&&task.mode==='pressure'&&(task.baseline??1)===1&&task.target===0;}

export const PRESSURE_LABELS=['낮은 압력','보통 압력','높은 압력'];
export const MOUNTAIN_HINTS=['기체의 양과 온도는 같게 두고 바깥 압력만 바꿔요.','한 조건만 바꾸고 처음과 나중을 비교해요.','기체가 사라졌는지, 차지하는 공간이 달라졌는지 생각해 봐요.'];
export const PREDICTIONS=[
 {value:'bigger',label:'더 부풀어요'},
 {value:'same',label:'그대로예요'},
 {value:'smaller',label:'줄어들어요'}
];
/** 예상과 견줄 때 쓰는 본 것의 말. */
export const PREDICTION_SEEN={bigger:'봉지가 더 부풀었어요',smaller:'봉지가 줄어들었어요'};
/** 기록한 뒤 먼저 묻는 「본 것」(2026-12-12). 답은 모형에서 읽는다(observedChange). */
export const SEEN_QUESTION='산꼭대기에서 봉지는 처음보다?',SEEN_OPTIONS=[{value:'bigger',label:'더 부풀었어요'},{value:'same',label:'그대로였어요'},{value:'smaller',label:'줄어들었어요'}];
/** 새 상황 질문을 처음 틀렸을 때 다시 볼 곳. 두 번째부터는 의뢰의 retry(녹음 있음), half로 이어진다. */
export const MOUNTAIN_RETRY='산 아래와 산꼭대기의 막대 길이를 다시 비교해요.';
/** 예상과 비교할 결과도 기존 모형에서 읽는다. */
export function observedChange(task){const before=volumeFor(task.mode,task.baseline??1),after=volumeFor(task.mode,task.target);return after>before?'bigger':after<before?'smaller':'same';}

/** 산악 3D·2D가 같은 예상·기록·안전 지점으로 초안을 되살린다. */
export function restoreRun(task,draft){
 const baseline=task.baseline??1,source=draft&&typeof draft==='object'?draft:{};
 const records=Array.isArray(source.records)?source.records.filter(r=>r&&[0,1,2].includes(r.condition)).map(r=>({condition:r.condition,ratio:volumeFor(task.mode,r.condition)})):[];
 if(!records.some(r=>r.condition===baseline))records.unshift({condition:baseline,ratio:volumeFor(task.mode,baseline)});
 const prediction=PREDICTIONS.some(p=>p.value===source.prediction)?source.prediction:null;
 const reached=validVolumePair(records,task);
 const checkpoint=reached?COURSE.checkpoints.length-1:prediction&&Number.isInteger(source.checkpoint)&&source.checkpoint>=0&&source.checkpoint<COURSE.checkpoints.length?source.checkpoint:0;
 return {records,prediction,checkpoint};
}
/** 관측 지점의 '기록'. 기존 화면에서 슬라이더를 놓았을 때와 같은 모양의 기록을 남긴다. */
export function recordStation(state,task,station){
 const condition=stationCondition(task,station);
 if(condition===null||state.records.some(r=>r.condition===condition))return false;
 state.records.push({condition,ratio:volumeFor(task.mode,condition)});return true;
}
export function stationCondition(task,station){return station==='base'?(task.baseline??1):station==='summit'?task.target:null;}
export function readyToCompare(state,task){return validVolumePair(state.records,task);}
/** 관찰 기록과 별도로 도달한 안전 지점을 보존한다. 도달만으로 관찰을 기록하지 않는다. */
export function runDraft(state,task){
 const condition=readyToCompare(state,task)?task.target:(task.baseline??1);
 return {condition,records:state.records.map(r=>({...r})),...(state.prediction?{prediction:state.prediction}:{}),...(state.checkpoint>0?{checkpoint:state.checkpoint}:{})};
}
/** 3D와 2D가 함께 쓰는 관찰·정답 판정. 이동만으로는 완료 증거를 만들 수 없다. */
export function runEvidence(state,task,transfer,misses=0){
 if(!readyToCompare(state,task)||transfer!==task.answer)return null;
 const attempts=(Number.isFinite(misses)?Math.max(0,Math.trunc(misses)):0)+1;
 return {mode:task.mode,records:state.records.map(r=>({...r})),transfer,attempts,firstTry:attempts===1};
}
/** 손에 든 봉지가 보여 주는 부피 비율. 두 관측 지점의 모형 값 사이를 높이에 따라 잇는다(표시용, 기록되지 않는다). */
export function bagRatio(task,heightFraction){
 const t=Math.max(0,Math.min(1,Number(heightFraction)||0)),a=volumeFor(task.mode,task.baseline??1),b=volumeFor(task.mode,task.target);
 return a+(b-a)*t;
}

// ── 코스 ── f는 앞으로 간 거리, x는 좌우, y는 높이.
const wide=2.9;
export const COURSE={
 speed:6,jump:8.6,gravity:26,stepUp:.34,edge:2.7,start:-2.4,end:41.4,fallBelow:-1.5,summit:4.8,
 platforms:[
  {id:'base',f0:-3,f1:5,x0:-wide,x1:wide,top:0,kind:'grass'},
  ...Array.from({length:6},(_,i)=>({id:`step-${i+1}`,f0:5+i,f1:6+i,x0:-wide,x1:wide,top:.3*(i+1),kind:'stone'})),
  {id:'rest',f0:11,f1:17,x0:-wide,x1:wide,top:2.4,kind:'grass'},
  {id:'bridge',f0:17,f1:24,x0:-.95,x1:.95,top:2.4,kind:'log'},
  {id:'meadow',f0:24,f1:34.4,x0:-wide,x1:wide,top:2.4,kind:'grass'},
  {id:'rock-1',f0:29.6,f1:32,x0:-1.5,x1:1.5,top:3.1,kind:'rock'},
  {id:'rock-2',f0:32,f1:34.2,x0:-1.5,x1:1.5,top:3.9,kind:'rock'},
  {id:'summit',f0:34.2,f1:42,x0:-wide,x1:wide,top:4.8,kind:'grass'}
 ],
 // 떨어지면 지나온 마지막 지점으로 돌아와 잠깐 숨을 고른다.
 checkpoints:[{f:0,x:0},{f:13.5,x:0},{f:25.5,x:0},{f:36,x:0}],
 stations:{base:{f0:-3,f1:4.2},summit:{f0:35.4,f1:42}},
 patrol:{f:27.4,x0:-2,x1:2,reach:.75}
};
export function groundAt(x,f,course=COURSE){let top=-Infinity;for(const p of course.platforms)if(f>=p.f0&&f<=p.f1&&x>=p.x0&&x<=p.x1&&p.top>top)top=p.top;return top;}
export function createRunner(course=COURSE,checkpoint=0){const at=course.checkpoints[checkpoint]||course.checkpoints[0];return {x:at.x,f:at.f,y:groundAt(at.x,at.f,course),vy:0,ground:true,checkpoint,falls:0,stun:0};}
export function heightFraction(runner,course=COURSE){return Math.max(0,Math.min(1,runner.y/course.summit));}
export function stationAt(runner,course=COURSE){
 if(!runner.ground)return null;
 for(const [name,zone] of Object.entries(course.stations))if(runner.f>=zone.f0&&runner.f<=zone.f1&&Math.abs(runner.y-groundAt(runner.x,runner.f,course))<.01)return name;
 return null;
}
function stepOnce(r,input,dt,course,events){
 const stunned=r.stun>0;if(stunned)r.stun=Math.max(0,r.stun-dt);
 let ix=stunned?0:Number(input.x)||0,iz=stunned?0:Number(input.f)||0;const length=Math.hypot(ix,iz);if(length>1){ix/=length;iz/=length;}
 // 좌우와 앞뒤를 따로 움직여 벽에 닿아도 미끄러지듯 지나간다.
 for(const [dx,df] of [[ix*course.speed*dt,0],[0,iz*course.speed*dt]]){
  if(!dx&&!df)continue;
  const nx=Math.max(-course.edge,Math.min(course.edge,r.x+dx)),nf=Math.max(course.start,Math.min(course.end,r.f+df)),top=groundAt(nx,nf,course);
  if(top-r.y>course.stepUp)continue;
  r.x=nx;r.f=nf;
  if(r.ground){if(top>-Infinity&&r.y-top<=course.stepUp)r.y=top;else{r.ground=false;r.vy=0;}}
  // 뛰어서 턱에 거의 닿았으면 올려 준다. 발판 속으로 들어가 떨어지는 일이 없다.
  else if(top>r.y){r.y=top;r.vy=0;r.ground=true;events.landed=true;}
 }
 if(r.ground&&input.jump&&!stunned){r.ground=false;r.vy=course.jump;events.jumped=true;}
 if(!r.ground){
  r.vy-=course.gravity*dt;const next=r.y+r.vy*dt,top=groundAt(r.x,r.f,course);
  if(r.vy<=0&&r.y>=top&&next<=top){r.y=top;r.vy=0;r.ground=true;events.landed=true;}else r.y=next;
 }
 if(r.y<course.fallBelow){
  const at=course.checkpoints[r.checkpoint];
  r.x=at.x;r.f=at.f;r.y=groundAt(at.x,at.f,course);r.vy=0;r.ground=true;r.falls++;r.stun=.4;events.respawned=true;
 }
 if(r.ground){for(let i=course.checkpoints.length-1;i>r.checkpoint;i--)if(r.f>=course.checkpoints[i].f){r.checkpoint=i;r.falls=0;events.checkpoint=i;break;}}
}
/** 느린 기기에서도 바닥을 뚫지 않게 한 프레임을 잘게 나눈다(프레임 시간은 0.05초로 자른다). */
export function advanceRunner(runner,input,seconds,course=COURSE){
 const events={},dt=Math.min(.05,Math.max(0,seconds))/5;
 if(dt>0)for(let i=0;i<5;i++)stepOnce(runner,{...input,jump:input.jump&&i===0},dt,course,events);
 return events;
}
/** 앞이 턱에 막혔는지 본다. 뛰면 넘는 턱은 'jump', 뛰어도 못 넘는 벽은 'wall'(바위를 밟고 올라가야 한다). */
export function obstacleAhead(runner,course=COURSE){
 if(!runner.ground)return null;
 const rise=groundAt(runner.x,Math.min(course.end,runner.f+.4),course)-runner.y;
 if(!(rise>course.stepUp))return null;
 return rise<=course.jump*course.jump/(2*course.gravity)+course.stepUp?'jump':'wall';
}
/** 방해꾼에 닿으면 움찔만 한다. 기록·복귀 지점·떨어진 횟수는 바뀌지 않는다. */
export function patrolX(seconds,course=COURSE){const {x0,x1}=course.patrol;return x0+(x1-x0)*(.5-.5*Math.cos(seconds*1.3));}
export function touchPatrol(runner,seconds,course=COURSE){
 const p=course.patrol;
 if(runner.stun>0||Math.abs(runner.f-p.f)>p.reach||Math.abs(runner.x-patrolX(seconds,course))>p.reach||runner.y-groundAt(runner.x,p.f,course)>1)return false;
 runner.stun=.45;return true;
}
