import {CLIMATE_BASIS} from '../data.js';
// WebGL 없이도 같은 봉지·조건·예상·관찰을 사용하는 산악 관측소.
import {volumeFor} from '../model.js';
import {choices,announce} from '../ui.js';
import {predictionNote,mountTransfer} from '../activities/transfer.js';
import {sound} from '../audio.js';
import {COURSE,PREDICTIONS,PREDICTION_SEEN,PRESSURE_LABELS,MOUNTAIN_HINTS,MOUNTAIN_RETRY,SEEN_QUESTION,SEEN_OPTIONS,observedChange,restoreRun,recordStation,readyToCompare,runDraft,runEvidence} from './mountain-rules.js';

const ART='/assets/run-stage/';
export function mountMountainClassic(host,task,ctx){
 const state=restoreRun(task,ctx.draft),baseline=task.baseline??1;
 let misses=Number.isFinite(ctx.draft?.misses)?Math.max(0,Math.trunc(ctx.draft.misses)):0;
 let phase=readyToCompare(state,task)?'compare':state.prediction?'observe':'predict',completed=false;
 // 2026-12-12: 질문을 틀리면 산꼭대기 기록을 지우고 직접 다시 가서 기록한다(redoing 동안 자동재생은 쉰다).
 let redoing=false,resumeAsk=null,seenDone=false;
 let station=['base','summit'].includes(ctx.draft?.station)&&phase!=='predict'?ctx.draft.station:state.checkpoint===COURSE.checkpoints.length-1?'summit':'base';
 host.innerHTML=`<div class="climate-layout mountain-classic" data-phase="${phase}">
  <section class="lab-panel mountain-observer" aria-label="산 아래와 산꼭대기의 밀봉 봉지">
   <span class="climate-constants">공기 양·온도는 그대로</span>
   <div class="mountain-scene" role="img">
    <img class="mountain-backdrop" src="${ART}mountain-backdrop.webp" alt="">
    <strong class="mountain-place"></strong>
    <figure class="mountain-bag"><img src="${ART}bag-normal.webp" alt="" draggable="false"></figure>
   </div>
   <div class="mountain-stations" role="group" aria-label="관측 지점 고르기">
    <button class="button secondary" data-station="base">산 아래 · 보통 압력</button>
    <button class="button secondary" data-station="summit">산꼭대기 · 낮은 압력</button>
   </div>
   <button class="button primary mountain-record">봉지 크기 기록하기</button>
  </section>
  <aside class="lab-panel mountain-comparison comparison-panel" aria-label="봉지의 예상과 관찰 비교">
   <section class="mountain-predict"><h2>산꼭대기에 가면 봉지는 어떻게 될까요?</h2><div class="mountain-predict-choices"></div></section>
   <div class="volume-records" role="group" aria-label="같은 기준으로 비교한 공기의 부피"></div>
   <p class="mountain-prediction-note"></p>
   <div class="transfer-slot"></div><div class="activity-feedback"></div>
  </aside>
 </div>`;
 const root=host.firstElementChild,predict=root.querySelector('.mountain-predict'),records=root.querySelector('.volume-records'),note=root.querySelector('.mountain-prediction-note'),slot=root.querySelector('.transfer-slot'),recordButton=root.querySelector('.mountain-record');
 const draft=()=>({...runDraft(state,task),station,...(misses?{misses}:{})});
 const save=()=>ctx.saveDraft(draft());
 function guide(){
  if(completed)return;
  if(phase==='predict'){ctx.question?.('예상','산꼭대기에 가면 봉지는 어떻게 될까요?');ctx.guide?.('예상하기','출발 전에 예상 하나를 골라요.',MOUNTAIN_HINTS);ctx.nextAction?.('.mountain-predict .choice-group');}
  else if(phase==='observe'){ctx.question?.('관찰',station==='summit'?'산꼭대기의 봉지 크기를 기록해요.':'산꼭대기로 가서 봉지 크기를 살펴봐요.');ctx.guide?.('봉지 관찰',station==='summit'?'봉지 크기 기록하기를 눌러요.':'산꼭대기 · 낮은 압력을 눌러요.',MOUNTAIN_HINTS);ctx.nextAction?.(station==='summit'?'.mountain-record':'.mountain-stations [data-station="summit"]');}
  else{ctx.guide?.('새 상황에 적용','막대를 보고 골라요.',MOUNTAIN_HINTS);ctx.nextAction?.('.transfer-slot .choice-group');}
 }
 function render(){
  root.dataset.phase=completed?'complete':phase;
  const condition=station==='summit'?task.target:baseline,label=`${station==='summit'?'산꼭대기':'산 아래'} · ${PRESSURE_LABELS[condition]}`;
  root.querySelector('.mountain-place').textContent=label;
  root.querySelector('.mountain-scene').setAttribute('aria-label',`${label}, 밀봉한 봉지의 부피가 ${station==='summit'?'처음보다 커졌어요':'처음 크기예요'}`);
  root.querySelector('.mountain-scene').dataset.station=station;
  root.querySelector('.mountain-bag img').src=ART+(station==='summit'?'bag-puffed.webp':'bag-normal.webp');
  root.querySelector('.mountain-stations').hidden=phase==='predict';
  root.querySelectorAll('.mountain-stations [data-station]').forEach(button=>{button.disabled=phase==='predict'||completed;button.setAttribute('aria-pressed',String(button.dataset.station===station));});
  recordButton.hidden=phase!=='observe'||station!=='summit';recordButton.disabled=completed;
  predict.hidden=phase!=='predict';
  records.hidden=phase!=='compare';note.hidden=phase!=='compare'||!state.prediction||!seenDone;
  slot.hidden=phase!=='compare';
  if(phase==='compare')renderCompare();
  guide();
 }
 function visit(next){
  if(completed||phase==='predict')return;
  station=next;
  if(station==='summit')state.checkpoint=COURSE.checkpoints.length-1;
  sound('rotate');save();render();
 }
 root.querySelectorAll('.mountain-stations [data-station]').forEach(button=>button.onclick=()=>visit(button.dataset.station));
 root.querySelector('.mountain-predict-choices').append(choices(PREDICTIONS,value=>{
  if(phase!=='predict')return;
  state.prediction=value;phase='observe';sound();save();render();
  root.querySelector('[data-station="summit"]').focus({preventScroll:true});
 },{group:'예상 고르기'}));
 recordButton.onclick=()=>{
  if(completed||phase!=='observe'||station!=='summit'||!recordStation(state,task,'summit'))return;
  phase='compare';sound();save();render();announce('달라진 모습이 기록됐어요. 두 크기를 비교해 새로운 상황에도 적용해요.');
  slot.querySelector('.choice')?.focus({preventScroll:true});
 };
 function renderCompare(){
  const initial=volumeFor(task.mode,baseline);
  records.innerHTML=[['처음',baseline],['바꾼 뒤',task.target]].map(([title,condition])=>{
   const record=state.records.find(r=>r.condition===condition),ratio=record?volumeFor(task.mode,condition):0,round=record?state.records.indexOf(record)+1:state.records.length+1;
   return `<div class="volume-record ${record?'recorded':'awaiting'}"><div class="record-stage">${round}회차 · ${title}</div><strong class="record-condition">${record?PRESSURE_LABELS[condition]:'기록 전'}</strong><div class="comparison-track" role="img" aria-label="${record?`처음 부피가 1일 때 모형 부피 ${ratio}`:'기록 전'}"><span class="comparison-baseline" style="left:${initial/1.35*100}%"></span><i style="width:${ratio/1.35*100}%"></i></div></div>`;
  }).join('');
  note.textContent=predictionNote(PREDICTIONS,state.prediction,observedChange(task),PREDICTION_SEEN);
  if(slot.querySelector('.transfer-question')){if(resumeAsk){const resume=resumeAsk;resumeAsk=null;redoing=false;resume();}return;}
  mountTransfer(slot,task,ctx,{hints:[MOUNTAIN_RETRY,task.retry,task.half],basis:task.askBasis?CLIMATE_BASIS:null,onMiss:()=>{misses++;save();},
   seen:{question:SEEN_QUESTION,options:SEEN_OPTIONS,answer:observedChange(task),retry:task.retry},onSeen:()=>{seenDone=true;note.hidden=!state.prediction;},
   redo:resume=>{resumeAsk=resume;redoing=true;seenDone=false;state.records=state.records.filter(r=>r.condition!==task.target);station='base';phase='observe';save();render();},
   onCorrect:value=>{const evidence=runEvidence(state,task,value,misses);if(!evidence||completed)return;completed=true;render();ctx.nextAction?.([]);sound('success');ctx.complete(task.why,evidence);}});
 }
 ctx.playback?.({steps:()=>{
  if(completed||phase==='compare')return [];
  if(redoing)return [{label:'이번에는 직접 산꼭대기로 가서 기록해요.',target:'.mountain-stations',run:()=>false}];
  if(phase==='predict')return [{label:'먼저 봉지의 변화를 예상해 골라요.',target:'.mountain-predict .choice-group',run:()=>false}];
  return [
   {label:'산 아래, 보통 압력의 봉지를 살펴봐요.',target:'.mountain-scene',run:()=>visit('base'),wait:900},
   {label:'공기 양과 온도는 같게 두고 산꼭대기의 낮은 압력에서 관찰해요.',target:'.mountain-scene',run:()=>visit('summit'),wait:900},
   {label:'봉지 크기 기록하기를 직접 눌러 비교해요.',target:'.mountain-record',run:()=>false}
  ];
 },onStop:guide});
 save();render();
}
