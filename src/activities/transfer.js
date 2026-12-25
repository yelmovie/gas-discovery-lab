// 예상과 관찰을 견주는 한 줄, 생활 속 예를 묻는 질문을 세 화면(2D 실험, 산악 2D, 산악 3D)이 함께 쓴다(2026-12-01).
import {choices,escapeHTML,announce,shuffle} from '../ui.js';
import {sound} from '../audio.js';

/** 예상(bigger·same·smaller)과 실제 변화를 한 줄로 견준다. 맞고 틀림을 매기지 않고 본 것을 말한다(12-11: 짧게 「예상대로/예상과 달리」). */
export function predictionNote(options,prediction,observed,seen){
 const picked=options.find(o=>o.value===prediction);if(!picked||!seen[observed])return '';
 return `${prediction===observed?'예상대로':'예상과 달리'} ${seen[observed]}.`;
}
/** 틀리면 정답을 말하지 않고 hints를 차례로 보여 준다: 다시 볼 곳 → 비교 단서 → 절반 풀이. 처음 고른 오답 보기마다 그 보기에 맞춘 안내(task.wrongHints)가 있으면 그것을 쓴다.
 * 2026-12-12(막 눌러 통과 막기): 두 단계로 묻는다. seen({question,options,answer})이 있으면 먼저 「본 것」을 고르고, task.transfer가 있으면 이어서 새 상황을 고른다.
 * 틀리면 redo(resume)로 실험을 학생이 직접 다시 하게 하고(자동재생은 활동 쪽에서 쉰다), 기록이 다시 모이면 resume()으로 첫 질문부터 다시 연다.
 * redo가 없는 화면은 evidence(관찰한 곳 선택자)를 눌러 다시 본 뒤에 보기가 열린다. 점수·시간 대가는 없다.
 * 12-25: seen.spots(고르기 함수)가 있으면 글 보기를 띄우지 않고 활동이 그림에서 바로 짚게 한다. seen.target은 그때 강조할 곳이다. */
export function mountTransfer(slot,task,ctx,{hints,onMiss=()=>{},onCorrect,evidence='',seen=null,onSeen=()=>{},redo=null,basis=null}){
 const steps=hints.filter(Boolean),tried=new Set(),choicesAt=`.${slot.classList[0]} .choice-group`;let level=0,done=false,stage=seen?'seen':'apply',picked,arcadeOff=false;
 const spotting=()=>stage==='seen'&&!!seen.spots,next=()=>ctx.nextAction?.(spotting()?seen.target:choicesAt);
 function ask(){
  // 12-22 2차: task.arcade가 있으면 생활 속 예를 보기 대신 직접 달려 확인한다(공기 대시). 끝까지 가면 정답을 고른 것과 같이 이어지고, 「보기로 답하기」나 불러오기 실패면 보기로 돌아온다.
  if(stage==='apply'&&task.arcade&&!arcadeOff){
   const host=slot.closest('.activity-host');if(host){
    slot.hidden=false;slot.innerHTML=`<div class="transfer-question"><h3>${escapeHTML(task.transfer)}</h3><p>직접 달려서 확인해요.</p></div>`;ctx.nextAction?.([]);
    const back=()=>{arcadeOff=true;if(!done&&!ctx.signal.aborted){ask();next();}};
    import('../run-stage/air-dash.js').then(m=>m.mountAirDash(host,task.arcade,ctx,{onClassic:back,onDone:()=>{if(done||ctx.signal.aborted)return;picked=task.answer;if(basis){sound();stage='basis';ask();next();return;}done=true;slot.querySelector('.transfer-question')?.remove();onCorrect(picked);}})).catch(back); // 12-22: 달리기를 끝내면 「직접 달려서 확인해요」 카드만 내린다(결과 카드와 같은 뜻이 두 번 남지 않게). 칸은 결과가 들어갈 수 있어 숨기지 않는다
    return;
   }
  }
  // 12-12 오후: 결론 뒤에 basis({question,options,answer,retry})가 있으면 「어떻게 알았나요?」를 하나 더 묻는다(11번 근거 고르기 방식).
  const apply=stage==='apply',q=stage==='basis'?basis:apply?null:seen,picture=apply&&task.example;
  if(stage==='basis')ctx.guide?.('근거 고르기','실험에서 본 것으로 골라요.');
  slot.hidden=spotting();
  slot.innerHTML=slot.hidden?'':`<div class="transfer-question${picture?' has-example':''}">${picture?`<img class="transfer-example" src="${task.example}" alt="${escapeHTML(task.exampleAlt||'')}" draggable="false">`:''}<h3>${escapeHTML(apply?task.transfer:q.question)}</h3></div>`;
  let group=null;const choose=value=>{
   if(done||ctx.signal.aborted)return;
   if(value===(apply?task.answer:q.answer)){
    if(stage==='seen'){onSeen();if(task.transfer||basis){sound();stage=task.transfer?'apply':'basis';ask();next();return;}}
    if(apply){picked=value;if(basis){sound();stage='basis';ask();next();return;}}
    done=true;onCorrect(picked);return;
   }
   onMiss();
   // 본 것을 틀리면 다시 볼 곳, 새 상황은 처음 고른 오답 보기에 맞춘 안내 → 같은 보기를 다시 고르면 단계 안내(비교 단서 → 절반 풀이).
   const own=apply&&!tried.has(value)&&task.wrongHints?.[value];if(apply)tried.add(value);
   const hint=own||(!apply&&q.retry)||steps[Math.min(apply?++level:1,steps.length)-1];
   // 12-12 오후: 다시 한 뒤에는 첫 질문(본 것)부터 다시 묻는다. 뒤 질문만 찍어 넘어가지 않게.
   // 12-22 2차: 지우기 전에 방금 기록을 1.3초 보여 준다(무엇을 다시 하는지 보이게). 그동안 보기는 숨긴다.
   if(redo){slot.hidden=true;const view=slot.closest('.activity-host')||slot.parentElement;view?.classList.add('is-reviewing');ctx.nextAction?.([]);
    setTimeout(()=>{view?.classList.remove('is-reviewing');if(done||ctx.signal.aborted)return;redo(()=>{if(done||ctx.signal.aborted)return;stage=seen?'seen':'apply';ask();next();});},1300);}
   sound('retry');ctx.guide?.('다시 생각해요',hint);announce(hint); // 12-22: 오답음 먼저, 대사는 그 뒤(겹치지 않게)
   if(!redo&&evidence)lookAgain(group,[...(slot.closest('.activity-host')||document).querySelectorAll(evidence)],ctx,choicesAt);
  };
  if(spotting()){seen.spots(choose);return;}
  group=choices(shuffle(apply?task.choices:q.options),choose,{terms:apply?ctx.terms:[]}); // 본 것 보기에는 낱말 강조를 넣지 않는다(강조된 보기 하나가 답으로 읽히지 않게)
  slot.append(group);
 }
 ask();
}
/** 틀린 뒤(2026-12-11): 보기는 잠깐 쉬고 관찰한 곳(targets)만 빛난다. 그곳을 누르면 다시 보여 주고 보기를 연다.
 * 정답 칸은 빛내지 않고, 점수·시간 대가 없으며, 보이는 곳이 없으면 잠그지 않는다(막히지 않게). */
export function lookAgain(group,targets,ctx,reopen){
 const shown=targets.filter(el=>el?.getClientRects().length);if(!shown.length)return;
 const buttons=[...group.querySelectorAll('button')],off=new AbortController(),added=[];
 group.classList.add('is-waiting');buttons.forEach(b=>b.disabled=true);ctx.nextAction?.([]);
 const open=event=>{
  if(event.type==='keydown'){if(!['Enter',' '].includes(event.key))return;event.preventDefault();}
  if(ctx.signal.aborted)return;
  off.abort();sound();
  for(const el of shown){el.classList.remove('look-again');el.classList.add('look-replay');setTimeout(()=>el.classList.remove('look-replay'),950);}
  for(const el of added)el.removeAttribute('tabindex');
  group.classList.remove('is-waiting');buttons.forEach(b=>b.disabled=false);ctx.nextAction?.(reopen);
 };
 for(const el of shown){
  el.classList.add('look-again');if(!el.matches('button,input,[tabindex]')){el.tabIndex=0;added.push(el);}
  el.addEventListener('pointerdown',open,{signal:off.signal});el.addEventListener('keydown',open,{signal:off.signal});
 }
 shown[0].focus?.({preventScroll:true});
}
