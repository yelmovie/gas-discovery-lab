// 예상과 관찰을 견주는 한 줄, 생활 속 예를 묻는 질문을 세 화면(2D 실험, 산악 2D, 산악 3D)이 함께 쓴다(2026-12-01).
import {choices,escapeHTML,announce,shuffle} from '../ui.js';
import {sound} from '../audio.js';

/** 예상(bigger·same·smaller)과 실제 변화를 한 줄로 견준다. 맞고 틀림을 매기지 않고 본 것을 말한다. */
export function predictionNote(options,prediction,observed,seen){
 const picked=options.find(o=>o.value===prediction);if(!picked||!seen[observed])return '';
 return prediction===observed?`내 예상 「${picked.label}」 그대로, ${seen[observed]}.`:`내 예상은 「${picked.label}」. 해 보니 ${seen[observed]}.`;
}
/** 틀리면 정답을 말하지 않고 hints를 차례로 보여 준다: 다시 볼 곳 → 비교 단서 → 절반 풀이. 처음 고른 오답 보기마다 그 보기에 맞춘 안내(task.wrongHints)가 있으면 그것을 쓴다. */
export function mountTransfer(slot,task,ctx,{hints,onMiss=()=>{},onCorrect}){
 const steps=hints.filter(Boolean),tried=new Set();let level=0,done=false;
 slot.innerHTML=`<div class="transfer-question${task.example?' has-example':''}">${task.example?`<img class="transfer-example" src="${task.example}" alt="${escapeHTML(task.exampleAlt||'')}" draggable="false">`:''}<h3>${escapeHTML(task.transfer)}</h3></div>`;
 slot.append(choices(shuffle(task.choices),value=>{
  if(done||ctx.signal.aborted)return;
  if(value===task.answer){done=true;onCorrect(value);return;}
  onMiss();
  // 처음 고른 오답 보기는 그 보기에 맞춘 안내, 같은 보기를 다시 고르면 단계 안내(비교 단서 → 절반 풀이)로 넘어간다.
  const own=!tried.has(value)&&task.wrongHints?.[value];tried.add(value);
  const hint=own||steps[Math.min(++level,steps.length)-1];
  ctx.guide?.('다시 생각해요',hint);announce(hint);sound('retry');
 },{terms:ctx.terms}));
}
