import {emphasizeConcept} from '../concept-focus.js';
import {touchDrag} from '../touch.js';
import {GASES} from '../data.js';
import {voiceForText} from '../game-voices.js';
import {validateDelivery} from '../model.js';
import {button,choices,escapeHTML,announce,shuffle} from '../ui.js';
import {icon} from '../icons.js';
import {sound,cue} from '../audio.js';
const USE_VISUALS={
 nitrogen:{src:'/assets/prop-packet.webp',alt:'질소를 넣어 포장한 과자 봉지'},
 oxygen:{src:'/assets/visuals/oxygen-support-v1.webp',alt:'산소 용기에 호스와 호흡 마스크가 연결된 가상 호흡 지원 장치'},
 carbon:{src:'/assets/prop-soda.webp',alt:'이산화 탄소가 녹아 있는 탄산음료'},
 extinguisher:{src:'/assets/visuals/co2-extinguisher-v1.webp',alt:'넓은 검은 방사혼이 달린 이산화 탄소 소화기'}
};
// 시설 그림은 요청을 보여 주고, 기체가 실제로 쓰이는 그림은 배송이 끝난 뒤에 보여 준다.
const FACILITY_ART={'delivery-1':'/assets/visuals/facility-snack-v1.webp','delivery-2':'/assets/visuals/facility-breathing-v1.webp','delivery-3':'/assets/visuals/facility-soda-v1.webp','delivery-4':'/assets/visuals/facility-safety-v1.webp'};
const useVisual=(gas,task)=>USE_VISUALS[gas==='carbon'&&task.id==='delivery-4'?'extinguisher':gas];
export function mountDelivery(host,task,ctx){
 let selected=ctx.draft?.selected||null,reason=ctx.draft?.reason||null,read=new Set(ctx.draft?.read||[]),delivered=false,asking=false,previewId=null,misses=Number.isFinite(ctx.draft?.misses)?Math.max(0,ctx.draft.misses):0;
 // 이유 보기는 고른 기체 카드에 적힌 성질 두 가지다(2026-12-01). 같은 기체라도 시설마다 쓰이는 성질이 달라, 카드와 부탁을 견주어야 고를 수 있다.
 // 보기와 기체 카드 순서는 화면을 열 때마다 섞는다(2026-11-21: 정답이 늘 첫 자리여서 첫 칸만 눌러도 통과하던 문제).
 // 12-12 오후: 보기에 다른 기체 카드의 성질 하나를 더한다(이 시설의 답은 빼고). 카드를 읽었는지 견주는 보기라 정답을 알려 주지 않는다.
 const reasonOrder=Object.fromEntries(GASES.map(gas=>[gas.id,shuffle([...gas.facts,shuffle(GASES.filter(g=>g.id!==gas.id).flatMap(g=>g.facts).filter(f=>f!==task.reason))[0]])]));
 let gasMisses=0,prediction=GASES.some(g=>g.id===ctx.draft?.prediction)?ctx.draft.prediction:null;
 // 1번 의뢰(2026-12-01, L1): 카드를 살펴보기 전에 어떤 기체일지 먼저 예상한다. 막지는 않는다(바로 카드를 눌러도 진행되고, 그때는 예상 칸이 사라진다).
 const predicting=()=>task.predict&&!prediction&&!selected&&!previewId&&!delivered;
 // 4번 안전 시설(2026-11-21, 3-3b A17): 카드를 눌러서는 성질만 살펴보고, 기체는 시설 공급관으로 직접 끌어 넣어야 실린다.
 // 배우는 것: 조사한 성질(불이 타는 것을 돕지 않음)을 근거로 고른 기체를 장치에 손으로 연결해 「성질 → 쓰임」을 잇는다. 키보드는 공급관의 「살펴본 기체 넣기」 버튼.
 const mustDrag=task.id==='delivery-4';
 host.innerHTML=`<div class="delivery-layout">
  <section class="lab-panel research-panel" aria-label="기체 조사">
   <div class="gas-cards" role="group" aria-label="조사할 기체. 카드 색은 구분용이에요."></div>
   <div class="gas-information" hidden></div>
   <div class="reason-slot" aria-label="시설에 필요한 기체의 성질" hidden></div>
   <div class="reason-slot delivery-predict" aria-label="먼저 예상하기" hidden></div>
  </section>
  <aside class="lab-panel facility-panel" aria-label="${escapeHTML(task.facility)}">
   <div class="facility-request" aria-label="${escapeHTML(task.facility)}의 부탁">
    <img class="facility-art" src="${FACILITY_ART[task.id]}" alt="" draggable="false">
    <p class="facility-copy">${escapeHTML(task.goal)}</p>
    <span class="supply-port" aria-hidden="true">${icon('arrow')}<b>기체 넣는 곳</b></span>
   </div>
   <div class="evidence-slot"></div>
  </aside>
 </div>`;
 const cards=host.querySelector('.gas-cards'),information=host.querySelector('.gas-information'),port=host.querySelector('.supply-port'),reasonSlot=host.querySelector('.reason-slot'),predictSlot=host.querySelector('.delivery-predict');
 if(task.predict){const title=document.createElement('h3');title.className='reason-title';title.textContent='어떤 기체일까요?';
  predictSlot.append(title,choices(shuffle(GASES.map(g=>g.name)),name=>{if(prediction||ctx.signal.aborted)return;prediction=GASES.find(g=>g.name===name).id;sound();render();},{terms:ctx.terms}));}
 // 키보드 사용자는 끌어 넣을 자리(시설 카드)에 Tab으로 가서 Enter·Space로 살펴본 기체를 넣는다.
 // 2026-11-30: 끌기가 어려운 손가락·마우스도 같은 진도가 나오게, 살펴본 뒤 공급관(시설 카드)을 눌러도 실린다. 카드만 눌러서는 여전히 실리지 않는다.
 const dropZone=host.querySelector('.facility-request');
 if(mustDrag){dropZone.tabIndex=0;dropZone.setAttribute('role','button');dropZone.addEventListener('click',()=>{if(previewId)chooseGas(previewId);},{signal:ctx.signal});dropZone.addEventListener('keydown',event=>{if(event.key!=='Enter'&&event.key!==' ')return;event.preventDefault();if(previewId)chooseGas(previewId);},{signal:ctx.signal});}
 function save(){ctx.saveDraft({selected,reason,read:[...read],...(misses?{misses}:{}),...(prediction?{prediction}:{})});}
 function chooseGas(id){if(delivered||asking||ctx.signal.aborted)return;previewId=null;
  if(selected!==id)reason=null;
  selected=id;read.add(id);sound('connect');showReasons();render();port.classList.remove('just-loaded');void port.offsetWidth;port.classList.add('just-loaded');}
 function inspectGas(id){if(delivered||asking||ctx.signal.aborted)return;previewId=id;read.add(id);sound();render();}
 for(const gas of shuffle(GASES)){
  const b=button(`<span class="gas-orb gas-tank" style="--gas-color:${gas.color}" aria-hidden="true"><img src="/assets/visuals/gas-${gas.id}-v1.webp" alt="" draggable="false"><b>${escapeHTML(gas.symbol)}</b></span><strong>${gas.name}</strong>`,()=>mustDrag?inspectGas(gas.id):chooseGas(gas.id),'gas-card');
  b.dataset.gas=gas.id;b.setAttribute('aria-label',`${gas.name} 조사`);
  touchDrag(b,{signal:ctx.signal,selector:'.facility-request',onDrop:()=>chooseGas(gas.id)});
  cards.append(b);
 }
 function showInformation(){
  if(delivered||ctx.signal.aborted)return;
  for(const b of cards.children)b.classList.toggle('is-observing',b.dataset.gas===previewId);
  // 고른 기체의 성질은 오른쪽 보기로 보여 주므로, 목록은 살펴보는 동안에만 보인다.
  const gas=GASES.find(g=>g.id===previewId);
  information.hidden=!gas;
  if(!gas){information.replaceChildren();return;}
  information.innerHTML=`<div class="gas-use-copy" aria-label="${escapeHTML(gas.name)}의 성질"><ul>${gas.facts.map(f=>`<li>${emphasizeConcept(f,ctx.terms)}</li>`).join('')}</ul></div>`;
 }
 function guideSelection(){
  if(predicting()){ctx.guide?.('예상하기','카드를 보기 전에 예상 하나를 골라요.',['과자가 공기 속 무엇과 만나면 맛이 변할지 떠올려요.','틀려도 괜찮아요. 예상한 뒤 카드의 성질로 확인해요.']);ctx.nextAction?.('.delivery-predict .choice-group');return;}
  const placing=mustDrag&&previewId,choosingReason=selected&&!placing;
  const direction=placing?'보낼 기체 통을 공급관에 끌어 넣거나 공급관을 눌러요.':choosingReason?'카드에서 읽은 성질로 골라요.':'기체 통을 눌러 성질을 살펴봐요.';
  ctx.guide?.(placing?'기체 넣기':choosingReason?'성질 선택':'기체 조사',direction,['시설이 무엇을 필요로 하는지 먼저 살펴봐요.','기체 카드에 있는 성질을 비교해요.','고른 기체와 성질을 시설의 부탁과 함께 살펴봐요.']);
  ctx.nextAction?.(placing?'.facility-request':choosingReason?'.reason-slot .choice-group':'.gas-cards');
 }
 function render(){
  for(const b of cards.children){const active=b.dataset.gas===selected;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));b.disabled=delivered||asking||b.classList.contains('is-ruled-out');}
  reasonSlot.hidden=!selected||Boolean(mustDrag&&previewId);
  predictSlot.hidden=!predicting();
  guideSelection();
  showInformation();
  port.classList.toggle('ready',Boolean(selected));
  if(mustDrag){const look=GASES.find(g=>g.id===previewId);dropZone.setAttribute('aria-label',look?`살펴본 ${look.name} 기체를 공급관에 넣기`:'기체 통을 끌어 넣는 공급관');}
  save();
 }
 function showReasons(){
  const gas=GASES.find(g=>g.id===selected);reasonSlot.replaceChildren();if(!gas)return;
  if(!gas.facts.includes(reason))reason=null;
  const title=document.createElement('h3');title.className='reason-title';title.textContent=`${gas.name}의 어떤 성질이 필요할까요?`;
  reasonSlot.append(title,choices(reasonOrder[gas.id],value=>{if(delivered||ctx.signal.aborted)return;reason=value;sound();render();deliver(true);},{selected:reason,terms:ctx.terms}));
 }
 showReasons();
 function deliver(byLearner=false){
  if(delivered||ctx.signal.aborted||!selected||!reason)return;
  const result=validateDelivery(selected,reason,task);
  if(!result.ok){
   if(byLearner){misses++;save();}
   // 무엇을 다시 비교할지 한 줄로 알려 준다.
   // 기체를 잘못 골랐을 때: 1번째 고른 기체의 카드를 다시 보게(기체마다 다른 녹음 문장) → 2번째 비교 단서 → 3번째부터 맞지 않은 기체를 빼고 둘만 견준다.
   let hint='고른 기체 카드에 적힌 성질 두 가지 중, 이 시설에 필요한 것은 어느 쪽일까요?';
   if(result.kind==='gas'){
    if(byLearner)gasMisses++;
    hint=`${GASES.find(g=>g.id===selected).name} 카드의 두 성질을 다시 읽어 봐요. 시설이 부탁한 일과 맞는 성질이 있나요?`;
    if(gasMisses===2&&task.clue)hint=task.clue;
    // 12-12 오후: 「둘만 견준다」는 뜻대로 한 장만 뺀다(전에는 틀릴 때마다 빼 정답 한 장만 남았다).
    else if(gasMisses>=3&&!cards.querySelector('.is-ruled-out')){const wrong=cards.querySelector(`[data-gas="${selected}"]`),name=GASES.find(g=>g.id===selected).name;wrong.classList.add('is-ruled-out');hint=`${name}의 성질은 이 쓰임에 알맞지 않았어요. 남은 기체의 성질을 비교해 봐요.`;}
    else if(gasMisses>=3&&task.clue)hint=task.clue;
   }
   // 2026-12-12: 틀리면 실은 기체를 내린다. 기체 통을 직접 다시 눌러 성질을 읽어야 보기가 다시 열린다.
   selected=null;reason=null;save();showReasons();render();
   if(byLearner)sound('retry');ctx.guide?.('다시 살펴봐요',hint);ctx.nextAction?.('.gas-cards');announce(hint); // 12-22: 오답음 먼저, 대사는 그 뒤
   return;
  }
  askBasis();
 }
 // 12-22 2차: 「어떻게 알았나요?」 대신 직접 시험한다(향불·물병·석회수). 맞게 고른 기체를 시험대로 끌어 넣고, 꾹 누르거나 흔들어 결과를 눈으로 본다.
 // 시험이 없는 의뢰(1번)는 맞게 보내면 바로 끝난다. 시험 결과는 기록에 남고 실패·대가는 없다.
 function askBasis(){
  const t=task.test;if(!t){finish();return;}
  asking=true;render();
  const gas=GASES.find(g=>g.id===task.gas),slot=document.createElement('div');slot.className='gas-test';
  slot.innerHTML=`<h3 class="reason-title">${escapeHTML(t.name)}</h3><div class="gas-test-bench"><button type="button" class="gas-test-tank" aria-label="${escapeHTML(gas.name)} 통을 시험대로 옮기기"><img src="/assets/visuals/gas-${gas.id}-v1.webp" alt="" draggable="false"><b>${escapeHTML(gas.symbol)}</b></button><div class="gas-test-rig" data-art="${t.art}" data-stage="empty" role="button" tabindex="0" aria-label="${escapeHTML(t.name)} 시험대"><img class="rig-before" src="/assets/visuals/test-${t.art}-before-v1.webp" alt="" draggable="false"><img class="rig-after" src="/assets/visuals/test-${t.art}-after-v1.webp" alt="" draggable="false"><i class="rig-progress" aria-hidden="true"></i></div></div><p class="gas-test-seen" role="status" hidden></p>`;
  reasonSlot.replaceChildren(slot);reasonSlot.hidden=false;
  const tank=slot.querySelector('.gas-test-tank'),rig=slot.querySelector('.gas-test-rig'),seenLine=slot.querySelector('.gas-test-seen');
  let stage='empty',progress=0,hold=0,last=null;
  const step=()=>{ctx.guide?.(t.name,stage==='empty'?t.load:t.act);ctx.nextAction?.(stage==='empty'?'.gas-test-tank':'.gas-test-rig');};
  const load=()=>{if(stage!=='empty'||ctx.signal.aborted)return;stage='loaded';rig.dataset.stage='loaded';tank.disabled=true;sound('connect');step();};
  const grow=amount=>{if(stage!=='loaded')return;progress=Math.min(1,progress+amount);rig.style.setProperty('--test-progress',String(progress));if(progress>=1)done();};
  function done(){stage='done';clearInterval(hold);rig.dataset.stage='done';rig.setAttribute('aria-label',`${t.name}: ${t.seen}`);seenLine.textContent=`${t.seen} ${t.learn}`;seenLine.hidden=false;sound('success');if(t.art==='bottle')cue('fizz');voiceForText(seenLine,seenLine.textContent,ctx.signal);ctx.nextAction?.([]);/* 12-22: 정답음 먼저, 시험 대사는 그 뒤(rewardWaitMs). 셋이 한꺼번에 나면 피크가 0 dBTP까지 올랐다 */setTimeout(()=>{if(!ctx.signal.aborted){asking=false;finish();}},2600/(ctx.getPlaybackSpeed?.()||1));}
  tank.addEventListener('click',load,{signal:ctx.signal});
  touchDrag(tank,{signal:ctx.signal,selector:'.gas-test-rig',onDrop:load});
  rig.addEventListener('pointerdown',e=>{if(stage!=='loaded'||e.button!==0)return;rig.setPointerCapture(e.pointerId);last=e.clientX;if(t.gesture==='hold'){clearInterval(hold);hold=setInterval(()=>grow(.1),90);}},{signal:ctx.signal});
  rig.addEventListener('pointermove',e=>{if(last===null||t.gesture!=='shake')return;const d=Math.abs(e.clientX-last);last=e.clientX;rig.classList.add('is-shaking');grow(d/420);},{signal:ctx.signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])rig.addEventListener(type,()=>{last=null;clearInterval(hold);rig.classList.remove('is-shaking');},{signal:ctx.signal});
  rig.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();if(stage==='empty')load();else grow(.34);},{signal:ctx.signal});
  // 2026-12-22 끌기·꾹 누르기 대신: 시험대를 톡톡 눌러도 키보드와 같은 만큼 진행된다(세 번이면 끝).
  rig.addEventListener('click',()=>grow(.34),{signal:ctx.signal});
  ctx.signal.addEventListener('abort',()=>clearInterval(hold),{once:true});
  step();
 }
 function finish(){
  delivered=true;
  previewId=null;ctx.nextAction?.([]);
  cards.querySelectorAll('button').forEach(b=>b.disabled=true);
  reasonSlot.querySelectorAll('button').forEach(b=>b.disabled=true);
  host.querySelector('.research-panel').classList.add('delivery-complete');
  const visual=useVisual(task.gas,task);
  const guess=GASES.find(g=>g.id===prediction),right=GASES.find(g=>g.id===task.gas);
  const note=guess?(guess.id===right.id?`내 예상 「${guess.name}」 그대로, 카드의 성질을 조사해 보니 ${right.name}가 알맞았어요.`:`내 예상은 「${guess.name}」. 카드의 성질을 조사해 보니 ${right.name}가 알맞았어요.`):'';
  information.hidden=false;information.innerHTML=`<img class="gas-use-image" src="${visual.src}" alt="${escapeHTML(visual.alt)}" draggable="false">${note?`<p class="prediction-note">${escapeHTML(note)}</p>`:''}`;
  port.classList.add('connected');sound('connect');if(task.prop==='soda')cue('fizz',{delay:.2});
  ctx.complete(task.test?`${task.why} ${task.test.learn}`:task.why,{gas:selected,reason,investigated:[...read],...(task.test?{test:task.test.art}:{}),attempts:misses+1,firstTry:misses===0,...(prediction?{prediction,predictionMatched:prediction===task.gas}:{})});
 }
 host.querySelector('.facility-request').addEventListener('dragover',event=>{if(delivered)return;event.preventDefault();port.classList.add('drag-over');},{signal:ctx.signal});
 host.querySelector('.facility-request').addEventListener('dragleave',()=>port.classList.remove('drag-over'),{signal:ctx.signal});
 host.querySelector('.facility-request').addEventListener('drop',event=>{event.preventDefault();port.classList.remove('drag-over');const id=event.dataTransfer.getData('text/plain');if(GASES.some(gas=>gas.id===id))chooseGas(id);},{signal:ctx.signal});
 ctx.playback?.({steps:()=>GASES.map(gas=>({label:`${gas.name}의 성질을 살펴봐요.`,target:`.gas-card[data-gas="${gas.id}"]`,run:()=>{if(delivered||asking||ctx.signal.aborted)return;previewId=gas.id;showInformation();},wait:1800})),onStop:()=>{previewId=null;showInformation();if(!delivered&&!ctx.signal.aborted)guideSelection();}});
 render();
}
