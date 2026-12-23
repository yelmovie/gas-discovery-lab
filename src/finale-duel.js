// 마무리 대결 화면(2026-12-05, F4). 규칙과 문장은 finale-duel-rules.js.
import {STAGES} from './data.js';
import {button,announce,shuffle,escapeHTML} from './ui.js';
import {sound} from './audio.js';
import {icon} from './icons.js';
import {DUEL_CLAIMS,duelHint} from './finale-duel-rules.js';

export function mountFinaleDuel(body,{signal,onDone}){
 const records=STAGES.map(s=>({id:s.id,name:s.evidence,place:s.name}));
 let index=0,stars=0,misses=0;
 function ask(){
  const claim=DUEL_CLAIMS[index];let wrong=0;
  body.innerHTML=`<div class="finale-duel">
   <p class="duel-step">마무리 대결 · ${index+1}/${DUEL_CLAIMS.length}</p>
   <div class="duel-claim"><img src="/assets/map-airship/base.webp" alt="풍선 악당" draggable="false"><p>${escapeHTML(claim.say)}</p></div>
   <h2>어떤 증거 기록으로 반박할까요?</h2>
   <div class="duel-options" role="group" aria-label="반박할 증거 기록"></div>
   <p class="duel-feedback" role="status"></p>
  </div>`;
  const options=body.querySelector('.duel-options'),feedback=body.querySelector('.duel-feedback');
  for(const record of shuffle(records)){
   const b=button(`${icon('book')}<span>${escapeHTML(record.name)}<small>${escapeHTML(record.place)}</small></span>`,()=>pick(record,b),'choice duel-record');
   b.dataset.stage=record.id;options.append(b);
  }
  function pick(record,b){
   if(signal.aborted||b.disabled)return;
   if(record.id!==claim.stage){
    misses++;wrong++;b.disabled=true;b.classList.add('is-ruled-out');
    const hint=duelHint(claim,wrong,record.id);
    if(hint.halve){const rest=[...options.children].filter(x=>!x.disabled&&x.dataset.stage!==claim.stage);for(const x of rest.slice(1)){x.disabled=true;x.classList.add('is-ruled-out');}}
    feedback.textContent=hint.text;announce(hint.text);sound('retry');return;
   }
   if(wrong===0)stars++;
   for(const x of options.children)x.disabled=true;
   b.classList.add('selected');sound('success');
   feedback.textContent=claim.why;
   const last=index===DUEL_CLAIMS.length-1;
   const next=button(`${last?'대결 끝내기':'다음 주장'} ${icon('arrow')}`,()=>{if(signal.aborted)return;if(last)finish();else{index++;ask();}},'button gold duel-next');
   body.querySelector('.finale-duel').append(next);next.focus({preventScroll:true});
  }
 }
 function finish(){
  body.innerHTML=`<div class="finale-duel is-won">
   <p class="duel-step">마무리 대결 끝</p>
   <p class="duel-stars" role="img" aria-label="처음 고른 증거로 반박한 주장 ${DUEL_CLAIMS.length}개 중 ${stars}개">${DUEL_CLAIMS.map((_,i)=>`<span class="${i<stars?'is-star':''}">${icon('star')}</span>`).join('')}</span></p>
   <h2>악당의 주장을 모두 증거로 반박했어요!</h2>
   <p>처음 고른 증거로 반박한 주장: ${stars}개</p>
  </div>`;
  const go=button(`내 장치 연결하기 ${icon('arrow')}`,()=>{if(!signal.aborted)onDone({stars,misses});},'button gold begin-repair');
  body.querySelector('.finale-duel').append(go);go.focus({preventScroll:true});
 }
 ask();
}
