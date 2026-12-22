import {touchDrag} from '../touch.js';
import {validateDevice} from '../model.js';
import {html,button,message,prop,choices,escapeHTML,announce,shuffle} from '../ui.js';
import {icon} from '../icons.js';
import {sound,cue} from '../audio.js';
import {pipeArtwork} from '../pipe-art.js';
import {fanArtwork} from '../device-art.js';
import {tooFast} from '../tap-pace.js';
import {mountTransfer} from './transfer.js';
const PARTS=[{id:'balloon',slot:'source',name:'풍선 공급부',prop:'balloon'},{id:'pump',slot:'source',name:'손 펌프',prop:'pump'},{id:'straight',slot:'pipe',name:'일자 관'},{id:'elbow',slot:'pipe',name:'굽은 관'},{id:'cap',slot:'pipe',name:'막힌 관'},{id:'nozzle',slot:'nozzle',name:'노즐',prop:'nozzle'}];
function pipeArt(type){return pipeArtwork(type,0,{className:'part-diagram'});}
// 시험이 실패하면 화면에서 본 것부터 말한다. 같은 까닭으로 다시 실패하면 비교 단서, 세 번째부터는 절반을 함께 푼다(2026-12-01).
const TARGET_TOPIC={fan:'팬은',windmill:'풍차는',core:'공기 코어는',car:'자동차는'};
const FEEDBACK={
 pipe:()=>['바람이 관 안에서 막혀 멈췄어요. 관의 양쪽 끝을 살펴봐요.','세 가지 관의 끝을 비교해요. 양쪽 끝이 모두 뚫린 관은 어느 것일까요?','막힌 관은 한쪽 끝이 막혀 있어요. 일자 관이나 굽은 관으로 바꿔요.'],
 route:()=>['바람이 곧게 나가 상자에 막혔어요. 풍차는 상자 위에 있어요.','바람이 가는 방향을 위쪽으로 꺾어 줄 관은 어느 것일까요?','일자 관은 바람을 곧게만 보내요. 일자 관 말고 다른 관을 끼워 봐요.'],
 direction:task=>task.target==='car'?['바람이 앞으로 나가자 자동차가 뒤로 밀려났어요!','자동차는 바람이 나가는 쪽과 반대로 움직였어요. 앞으로 가려면 바람을 어느 쪽으로 내보낼까요?','공기 방향 버튼으로 바람이 나가는 쪽을 바꾸고, 자동차가 어느 쪽으로 가는지 봐요.']:[`바람이 뒤쪽으로 나갔어요. ${TARGET_TOPIC[task.target]} 앞쪽에 있어요.`,'바람이 나가는 쪽과 움직일 장치가 있는 쪽을 비교해요.','공기 방향 버튼으로 바람이 나가는 쪽을 바꾸고, 장치가 움직이는지 봐요.'],
 source:()=>['손 펌프는 손으로 누를 때만 바람이 나와요. 손을 떼자 자동차가 멈췄어요.','자동차에 싣고 달리면서 스스로 바람을 내보내는 것은 어느 것일까요?','두 공급부를 번갈아 끼워 보고, 손을 떼도 바람이 이어지는 쪽을 찾아봐요.']
};
const AIR_STATE={pipe:'blocked',route:'miss',source:'pulse'};
export function mountEngineering(host,task,ctx){
 let design={source:null,pipe:null,nozzle:false,direction:'forward',valve:false,...ctx.draft?.design},attempts=0,successful=false,lastResult=null,applying=false,resumeAsk=null,fails={},wrong=0,tried=new Set(),misses=Number.isFinite(ctx.draft?.misses)?Math.max(0,ctx.draft.misses):0,found=new Set(Array.isArray(ctx.draft?.found)?ctx.draft.found.filter(k=>/^(balloon|pump)-(straight|elbow)$/.test(k)):[]),exploring=false;
 const targetName={car:'자동차',core:'공기 코어',windmill:'풍차',fan:'팬'}[task.target];
 const illustrations={
  car:'<span class="car-stack"><img class="generated-target car-art car-body" src="/assets/visuals/air-car-body-v1.webp" alt="자동차 차체" draggable="false"><img class="car-balloon" src="/assets/prop-balloon.webp" alt="" draggable="false"></span>',
  core:'<img class="generated-target core-art" src="/assets/visuals/air-core.webp" alt="중앙 공기 코어" draggable="false">',
  windmill:prop('windmill','build-target','공기로 움직일 풍차'),
  fan:fanArtwork('build-target')
 };
 host.innerHTML=`<div class="engineering-layout">
  <section class="workbench-panel" aria-label="공기 장치 조립대">
   <div class="assembly-scene">
    <div class="design-slots"></div>
    <div class="design-destination${task.requireElbow?' is-raised':''}">
     <div class="output-path" aria-hidden="true">${icon('arrow')}</div>
     <div class="design-target target-${task.target}">${illustrations[task.target]}</div>
     ${task.requireElbow?'<img class="target-stand" src="/assets/visuals/cargo-crate-v2.webp" alt="풍차를 받친 높은 상자" draggable="false">':''}
     <span class="target-caption">${targetName}</span>
    </div>
    <div class="air-stream" aria-hidden="true">${'<img src="/assets/visuals/air-gust-v1.webp" alt="" draggable="false">'.repeat(3)}</div>
   </div>
   <div class="engineering-controls"><button class="button secondary valve-control"></button><button class="button secondary direction-control"></button></div>
  </section>
  <aside class="test-panel" aria-label="장치 부품과 결과">
   <div class="parts-tray" role="group" aria-label="장치 부품"></div>
   <div class="device-actions"><button class="button secondary clear-device">${icon('rotate')} 다시 고르기</button></div>
   <div class="activity-feedback"></div><div class="evidence-slot"></div>
  </aside>
 </div>`;
 const feedback=host.querySelector('.activity-feedback'),slots=host.querySelector('.design-slots'),tray=host.querySelector('.parts-tray'),clearButton=host.querySelector('.clear-device'),valveButton=host.querySelector('.valve-control'),directionButton=host.querySelector('.direction-control');
 function save(){ctx.saveDraft({design,...(successful&&(task.apply||task.seen)?{passed:true}:{}),...(misses?{misses}:{}),...(found.size?{found:[...found]}:{})});}
 function assign(part,slot){
  if(successful||ctx.signal.aborted)return;
  if(part.slot!==slot){message(feedback,'부품과 연결 칸의 이름을 맞춰 주세요.');return;}
  if(slot==='nozzle'?design.nozzle:design[slot]===part.id)return;
  if(slot==='nozzle')design.nozzle=true;else design[slot]=part.id;
  sound('connect');render();slots.querySelector(`[data-slot="${slot}"]`)?.classList.add('just-snapped');if(design.valve)retest();
 }
 for(const part of PARTS){
  const b=button(`${part.prop?prop(part.prop):pipeArt(part.id)}<span>${part.name}</span>`,()=>assign(part,part.slot),'part-card');
  b.dataset.part=part.id;b.dataset.slot=part.slot;b.setAttribute('aria-label',`${part.name} 연결`);
  touchDrag(b,{signal:ctx.signal,selector:'.design-slot',onDrop:target=>assign(part,target.dataset.slot)});b.addEventListener('pointerdown',()=>slots.dataset.dragging=part.slot,{signal:ctx.signal});for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>delete slots.dataset.dragging,{signal:ctx.signal});tray.append(b);
 }
 function hasAllParts(){return Boolean(design.source&&design.pipe&&design.nozzle);}
 function guideNext(){
  if(successful){ctx.nextAction?.(applying?'.evidence-slot .choice-group':[]);return;}
  const placed=hasAllParts();
  if(lastResult||(placed&&design.valve)){
   ctx.guide?.('다시 살펴봐요',lastResult||'부품이나 공기 방향을 바꿔 다시 시험해요.');
   ctx.nextAction?.('.assembly-scene');
   return;
  }
  ctx.guide?.(placed?'밸브 열기':'부품 선택',placed?'밸브를 열어 장치를 시험해요.':'부품을 눌러 끼우거나 연결 칸으로 끌어 놓아요.',[
   '공급부에서 나온 공기가 관과 노즐을 지나가요.',
   '공기가 지나갈 길을 처음부터 끝까지 따라가 봐요.',
   task.target==='car'?'공기가 나가는 방향과 자동차가 움직이는 방향을 시험해 봐요.':'부품을 바꿔 보고 공기가 움직일 장치에 도착하는지 살펴봐요.'
  ]);
  ctx.nextAction?.(placed?'.valve-control':'.parts-tray');
 }
 function render(){
  host.querySelector('.test-panel').classList.toggle('is-success',successful);
  guideNext();
  slots.replaceChildren();
  for(const [slot,label,job]of [['source','공급부','보내는 곳'],['pipe','관','지나는 길'],['nozzle','노즐','나가는 곳']]){
   const id=slot==='nozzle'?(design.nozzle?'nozzle':null):design[slot],part=PARTS.find(p=>p.id===id);
   const box=html(`<div class="design-slot ${part?'filled':''} ${slot==='nozzle'&&design.direction==='backward'?'backward':''}" role="group" aria-label="${label} 연결 칸${part?': '+part.name:''}"><span class="slot-caption">${label}<small>${job}</small></span><span class="slot-art">${part?(part.prop?prop(part.prop):pipeArt(part.id)):'<span class="slot-plus" aria-hidden="true">+</span>'}</span></div>`);
   box.dataset.slot=slot;
   box.ondragover=event=>event.preventDefault();
   box.ondrop=event=>{event.preventDefault();const part=PARTS.find(p=>p.id===event.dataTransfer.getData('text/plain'));if(part)assign(part,slot);};slots.append(box);
  }
  for(const b of tray.children){const part=PARTS.find(p=>p.id===b.dataset.part),placed=part.slot==='nozzle'?design.nozzle:design[part.slot]===part.id;b.classList.toggle('selected',Boolean(placed));b.setAttribute('aria-pressed',String(Boolean(placed)));b.disabled=successful;}
  valveButton.innerHTML=`<span class="control-state">${design.valve?'밸브 닫기':'밸브 열기'}</span>`;valveButton.setAttribute('aria-pressed',String(design.valve));valveButton.disabled=successful||!hasAllParts();
  directionButton.innerHTML=`<span class="control-state">공기 방향</span>${icon(design.direction==='forward'?'arrow':'back')}`;directionButton.setAttribute('aria-label',`공기 방향 ${design.direction==='forward'?'앞쪽':'뒤쪽'}, 눌러 바꾸기`);directionButton.disabled=successful;
  const scene=host.querySelector('.assembly-scene');scene.dataset.direction=design.direction;scene.dataset.valve=design.valve?'open':'closed';if(!design.valve&&!successful)delete scene.dataset.air;
  // 풍선 공급부로 시험하면 차 지붕 관 끝에 풍선이 달려 보인다(2026-12-05).
  if(task.target==='car')host.querySelector('.design-target').classList.toggle('has-balloon',design.source==='balloon'&&(successful||Boolean(scene.dataset.air)));
  host.querySelector('.target-caption').textContent=task.target==='car'&&successful?'자동차 →':targetName;
  clearButton.hidden=successful||!(design.source||design.pipe||design.nozzle||design.direction!=='forward');save();
 }
 // 연타 무시(2026-12-12): 급히 이어 누른 시험은 받지 않는다. 열린 밸브에서 급히 부품·방향을 바꾸면 밸브가 닫히고, 밸브를 직접 다시 열어야 시험된다.
 function retest(){if(tooFast(host)){design.valve=false;lastResult=null;feedback.replaceChildren();render();return;}test();}
 valveButton.onclick=()=>{if(successful||ctx.signal.aborted||!hasAllParts())return;if(!design.valve&&tooFast(host))return;design.valve=!design.valve;if(!design.valve){sound();lastResult=null;feedback.replaceChildren();render();return;}test();};
 directionButton.onclick=()=>{if(successful||ctx.signal.aborted)return;design.direction=design.direction==='forward'?'backward':'forward';sound();render();if(design.valve)retest();};
 clearButton.onclick=()=>{if(successful||ctx.signal.aborted)return;attempts=0;lastResult=null;fails={};design={source:null,pipe:null,nozzle:false,direction:'forward',valve:false};feedback.replaceChildren();render();};
 function test(){
  if(successful||ctx.signal.aborted)return;
  attempts++;const result=validateDevice(design,task),scene=host.querySelector('.assembly-scene');
  // 소리: 바람이 나가고(휙) → 움직이면 팬·풍선 소리와 성공음, 아니면 아쉬움 소리.
  cue('air');if(result.ok){cue(task.target==='car'?'balloon':'fan',{delay:.15});cue('success',{delay:.5});}else cue('retry',{delay:.4});
  // 같은 결과를 다시 시험해도 바람이 처음부터 다시 흐르게 한다.
  delete scene.dataset.air;void scene.offsetWidth;
  scene.dataset.air=result.ok?(task.target==='car'?'thrust':'reach'):result.kind==='direction'?(task.target==='car'?'recoil':'away'):AIR_STATE[result.kind]||'';
  if(!result.ok){const steps=FEEDBACK[result.kind]?.(task),n=fails[result.kind]=(fails[result.kind]||0)+1;lastResult=steps?steps[Math.min(n,steps.length)-1]:result.message;message(feedback,lastResult);render();return;}
  lastResult=null;successful=true;host.querySelector('.assembly-scene').classList.add(task.target==='car'?'car-air-running':'air-running');host.querySelector('.design-target').classList.add(task.target==='car'?'car-moving':task.target==='core'?'core-active':'device-powered');
  if(task.target==='car')host.querySelector('.car-art').alt='움직이는 풍선 자동차';
  feedback.replaceChildren();render();
  if(resumeAsk){const resume=resumeAsk;resumeAsk=null;resume();return;}
  if(task.freeDesign){found.add(`${design.source}-${design.pipe}`);save();if(found.size<4&&!exploring){showDesigns();return;}}
  exploring=false;
  if(task.apply){askApply();return;}
  if(task.seen){askSeen();return;}
  ctx.complete(task.why,{design:{...design},attempts});
 }
 // 12-12 오후(막 눌러 통과 막기): 질문을 틀리면 장치가 풀린다(부품을 비운다). 학생이 직접 다시 조립해 밸브를 열고, 장치가 움직이는 것을 본 뒤 첫 질문부터 다시 연다.
 function stopDevice(resume){
  resumeAsk=resume;successful=false;applying=false;design={source:null,pipe:null,nozzle:false,direction:'forward',valve:false};lastResult=null;
  host.firstElementChild.classList.remove('is-applying');host.querySelector('.assembly-scene').classList.remove('air-running','car-air-running');host.querySelector('.design-target').classList.remove('car-moving','core-active','device-powered');
  if(task.target==='car')host.querySelector('.car-art').alt='자동차 차체';
  host.querySelector('.evidence-slot').replaceChildren();feedback.replaceChildren();render();ctx.nextAction?.('.parts-tray');
 }
 // 1~3번: 장치가 움직인 뒤 본 것을 하나 고른다(transfer.js의 본 것 고르기를 그대로 쓴다).
 function askSeen(){
  const slot=host.querySelector('.evidence-slot'),busy=()=>{applying=true;host.firstElementChild.classList.add('is-applying');};let misses=0;busy(); // 작은 화면에서 부품 칸을 접어 보기가 잘리지 않게(4번과 같은 방식)
  ctx.guide?.('본 것 고르기','방금 본 것으로 보기를 골라요.');
  mountTransfer(slot,task,ctx,{hints:[],seen:task.seen,onMiss:()=>misses++,redo:resume=>stopDevice(()=>{busy();resume();}),
   onCorrect:()=>{applying=false;ctx.nextAction?.([]);sound('success');ctx.complete(task.why,{design:{...design},attempts,seenTries:misses+1});}});
  ctx.nextAction?.('.evidence-slot .choice-group');
 }
 // 12-22 2차(자유 설계): 코어를 움직이는 설계는 여러 가지다. 작동한 설계를 모으고, 더 해 보거나 바로 코어에 연결한다.
 function showDesigns(){
  const slot=host.querySelector('.evidence-slot'),names={balloon:'풍선',pump:'손 펌프',straight:'일자 관',elbow:'굽은 관'};
  applying=true;host.firstElementChild.classList.add('is-applying');
  slot.innerHTML=`<div class="design-log"><h3>작동한 설계 ${found.size}가지 <span class="design-stars" aria-hidden="true">${'★'.repeat(found.size)}${'☆'.repeat(4-found.size)}</span></h3><ul>${[...found].map(k=>{const [a,b]=k.split('-');return `<li>${names[a]} + ${names[b]} + 노즐</li>`;}).join('')}</ul><p>다른 공급부나 관으로도 코어가 돌까요?</p></div>`;
  const row=document.createElement('div');row.className='design-log-actions';
  row.append(button(`${icon('rotate')} 다른 설계 시험`,()=>{if(ctx.signal.aborted)return;successful=false;applying=false;design.valve=false;host.firstElementChild.classList.remove('is-applying');host.querySelector('.assembly-scene').classList.remove('air-running');host.querySelector('.design-target').classList.remove('core-active');slot.replaceChildren();sound();render();ctx.guide?.('다른 설계','공급부나 관을 바꿔 끼우고 밸브를 열어요.');ctx.nextAction?.('.parts-tray');},'button secondary'),
   button(`${icon('arrow')} 코어에 연결`,()=>{if(ctx.signal.aborted)return;exploring=true;sound();slot.replaceChildren();if(task.apply)askApply();else ctx.complete(task.why,{design:{...design},attempts,found:[...found]});},'button primary'));
  slot.querySelector('.design-log').append(row);
  ctx.guide?.('설계 기록',found.size<4?'다른 조합으로 별을 더 모아요.':'네 가지 설계를 모두 찾았어요!');/* 12-22: 기록판 제목(작동한 설계 N가지)과 같은 뜻을 두 번 쓰지 않는다 */ctx.nextAction?.('.design-log-actions');
 }
 // +1(2026-11-30): 장치가 움직인 뒤, 기체의 성질 한 가지로 새 장치의 움직임을 예측하고 이유를 고른다. 둘 다 직접 골라야 완료된다.
 function askApply(){
  const a=task.apply,slot=host.querySelector('.evidence-slot');let prediction=null;
  const steps=[a.retry,a.clue,a.half].filter(Boolean);
  applying=true;host.firstElementChild.classList.add('is-applying');
  const ask=(step,direction,title,options,answer,next)=>{
   slot.innerHTML=`<div class="transfer-question apply-question"><figure class="apply-picture${prediction?' is-pressed':''}" role="img" aria-label="공기를 가둔 주머니 위 받침에 무거운 상자를 올린 장치"><img class="apply-load" src="/assets/visuals/cargo-crate-v2.webp" alt="" draggable="false"><img class="apply-bag" src="/assets/visuals/pneumatic-bellows-v3.webp" alt="" draggable="false"></figure><h3>${escapeHTML(title)}</h3></div>`;
   // 틀리면(12-12 오후) 장치가 풀린다. 직접 다시 조립해 움직인 뒤 예측부터 다시 고른다.
   const group=choices(shuffle(options),value=>{
    if(ctx.signal.aborted)return;
    if(value!==answer){misses++;save();const own=!tried.has(value)&&a.wrongHints?.[value];tried.add(value);const hint=own||steps[Math.min(++wrong,steps.length)-1];stopDevice(askApply);sound('retry');ctx.guide?.('다시 생각해요',hint);announce(hint);return;} // 12-22: 오답음 먼저, 대사는 그 뒤
    wrong=0;
    sound();next(value);
   },{terms:ctx.terms});slot.append(group);
   ctx.guide?.(step,direction,['공기를 가둔 주머니는 입구를 막은 주사기와 비슷해요.','환경 관측소에서 피스톤을 눌렀을 때 부피 막대가 어떻게 달라졌는지 떠올려요.']);
   ctx.nextAction?.('.evidence-slot .choice-group');
  };
  ask('새 장치 예측','실험에서 본 것으로 보기를 골라요.',a.question,a.choices,a.answer,value=>{
   prediction=value;
   ask('이유 고르기','실험에서 본 것으로 까닭을 골라요.',a.reasonQuestion,a.reasons,a.reason,reason=>{applying=false;ctx.nextAction?.([]);ctx.complete(task.why,{design:{...design},attempts,apply:{prediction,reason,misses},...(found.size?{designsFound:found.size}:{})});});
  });
 }
 ctx.playback?.({steps:()=>[
  {label:'고른 부품의 연결을 살펴봐요.',target:hasAllParts()?'.design-slots':'.parts-tray',run:()=>{if(successful||ctx.signal.aborted||!hasAllParts())return false;host.querySelector('.assembly-scene').dataset.playback='inspect';},wait:900},
  {label:'이제 밸브를 직접 눌러 열고 장치가 움직이는지 봐요.',target:'.valve-control',run:()=>false,wait:600}
 ],onStop:()=>{host.querySelector('.assembly-scene')?.removeAttribute('data-playback');if(!ctx.signal.aborted)guideNext();}});
 render();
 // 예측 문제 도중에 새로고침했으면, 이미 움직인 장치를 다시 조립하지 않고 문제로 돌아온다.
 if((task.apply||task.seen)&&ctx.draft?.passed===true&&validateDevice(design,task).ok)test();
}
