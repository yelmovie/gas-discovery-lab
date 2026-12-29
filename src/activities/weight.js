import {WEIGHT_BASIS} from '../data.js';
import {touchDrag,repeatPress} from '../touch.js';
import {massFor,compareMeasurements} from '../model.js';
import {button,message,prop,choices,html} from '../ui.js';
import {tooFast} from '../tap-pace.js';
import {predictionNote,mountTransfer} from './transfer.js';
import {icon} from '../icons.js';
import {sound} from '../audio.js';
// 재기 전에 고르는 예상. 틀려도 불이익은 없고, 결과에서 본 것과 견준다. 의뢰는 넣기·빼기 한 번씩(2026-12-18, 같은 실험이 되풀이돼 지루하다는 의견).
const PREDICTIONS=[{value:'bigger',label:'늘어나요'},{value:'same',label:'그대로예요'},{value:'smaller',label:'줄어들어요'}],SEEN={bigger:'저울의 숫자가 늘었어요',smaller:'저울의 숫자가 줄었어요'};
// 다시 잰 뒤 먼저 묻는 「본 것」(2026-12-12). 12-25: 글 보기 대신 저울 두 대를 나란히 놓고 더 무거운 쪽을 짚는다. 왼쪽이 먼저 잰 저울, 오른쪽이 나중에 잰 저울이고 자리는 섞지 않는다.
// 틀리면 나중 기록을 지우고 학생이 직접 공기를 바꿔 다시 잰다(그동안 자동재생은 쉰다).
const SPOTS=[{value:'smaller',label:'왼쪽 저울이 더 무거워요'},{value:'same',label:'둘이 같아요'},{value:'bigger',label:'오른쪽 저울이 더 무거워요'}];
export function mountWeight(host,task,ctx){
 const draft=ctx.draft||{};const fresh=!ctx.draft,ready=task.prepared===true;let level=Number.isFinite(draft.level)?draft.level:ready?0:task.level,zero=draft.zero===true||(fresh&&ready),onScale=draft.onScale===true||(fresh&&ready),air=Number.isFinite(draft.air)?draft.air:task.initial,tare=Number.isInteger(draft.tare)?draft.tare:ready?1:0,records=Array.isArray(draft.records)?draft.records.slice(0,8):[],selected=[],completed=false,asking=false,comparing=false,redoing=false,resumeAsk=null,applying=false,prediction=PREDICTIONS.some(o=>o.value===draft.prediction)?draft.prediction:null,visibleStart=Math.max(0,(draft.records?.length||0)-2);
 host.innerHTML=`<div class="weight-layout">
  <section class="scale-panel" aria-label="같은 용기의 무게 실험">
   <div class="scale-scene">
    <div class="scale-jar" role="button" tabindex="0" aria-label="밀폐 용기를 저울 위로 끌어 올리기, 눌러도 올라가요">${prop('jar','','공기가 든 단단한 밀폐 용기')}<img class="jar-air-puff" src="/assets/visuals/air-gust-v1.webp" alt="" draggable="false"><span class="jar-lift-cue" aria-hidden="true">${icon('hand')} ${icon('arrow')}</span></div>
    ${prop('scale','scale-art','전자저울')}
    <output class="scale-readout" aria-live="polite"></output>
   </div>
   <div class="weight-actions">
    <div class="level-row"><div class="bubble-level" aria-hidden="true"><i></i></div><button class="button secondary" data-action="level">수평 맞추기</button></div>
    <div class="control-row preparation-actions"><button class="button secondary" data-action="zero">빈 저울 0점</button><button class="button secondary" data-action="place"></button></div>
    <div class="pump-row">
     <div class="air-amount-copy">${prop('pump','pump-mini')}<span>공기</span><strong class="air-amount-value"></strong></div>
     <div class="air-amount-meter" aria-hidden="true">${'<i></i>'.repeat(12)}</div>
     <div class="control-row pump-actions">
      <button class="button secondary hold-pump" data-action="remove"><i class="hold-fill" aria-hidden="true"></i><span>공기 빼기</span></button>
      <button class="button secondary hold-pump" data-action="add"><i class="hold-fill" aria-hidden="true"></i><span>공기 넣기</span></button>
      <button class="button secondary record-button">${icon('book')} 다시 재기</button>
     </div>
    </div>
   </div>
  </section>
  <aside class="records-panel" aria-label="측정 기록" hidden>
   <div class="record-pagination" hidden><button class="record-page record-prev" aria-label="이전 측정 기록">${icon('back')}</button><span class="record-page-count"></span><button class="record-page record-next" aria-label="다음 측정 기록">${icon('arrow')}</button></div>
   <div class="measurement-list"></div>
   <div class="weight-comparison" hidden></div>
   <section class="weight-predict" hidden><h2>저울의 숫자는?</h2><div class="weight-predict-choices"></div></section>
   <p class="weight-prediction-note" hidden></p>
   <div class="transfer-slot weight-transfer" hidden></div>
   <div class="evidence-slot"></div>
  </aside>
  <div class="activity-feedback"></div>
 </div>`;
 const feedback=host.querySelector('.activity-feedback'),list=host.querySelector('.measurement-list');
 function save(){ctx.saveDraft({level,zero,onScale,air,tare,records,...(prediction?{prediction}:{})});}
 const predicting=()=>task.predict===true&&prediction===null&&!completed;
 const busy=()=>completed||asking;
 host.querySelector('.weight-predict-choices').append(choices(PREDICTIONS,value=>{if(!predicting())return;prediction=value;sound();update();},{group:'예상 고르기'}));
 // 회차(2026-12-22): 잰 순서를 기록에 붙여 둔다. 기록이 8개를 넘어 앞쪽이 정리돼도 번호가 밀리지 않는다. 옛 임시 저장은 자리 순서로 읽는다.
 const roundOf=i=>records[i].round??i+1,nextRound=()=>records.length?roundOf(records.length-1)+1:1;
 function autoBaseline(){
  if(completed||level!==0||!zero||!onScale||records.some(r=>r.valid&&r.tare===tare))return false;
  const round=nextRound();if(records.length>=8)records=records.slice(-6);records.push({mass:massFor(air,0),air,valid:true,jar:'rigid-jar',tare,round});selected=[records.length-1];visibleStart=Math.max(0,records.length-2);return true;
 }
 function update(){
  autoBaseline();
  host.querySelector('.scale-panel').classList.toggle('air-added',air>task.initial);host.querySelector('.scale-panel').style.setProperty('--air-level',String(air/12));
  host.querySelector('.air-amount-value').textContent=`${air}칸`;
  host.querySelectorAll('.air-amount-meter i').forEach((dot,i)=>dot.classList.toggle('filled',i<air));
  host.querySelector('.scale-jar').classList.toggle('off-scale',!onScale);{const readout=host.querySelector('.scale-readout'),value=`${(onScale?massFor(air,zero?0:.64):(zero?0:.64)).toFixed(2)} g`;if(readout.textContent&&readout.textContent!==value){readout.classList.remove('readout-tick');void readout.offsetWidth;readout.classList.add('readout-tick');}readout.textContent=value;}host.querySelector('.bubble-level i').style.left=`${50+level*12}%`;host.querySelector('.scale-scene').style.setProperty('--tilt',`${level*2.5}deg`);host.querySelector('[data-action="place"]').textContent=onScale?'용기 내리기':'용기 올리기';
  host.querySelector('[data-action="level"]').disabled=level===0;host.querySelector('[data-action="zero"]').disabled=zero||onScale;
  const prepared=level===0&&zero,baseline=records.some(r=>r.valid&&r.tare===tare);
  host.querySelector('.level-row').hidden=level===0;
  host.querySelector('[data-action="zero"]').hidden=level!==0||zero||onScale;
  host.querySelector('[data-action="place"]').hidden=level!==0||!onScale||zero;
  host.querySelector('.preparation-actions').hidden=level!==0||(zero&&onScale)||(zero&&!onScale);
  host.querySelector('.pump-row').hidden=!prepared||!onScale;
  const waiting=predicting()&&baseline;
  for(const action of ['add','remove'])host.querySelector(`[data-action="${action}"]`).hidden=!baseline||waiting;
  host.querySelector('.record-button').hidden=!baseline||waiting;
  host.querySelector('.weight-predict').hidden=!waiting;
  guideCurrentAction();
  renderRecords();save();
 }
 function guideCurrentAction(){
  if(completed){ctx.nextAction?.([]);return;}
  if(asking)return;
  const prepared=level===0&&zero,baseline=records.some(r=>r.valid&&r.tare===tare);
  const currentRecord={air,valid:prepared,jar:'rigid-jar',tare},canCompare=records.some(r=>compareMeasurements(r,currentRecord,task).ok);
  if(level!==0)ctx.question?.('준비','저울의 수평을 맞춰요.');
  else if(!zero)ctx.question?.('준비',onScale?'용기를 저울에서 내려요.':'빈 저울의 0점을 맞춰요.');
  else if(predicting()&&baseline)ctx.question?.('예상',task.direction>0?'공기를 넣으면 저울의 숫자는 어떻게 될까요?':'공기를 빼면 저울의 숫자는 어떻게 될까요?');
  else if(!onScale)ctx.question?.('준비','용기를 저울에 올려요.');
  else if(canCompare)ctx.question?.('측정','무게를 다시 재어 봐요.');
  else ctx.question?.('실험',task.direction>0?'용기에 공기를 더 넣어 봐요.':'용기에서 공기를 빼 봐요.');
  const step=level!==0?['1 · 수평 맞추기','저울이 기울었어요. 수평 맞추기를 눌러 방울을 가운데로 옮겨요.']:!zero?['1 · 0점 맞추기',onScale?'용기를 내려 빈 저울을 준비해요.':'아무것도 없는데 0.64 g이에요. 빈 저울 0점을 눌러 0으로 맞춰요.']:predicting()&&baseline?['2 · 예상하기','실험 전에 예상 하나를 골라요.']:!onScale?['1 · 용기 올리기','용기를 눌러 올리거나 저울로 끌어 옮겨요.']:!baseline?['1 · 저울 준비','저울을 다시 준비해요.']:canCompare?['3 · 다시 재기','다시 재기를 눌러 두 무게를 비교해요.']:['2 · 공기 바꾸기',`${task.direction>0?'공기 넣기':'공기 빼기'}를 꾹 눌러 ${task.minDelta}칸 이상 바꿔요.`];
  ctx.guide?.(...step,['같은 용기와 같은 저울로 비교해야 해요.','빈 저울의 0점과 수평을 먼저 확인해요.',`공기 ${task.minDelta}칸 이상을 ${task.direction>0?'넣고':'빼고'} 다시 재어 보아요. 펌프 버튼을 길게 눌러도 돼요.`]);
  ctx.nextAction?.(completed?[]:level!==0?'[data-action="level"]':!zero?onScale?'[data-action="place"]':'[data-action="zero"]':!onScale?'.scale-jar':predicting()&&baseline?'.weight-predict .choice-group':canCompare?'.record-button':`[data-action="${task.direction>0?'add':'remove'}"]`);
 }
 // 2026-12-22: 기록마다 잰 순서(1회차·2회차…)를 적고, 비교하는 두 기록에는 넣기(빼기) 전·후를 덧붙인다.
 function tagOf(i){const order=[...selected].sort((x,y)=>x-y),[before,after]=task.direction>0?['넣기 전','넣은 뒤']:['빼기 전','뺀 뒤'],role=order[0]===i?before:order.length===2&&order[1]===i?after:'';return `${roundOf(i)}회차${role?` · ${role}`:''}`;}
 /** 저울 두 대를 나란히 놓고 더 무거운 쪽을 짚게 한다. 두 숫자의 차이는 짚은 뒤에 보여 준다(미리 보이면 답이 된다). */
 function showScales(choose){
  hideScales();comparing=true;renderRecords();host.querySelector('.weight-layout').classList.add('is-comparing');ctx.guide?.('본 것 짚기','두 저울의 숫자를 비교해요.');
  const [first,later]=[...selected].sort((x,y)=>x-y),[left,same,right]=SPOTS,mass=i=>`${records[i].mass.toFixed(2)} g`;
  const scale=(i,spot)=>`<button type="button" class="weigh-side" data-value="${spot.value}" aria-label="${spot.label}"><span class="weigh-tag">${tagOf(i)}</span><span class="weigh-pic">${prop('jar','weigh-jar')}${prop('scale','weigh-scale')}<span class="weigh-readout">${mass(i)}</span></span></button>`;
  const box=html(`<div class="weigh-compare" role="group" aria-label="왼쪽 ${tagOf(first)} ${mass(first)}, 오른쪽 ${tagOf(later)} ${mass(later)}. 더 무거운 쪽을 눌러 봐요.">${scale(first,left)}<button type="button" class="weigh-same" data-value="${same.value}"><b aria-hidden="true">=</b>${same.label}</button>${scale(later,right)}</div>`);
  box.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(tooFast(box))return;box.querySelectorAll('button').forEach(x=>x.disabled=true);b.classList.add('is-picked');choose(b.dataset.value);});
  host.querySelector('.scale-panel').prepend(box);
 }
 function hideScales(){comparing=false;host.querySelector('.weigh-compare')?.remove();host.querySelector('.weight-layout').classList.remove('is-comparing');}
 function renderRecords(focusIndex=-1){
  list.replaceChildren();
  visibleStart=Math.max(0,Math.min(visibleStart,Math.max(0,records.length-2)));
  const shown=busy()?[...selected].sort((a,b)=>a-b):Array.from({length:Math.min(2,records.length-visibleStart)},(_,n)=>visibleStart+n);
  for(const i of shown){const record=records[i],tag=tagOf(i),b=button(`<em class="record-tag">${tag}</em><strong>${record.mass.toFixed(2)} g</strong><span>공기 ${record.air}칸${record.valid?'':' · 조건 재확인'}</span>`,()=>{if(busy())return;if(selected.includes(i))selected=selected.filter(x=>x!==i);else selected=[...selected.slice(-1),i];renderRecords(i);if(selected.length===2)compareSelected();},`measurement-card ${selected.includes(i)?'selected':''} ${record.valid?'':'needs-check'}`);b.dataset.record=String(i);b.setAttribute('aria-pressed',String(selected.includes(i)));b.disabled=busy();list.append(b);}
  host.querySelector('.records-panel').hidden=!records.length||comparing;
  host.querySelector('.record-pagination').hidden=records.length<=2||busy();
  host.querySelector('.record-page-count').textContent=`${visibleStart+1}–${Math.min(visibleStart+2,records.length)} / ${records.length}`;
  host.querySelector('.record-prev').disabled=visibleStart===0;
  host.querySelector('.record-next').disabled=visibleStart>=records.length-2;
  const comparison=host.querySelector('.weight-comparison');comparison.hidden=selected.length!==2;
  if(selected.length===2){const [a,b]=[...selected].sort((x,y)=>x-y).map(i=>records[i]),delta=b.mass-a.mass;comparison.innerHTML=`<span>무게 차이</span><strong>${delta>0?'+':delta<0?'−':''}${Math.abs(delta).toFixed(2)} g</strong>`;}
  if(focusIndex>=0)list.querySelector(`[data-record="${focusIndex}"]`)?.focus({preventScroll:true});
 }
 function compareSelected(){
  if(busy()||selected.length!==2)return;
  const sorted=[...selected].sort((a,b)=>a-b),a=records[sorted[0]],b=records[sorted[1]],result=compareMeasurements(a,b,task);
  if(!result.ok){
   // 조건은 맞는데 방향·칸 수가 다를 때는 본 것을 먼저 말하고 할 일을 알려 준다.
   const cells=(b.air-a.air)*task.direction,same=a.valid&&b.valid&&a.jar===b.jar&&a.tare===b.tare,more=task.direction>0?'더 넣고':'빼고';
   const seen=!same?result.message:cells<0?`공기를 ${task.direction>0?'빼니 무게가 줄었어요':'넣으니 무게가 늘었어요'}. 이번에는 처음보다 공기를 ${more} 다시 재요.`:cells>0?`공기를 ${cells}칸 바꿨어요. ${task.minDelta}칸 이상 바꾸면 차이가 더 잘 보여요.`:result.message;
   message(feedback,seen);sound('retry');return;
  }
  // 2026-12-12(막 눌러 통과 막기): 비교가 되면 바로 끝내지 않고 저울에서 본 것을 먼저 묻는다(2번은 이어서 생활 속 예).
  asking=true;renderRecords();ctx.nextAction?.([]);feedback.replaceChildren();
  host.querySelectorAll('.weight-actions button').forEach(b=>b.disabled=true);host.querySelector('.scale-jar').setAttribute('aria-disabled','true');
  const slot=host.querySelector('.weight-transfer'),panel=host.querySelector('.records-panel'),note=host.querySelector('.weight-prediction-note');
  // 본 것을 고를 때는 두 기록이 보여야 한다. 기록 목록은 생활 속 예(2번)로 넘어간 뒤에 접는다.
  if(resumeAsk){const resume=resumeAsk;resumeAsk=null;redoing=false;panel.classList.toggle('has-transfer',applying);resume();return;}
  let misses=0;
  mountTransfer(slot,task,ctx,{hints:task.transferHints||[],onMiss:()=>misses++,basis:task.askBasis?WEIGHT_BASIS:null,
   seen:{question:'더 무거운 쪽을 눌러 봐요.',spots:showScales,target:'.weigh-compare button',answer:task.direction>0?'bigger':'smaller',retry:'공기를 다시 바꾸고, 두 저울의 숫자를 비교해 봐요.'},
   onSeen:()=>{hideScales();renderRecords();const noteText=predictionNote(PREDICTIONS,prediction,task.direction>0?'bigger':'smaller',SEEN);note.textContent=noteText;note.hidden=!noteText;if(task.transfer){applying=true;panel.classList.add('has-transfer');ctx.guide?.(task.transferTitle||'생활 속 예','저울에서 본 것으로 보기를 골라요.');}},
   redo:resume=>{
    const first=records[Math.min(...selected)];
    hideScales();resumeAsk=resume;redoing=true;asking=false;applying=false;note.hidden=true;records=[first];selected=[0];visibleStart=0;air=first.air;panel.classList.remove('has-transfer');
    host.querySelectorAll('.weight-actions button').forEach(b=>b.disabled=false);host.querySelector('.scale-jar').removeAttribute('aria-disabled');update();
   },
   onCorrect:value=>{
    const [a,b]=[...selected].sort((x,y)=>x-y).map(i=>({...records[i],round:roundOf(i)})),delta=b.mass-a.mass; // round: 잰 순서(증거의 회차)
    completed=true;asking=false;slot.querySelectorAll('button').forEach(b=>b.disabled=true);sound('success');
    const text=`공기를 ${Math.abs(b.air-a.air)}칸 ${task.direction>0?'넣은':'뺀'} 뒤 무게가 ${Math.abs(delta).toFixed(2)} g ${delta>0?'늘었어요':'줄었어요'}. 기체에도 무게가 있어요.`;
    ctx.complete(task.transferWhy?`${text} ${task.transferWhy}`:text,{before:a,after:b,delta,...(prediction?{prediction,predictionMatched:prediction===(delta>0?'bigger':'smaller')}:{}),...(task.transfer?{transfer:value}:{}),attempts:misses+1,firstTry:misses===0});
   }});
  ctx.nextAction?.('.weigh-compare button');
 }
 host.querySelector('[data-action="level"]').onclick=()=>{if(busy())return;level=0;sound();update();};
 host.querySelector('[data-action="zero"]').onclick=()=>{if(busy()||zero)return;if(onScale){message(feedback,'용기를 내린 빈 저울에서 0점을 맞춰요.');return;}zero=true;tare++;sound();update();};
 host.querySelector('[data-action="place"]').onclick=()=>{if(busy())return;onScale=!onScale;sound();update();};
 for(const [action,delta] of [['add',1],['remove',-1]])host.querySelector(`[data-action="${action}"]`).onclick=()=>{if(busy())return;if(!onScale){message(feedback,'먼저 용기를 저울에 올려 주세요.');return;}const next=Math.max(0,Math.min(12,air+delta));if(next===air)return;air=next;feedback.replaceChildren();sound('pump');const jarEl=host.querySelector('.scale-jar');delete jarEl.dataset.puff;void jarEl.offsetWidth;jarEl.dataset.puff=delta>0?'in':'out';host.querySelector('.pump-row').classList.remove('pump-stroke');void host.offsetWidth;host.querySelector('.pump-row').classList.add('pump-stroke');update();};
 host.querySelector('.record-button').onclick=()=>{
  if(busy())return;if(!onScale){message(feedback,'용기를 올린 뒤 무게를 기록해요.');return;}
  const record={mass:massFor(air,zero?0:.64),air,valid:level===0&&zero,jar:'rigid-jar',tare},last=records.at(-1);
  if(last&&last.air===record.air&&last.valid===record.valid&&last.tare===record.tare){message(feedback,'같은 무게는 이미 기록했어요. 공기의 양을 바꿔 보아요.');return;}
  record.round=nextRound();if(records.length>=8)records=records.slice(-6);records.push(record);
  const latest=records.length-1;let previous=latest-1;
  for(let i=latest-1;i>=0;i--)if(compareMeasurements(records[i],record,task).ok){previous=i;break;}
  selected=previous>=0?[previous,latest]:[latest];visibleStart=Math.max(0,records.length-2);sound('measure');update();
  if(selected.length===2)compareSelected();else message(feedback,'처음 기록을 남겼어요. 이제 공기의 양만 바꾸어 다시 재어요.');
 };
 host.querySelector('.record-prev').onclick=()=>{visibleStart=Math.max(0,visibleStart-2);renderRecords();};
 host.querySelector('.record-next').onclick=()=>{visibleStart=Math.min(Math.max(0,records.length-2),visibleStart+2);renderRecords();};
 const jar=host.querySelector('.scale-jar'),place=()=>{if(!busy()&&!onScale){onScale=true;sound('connect');update();}};
 touchDrag(jar,{signal:ctx.signal,selector:'.scale-scene',onDrop:place});jar.onclick=place;jar.onkeydown=e=>{if(['Enter','Space'].includes(e.code)){e.preventDefault();place();}};
 for(const action of ['add','remove']){const el=host.querySelector(`[data-action="${action}"]`);repeatPress(el,()=>el.onclick(),ctx.signal);el.addEventListener('pointerdown',e=>{if(e.button===0&&!el.disabled)el.classList.add('is-holding');},{signal:ctx.signal});for(const type of ['pointerup','pointercancel','lostpointercapture','pointerleave'])el.addEventListener(type,()=>el.classList.remove('is-holding'),{signal:ctx.signal});}
 ctx.playback?.({steps:()=>{
  if(busy())return [];
  if(redoing)return [{label:'이번에는 직접 공기를 바꾸고 다시 재요.',target:`[data-action="${task.direction>0?'add':'remove'}"]`,run:()=>false}];
  const steps=[],add=(label,target,wait=750)=>steps.push({label,target,run:()=>{if(!completed)host.querySelector(target)?.click();},wait});
  if(level!==0)add('수평계의 방울을 가운데로 맞춰요.','[data-action="level"]');
  if(!zero&&onScale)add('용기를 내려 빈 저울을 준비해요.','[data-action="place"]');
  if(!zero)add('빈 저울의 0점을 맞춰요.','[data-action="zero"]');
  if(!onScale||!zero)add('같은 용기를 저울 위로 올려요.','.scale-jar',900);
  if(task.predict===true&&prediction===null){steps.push({label:'저울의 숫자가 어떻게 될지 직접 예상해 골라요.',target:'.weight-predict .choice-group',run:()=>false,wait:600});return steps;}
  let current=air;const base=records.findLast(r=>r.valid&&r.tare===tare)||{air:current};
  const changeTo=value=>{while(current!==value){const direction=value>current?1:-1;add(direction>0?'공기를 한 칸 넣어요.':'공기를 한 칸 빼요.',`[data-action="${direction>0?'add':'remove'}"]`,500);current+=direction;}};
  if(!records.some(r=>compareMeasurements(r,{air:current,valid:true,jar:'rigid-jar',tare},task).ok))changeTo(Math.max(0,Math.min(12,base.air+task.direction*task.minDelta)));
  steps.push({label:'이제 다시 재기를 직접 눌러 두 무게를 비교해요.',target:'.record-button',run:()=>false,wait:600});
  return steps;
 },onStop:guideCurrentAction});
 update();
 // 질문 도중에 새로고침했으면 기록한 두 무게로 질문을 다시 연다.
 {const last=records.length-1,first=records.findIndex((r,i)=>i<last&&compareMeasurements(r,records[last],task).ok);if(first>=0){selected=[first,last];compareSelected();}}
}
