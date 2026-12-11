// 예상과 관찰을 견주는 한 줄, 생활 속 예를 묻는 질문을 세 화면(2D 실험, 산악 2D, 산악 3D)이 함께 쓴다(2026-12-01).
import {choices,escapeHTML,announce,shuffle} from '../ui.js';
import {sound} from '../audio.js';

/** 예상(bigger·same·smaller)과 실제 변화를 한 줄로 견준다. 맞고 틀림을 매기지 않고 본 것을 말한다. */
export function predictionNote(options,prediction,observed,seen){
 const picked=options.find(o=>o.value===prediction);if(!picked||!seen[observed])return '';
 return prediction===observed?`내 예상 「${picked.label}」 그대로, ${seen[observed]}.`:`내 예상은 「${picked.label}」. 해 보니 ${seen[observed]}.`;
}
/** 틀리면 정답을 말하지 않고 hints를 차례로 보여 준다: 다시 볼 곳 → 비교 단서 → 절반 풀이. 처음 고른 오답 보기마다 그 보기에 맞춘 안내(task.wrongHints)가 있으면 그것을 쓴다.
 * evidence(관찰한 곳 선택자)를 주면 틀린 뒤 lookAgain으로 관찰한 곳에 돌려보낸다. */
export function mountTransfer(slot,task,ctx,{hints,onMiss=()=>{},onCorrect,evidence=''}){
 const steps=hints.filter(Boolean),tried=new Set();let level=0,done=false;
 slot.innerHTML=`<div class="transfer-question${task.example?' has-example':''}">${task.example?`<img class="transfer-example" src="${task.example}" alt="${escapeHTML(task.exampleAlt||'')}" draggable="false">`:''}<h3>${escapeHTML(task.transfer)}</h3></div>`;
 const group=choices(shuffle(task.choices),value=>{
  if(done||ctx.signal.aborted)return;
  if(value===task.answer){done=true;onCorrect(value);return;}
  onMiss();
  // 처음 고른 오답 보기는 그 보기에 맞춘 안내, 같은 보기를 다시 고르면 단계 안내(비교 단서 → 절반 풀이)로 넘어간다.
  const own=!tried.has(value)&&task.wrongHints?.[value];tried.add(value);
  const hint=own||steps[Math.min(++level,steps.length)-1];
  ctx.guide?.('다시 생각해요',hint);announce(hint);sound('retry');
  if(evidence)lookAgain(group,[...(slot.closest('.activity-host')||document).querySelectorAll(evidence)],ctx,`.${slot.classList[0]} .choice-group`);
 },{terms:ctx.terms});
 slot.append(group);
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
