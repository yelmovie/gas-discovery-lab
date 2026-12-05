// 교사용 빠른 이동(2026-12-05 main.js에서 옮김, 동작은 그대로).
// Teacher unlock: step through every facility and task without playing them (← → step, ↑ ↓ facility).
import {stageById} from './data.js';
import {store} from './state.js';
import {teacherRoute} from './model.js';
import {html} from './ui.js';
import {icon} from './icons.js';
import {sound} from './audio.js';

export const TEACHER_SCREENS=['stage','activity','finale'];
const TEACHER_KEYS={ArrowLeft:'prev',ArrowRight:'next',ArrowUp:'prevStage',ArrowDown:'nextStage'};

// current·returnFrom은 main.js가 화면마다 바꾸므로 getCurrent/setReturnFrom으로 주고받는다.
export function teacherControls({getCurrent,setReturnFrom,navigate}){
 function teacherGo(move){
  const current=getCurrent(),route=teacherRoute(current,move);
  if(route.screen==='map')setReturnFrom(current.stageId);
  sound();
  navigate(route);
 }
 function teacherDock(){
  const current=getCurrent();
  const stage=current.stageId&&stageById(current.stageId),where=current.screen==='activity'?`${stage.name} · 의뢰 ${current.index+1} / 4`:current.screen==='stage'?`${stage.name} · 시설 안내`:'마지막 의뢰 · 공기 코어';
  const key=(move,label,hint)=>`<button type="button" class="teacher-key" data-move="${move}" aria-label="${label} (${hint})" title="${label} · ${hint}">${icon('arrow')}</button>`;
  const dock=html(`<aside class="teacher-dock" aria-label="교사용 빠른 이동"><div class="teacher-pad" role="group" aria-label="교사용 방향키">`
   +`<div class="teacher-keys">${key('prevStage','이전 시설','위쪽 방향키')}${key('prev','이전 단계','왼쪽 방향키')}`
   +`${key('nextStage','다음 시설','아래쪽 방향키')}${key('next','다음 단계','오른쪽 방향키')}</div>`
   +`<div class="teacher-legend"><span>← → 단계</span><span>↑ ↓ 시설</span></div></div>`
   +`<div class="teacher-skip"><div class="teacher-where"><span>교사용 빠른 이동</span><strong>${where}</strong></div>`
   +`<div class="teacher-skip-actions"><button type="button" class="button secondary small" data-move="nextStage">다음 시설</button>`
   +`<button type="button" class="button gold teacher-next" data-move="next">${current.screen==='finale'?'마지막 단계예요':'다음 단계로'} ${icon('skip')}</button>`
   +`</div></div></aside>`);
  dock.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>teacherGo(b.dataset.move));
  if(current.screen==='finale')dock.querySelectorAll('[data-move^="next"]').forEach(b=>b.disabled=true);
  return dock;
 }
 window.addEventListener('keydown',e=>{
  const move=TEACHER_KEYS[e.key],current=getCurrent();
  if(!move||!store.save.settings.adminUnlockAll||!TEACHER_SCREENS.includes(current.screen))return;
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
  if(e.target.closest?.('input,textarea,select,[role="slider"],[contenteditable="true"]'))return;
  if(current.screen==='finale'&&move.startsWith('next'))return;
  e.preventDefault();
  teacherGo(move);
 });
 return {teacherDock};
}
