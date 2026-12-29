import {CLIMATE_BASIS} from '../data.js';
import {volumeFor,validVolumePair} from '../model.js';
import {supportsRun,observedChange} from '../run-stage/mountain-rules.js';
import {mountMountainClassic} from '../run-stage/mountain-classic.js';
import {choices,escapeHTML,announce} from '../ui.js';
import {predictionNote,mountTransfer} from './transfer.js';
import {sound} from '../audio.js';
// 「높은 산의 과자 봉지」는 3D 산길을 먼저 열고, 쓸 수 없으면 같은 봉지를 비교하는 2D 화면으로 진행한다.
const reducedMotion=()=>document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
function canRun3D(){
 if(reducedMotion())return false;
 try{const probe=document.createElement('canvas');return Boolean(probe.getContext('webgl2')||probe.getContext('webgl'));}catch{return false;}
}
export function mountClimate(host,task,ctx){
 if(!supportsRun(task)){mountClassic(host,task,ctx);return;}
 if(!canRun3D()){mountMountainClassic(host,task,ctx);return;}
 let classic=false,run=null,spec=null;
 // 달리기 화면에서 넘어올 때는 그때까지의 초안을 넘기고, 자동재생 단계는 기존 화면의 것을 그대로 쓴다.
 function toClassic(draft=ctx.draft){
  if(classic||ctx.signal.aborted)return spec;
  classic=true;run?.dispose();host.replaceChildren();
  mountMountainClassic(host,task,{...ctx,draft,playback:value=>{spec=value;ctx.playback?.(value);}});
  return spec;
 }
 host.innerHTML='<div class="map-loading" aria-hidden="true"><span class="boot-orbit"></span></div>';
 ctx.guide?.('1 · 준비','산길을 준비하고 있어요.');
 // 준비하는 동안 자동재생을 누르면 기존 화면으로 바로 진행한다.
 ctx.playback?.({steps:()=>toClassic()?.steps?.()||[]});
 import('../run-stage/mountain-run.js').then(async module=>{
  const textures=await module.prepareMountainRun();
  if(classic||ctx.signal.aborted)return;
  host.replaceChildren();run=module.mountMountainRun(host,task,ctx,textures,{toClassic});
 }).catch(error=>{console.warn('3D 산길을 열지 못해 기존 화면으로 진행해요.',error);toClassic();});
}
// 실험 전에 고르는 예상. 값은 산악 의뢰와 같은 bigger·same·smaller를 쓴다.
const PREDICT={
 temperature:{question:place=>`${place}으로 옮기면 풍선은 어떻게 될까요?`,options:[{value:'bigger',label:'더 커져요'},{value:'same',label:'그대로예요'},{value:'smaller',label:'더 작아져요'}],seen:{bigger:'풍선이 커졌어요',smaller:'풍선이 작아졌어요'},seenQuestion:place=>`${place}에서 풍선은 처음보다?`,seenOptions:[{value:'bigger',label:'커졌어요'},{value:'same',label:'그대로였어요'},{value:'smaller',label:'작아졌어요'}]},
 pressure:{question:()=>'피스톤을 꾹 누르면 안에 든 공기가 차지하는 공간은?',options:[{value:'bigger',label:'더 넓어져요'},{value:'same',label:'그대로예요'},{value:'smaller',label:'더 좁아져요'}],seen:{bigger:'공간이 넓어졌어요',smaller:'공간이 좁아졌어요'},seenQuestion:()=>'피스톤을 누르자 공기가 차지한 공간은?',seenOptions:[{value:'bigger',label:'넓어졌어요'},{value:'same',label:'그대로였어요'},{value:'smaller',label:'좁아졌어요'}]}
};
function mountClassic(host,task,ctx){
 const draft=ctx.draft||{},baseline=task.baseline??1,predict=PREDICT[task.mode];
 let condition=Number.isInteger(draft.condition)&&draft.condition>=0&&draft.condition<=2?draft.condition:baseline,records=Array.isArray(draft.records)?draft.records.filter(r=>[0,1,2].includes(r.condition)):[],completed=false,pistonPointer=null,misses=Number.isFinite(draft.misses)?Math.max(0,draft.misses):0;
 // 2026-12-12: 질문을 틀리면 기록을 지우고 학생이 직접 다시 실험한다(redoing 동안 자동재생은 쉰다). 기록이 다시 모이면 첫 질문(본 것)부터 다시 열린다(12-12 오후).
 let redoing=false,resumeAsk=null,noteOn=false,carry=null;
 // 예상을 고르기 전에는 조건을 바꿀 수 없다. 예전 저장(예상 없이 기록만 있는 초안)은 기록을 살려 그대로 이어 간다.
 let prediction=predict.options.some(o=>o.value===draft.prediction)?draft.prediction:null;
 const skipPredict=prediction===null&&records.some(r=>r.condition!==baseline);
 if(!records.some(r=>r.condition===baseline))records.unshift({condition:baseline,ratio:volumeFor(task.mode,baseline)});
 // A drag is committed on release; resume from a recorded condition after an interrupted gesture.
 if(!records.some(r=>r.condition===condition))condition=records.at(-1).condition;
 const temperature=task.mode==='temperature',labels=temperature?['차가운 곳','보통 온도','따뜻한 곳']:['낮은 압력','보통 압력','높은 압력'];
 const predicting=()=>prediction===null&&!skipPredict;
 host.innerHTML=`<div class="climate-layout climate-simulation">
  <section class="lab-panel climate-panel" aria-label="온도와 압력에 따른 부피 실험">
   <div class="climate-scene ${temperature?'temperature':'pressure'}">
    <div class="climate-scene-head"><span class="climate-constants">${temperature?'공기 양·바깥 압력은 그대로':'공기 양·온도는 그대로'}</span></div>
    <div class="volume-visual"></div>
    <span class="drag-cue ${temperature?'drag-cue-x':'drag-cue-y'}" data-toward="${temperature?(task.target>baseline?'right':'left'):(task.target>baseline?'down':'up')}" aria-hidden="true"><span>${temperature?(task.target>baseline?'→':'←'):(task.target>baseline?'↓':'↑')}</span><img class="drag-cue-hand" src="/assets/visuals/hand-point-v1.webp" alt="" draggable="false"></span>
   </div>
   <div class="climate-controls">
    <div class="range-labels">${labels.map((label,i)=>`<span data-condition="${i}">${label}</span>`).join('')}</div>
    <input class="condition-slider" type="range" min="0" max="2" step="1" value="${condition}" aria-label="${temperature?'온도':'압력'} 조건 바꾸기">
   </div>
  </section>
  <aside class="lab-panel comparison-panel" aria-label="예상, 부피 비교와 새 상황에 적용">
   <section class="mountain-predict climate-predict"><h2>${escapeHTML(predict.question(labels[task.target]))}</h2><div class="climate-predict-choices"></div></section>
   <div class="volume-records" role="group" aria-label="같은 기준으로 비교한 공기의 부피"></div>
   <p class="mountain-prediction-note climate-prediction-note" hidden></p>
   <div class="transfer-slot" hidden></div>
   <div class="activity-feedback"></div>
  </aside>
 </div>`;
 const visual=host.querySelector('.volume-visual'),feedback=host.querySelector('.activity-feedback'),slider=host.querySelector('.condition-slider'),scene=host.querySelector('.climate-scene'),predictPanel=host.querySelector('.climate-predict'),note=host.querySelector('.climate-prediction-note');
 const saveDraft=()=>ctx.saveDraft({condition,records,...(prediction?{prediction}:{}),...(misses?{misses}:{})});
 host.querySelector('.climate-predict-choices').append(choices(predict.options,value=>{
  if(!predicting()||ctx.signal.aborted)return;
  prediction=value;sound();update();scene.focus({preventScroll:true});
 },{group:'예상 고르기'}));
 function update(){
  const ratio=volumeFor(task.mode,condition),both=validVolumePair(records,task),waiting=predicting();
  const operation=temperature?`병을 ${labels[task.target]}으로 밀어요.`:'피스톤을 아래로 밀어요.';
  ctx.guide?.(waiting?'예상하기':both?'새 상황에 적용':'조건 바꾸기',waiting?'실험 전에 예상 하나를 골라요.':both?(temperature?'풍선과 막대를 보고 골라요.':'피스톤과 막대를 보고 골라요.'):operation,[temperature?'공기의 양과 바깥 압력은 그대로 두고 온도만 바꿔요.':'압력은 누르는 힘의 세기예요. 공기의 양과 온도는 그대로 두고 압력만 바꿔요.','한 가지만 바꾸고 처음과 나중을 비교해요.','막대 길이는 공기가 차지하는 공간을 나타내요.']);
  if(waiting)ctx.question?.('예상',predict.question(labels[task.target]));
  else if(!both)ctx.question?.('실험',operation);
  predictPanel.hidden=!waiting;host.querySelector('.volume-records').hidden=waiting;
  host.querySelector('.climate-layout').classList.toggle('is-applying',both); // 12-11 T1: 기록이 모이면 조건 이름표·슬라이더 줄을 접고 막대로 푼다
  slider.disabled=waiting||completed;if(waiting)scene.setAttribute('aria-disabled','true');else if(!completed)scene.removeAttribute('aria-disabled');
  scene.dataset.condition=String(condition);scene.dataset.changed=String(condition!==baseline);scene.setAttribute('aria-valuenow',String(condition));scene.setAttribute('aria-valuetext',labels[condition]);slider.setAttribute('aria-valuetext',labels[condition]);
  scene.style.setProperty('--climate-motion',`${350/(ctx.getPlaybackSpeed?.()||1)}ms`);
  host.querySelectorAll('.range-labels span').forEach((label,i)=>{label.classList.toggle('active',i===condition);if(i===condition)label.setAttribute('aria-current','true');else label.removeAttribute('aria-current');});
  if(temperature){
   if(!visual.querySelector('.thermal-apparatus')){
    // 2026-12-18 교실 실험처럼: 탁자 위에 얼음물 수조·따뜻한 물 수조를 두고, 풍선을 입구에 씌운 병을 옮겨 담근다.
    // 수조 그림은 뒤(.thermal-bath)와 앞(.thermal-bath-front: 앞 테두리와 물 아래)으로 나눠 병을 그 사이에 둔다. 풍선은 주둥이(병 그림 쪽) 뒤에서 커지고 작아진다.
    const bath=(kind,alt)=>`<img class="thermal-bath thermal-bath-${kind}" src="/assets/visuals/thermal-bath-${kind}-v1.webp" alt="${alt}" draggable="false">`,front=kind=>`<img class="thermal-bath thermal-bath-${kind} thermal-bath-front" src="/assets/visuals/thermal-bath-${kind}-v1.webp" alt="" draggable="false">`,balloon=alt=>`<img class="thermal-balloon-art" src="/assets/visuals/thermal-balloon-v1.webp" alt="${alt}" draggable="false">`;
    visual.innerHTML=`<div class="thermal-stage"><div class="thermal-apparatus">${bath('cold','얼음물이 담긴 수조')}${bath('warm','김이 나는 따뜻한 물이 담긴 수조')}<div class="thermal-rig"><div class="thermal-balloon">${balloon('같은 공기가 차지하는 공간을 보여주는 풍선')}</div><div class="thermal-start" aria-hidden="true">${balloon('')}<span>처음 크기</span></div><img class="thermal-bottle" src="/assets/visuals/thermal-bottle-v1.webp" alt="풍선을 입구에 씌워 막은 유리병" draggable="false"></div>${front('cold')}${front('warm')}</div></div>`;
   }
   // 화면에서 한눈에 구분되도록 모형 부피 비율을 그대로 크기에 쓴다(막대와 같은 값).
   visual.querySelector('.thermal-balloon').style.setProperty('--thermal-scale',String(ratio));
  }else{
   if(!visual.querySelector('.pressure-apparatus')){
    visual.innerHTML='<div class="pressure-apparatus" role="img"><img class="pressure-chamber-art" src="/assets/visuals/pressure-chamber-v1.webp" alt="" draggable="false"><div class="piston-air-space"></div><img class="pressure-plunger-art" src="/assets/visuals/pressure-plunger-v1.webp" alt="" draggable="false"><span class="piston-start" aria-hidden="true">처음 높이</span></div>';
   }
   // Keep the same image and touch targets while the piston changes position.
   const apparatus=visual.querySelector('.pressure-apparatus'),airHeight=43*ratio/1.35;
   apparatus.style.setProperty('--chamber-air-height',airHeight+'%');
   apparatus.style.setProperty('--plunger-top',(84-airHeight-40.48)+'%');
   apparatus.style.setProperty('--start-air-height',43*volumeFor(task.mode,baseline)/1.35+'%');
   apparatus.setAttribute('aria-label',`공기는 그대로 있고, 차지하는 부피가 ${condition===2?'줄어든':condition===0?'늘어난':'보통인'} 밀폐 피스톤`);
  }
  saveDraft();renderRecords();
  if(!completed)ctx.nextAction?.(waiting?'.climate-predict .choice-group':both?'.transfer-slot .choice-group':'.climate-scene');
 }
 function renderRecords(){
  const area=host.querySelector('.volume-records'),before=records.find(r=>r.condition===baseline),after=records.find(r=>r.condition===task.target);
  // 12-21 태블릿 플레이: 막대가 무엇을 나타내는지 장면(풍선·피스톤)과 이어 준다.
  area.innerHTML=`<p class="volume-records-key">막대 = ${temperature?'풍선 속 공기의 부피':'공기가 차지한 공간'}</p>`+[{title:`${records.indexOf(before)+1}회차 · 처음`,record:before},{title:`${after?records.indexOf(after)+1:records.length+1}회차 · 바꾼 뒤`,record:after}].map(({title,record})=>{
   const ratio=record?volumeFor(task.mode,record.condition):0,initialRatio=volumeFor(task.mode,baseline);
   return `<div class="volume-record ${record?'recorded':'awaiting'}" data-condition="${record?.condition??'pending'}"><div class="record-stage">${title}</div><strong class="record-condition">${record?labels[record.condition]:'기록 전'}</strong><div class="comparison-track" aria-hidden="true"><span class="comparison-baseline" style="left:${initialRatio/1.35*100}%"></span><i style="width:${ratio/1.35*100}%"></i></div></div>`;
  }).join('');
  if(!validVolumePair(records,task))return;
  const panel=host.querySelector('.comparison-panel');
  if(resumeAsk){const resume=resumeAsk;resumeAsk=null;redoing=false;noteOn=false;panel.classList.add('has-transfer');note.hidden=true;resume();return;} // 본 것부터 다시 묻는다: 견준 한 줄은 본 것을 고른 뒤에
  if(!host.querySelector('.transfer-question')){
   const text=predictionNote(predict.options,prediction,observedChange(task),predict.seen);note.textContent=text;
   const slot=host.querySelector('.transfer-slot');slot.hidden=false;panel.classList.add('has-transfer');
   mountTransfer(slot,task,ctx,{hints:[task.retry||'바꾸기 전과 뒤의 부피 막대를 다시 비교해요.',task.clue,task.half],basis:task.askBasis?CLIMATE_BASIS:null,
    // 먼저 막대에서 본 것을 고르고(예상과 견준 한 줄은 그 뒤에 보인다), 이어서 생활 속 새 상황을 고른다.
    seen:{question:predict.seenQuestion(labels[task.target]),options:predict.seenOptions,answer:observedChange(task)},onSeen:()=>{noteOn=Boolean(text);note.hidden=!noteOn;},
    // 다시 하는 동안에는 예상과 견준 한 줄을 접어 화면 글을 줄인다(질문이 다시 열리면 돌아온다).
    redo:resume=>{resumeAsk=resume;redoing=true;note.hidden=true;records=records.filter(r=>r.condition===baseline);condition=baseline;slider.value=condition;panel.classList.remove('has-transfer');update();lift();},
    onMiss:()=>{misses++;saveDraft();},
    onCorrect:value=>{completed=true;slider.disabled=true;scene.setAttribute('aria-disabled','true');host.querySelector('.comparison-panel').classList.add('answered');feedback.replaceChildren();ctx.guide?.('3 · 발견 완료','같은 공기가 차지하는 공간의 변화를 발견했어요.');sound('success');ctx.complete(task.why,{mode:task.mode,records,transfer:value,attempts:misses+1,firstTry:misses===0,...(prediction?{prediction,predictionMatched:prediction===observedChange(task)}:{})});}});
  }
 }
 function move(next){
  if(completed||predicting())return;
  const value=Math.max(0,Math.min(2,next));if(condition===value)return;
  condition=value;slider.value=condition;sound(temperature?'tap':'pump');update();lift();
 }
 // 병을 들어 올려 옆 자리로 옮긴 뒤 내려놓는다. 옆으로 가는 동안(가운데 40%, CSS translate)은 수조 테두리보다 높이 떠 있어 유리벽을 뚫고 지나가지 않는다.
 function lift(){
  const rig=visual.querySelector('.thermal-rig');if(!rig?.animate||reducedMotion())return;
  const y=new DOMMatrix(getComputedStyle(rig).transform).m42;carry?.cancel();
  carry=rig.animate([{transform:`translateY(${y}px)`,easing:'ease-out'},{transform:'translateY(-45%)',offset:.3},{transform:'translateY(-45%)',offset:.7,easing:'ease-in'},{transform:'translateY(0)'}],{duration:595/(ctx.getPlaybackSpeed?.()||1)});
 }
 function recordCondition(){
  if(completed||predicting()||ctx.signal.aborted||records.some(r=>r.condition===condition))return;
  records.push({condition,ratio:volumeFor(task.mode,condition)});sound();update();
  if(condition===task.target){feedback.replaceChildren();announce('달라진 모습이 기록됐어요. 두 크기를 비교해 새로운 상황에도 적용해요.');}
  else announce(`${labels[condition]}의 모습을 기록했어요. 이번에는 ${labels[task.target]}으로 바꿔 보아요.`);
 }
 slider.oninput=e=>{scene.classList.add('was-dragged');move(Number(e.target.value));};slider.onchange=recordCondition;
 // 2026-12-22 끌기 대신: 조건 이름표(차가운 곳·보통 온도·따뜻한 곳)를 눌러도 그 조건으로 옮기고 기록한다.
 host.querySelectorAll('.range-labels span').forEach((label,i)=>label.addEventListener('click',()=>{if(completed||predicting())return;scene.classList.add('was-dragged');move(i);recordCondition();},{signal:ctx.signal}));
 scene.setAttribute('role','slider');scene.tabIndex=0;scene.setAttribute('aria-label',temperature?'좌우로 밀어 온도 바꾸기':'피스톤을 위아래로 밀어 압력 바꾸기');scene.setAttribute('aria-valuemin','0');scene.setAttribute('aria-valuemax','2');scene.setAttribute('aria-orientation',temperature?'horizontal':'vertical');
 scene.addEventListener('pointerdown',e=>{if(completed||predicting()||pistonPointer||e.button!==0)return;scene.classList.add('was-dragged');pistonPointer={x:e.clientX,y:e.clientY,initial:condition,id:e.pointerId};scene.setPointerCapture(e.pointerId);},{signal:ctx.signal});
 scene.addEventListener('pointermove',e=>{if(!pistonPointer||pistonPointer.id!==e.pointerId)return;const delta=temperature?(e.clientX-pistonPointer.x)/85:(e.clientY-pistonPointer.y)/65;move(pistonPointer.initial+Math.round(delta));},{signal:ctx.signal});
 scene.addEventListener('pointerup',e=>{if(pistonPointer?.id!==e.pointerId)return;pistonPointer=null;recordCondition();},{signal:ctx.signal});
 for(const type of ['pointercancel','lostpointercapture'])scene.addEventListener(type,()=>{if(!pistonPointer)return;const initial=pistonPointer.initial;pistonPointer=null;move(initial);},{signal:ctx.signal});
 scene.addEventListener('keydown',e=>{if(completed||predicting())return;if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(e.code)){e.preventDefault();move(e.code==='Home'?0:e.code==='End'?2:condition+(['ArrowRight','ArrowDown'].includes(e.code)?1:-1));recordCondition();}},{signal:ctx.signal});
 ctx.signal.addEventListener('abort',()=>pistonPointer=null,{once:true});update();
 ctx.playback?.({steps:()=>completed?[]:predicting()?[{label:'먼저 어떻게 될지 직접 예상해 골라요.',target:'.climate-predict .choice-group',run:()=>false}]:redoing?[{label:'이번에는 직접 바꾸고 다시 봐요.',target:'.climate-scene',run:()=>false}]:[
  {label:`처음 ${labels[baseline]}의 부피를 살펴봐요.`,target:'.climate-scene',run:()=>move(baseline),wait:900},
  {label:`${labels[task.target]}으로 바꾸어 관찰해요.`,target:'.condition-slider',run:()=>move(task.target),wait:900},
  {label:'바꾼 모습을 기록하고 두 부피를 비교해요.',target:'.volume-records',run:recordCondition,wait:900}
 ],onStop:()=>{if(!ctx.signal.aborted&&!completed)update();}});
}
