import {touchDrag} from '../touch.js';
import {GASES} from '../data.js';
import {resumeDelivery,validateDelivery} from '../model.js';
import {button,choices,escapeHTML,announce,shuffle} from '../ui.js';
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
 const gas=GASES.find(g=>g.id===task.gas);
 let {selected,misses}=resumeDelivery(task,ctx.draft),delivered=false;
 const reasons=shuffle([...gas.facts,shuffle(GASES.filter(g=>g!==gas).flatMap(g=>g.facts))[0]]);
 host.innerHTML=`<div class="delivery-layout">
  <section class="lab-panel facility-panel">
   <div class="facility-request">
    <img class="facility-art" src="${FACILITY_ART[task.id]}" alt="${escapeHTML(task.facility)}" draggable="false">
    <p class="facility-copy">${escapeHTML(task.goal)}</p>
   </div>
   <p class="delivery-hint" hidden></p>
   <div class="evidence-slot"></div>
  </section>
  <section class="lab-panel research-panel">
   <div class="delivery-question">
    <h2>어떤 기체일까요?</h2>
    <div class="gas-cards" role="group" aria-label="보낼 기체를 골라요"></div>
   </div>
   <div class="reason-slot" hidden></div>
   <div class="gas-information" hidden></div>
  </section>
 </div>`;
 const propertyQuestion=`${gas.name}의 어떤 성질이 필요할까요?`;
 const cards=host.querySelector('.gas-cards'),slot=host.querySelector('.reason-slot');
 const hint=host.querySelector('.delivery-hint'),information=host.querySelector('.gas-information');
 const stopped=()=>delivered||ctx.signal.aborted;
 const save=()=>ctx.saveDraft({selected,misses});
 function guide(){
  if(stopped())return;
  host.querySelector('.facility-copy').textContent=selected?task.goal:task.facility;
  if(selected)ctx.question?.('성질',propertyQuestion);
  else ctx.question?.('기체',task.goal);
  const message=selected?'이곳에 필요한 성질을 골라요.':hint.hidden?'그림을 보고 기체 통을 눌러요.':'시설이 부탁한 일을 다시 읽고, 그 일에 맞는 성질을 가진 기체를 찾아봐요.';
  ctx.guide?.(selected?'성질 고르기':'기체 고르기',message,[task.clue,task.goal]);
  ctx.nextAction?.(selected?'.reason-slot .choice-group':'.gas-cards');
 }
 function retry(){
  misses++;
  hint.textContent=task.clue;
  hint.hidden=false;
  sound('retry');save();guide();announce(task.clue);
 }
 function chooseReason(reason){
  if(stopped()||!selected)return;
  if(!validateDelivery(selected,reason,task).ok){retry();return;}
  delivered=true;
  ctx.nextAction?.([]);
  host.querySelector('.delivery-question').hidden=slot.hidden=hint.hidden=true;
  const visual=useVisual(selected,task);
  information.innerHTML=`<img class="gas-use-image" src="${visual.src}" alt="${escapeHTML(visual.alt)}" draggable="false"><strong>${gas.name} 배송 완료!</strong>`;
  information.hidden=false;
  sound('connect');if(task.prop==='soda')cue('fizz',{delay:.2});
  ctx.complete(task.why,{gas:selected,reason,investigated:[selected],attempts:misses+1,firstTry:misses===0});
 }
 function render(){
  for(const card of cards.children){
   const picked=card.dataset.gas===selected;
   card.classList.toggle('selected',picked);
   card.setAttribute('aria-pressed',String(picked));
  }
  slot.hidden=!selected;
  slot.replaceChildren();
  if(selected){
   const title=document.createElement('h3');
   title.textContent=propertyQuestion;
   slot.append(title,choices(reasons,chooseReason,{group:title.textContent,pace:false}));
  }
 }
 function select(id,keyboard=false){
  if(stopped())return;
  selected=id===task.gas?id:null;
  hint.hidden=true;render();
  if(!selected){retry();return;}
  sound();save();guide();
  if(keyboard)slot.querySelector('button').focus({preventScroll:true});
 }
 for(const g of shuffle(GASES)){
  const card=button(`<span class="gas-orb gas-tank" style="--gas-color:${g.color}" aria-hidden="true"><img src="/assets/visuals/gas-${g.id}-v1.webp" alt="" draggable="false"><b>${g.symbol}</b></span><strong>${g.name}</strong>`,event=>select(g.id,event.detail===0),'gas-card');
  card.dataset.gas=g.id;card.setAttribute('aria-label',g.name+' 통');
  cards.append(card);
  touchDrag(card,{signal:ctx.signal,selector:'.facility-panel',onDrop:()=>select(g.id)});
 }
 render();guide();
 ctx.playback?.({steps:()=>[
  {label:task.goal,target:'.facility-request',wait:2400},
  {label:selected?'이곳에 필요한 성질을 골라요.':'그림에 맞는 기체 통을 눌러요.',target:selected?'.reason-slot .choice-group':'.gas-cards',wait:2100}
 ],onStop:guide});
}
