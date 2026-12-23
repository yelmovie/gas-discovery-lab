// 성취 기록(2026-12-01, SCORE-120 2-1절): 의뢰마다 시도 횟수와 쓴 도움 단계만 저장하고, 성취기준별 단계는 저장하지 않고 계산한다.
import {STAGES,STANDARDS,recordTitle} from './data.js';
import {icon} from './icons.js';
import {DUEL_CLAIMS} from './finale-duel-rules.js';
// ui.js는 소리·DOM 모듈을 끌어오므로 저장 모듈(state.js)에서 쓰는 이 파일은 따로 이스케이프한다.
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const TASK_IDS=new Set(STAGES.flatMap(s=>s.tasks.map(t=>t.id)));
// 오답 횟수를 attempts로 넘기는 시설만 시도 횟수로 센다(바람 동력소는 관을 돌린 횟수, 무게 연구소는 오답 개념이 없다).
const TRY_STAGES=new Set(['climate','delivery','engineering']);
const count=(n,max=99)=>Number.isInteger(n)&&n>=0?Math.min(n,max):0;
// 성취기준 문장을 아이 말로 옮긴 것(원문은 data.js STANDARDS).
export const KID_STANDARDS={'4과15-01':'공기에도 무게가 있다는 것을 실험으로 설명해요','4과15-02':'따뜻하게 하거나 누르면 공기의 부피가 달라지는 것을 보고, 생활 속 예를 찾아요','4과15-03':'여러 가지 기체의 성질을 조사하고 쓰임을 찾아요','4과15-04':'공기의 성질로 움직이는 장치를 설계하고 만들어요'};
export const LEVELS={solo:'혼자 해냈어요',helped:'도움받아 해냈어요',done:'해냈어요',trying:'아직 도전 중'};

export function normalizeAchievement(value){
 const out={};if(!value||typeof value!=='object'||Array.isArray(value))return out;
 for(const [id,r] of Object.entries(value)){if(!TASK_IDS.has(id)||!r||typeof r!=='object')continue;
  const e={live:count(r.live,3)};if(Number.isInteger(r.runs)&&r.runs>0)Object.assign(e,{runs:count(r.runs),tries:Math.max(1,count(r.tries)),hints:count(r.hints,3)});out[id]=e;}
 return out;
}
// 힌트를 열거나 「더 알려 줘」를 누르면 지금 하는 의뢰에 쓴 도움 단계(1~3)를 남긴다.
export function noteHint(save,taskId,level){
 if(!TASK_IDS.has(taskId))return;const a=(save.achievement??={}),e=(a[taskId]??={live:0});e.live=Math.max(e.live||0,Math.min(3,Math.max(1,level|0)));
}
// 의뢰를 끝낼 때: 이번 판(시도·도움)을 남기고, 다시 하면 더 적게 도움받은 판을 남긴다.
export function recordRun(save,stageId,taskId,details={}){
 if(!TASK_IDS.has(taskId))return;const a=(save.achievement??={}),e=a[taskId]??{live:0};
 const tries=TRY_STAGES.has(stageId)&&Number.isFinite(details.attempts)?Math.max(1,Math.trunc(details.attempts)):1,hints=e.live||0;
 const better=!e.runs||helpOf({tries,hints})<helpOf(e)||(helpOf({tries,hints})===helpOf(e)&&tries<e.tries);
 a[taskId]={live:0,runs:(e.runs||0)+1,...(better?{tries,hints}:{tries:e.tries,hints:e.hints})};
}
// 도움 단계: 힌트 단계와 틀린 뒤 받은 안내 단계(1번째 다시 볼 곳 → 2번째 비교 단서 → 3번째 절반 풀이) 중 큰 쪽.
export const helpOf=e=>Math.max(e.hints||0,Math.min(3,(e.tries||1)-1));

export function achievementRows(save){
 return STANDARDS.map(([code,text])=>{
  const tasks=STAGES.filter(s=>s.standard===code).flatMap(stage=>stage.tasks.map(task=>{const e=save.achievement?.[task.id],record=(save.evidence?.[stage.id]||[]).find(r=>r.taskId===task.id),done=!!record;
   return {stage:stage.name,id:task.id,title:recordTitle(task,record),done,known:!!e?.runs,tries:e?.tries??null,hints:e?.hints??null,runs:e?.runs??0,help:e?.runs?helpOf(e):null,star:!!e?.runs&&helpOf(e)===0};}));
  const level=tasks.some(t=>!t.done)?'trying':tasks.some(t=>t.known&&t.help>2)?'helped':tasks.every(t=>t.known)?'solo':'done';
  return {code,text,kid:KID_STANDARDS[code],level,label:LEVELS[level],tasks};
 });
}

const MARK={solo:'star',helped:'hand',done:'check',trying:'flask'},GLYPH={solo:'★',helped:'◆',done:'●',trying:'○'};
// 학생이 보는 「나의 성취 기록」(카드 보관함 안). 색과 함께 그림 아이콘과 글로 구분한다.
export function studentRecordHTML(save){
 const rows=achievementRows(save);
 return `<section class="achievement-record" aria-label="나의 성취 기록"><h3>나의 성취 기록</h3><ul>${rows.map(r=>`<li data-level="${r.level}"><span class="ach-text">${escapeHTML(r.kid)}</span><strong class="ach-level">${icon(MARK[r.level])}${r.label}</strong><span class="ach-stars" role="img" aria-label="의뢰 ${r.tasks.length}개 중 힌트 없이 해낸 의뢰 ${r.tasks.filter(t=>t.star).length}개">${r.tasks.map(t=>`<span class="${t.star?'is-star':t.done?'is-done':''}">${icon('star')}</span>`).join('')}</span></li>`).join('')}</ul><p class="ach-note">다시 해서 힌트 없이 해낸 의뢰는 별이 채워져요. 카드와 증거는 한 번만 받아요.</p>${duelLine(save)}</section>`;
}
// 마무리 대결 결과(finale-duel-rules.js). 아직 안 했으면 아무것도 보이지 않는다.
function duelLine(save){const d=save.finaleDuel;if(!d)return '';return `<p class="ach-duel" role="img" aria-label="마무리 대결: 악당의 주장 ${DUEL_CLAIMS.length}개 중 ${d.stars}개를 처음 고른 증거로 반박">${icon('star')} 마무리 대결: 악당의 주장 ${DUEL_CLAIMS.length}개 중 ${d.stars}개를 처음 고른 증거로 반박했어요.</p>`;}
// 교사가 보는 한 장 요약(인쇄용). 이름·개인정보는 넣지 않는다.
export function teacherSheetHTML(save){
 const rows=achievementRows(save),cell=v=>v===null?'—':v;
 return `<section class="achievement-sheet" aria-label="성취 기록 요약"><h2>기체 도시 대작전 · 성취 기록 요약</h2><p class="sheet-meta">이 브라우저에 저장된 기록이에요(서버로 보내지 않아요). 도움 단계 0~3: 힌트·틀린 뒤 안내 중 가장 많이 받은 단계. 「—」은 기록을 시작하기 전에 끝낸 의뢰예요.</p>${rows.map(r=>`<div class="sheet-standard"><h3><span>[${r.code}]</span> ${escapeHTML(r.text)} <b>${GLYPH[r.level]} ${r.label}</b></h3><table><thead><tr><th>시설 · 의뢰</th><th>완료</th><th>시도</th><th>도움 단계</th><th>한 횟수</th></tr></thead><tbody>${r.tasks.map(t=>`<tr><td>${escapeHTML(t.stage)} · ${escapeHTML(t.title)}</td><td>${t.done?'완료':'아직'}</td><td>${cell(t.tries)}</td><td>${cell(t.help)}</td><td>${t.runs||'—'}</td></tr>`).join('')}</tbody></table></div>`).join('')}<p class="sheet-meta">마무리 대결(코어 앞, 악당의 주장 ${DUEL_CLAIMS.length}개): ${save.finaleDuel?`처음 고른 증거로 반박 ${save.finaleDuel.stars}개 · 다시 고른 횟수 ${save.finaleDuel.misses}`:'아직 하지 않았어요'}</p></section>`;
}
