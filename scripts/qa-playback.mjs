const QA=process.env.QA_URL||'http://127.0.0.1:4176';
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {STAGES,WEIGHT_BASIS,CLIMATE_BASIS} from '../src/data.js';
import {createPipePuzzle} from '../src/model.js';
import {checkMissionFilm,calm,pick,seenAnswer,classicDash,sendGas} from './qa-pace.mjs';
import {playWorkshop} from './qa-workshop.mjs';
import {checkPlaybackTools,togglePlaybackTools} from './qa-playback-tools.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const root=process.cwd(),out='.tmp/qa/playback';await fs.mkdir(out,{recursive:true});
const b=await chromium.launch({channel:'chrome',headless:true,args:[`--disk-cache-dir=${root}/.tmp/browser/playback-cache`,'--disable-crash-reporter']});
const c=await b.newContext({viewport:{width:1024,height:600},storageState:{cookies:[],origins:[]},hasTouch:true,reducedMotion:'reduce'}),p=await classicDash(c).then(()=>c.newPage()),errors=[],report=[];
p.on('pageerror',e=>errors.push(e.message));
await c.addInitScript(evidence=>{if(!localStorage.getItem('gas-city-adventure-v1'))localStorage.setItem('gas-city-adventure-v1',JSON.stringify({version:1,introSeen:true,evidence,drafts:{},settings:{music:false,sfx:false}}));},Object.fromEntries(STAGES.map(s=>[s.id,s.tasks.map(t=>({taskId:t.id,summary:'격리된 자동재생 검증',details:{},date:'before'}))])));
async function open(stage,i){await p.goto(`${QA}/#stage/${stage}/${i}`);const task=STAGES.find(s=>s.id===stage).tasks[i];await p.locator(`.activity-screen[data-task="${task.id}"] .mission-heading h1`).waitFor();}
async function play(){await p.getByRole('combobox',{name:'자동재생 속도'}).selectOption('2');await p.locator('.autoplay-button').tap();}
async function settled(){await p.waitForFunction(()=>['finished','waiting','error'].includes(document.querySelector('.activity-screen')?.dataset.playback));assert.notEqual(await p.locator('.activity-screen').getAttribute('data-playback'),'error');}
async function evidence(task){return p.evaluate(async t=>(await import('/src/state.js')).store.save.evidence[t.id.split('-')[0]].find(x=>x.taskId===t.id),task);}
async function draft(task){return p.evaluate(async id=>(await import('/src/state.js')).store.save.drafts[id],task.id);}
try{
for(const s of STAGES)for(let i=0;i<s.tasks.length;i++){
 await open(s.id,i);
 await checkPlaybackTools(p,false);
}
await open('delivery',0);
await togglePlaybackTools(p,true);
await p.locator('.playback-speed select').selectOption('0.5');
await p.locator('.autoplay-button').tap();
assert.equal(await p.locator('.activity-screen').getAttribute('data-playback'),'running');
await togglePlaybackTools(p,false);
assert.equal(await p.locator('.playback-speed select').inputValue(),'1');
await togglePlaybackTools(p,true);
await p.reload();
await checkPlaybackTools(p,false);
await togglePlaybackTools(p,true);
for(const s of STAGES)for(let i=0;i<s.tasks.length;i++){
 const t=s.tasks[i];await open(s.id,i);await checkPlaybackTools(p,true);const before=await draft(t);
 if(s.id==='engineering'){
  // 12-24: 자동재생은 손짓만 보여 준다. 만든 장치는 남기지만 목표를 이루거나 물음·이름표를 대신 고르지 않는다.
  const goals=()=>p.locator('.ws-board .is-done').count(),watch=async()=>{await play();await settled();assert.equal(await p.locator('.discovery-result').count(),0,'Replay never finishes a device');};
  await watch();assert.equal(await goals(),0,'Replay never reaches a goal');
  await playWorkshop(p,i,{how:'tap',onStep:async name=>{if(name!=='question')return;const was=await goals();await watch();assert.equal(await goals(),was);if(i<3)assert.equal(await p.locator('.ws-ask .choice').count(),3,'Replay never answers the question');}});
  await p.locator('.discovery-result').waitFor();
 }else{
  await play();
  if((s.id==='weight'&&t.predict)||(s.id==='climate'&&!t.runStage)){await settled();const panel=p.locator('.weight-predict, .climate-predict');assert.equal(await panel.isVisible(),true,'Replay stops at the prediction and never picks it');assert.equal(await panel.locator('.choice[aria-pressed=true]').count(),0);await calm(p);await panel.locator('.choice').first().tap();await play();}
  if(t.runStage){await settled();assert.equal(await p.locator('.discovery-result').count(),0);await pick(p,'더 부풀어요','tap');await play();await settled();assert.equal(await p.locator('.discovery-result').count(),0,'Observing the summit cannot record it');await p.locator('.mountain-record').tap();}
  if(s.id==='weight'){
   // 자동재생은 준비까지만 하고, 다시 재기는 학생이 직접 누른다(2026-11-16).
   await settled();assert.equal(await p.locator('.discovery-result').count(),0,'Observing cannot record the comparison');assert.equal((await evidence(t)).date,'before');
   await p.locator('.record-button').tap();
   // 12-25: 다시 잰 뒤 저울 두 대에서 더 무거운 쪽을 짚는다. 자동재생은 짚지 않는다.
   await p.locator('.weigh-compare').waitFor();await play();await settled();assert.equal(await p.locator('.discovery-result').count(),0,'Replay never answers what was seen');assert.equal(await p.locator('.weigh-compare .is-picked').count(),0);await pick(p,seenAnswer(s.id,t),'tap');
   if(t.transfer){await settled();assert.equal(await p.locator('.discovery-result').count(),0,'Replay never answers the transfer question');await pick(p,t.answer,'tap');}if(t.askBasis){await settled();assert.equal(await p.locator('.discovery-result').count(),0,'Replay never answers the basis');await pick(p,WEIGHT_BASIS.answer,'tap');}await p.locator('.discovery-result').waitFor();const e=await evidence(t);assert.equal(e.details.before.valid,true);assert.equal(e.details.after.valid,true);assert.notEqual(e.details.before.air,e.details.after.air);
  }else{
   await settled();assert.equal(await p.locator('.discovery-result').count(),0);assert.equal((await evidence(t)).date,'before','Observing cannot award a correct answer');
   const after=await draft(t);
   // 바람길은 관을 돌리기 전에는 초안을 저장하지 않는다(2026-11-16). 초안이 없으면 처음 배치 그대로다.
   if(t.leak){assert.equal(after,undefined,'Replay never finds the leak');assert.equal(await p.locator('.leak-plug.is-out').count(),0);}
   else if(s.id==='flow')assert.deepEqual((after?.cells||createPipePuzzle(t.pattern)).map(x=>x.rotation),(before?.cells||createPipePuzzle(t.pattern)).map(x=>x.rotation),'Replay cannot solve the pipe puzzle');
   if(s.id==='climate'){
    assert.equal(await p.locator('.transfer-slot .choice').count(),t.choices.length);assert.equal(await p.locator('.transfer-slot .choice[aria-pressed=true]').count(),0);
    assert.ok(after.records.some(x=>x.condition===t.target));
    // 2026-12-12: 본 것 → 새 상황 두 단계. 자동재생은 어느 쪽도 고르지 않는다.
    await pick(p,seenAnswer(s.id,t),'tap');await play();await settled();assert.equal(await p.locator('.discovery-result').count(),0,'Replay never answers the transfer question');assert.equal(await p.locator('.transfer-slot .choice[aria-pressed=true]').count(),0);await pick(p,t.answer,'tap');if(t.askBasis)await pick(p,CLIMATE_BASIS.answer,'tap');await p.locator('.discovery-result').waitFor();
   }
   if(s.id==='delivery'){
    assert.deepEqual(after,before,'Replay leaves the delivery draft untouched');
    assert.equal(await p.locator('.gas-card.selected,.gas-bench,.gas-result').count(),0);
    await sendGas(p,t,'tap');await pick(p,t.reason,'tap');await p.locator('.discovery-result').waitFor();
   }
  }
 }
 if(await p.locator('.discovery-result').count())await checkMissionFilm(p);
 report.push({task:t.id,passed:true});console.log('Replay checked',t.id);
}
// A pause keeps the exact apparatus state; a rate change applies on resume.
await open('climate',0);await calm(p);await predictFirst(p);await p.getByRole('combobox',{name:'자동재생 속도'}).selectOption('0.5');await p.locator('.autoplay-button').tap();await p.waitForTimeout(200);await p.locator('.autoplay-button').tap();
assert.equal(await p.locator('.activity-screen').getAttribute('data-playback'),'paused');const held=await p.locator('.condition-slider').inputValue();await p.waitForTimeout(1000);assert.equal(await p.locator('.condition-slider').inputValue(),held);
await p.getByRole('combobox',{name:'자동재생 속도'}).selectOption('2');await p.locator('.autoplay-button').tap();await settled();assert.equal(await p.locator('.discovery-result').count(),0);
// Trusted user input must discard a queued observation before selecting a gas.
await open('delivery',1);await play();await sendGas(p,STAGES[3].tasks[1],'tap');
assert.equal(await p.locator('.activity-screen').getAttribute('data-playback'),'idle');
await p.waitForTimeout(2400);assert.equal(await p.locator('.reason-slot .choice').count(),3);
// Leaving an experiment stops its queue, including pending saves and awards.
await open('weight',0);await p.getByRole('combobox',{name:'자동재생 속도'}).selectOption('0.5');await p.locator('.autoplay-button').tap();await p.getByRole('button',{name:'홈으로 가기'}).tap();
const left=await p.evaluate(()=>localStorage.getItem('gas-city-adventure-v1'));await p.waitForTimeout(2100);assert.equal(await p.evaluate(()=>localStorage.getItem('gas-city-adventure-v1')),left);
// Teacher controls stay available in a separate dialog and close on navigation.
await p.evaluate(async()=>{(await import('/src/state.js')).setTeacherPreview(true);});await open('engineering',0);await p.getByRole('button',{name:'교사용 빠른 이동',exact:true}).tap();await p.locator('.teacher-nav-dialog').waitFor();await p.getByRole('button',{name:'다음 단계 (오른쪽 방향키)',exact:true}).tap();assert.equal(await p.locator('dialog[open]').count(),0);assert.ok(p.url().endsWith('#stage/engineering/1'));
assert.deepEqual(errors,[]);await fs.writeFile(`${out}/report.json`,JSON.stringify({report,errors,pauseResume:true,speedChange:true,manualInterruption:true,abort:true,teacherNavigation:true},null,2));console.log(`PASS: ${report.length} activities, teacher switch, pause/resume, speed, manual interruption, abort and teacher navigation`);
}finally{await b.close();}

// 2026-12-01: 환경 관측소 1~3번은 해 보기 전에 예상을 먼저 고른다.
async function predictFirst(page){const choice=page.locator('.weight-predict .choice, .climate-predict .choice').first();if(await choice.isVisible().catch(()=>false)){await choice.tap();await page.waitForTimeout(60);}}
