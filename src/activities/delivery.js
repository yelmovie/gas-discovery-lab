import {emphasizeConcept} from '../concept-focus.js';
import {touchDrag} from '../touch.js';
import {GASES} from '../data.js';
import {afterVoice,voiceForText} from '../game-voices.js';
import {canSendGas,validateDelivery} from '../model.js';
import {button,choices,escapeHTML,announce,html,shuffle} from '../ui.js';
import {icon} from '../icons.js';
import {sound,cue} from '../audio.js';
import {runGasTest,sceneMarkup} from './gas-bench.js';
const USE_VISUALS={
 nitrogen:{src:'/assets/prop-packet.webp',alt:'질소를 넣어 포장한 과자 봉지'},
 oxygen:{src:'/assets/visuals/oxygen-support-v1.webp',alt:'산소 용기에 호스와 호흡 마스크가 연결된 가상 호흡 지원 장치'},
 carbon:{src:'/assets/prop-soda.webp',alt:'이산화 탄소가 녹아 있는 탄산음료'},
 extinguisher:{src:'/assets/visuals/co2-extinguisher-v1.webp',alt:'넓은 검은 방사혼이 달린 이산화 탄소 소화기'}
};
// 시설 그림은 요청을 보여 주고, 기체가 실제로 쓰이는 그림은 배송이 끝난 뒤에 보여 준다.
const FACILITY_ART={'delivery-1':'/assets/visuals/facility-snack-v1.webp','delivery-2':'/assets/visuals/facility-breathing-v1.webp','delivery-3':'/assets/visuals/facility-soda-v1.webp','delivery-4':'/assets/visuals/facility-safety-v1.webp'};
const useVisual=(gas,task)=>USE_VISUALS[gas==='carbon'&&task.id==='delivery-4'?'extinguisher':gas];
const resting=new Map(); // 12-26: 틀린 뒤 지도로 나갔다 와도 쉬던 통이 그대로 쉬게, 페이지가 열려 있는 동안만 기억한다(저장 모양은 그대로)
export function mountDelivery(host,task,ctx){
 const gasOf=id=>GASES.find(g=>g.id===id),t=task.test;
 // 12-25: 먼저 시험하고 고른다. 기체 통을 시험대에 올려 손으로 해 보면 결과 그림이 그 통 아래에 남는다. 두 기체 이상 시험한 뒤, 시험한 기체만 시설로 보낼 수 있다.
 const tested=new Set((ctx.draft?.tested||[]).filter(gasOf)),sendable=id=>canSendGas(tested)&&tested.has(id);
 let selected=sendable(ctx.draft?.selected)?ctx.draft.selected:null,reason=ctx.draft?.reason||null,read=new Set(ctx.draft?.read||[]),delivered=false,previewId=null,misses=Number.isFinite(ctx.draft?.misses)?Math.max(0,ctx.draft.misses):0;
 // 시험대에 올라 있는 기체. running이면 시험하는 중, 아니면 끝난 모습을 보는 중.
 let bench=null,run=null,cancelBack=()=>{};
 // 12-26: 틀리면 통은 쉰다. 통 아래 시험 그림을 하나 다시 보거나 남은 기체를 시험해야 다시 실린다(그림은 보지 않고 통과 성질만 차례로 눌러 끝내지 못하게). again은 그동안의 안내와 빛낼 곳이고, 저장하지 않는다.
 let again=tested.size&&resting.get(task.id)||null;const rest=value=>{again=value;resting.set(task.id,value);};
 // 이유 보기는 고른 기체의 성질 두 가지다(2026-12-01). 같은 기체라도 시설마다 쓰이는 성질이 달라, 시험에서 본 것과 부탁을 견주어야 고를 수 있다.
 // 보기와 기체 카드 순서는 화면을 열 때마다 섞는다(2026-11-21: 정답이 늘 첫 자리여서 첫 칸만 눌러도 통과하던 문제).
 // 12-12 오후: 보기에 다른 기체 카드의 성질 하나를 더한다(이 시설의 답은 빼고). 카드를 읽었는지 견주는 보기라 정답을 알려 주지 않는다.
 const reasonOrder=Object.fromEntries(GASES.map(gas=>[gas.id,shuffle([...gas.facts,shuffle(GASES.filter(g=>g.id!==gas.id).flatMap(g=>g.facts).filter(f=>f!==task.reason))[0]])]));
 let gasMisses=0,prediction=gasOf(ctx.draft?.prediction)?ctx.draft.prediction:null;
 // 1번 의뢰(2026-12-01, L1): 시험하기 전에 어떤 기체일지 먼저 예상한다. 막지는 않는다(바로 통을 눌러도 진행되고, 그때는 예상 칸이 사라진다).
 const predicting=()=>task.predict&&!prediction&&!selected&&!previewId&&!bench&&!tested.size&&!delivered;
 // 4번 안전 시설(2026-11-21, 3-3b A17): 고를 때 통을 눌러서는 성질만 살펴보고, 기체는 시설의 「기체 넣는 곳」으로 직접 끌어 넣어야 실린다.
 // 배우는 것: 시험에서 본 것과 성질(불이 타는 것을 돕지 않음)을 근거로 고른 기체를 장치에 손으로 연결해 「성질 → 쓰임」을 잇는다. 키보드는 「기체 넣는 곳」(시설 카드)에서 Enter.
 const mustDrag=task.id==='delivery-4';
 host.innerHTML=`<div class="delivery-layout">
  <section class="lab-panel research-panel" aria-label="기체 조사">
   <div class="gas-cards" role="group" aria-label="시험할 기체. 통 색은 구분용이에요."></div>
   <div class="gas-information" hidden></div>
   <div class="reason-slot" aria-label="시설에 필요한 기체의 성질" hidden></div>
   <div class="reason-slot delivery-predict" aria-label="먼저 예상하기" hidden></div>
  </section>
  <aside class="lab-panel facility-panel" aria-label="${escapeHTML(task.facility)}">
   <div class="gas-bench" hidden></div>
   <div class="facility-request" aria-label="${escapeHTML(task.facility)}의 부탁">
    <img class="facility-art" src="${FACILITY_ART[task.id]}" alt="" draggable="false">
    <p class="facility-copy">${escapeHTML(task.goal)}</p>
    <span class="supply-port" aria-hidden="true">${icon('arrow')}<b>기체 넣는 곳</b></span>
   </div>
   <div class="evidence-slot"></div>
  </aside>
 </div>`;
 const layout=host.querySelector('.delivery-layout'),cards=host.querySelector('.gas-cards'),information=host.querySelector('.gas-information'),port=host.querySelector('.supply-port'),reasonSlot=host.querySelector('.reason-slot'),predictSlot=host.querySelector('.delivery-predict'),benchSlot=host.querySelector('.gas-bench');
 if(task.predict){const title=document.createElement('h3');title.className='reason-title';title.textContent='어떤 기체일까요?';
  predictSlot.append(title,choices(shuffle(GASES.map(g=>g.name)),name=>{if(prediction||ctx.signal.aborted)return;prediction=GASES.find(g=>g.name===name).id;sound();render();},{terms:ctx.terms}));}
 // 키보드 사용자는 끌어 넣을 자리(시설 카드)에 Tab으로 가서 Enter·Space로 살펴본 기체를 넣는다.
 // 2026-11-30: 끌기가 어려운 손가락·마우스도 같은 진도가 나오게, 살펴본 뒤 「기체 넣는 곳」(시설 카드)을 눌러도 실린다. 카드만 눌러서는 여전히 실리지 않는다.
 const dropZone=host.querySelector('.facility-request');
 if(mustDrag){dropZone.addEventListener('click',()=>{if(previewId)chooseGas(previewId);},{signal:ctx.signal});dropZone.addEventListener('keydown',event=>{if(event.key!=='Enter'&&event.key!==' ')return;event.preventDefault();if(previewId)chooseGas(previewId);},{signal:ctx.signal});}
 function save(){ctx.saveDraft({selected,reason,read:[...read],...(tested.size?{tested:[...tested]}:{}),...(misses?{misses}:{}),...(prediction?{prediction}:{})});}
 function closeBench(){cancelBack();run?.abort();run=null;bench=null;}
 function openBench(id,running){
  closeBench();bench={id,running};
  const gas=gasOf(id),scene=html(`<div class="gas-scene" data-art="${t.art}" data-gas="${id}" data-stage="${running?'loaded':'done'}" style="--p:${running?0:1}" ${running?`role="button" tabindex="0" aria-label="${escapeHTML(`${t.name}, ${gas.name}. ${t.act}`)}"`:`role="img" aria-label="${escapeHTML(`${t.name}, ${gas.name}. ${t.seen[id]}`)}"`}>${sceneMarkup(t.art,gas)}</div>`),note=html('<p class="bench-note" role="status"></p>');
  benchSlot.replaceChildren(scene,note);
  if(running)note.textContent=t.watch;return scene;
 }
 /* 안내 말(ctx.guide)이 바뀌면 나오던 목소리가 멈추므로 render() 뒤에 부른다 */
 function tell(id){const note=benchSlot.querySelector('.bench-note');note.textContent=t.seen[id];note.classList.add('is-seen');voiceForText(note,t.seen[id],ctx.signal);}
 // 시험: 통을 올리고 손으로 해 본다. 맞는 기체든 아니든 똑같이 끝까지 해 보고, 소리도 같다(소리로 답을 알리지 않는다).
 function testGas(id){
  if(delivered||ctx.signal.aborted||(bench?.running&&bench.id===id))return;
  previewId=null;selected=null;reason=null;read.add(id);sound('connect');
  const scene=openBench(id,true);run=new AbortController();const own=run;ctx.signal.addEventListener('abort',()=>own.abort(),{once:true,signal:own.signal});
  runGasTest(scene,t.gesture,{signal:own.signal,onDone:()=>{tested.add(id);rest(null);bench={id,running:false};scene.setAttribute('aria-label',`${t.name}, ${gasOf(id).name}. ${t.seen[id]}`);sound('measure');render();tell(id);
   // 둘째 시험까지 보고 나면(결과를 말하는 중이면 다 말한 뒤) 시설 그림으로 돌아와 보낼 기체를 고른다.
   if(canSendGas(tested))cancelBack=afterVoice(3000/(ctx.getPlaybackSpeed?.()||1),()=>{closeBench();render();});}});
  render();
 }
 function lookAt(id){if(delivered||ctx.signal.aborted)return;previewId=null;rest(null);sound();openBench(id,false);render();tell(id);}
 const showTest=id=>tested.has(id)?lookAt(id):testGas(id);
 function chooseGas(id){if(delivered||again||ctx.signal.aborted)return;previewId=null;closeBench();
  if(selected!==id)reason=null;
  selected=id;read.add(id);sound('connect');showReasons();render();port.classList.remove('just-loaded');void port.offsetWidth;port.classList.add('just-loaded');}
 function inspectGas(id){if(delivered||ctx.signal.aborted)return;closeBench();previewId=id;read.add(id);sound();render();}
 const remind=()=>{sound();render();}; // 쉬는 통을 누르면 싣지 않고, 어디를 다시 볼지 한 번 더 말한다
 const tapTank=id=>!sendable(id)?showTest(id):again?remind():mustDrag?inspectGas(id):chooseGas(id),dropTank=id=>!sendable(id)?showTest(id):again?remind():chooseGas(id);
 for(const gas of shuffle(GASES)){
  const b=button(`<span class="gas-orb gas-tank" style="--gas-color:${gas.color}" aria-hidden="true"><img src="/assets/visuals/gas-${gas.id}-v1.webp" alt="" draggable="false"><b>${escapeHTML(gas.symbol)}</b></span><strong>${gas.name}</strong>`,()=>tapTank(gas.id),'gas-card'),result=button('시험하기',()=>showTest(gas.id),'gas-result'),column=html('<div class="gas-column"></div>');
  b.dataset.gas=result.dataset.gas=gas.id;b.setAttribute('aria-label',`${gas.name} 통`);
  touchDrag(b,{signal:ctx.signal,selector:'.facility-panel',onDrop:()=>dropTank(gas.id)});
  column.append(b,result);cards.append(column);
 }
 function paintResults(){
  for(const result of cards.querySelectorAll('.gas-result')){const id=result.dataset.gas,gas=gasOf(id),known=tested.has(id);
   if(known&&!result.classList.contains('is-known')){result.classList.add('is-known');result.innerHTML=`<span class="gas-scene is-small" data-art="${t.art}" data-gas="${id}" data-stage="done" style="--p:1" aria-hidden="true">${sceneMarkup(t.art,gas)}</span>`;}
   result.setAttribute('aria-label',known?`${gas.name} 시험 결과 다시 보기. ${t.seen[id]}`:`${gas.name} 시험하기`);result.disabled=delivered;
   result.classList.toggle('is-open',bench?.id===id);}
 }
 function showInformation(){
  if(delivered||ctx.signal.aborted)return;
  for(const b of cards.querySelectorAll('.gas-card'))b.classList.toggle('is-observing',b.dataset.gas===previewId);
  // 고른 기체의 성질은 오른쪽 보기로 보여 주므로, 목록은 살펴보는 동안에만 보인다.
  const gas=gasOf(previewId);
  information.hidden=!gas;
  if(!gas){information.replaceChildren();return;}
  information.innerHTML=`<div class="gas-use-copy" aria-label="${escapeHTML(gas.name)}의 성질"><ul>${gas.facts.map(f=>`<li>${emphasizeConcept(f,ctx.terms)}</li>`).join('')}</ul></div>`;
 }
 const untested=()=>GASES.filter(g=>!tested.has(g.id)).map(g=>`.gas-card[data-gas="${g.id}"]`);
 function guideSelection(){
  if(predicting()){ctx.guide?.('예상하기','시험하기 전에 예상 하나를 골라요.',['과자가 공기 속 무엇과 만나면 맛이 변할지 떠올려요.','틀려도 괜찮아요. 예상한 뒤 시험해서 확인해요.']);ctx.nextAction?.('.delivery-predict .choice-group');return;}
  const hints=['시설이 무엇을 부탁했는지 먼저 살펴봐요.','시험 그림을 나란히 보고 무엇이 달라졌는지 비교해요.','부탁한 대로 된 시험 그림을 찾아요.'];
  if(bench?.running){ctx.guide?.('시험하기',t.act,hints);ctx.nextAction?.('.gas-bench .gas-scene');return;}
  if(again){ctx.guide?.('다시 살펴봐요',again.hint,hints);ctx.nextAction?.(again.look);return;}
  const placing=mustDrag&&previewId,choosingReason=selected&&!placing;
  // 시험한 두 그림이 같으면 아직 고를 근거가 없다. 남은 기체를 시험하게 한다.
  const alike=canSendGas(tested)&&!placing&&!choosingReason&&tested.size<GASES.length&&new Set([...tested].map(id=>t.seen[id])).size===1;
  if(!canSendGas(tested)||alike){ctx.guide?.('시험할 기체 고르기',alike?'두 그림이 같아요. 남은 기체도 시험해 봐요.':tested.size?'다른 기체도 하나 더 시험해 봐요.':'기체 통을 눌러 시험대에 올려요.',hints);ctx.nextAction?.(untested());return;}
  ctx.guide?.(placing?'기체 넣기':choosingReason?'성질 선택':'보낼 기체 고르기',placing?'기체 통을 「기체 넣는 곳」으로 끌어 넣어요. 그곳을 눌러도 돼요.':choosingReason?'시험에서 본 것과 맞는 성질을 골라요.':tested.size<GASES.length?'시험 그림을 비교해 보낼 기체를 골라요. 하나 더 시험해도 돼요.':'시험 그림을 비교해, 시설에 보낼 기체 통을 골라요.',hints);
  ctx.nextAction?.(placing?'.facility-request':choosingReason?'.reason-slot .choice-group':'.gas-card:not(.is-ruled-out)');
 }
 function render(){
  layout.dataset.view=bench?'bench':'request';benchSlot.hidden=!bench;
  for(const b of cards.querySelectorAll('.gas-card')){const active=b.dataset.gas===selected;b.classList.toggle('selected',active);b.classList.toggle('is-testing',bench?.running===true&&bench.id===b.dataset.gas);b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-disabled',String(Boolean(again)&&tested.has(b.dataset.gas)));b.disabled=delivered||b.classList.contains('is-ruled-out');}
  paintResults();
  reasonSlot.hidden=!selected||Boolean(mustDrag&&previewId);
  predictSlot.hidden=!predicting();
  guideSelection();
  showInformation();
  port.classList.toggle('ready',Boolean(selected));
  if(mustDrag){const look=gasOf(previewId);if(canSendGas(tested)){dropZone.tabIndex=0;dropZone.setAttribute('role','button');}dropZone.setAttribute('aria-label',look?`살펴본 ${look.name}를 기체 넣는 곳에 넣기`:canSendGas(tested)?'기체 넣는 곳. 기체 통을 끌어 넣어요.':`${task.facility}의 부탁`);}
  save();
 }
 function showReasons(){
  const gas=gasOf(selected);reasonSlot.replaceChildren();if(!gas)return;
  if(!gas.facts.includes(reason))reason=null;
  const title=document.createElement('h3');title.className='reason-title';title.textContent=`${gas.name}의 어떤 성질이 필요할까요?`;
  reasonSlot.append(title,choices(reasonOrder[gas.id],value=>{if(delivered||ctx.signal.aborted)return;reason=value;sound();render();deliver();},{selected:reason,terms:ctx.terms}));
 }
 showReasons();
 function deliver(){
  if(delivered||ctx.signal.aborted||!selected||!reason)return;
  const result=validateDelivery(selected,reason,task);
  if(!result.ok){
   misses++;
   // 무엇을 다시 비교할지 한 줄로 알려 준다.
   // 기체를 잘못 골랐을 때: 1번째 그 기체의 시험 그림을 다시 보게(기체마다 다른 녹음 문장) → 2번째 어떤 그림을 찾을지 → 3번째부터 맞지 않은 기체를 빼고 둘만 견준다.
   // 12-25: 알맞은 기체를 아직 시험하지 않았으면 찾을 그림이 없으므로, 2번째부터 남은 기체를 시험하게 한다.
   let hint='시험 그림을 다시 봐요. 본 것과 맞고, 시설에 필요한 성질은 어느 것일까요?',look='.gas-column:not(:has(.is-ruled-out)) .gas-result.is-known';
   if(result.kind==='gas'){
    gasMisses++;const wrong=gasOf(selected);
    hint=`${wrong.name}를 넣었던 그림을 다시 봐요. 시설이 부탁한 일과 맞나요?`;look=`.gas-result[data-gas="${wrong.id}"]`;
    if(gasMisses>1&&!tested.has(task.gas)){hint='남은 기체도 시험해 봐요.';look=untested();}
    else if(gasMisses===2){hint=task.clue;look='.gas-result.is-known';}
    // 12-12 오후: 「둘만 견준다」는 뜻대로 한 장만 뺀다(전에는 틀릴 때마다 빼 정답 한 장만 남았다).
    else if(gasMisses>=3&&!cards.querySelector('.is-ruled-out')){cards.querySelector(`.gas-card[data-gas="${wrong.id}"]`).classList.add('is-ruled-out');hint=`${wrong.name}는 이 부탁에 맞지 않았어요. 남은 기체의 시험 그림을 살펴봐요.`;look='.gas-column:not(:has(.is-ruled-out)) .gas-result';}
    else if(gasMisses>=3){hint=task.clue;look='.gas-result.is-known';}
   }
   // 2026-12-12: 틀리면 실은 기체를 내린다. 12-26: 시험 그림을 다시 본 뒤에 통을 직접 다시 눌러야 보기가 열린다.
   selected=null;reason=null;rest({hint,look});showReasons();
   sound('retry');render();announce(hint); // 12-22: 오답음 먼저, 대사는 그 뒤
   cards.querySelector('.is-next-action')?.focus({preventScroll:true}); // 키보드로 고르던 아이도 다시 볼 곳에서 이어 한다
   return;
  }
  finish();
 }
 function finish(){
  delivered=true;
  previewId=null;closeBench();layout.dataset.view='request';benchSlot.hidden=true;ctx.nextAction?.([]);
  cards.querySelectorAll('button').forEach(b=>b.disabled=true);
  reasonSlot.querySelectorAll('button').forEach(b=>b.disabled=true);
  host.querySelector('.research-panel').classList.add('delivery-complete');
  const visual=useVisual(task.gas,task);
  const guess=gasOf(prediction),right=gasOf(task.gas);
  const note=guess?(guess.id===right.id?`내 예상 「${guess.name}」 그대로, 시험해 보니 ${right.name}가 알맞았어요.`:`내 예상은 「${guess.name}」. 시험해 보니 ${right.name}가 알맞았어요.`):'';
  information.hidden=false;information.innerHTML=`<img class="gas-use-image" src="${visual.src}" alt="${escapeHTML(visual.alt)}" draggable="false">${note?`<p class="prediction-note">${escapeHTML(note)}</p>`:''}`;
  port.classList.add('connected');sound('connect');if(task.prop==='soda')cue('fizz',{delay:.2});
  ctx.complete(t.learn?`${task.why} ${t.learn}`:task.why,{gas:selected,reason,investigated:[...read],test:t.art,tested:[...tested],attempts:misses+1,firstTry:misses===0,...(prediction?{prediction,predictionMatched:prediction===task.gas}:{})});
 }
 // 자동재생(12-25): 성질은 시험한 기체 것만 보여 준다. 아직 시험한 것이 없으면 답이 아닌 기체 하나로 시험하는 모습을 먼저 보여 준다.
 // 보여 준 시험은 기록에 남기지 않는다(두 기체는 학생이 직접 시험한다). 예상하기 전이거나 학생이 시험하는 중이면 할 일만 짚는다.
 let showing=false;
 const showFacts=gas=>({label:`${gas.name}의 성질을 살펴봐요.`,target:`.gas-card[data-gas="${gas.id}"]`,run:()=>{previewId=gas.id;showInformation();},wait:2200});
 function showTestSteps(gas){
  let step=()=>{};const target='.gas-bench .gas-scene';
  return [
   {label:`${gas.name} 통을 시험대에 올려요.`,target:`.gas-card[data-gas="${gas.id}"]`,run:()=>{showing=true;sound('connect');const scene=openBench(gas.id,true);run=new AbortController();step=runGasTest(scene,t.gesture,{signal:run.signal,onDone:()=>{const note=benchSlot.querySelector('.bench-note');note.textContent=t.seen[gas.id];note.classList.add('is-seen');sound('measure');}});render();},wait:1600},
   ...[1,2,3].map(()=>({label:t.act,target,run:()=>{step();},wait:1000})),
   {label:'달라진 것이 있는지 그림을 살펴봐요.',target,run:()=>{},wait:2200},
   showFacts(gas)
  ];
 }
 ctx.playback?.({steps:()=>{
  const stop={run:()=>false},known=GASES.filter(g=>tested.has(g.id));
  if(predicting()||bench?.running)return [stop];
  return [...(known.length?known.map(showFacts):showTestSteps(gasOf(task.gas==='oxygen'?'nitrogen':'oxygen'))),...(canSendGas(tested)?[]:[stop])];
 },onStop:()=>{previewId=null;if(showing){showing=false;closeBench();}if(delivered||ctx.signal.aborted)showInformation();else render();}});
 ctx.signal.addEventListener('abort',closeBench,{once:true});
 render();
}
