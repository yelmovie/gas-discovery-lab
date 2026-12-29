import { createPipePuzzle, tracePipe, ports, flowExits, PIPE_PATTERNS } from '../model.js';
import { button, prop } from '../ui.js';
import {icon} from '../icons.js';
import {sound,cue} from '../audio.js';
import {pipeArtwork} from '../pipe-art.js';
import {fanArtwork} from '../device-art.js';
import {mountTransfer} from './transfer.js';
import {mountLeak} from './leak.js';
export function mountFlow(host,task,ctx){
 if(task.leak)return mountLeak(host,task,ctx);
 const draft=ctx.draft||{},initial=createPipePuzzle(task.pattern);
 const cells=Array.isArray(draft.cells)&&draft.cells.length===9&&draft.cells.every((c,i)=>c?.type===initial[i].type&&Number.isInteger(c.rotation))?draft.cells.map(c=>({...c,rotation:((c.rotation%4)+4)%4})):initial;
 let resumeAsk=null,solved=false,testing=true,leaks=Number.isInteger(draft.leaks)&&draft.leaks>0?draft.leaks:0,turns=Number.isFinite(draft.turns)?Math.max(0,draft.turns):0,completionTimer=0;
 host.innerHTML=`<div class="flow-layout">
  <section class="pipe-panel" aria-label="관을 눌러 연결하는 바람길">
   <div class="pipe-station">
    <div class="pipe-end source-end">${prop('pump','', '공기를 보내는 펌프')}<span class="pipe-port-label">펌프 ${icon('arrow')}</span></div>
    <div class="pipe-grid" role="group" aria-label="3행 3열 관 연결, 누르면 90도 회전"></div>
    <div class="pipe-end target-end">${fanArtwork('fan-target')}<span class="pipe-port-label">${icon('arrow')} 팬</span></div>
   </div>
   <p class="sr-only flow-status" role="status"></p>
  </section>
  <div class="evidence-slot"></div>
 </div>`;
 const grid=host.querySelector('.pipe-grid'),status=host.querySelector('.flow-status');
 // 예측 의뢰(task.predict): 관을 돌리기 전에 공기가 멈출 칸을 하나 고른다. 고르기 전에는 바람 표시를 숨겨 답이 보이지 않게 한다.
 const cellIndex=value=>Number.isInteger(value)&&value>=0&&value<9?value:null;
 let prediction=cellIndex(draft.prediction),stopAt=cellIndex(draft.stopAt);
 const predicting=()=>task.predict===true&&prediction===null,ORDER=['첫째','둘째','셋째'],where=i=>`${ORDER[Math.floor(i/3)]} 줄 ${ORDER[i%3]} 칸`;
 // 첫 의뢰(task.guided)는 연습 판: 바람길에서 아직 맞지 않은 관 하나만 빛나 글을 읽지 않아도 따라 할 수 있다(2026-12-05, I2).
 const pattern=PIPE_PATTERNS[task.pattern]||PIPE_PATTERNS[0];
 const route=tracePipe(pattern.types.map((type,i)=>({type,rotation:pattern.solved[i]}))).path;
 const sameEnds=(a,b)=>a.length===b.length&&a.every(p=>b.includes(p));
 const guidedCell=()=>route.find(i=>!sameEnds(ports(cells[i].type,cells[i].rotation),ports(cells[i].type,pattern.solved[i])));
 // 2026-12-22: 힌트 첫 줄은 「연결이 끊긴 첫 칸」을 알려 준다. 길이 바뀔 때마다 updateFlow가 이 줄을 바꾸고, 힌트 창이 열려 있는 동안 그 칸에 점선 테두리를 두른다.
 const hints=['','흰 바람 그림이 보이는 곳에서 공기가 새고 있어요.','서로 마주 보는 관 끝이 연결되면 그쪽으로 공기가 흘러요.','펌프부터 팬까지 끊김 없이 이어지는지 살펴봐요.'];
 const breakHint=result=>result.ok?'펌프부터 팬까지 바람길이 이어졌어요.':!result.path.length?`바람길이 ${where(0)}에서 끊겼어요. 관 끝이 왼쪽 펌프를 보게 돌려요.`:result.path.includes(result.stop)?`바람길이 ${where(result.stop)}에서 끊겼어요. 그 칸의 관 끝이 벽 쪽을 보고 있어요.`:`바람길이 ${where(result.stop)}에서 끊겼어요. 그 칸과 바로 앞 칸의 관 끝이 마주 보는지 살펴봐요.`;
 const hintBubble=()=>document.querySelector('.buddy-speech:not([hidden]) p');
 hints[0]=breakHint(tracePipe(cells));
 const guide=()=>{
  const cell=task.guided&&!predicting()?guidedCell():undefined;
  ctx.nextAction?.(cell===undefined?'.pipe-grid':`.pipe-cell:nth-child(${cell+1})`);
  if(predicting())ctx.question?.('예상','공기가 멈출 것 같은 관을 눌러 봐요.');
  else if(!solved)ctx.question?.('연결','관을 돌려 펌프와 팬을 이어요.');
  if(predicting()){ctx.guide?.('막힌 곳 예측','공기가 더 가지 못할 것 같은 관 한 칸을 눌러 예측해요.',['펌프에서 들어온 공기가 어느 쪽으로 나갈지 관 끝을 따라가 봐요.','관 끝이 서로 마주 보지 않으면 공기가 더 가지 못해요.']);return;}
  if(prediction!==null&&stopAt!==null&&!solved&&turns===0){ctx.guide?.('예측과 비교',prediction===stopAt?`예측한 ${where(stopAt)}에서 공기가 멈췄어요. 관을 돌려 길을 이어요.`:`공기는 ${where(stopAt)}에서 멈췄어요. 내 예측 ${where(prediction)}과 비교하고 관을 돌려 이어요.`,hints);return;}
  ctx.guide?.('바람길 연결','관을 눌러 돌려 펌프와 팬을 이어요.',hints);
 };
 function save(){ctx.saveDraft({cells,testing,leaks,turns,...(prediction!==null?{prediction,stopAt}:{})});}
 function paintCell(b,cell){b.innerHTML=pipeArtwork(cell.type,cell.rotation,{flow:true});}
 cells.forEach((cell,i)=>{const b=button('',()=>{if(solved||ctx.signal.aborted)return;if(predicting()){prediction=i;stopAt=cellIndex(tracePipe(cells).stop);sound();save();guide();updateFlow();return;}cell.rotation=(cell.rotation+1)%4;turns++;paintCell(b,cell);sound('rotate');save();if(task.guided)guide();updateFlow();},'pipe-cell');paintCell(b,cell);grid.append(b);});
 // 공기가 멈춘 곳(이어지지 않은 관 끝)에서 바람이 새는 모습을 그림으로 보여 준다(2026-12-01).
 const leak=document.createElement('img');leak.className='pipe-leak';leak.src='/assets/visuals/air-gust-v1.webp';leak.alt='';leak.draggable=false;
 function leakSpot(result){
  if(result.ok)return null;
  if(!result.path.length)return {cell:0,side:3};
  let enter=3;
  for(const [n,cell] of result.path.entries()){const exit=ports(cells[cell].type,cells[cell].rotation).find(d=>d!==enter);if(n===result.path.length-1)return {cell,side:exit};enter=(exit+2)%4;}
  return null;
 }
 function updateFlow(){
  if(!testing||solved||ctx.signal.aborted)return;
  const result=tracePipe(cells);
  const flow=new Set(predicting()?[]:result.path),exits=flowExits(cells,result.path),leaking=result.ok?-1:result.path.at(-1);
  // 예측을 고르기 전에는 끊긴 칸을 알려 주지 않는다(답이 보이므로). 열려 있는 힌트 글은 길이 바뀌면 따라 바꾼다.
  {const old=hints[0];hints[0]=breakHint(result);const p=hintBubble();if(p&&old&&p.textContent===old)p.textContent=hints[0];}
  const hinted=!predicting()&&!result.ok&&hintBubble()?result.stop:-1;
  [...grid.children].forEach((b,i)=>{
   const cell=cells[i];
   const directions=ports(cell.type,cell.rotation).map(p=>['위','오른쪽','아래','왼쪽'][p]).join('·');
   b.classList.toggle('has-flow',flow.has(i));b.classList.toggle('is-predicted',prediction===i);b.classList.toggle('is-break',hinted===i);
   // 이어진 칸은 색만이 아니라 굵은 테두리와 바람 방향 화살표로도 보인다. 바람이 새는 마지막 칸은 새는 그림이 방향을 보여 준다.
   b.querySelector('.pipe-flow-arrow')?.remove();if(flow.has(i)&&i!==leaking)b.insertAdjacentHTML('beforeend',`<span class="pipe-flow-arrow" data-side="${exits.get(i)}" aria-hidden="true">${icon('arrow')}</span>`);
   b.setAttribute('aria-label',`${where(i)} ${cell.type==='elbow'?'굽은 관':'일자 관'}, ${directions} 연결${flow.has(i)?', 공기가 지나가요':''}${hinted===i?', 바람길이 끊긴 칸':''}${prediction===i?', 내가 예측한 칸':''}, ${predicting()?'눌러 예측하기':'눌러 돌리기'}`);
   b.disabled=result.ok;
  });
  const spot=predicting()?null:leakSpot(result);
  if(spot){leak.dataset.side=String(spot.side);grid.children[spot.cell].append(leak);}else leak.remove();
  if(!result.ok)return;
  solved=true;ctx.nextAction?.([]);status.textContent='팬까지 바람이 도착했어요.';host.querySelector('.fan-target').classList.add('device-powered');cue('fan');cue('success',{delay:.35});
  completionTimer=setTimeout(()=>{if(ctx.signal.aborted)return;if(resumeAsk){const resume=resumeAsk;resumeAsk=null;resume();return;}const details={path:result.path,rotations:cells.map(c=>c.rotation),attempts:leaks+1,turns,firstTry:leaks===0,...(prediction!==null?{prediction,stopAt,predictionMatched:prediction===stopAt}:{})};
   if(!task.transfer&&!task.seen){ctx.complete(task.why,details);return;}
   // 4번(2026-12-01, L5): 팬을 돌린 뒤 생활 속 새 상황(부채 바람과 바람개비)에 써 본다. 틀리면 다시 볼 곳 → 비교 단서 → 절반 풀이.
   // 1~3번(2026-12-12): 팬이 돈 뒤 바람길에서 본 것을 하나 고른다. 틀리면 팬을 눌러 다시 본 뒤에 보기가 열린다.
   const slot=host.querySelector('.evidence-slot');let misses=0;ctx.guide?.(task.transfer?'생활 속 예':'본 것 고르기','방금 본 것으로 보기를 골라요.');
   mountTransfer(slot,task,ctx,{evidence:'.target-end',hints:task.transferHints||[],seen:task.seen||null,onMiss:()=>{misses++;leaks++;/* 틀리면 관이 끊겨 보낸 공기가 다시 샌다 */},redo:(resume,hint)=>{/* 12-26: 관이 끊긴 동안에는 관을 이으라고, 다시 이어져 바람이 보이면 방금 틀린 안내를 말한다(글과 빛나는 곳이 어긋나지 않게) */resumeAsk=()=>{resume();ctx.guide?.('다시 생각해요',hint);};breakPath(result.path);},onCorrect:value=>{slot.querySelectorAll('button').forEach(b=>b.disabled=true);sound('success');ctx.complete(task.transfer?`${task.why} ${task.transferWhy}`:task.why,{...details,attempts:leaks+1,firstTry:leaks===0,...(task.transfer?{transfer:value}:{}),transferTries:misses+1});}});
   ctx.nextAction?.('.evidence-slot .choice-group');
  },650/(ctx.getPlaybackSpeed?.()||1));
 }
 // 12-12 오후: 질문을 틀리면 팬 가까운 관 한 칸이 다시 돌아가 바람이 끊긴다. 학생이 직접 다시 이어 팬이 도는 것을 본 뒤 첫 질문부터 다시 연다.
 function breakPath(path){
  for(const i of [...path].reverse()){for(let turn=1;turn<4;turn++){
   cells[i].rotation=(cells[i].rotation+1)%4;
   if(!tracePipe(cells).ok){solved=false;host.querySelector('.fan-target').classList.remove('device-powered');status.textContent='관 한 칸이 돌아가 바람이 끊겼어요.';paintCell(grid.children[i],cells[i]);save();guide();updateFlow();return;}
  }
  cells[i].rotation=(cells[i].rotation+1)%4; // 네 번 돌면 제자리
  }
 }
 ctx.playback?.({steps:()=>{
  if(solved)return [];
  // 자동재생이 바람길을 먼저 보여 주면 예측이 되지 않는다.
  if(predicting())return [{label:'공기가 멈출 것 같은 관 한 칸을 직접 눌러 예측해요.',target:'.pipe-grid',run:()=>false}];
  const result=tracePipe(cells),steps=[];
  steps.push({label:'지금 연결한 길을 따라가요.',target:'.source-end',run:()=>{},wait:600});
  for(const i of result.path)steps.push({label:'공기가 밝게 표시된 관을 지나가요.',target:`.pipe-cell:nth-child(${i+1})`,run:()=>{grid.querySelectorAll('.playback-observed').forEach(el=>el.classList.remove('playback-observed'));grid.children[i]?.classList.add('playback-observed');},wait:650});
  if(!result.ok)steps.push({label:'관을 직접 돌려 끊긴 바람길을 이어요.',target:'.pipe-grid',run:()=>false,wait:900});
  return steps;
 },onStop:()=>{grid.querySelectorAll('.playback-observed').forEach(el=>el.classList.remove('playback-observed'));if(!solved)guide();}});
 document.addEventListener('click',e=>{if(e.target.closest?.('.buddy'))setTimeout(()=>{if(!ctx.signal.aborted)updateFlow();},0);},{signal:ctx.signal});
 ctx.signal.addEventListener('abort' ,()=>clearTimeout(completionTimer),{once:true});
 guide();
 updateFlow();
}
