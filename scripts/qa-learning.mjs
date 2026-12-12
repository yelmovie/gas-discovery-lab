const QA=process.env.QA_URL||'http://127.0.0.1:4176';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core');
import {STAGES,GASES,DELIVERY_BASIS,WEIGHT_BASIS,CLIMATE_BASIS} from '../src/data.js';
import {calm,pick,predictFirst,seenAnswer,SEEN_SAME} from './qa-pace.mjs';
import {DUEL_CLAIMS} from '../src/finale-duel-rules.js';
import {CONCEPT_SECONDS} from '../src/concept-clips.js';
import {createPipePuzzle,PIPE_PATTERNS} from '../src/model.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
// 3D 산길로 먼저 열리는 의뢰는 「기존 방식으로 하기」로 바꿔 기존 조작을 검사한다(3D 경로는 qa-run-stage.mjs).
const classicScreen=async page=>{await page.locator('.run-classic,.condition-slider,.mountain-classic').first().waitFor();if(await page.locator('.run-classic').count())await page.locator('.run-classic').click();};
const b=await chromium.launch({channel:'chrome',headless:true}),isolated=await b.newContext({storageState:{cookies:[],origins:[]},viewport:{width:Number(process.env.QA_WIDTH)||1280,height:Number(process.env.QA_HEIGHT)||800}}),p=await isolated.newPage(),errors=[],report=[];
await fs.mkdir('.tmp/qa',{recursive:true});
p.on('pageerror',e=>errors.push(e.message));
await p.goto(QA);assert.equal(await p.evaluate(()=>localStorage.length),0,'QA must use a new isolated empty browser context');await p.evaluate(async()=>{const {store}=await import('/src/state.js');store.save.introSeen=true;store.save.settings.music=false;store.save.settings.sfx=false;localStorage.setItem('gas-city-adventure-v1',JSON.stringify(store.save));});await p.reload();
async function press(selector,ms=1200){const r=await p.locator(selector).boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up();await p.waitForTimeout(80);}
async function drag(from,to){const a=await p.locator(from).boundingBox(),z=await p.locator(to).boundingBox();await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(z.x+z.width/2,z.y+z.height/2,{steps:12});await p.mouse.up();await p.waitForTimeout(80);}
async function bounds(label){const x=await p.evaluate(()=>({panels:[...document.querySelectorAll('.activity-host .lab-panel')].map(e=>({name:e.className,overflow:e.scrollHeight-e.clientHeight})),dialogs:[...document.querySelectorAll('dialog[open]')].map(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,overflow:e.scrollHeight-e.clientHeight};})}));report.push({label,...x});}
for(const stage of STAGES)for(const task of stage.tasks){
 const i=stage.tasks.indexOf(task);await p.goto(`${QA}/#stage/${stage.id}/${i}`);await p.locator('.activity-screen').waitFor();await p.waitForTimeout(300);
 if(stage.id==='flow'){
  if(task.predict){await p.locator('.pipe-cell').first().click();assert.equal(await p.locator('.pipe-cell.is-predicted').count(),1,'첫 누름은 예측만 하고 관을 돌리지 않는다');}
  const solved=PIPE_PATTERNS[task.pattern].solved,rotations=async()=>p.evaluate(async id=>(await import('/src/state.js')).store.save.drafts[id]?.cells?.map(c=>c.rotation),task.id);
  const solve=async(now)=>{for(let j=0;j<9;j++)for(let k=0;k<(solved[j]-now[j]+4)%4;k++){const cell=p.locator('.pipe-cell').nth(j);if(await cell.isDisabled())break;await cell.click();}};
  await solve(createPipePuzzle(task.pattern).map(c=>c.rotation));
  // 12-12 오후: 틀리면 팬 가까운 관 한 칸이 돌아가 바람이 끊긴다. 관을 직접 다시 이어야 첫 질문부터 다시 열린다.
  const rebuild=async()=>{await p.locator('.fan-target:not(.device-powered)').waitFor();assert.equal(await p.locator('.discovery-result').count(),0);const now=await rotations();assert.ok(now,'끊긴 관 상태가 저장된다');await solve(now);await p.locator('.evidence-slot .choice-group').waitFor();};
  // 1~3번(2026-12-12): 팬이 돈 뒤 본 것을 하나 고른다. 틀리면 팬을 다시 봐야 보기가 열린다.
  if(task.seen){await p.locator('.evidence-slot .choice-group').waitFor();assert.equal(await p.locator('.discovery-result').count(),0,'본 것을 고르기 전에는 완료되지 않는다');if(i===0){await pick(p,task.seen.options.find(x=>x!==task.seen.answer));assert.equal((await p.locator('.mission-direction').textContent()).includes(task.seen.answer),false,'오답 안내가 정답을 말하지 않는다');await rebuild();}await pick(p,task.seen.answer);}
  if(task.transfer){await p.locator('.evidence-slot .choice-group').waitFor();assert.equal(await p.locator('.discovery-result').count(),0,'질문에 답하기 전에는 완료되지 않는다');await pick(p,task.choices.find(x=>x!==task.answer));assert.equal((await p.locator('.mission-direction').textContent()).includes(task.answer),false,'오답 안내가 정답을 말하지 않는다');await rebuild();await pick(p,task.answer);}
 }else if(stage.id==='weight'){
  if(!task.prepared){await p.locator('[data-action=level]').click();await p.locator('[data-action=zero]').click();await drag('.scale-jar','.scale-scene');}
  const measure=async()=>{for(let n=0;n<task.minDelta;n++)await p.locator(`[data-action=${task.direction>0?'add':'remove'}]`).click();await p.locator('.record-button').click();};
  // 2026-12-12: 틀리면 나중 기록이 지워지고, 공기를 직접 다시 바꿔 재야 같은 질문이 열린다.
  const redo=async()=>{await p.locator('.weight-transfer').waitFor({state:'hidden'});assert.equal(await p.locator('.measurement-card').count(),1,'틀리면 처음 기록만 남는다');assert.equal(await p.locator('.record-button').isEnabled(),true);await measure();};
  await predictFirst(p,stage.id,task);await measure();
  // 다시 잰 것만으로는 끝나지 않는다. 먼저 저울에서 본 것을 고른다(1번은 틀려 보고 다시 잰다).
  await p.locator('.weight-transfer .choice-group').waitFor();assert.equal(await p.locator('.discovery-result').count(),0,'본 것을 고르기 전에는 완료되지 않는다');
  if(i===0){await pick(p,SEEN_SAME);await redo();}
  await pick(p,seenAnswer(stage.id,task));
  // 4번 생활 속 예(2026-12-01): 틀려도 정답을 말하지 않는다.
  // 12-12 오후: 1~3번도 본 것 뒤에 결론·근거를 하나 더 고른다. 틀리면 다시 재고 본 것부터 다시 묻는다(4번에서 틀려 본다).
  if(task.transfer){assert.equal(await p.locator('.discovery-result').count(),0,'질문에 답하기 전에는 완료되지 않는다');if(i===3){await pick(p,task.choices.find(x=>x!==task.answer));assert.equal((await p.locator('.mission-direction').textContent()).includes(task.answer),false,'오답 안내가 정답을 말하지 않는다');await redo();await pick(p,seenAnswer(stage.id,task));}await pick(p,task.answer);}
  // 12-12 오후: 결론 뒤 「어떻게 알았나요?」(근거). 2번에서 틀려 보면 다시 재고 본 것부터 다시 묻는다.
  assert.equal(await p.locator('.discovery-result').count(),0,'근거를 고르기 전에는 완료되지 않는다');if(i===1){await pick(p,WEIGHT_BASIS.options.find(x=>x!==WEIGHT_BASIS.answer));await redo();await pick(p,seenAnswer(stage.id,task));await pick(p,task.answer);}await pick(p,WEIGHT_BASIS.answer);
 }else if(stage.id==='climate'){
  if(task.runStage)await classicScreen(p);
  const observe=async()=>{if(task.runStage){await p.locator('.mountain-stations [data-station="summit"]').click();await p.locator('.mountain-record').click();}else{await p.locator('.condition-slider').fill(String(task.target));await p.locator('.condition-slider').dispatchEvent('change');}};
  // 2026-12-12: 틀리면 바꾼 뒤 기록이 지워지고, 직접 다시 바꿔 기록해야 같은 질문이 열린다.
  const redo=async()=>{await p.locator('.transfer-slot').waitFor({state:'hidden'});assert.equal(await p.locator('.discovery-result').count(),0);await observe();};
  if(task.runStage)await pick(p,'더 부풀어요');else await predictFirst(p,stage.id,task);
  await observe();await bounds(task.id+'-question');
  // 먼저 본 것을 고른다(1·4번은 틀려 보고 다시 실험한다). 이어서 생활 속 새 상황(3번은 틀려 본다).
  assert.equal(await p.locator('.transfer-slot .choice').count(),3,'본 것 보기 셋');
  if(i===0||task.runStage){await pick(p,SEEN_SAME);assert.equal((await p.locator('.mission-direction').textContent()).includes(seenAnswer(stage.id,task)),false);assert.equal(await p.locator(`.mission-direction [data-voice-id="retry-climate-${i+1}"]`).count(),1,'본 것을 틀리면 예전 녹음 안내가 그대로 나온다');await redo();}
  await pick(p,seenAnswer(stage.id,task));assert.equal(await p.locator('.discovery-result').count(),0,'본 것만 골라서는 끝나지 않는다');assert.equal(await p.locator('.transfer-slot .choice').count(),3,'새 상황 보기 셋');
  if(i===2){await pick(p,task.choices.find(x=>x!==task.answer));assert.equal((await p.locator('.mission-direction').textContent()).includes(task.answer),false,'오답 안내가 정답을 말하지 않는다');await redo();await pick(p,seenAnswer(stage.id,task));} // 다시 한 뒤에는 본 것부터 다시 묻는다
  await pick(p,task.answer);
  assert.equal(await p.locator('.discovery-result').count(),0,'근거를 고르기 전에는 완료되지 않는다');await pick(p,CLIMATE_BASIS.answer); // 12-12 오후 근거
 }else if(stage.id==='delivery'){
  const names={nitrogen:'질소',oxygen:'산소',carbon:'이산화 탄소'};const card=p.locator('.gas-card').filter({hasText:names[task.gas]});if(task.id==='delivery-4'){await card.click();assert.equal(await p.locator('.reason-slot .choice[aria-pressed=true]').count(),0);assert.equal(await p.locator('.gas-card.selected').count(),0,'4번은 눌러서는 실리지 않고 살펴보기만');await drag(`.gas-card[data-gas="${task.gas}"]`,'.facility-request');await p.locator('.gas-card.selected').waitFor();}else await card.click();
  // 2026-12-12: 틀리면 실은 기체가 내려지고, 기체 통을 다시 눌러야 보기가 열린다(2번에서 틀려 본다).
  if(i===1){await pick(p,GASES.find(g=>g.id===task.gas).facts.find(f=>f!==task.reason));assert.equal(await p.locator('.discovery-result').count(),0);assert.equal(await p.locator('.gas-card.selected').count(),0,'틀리면 기체가 내려진다');assert.equal(await p.locator('.mission-direction [data-voice-id="retry-delivery-reason"]').count(),1,'예전 녹음 안내가 그대로 나온다');assert.equal(await p.locator('.reason-slot:not(.delivery-predict)').isHidden(),true);await card.click();}
  await pick(p,task.reason);
  // 12-12 오후: 맞게 보낸 뒤 「어떻게 알았나요?」(근거). 3번에서 틀려 보면 기체가 내려지고 처음부터 다시 고른다.
  await p.locator('.basis-slot .choice-group').waitFor();assert.equal(await p.locator('.discovery-result').count(),0,'근거를 고르기 전에는 완료되지 않는다');
  if(i===2){await pick(p,DELIVERY_BASIS.options.find(x=>x!==DELIVERY_BASIS.answer));assert.equal(await p.locator('.discovery-result').count(),0);assert.equal(await p.locator('.gas-card.selected').count(),0,'근거를 틀리면 기체가 내려진다');await calm(p);await card.click();await pick(p,task.reason);}
  await pick(p,DELIVERY_BASIS.answer);
 }else{
  const build=async()=>{for(const part of [task.requireSource==='balloon'?'풍선 공급부':'손 펌프',task.requireElbow?'굽은 관':'일자 관','노즐'])await p.locator('.part-card').filter({hasText:part}).click();
  if(task.nozzle==='backward')await p.locator('.direction-control').click();};await build();
  // 2026-12-12: 급히 이어 누른 밸브는 받지 않는다. 한 박자 쉬고 누르면 시험된다.
  if(i===0){await p.locator('.valve-control').click();assert.equal(await p.locator('.valve-control').getAttribute('aria-pressed'),'false','연타로 누른 밸브는 열리지 않는다');assert.equal(await p.locator('.mission-direction').textContent(),'천천히 하나씩 눌러 봐요.','천천히 누르라고 알린다');}
  await calm(p);await p.locator('.valve-control').click();
  // 12-12 오후: 틀리면 장치가 풀린다. 직접 다시 조립하고 밸브를 열어야 첫 질문부터 다시 열린다.
  const reopen=async()=>{assert.equal(await p.locator('.discovery-result').count(),0);assert.equal(await p.locator('.valve-control').getAttribute('aria-pressed'),'false','틀리면 밸브가 닫힌다');assert.equal(await p.evaluate(async id=>(await import('/src/state.js')).store.save.drafts[id]?.design?.source??null,task.id),null,'틀리면 부품이 비워진다');await build();await calm(p);await p.locator('.valve-control').click();};
  if(task.seen){assert.equal(await p.locator('.discovery-result').count(),0,'본 것을 고르기 전에는 완료되지 않는다');if(i===0){await pick(p,task.seen.options.find(x=>x!==task.seen.answer));await reopen();}await pick(p,task.seen.answer);}
  if(task.apply){assert.equal(await p.locator('.discovery-result').count(),0,'장치가 움직여도 예측·이유를 고르기 전에는 완료되지 않는다');await pick(p,task.apply.choices.find(x=>x!==task.apply.answer));await reopen();await pick(p,task.apply.answer);await pick(p,task.apply.reason);}
 }
 await p.locator('.discovery-result').waitFor();await bounds(task.id);
 assert.equal(await p.locator('dialog[open]').count(),0,'Completion must keep the experiment visible');
 assert.equal(await p.evaluate(async id=>Boolean((await import('/src/state.js')).store.save.drafts[id]),task.id),false,'A replay must start with a new draft');
 assert.equal(await p.locator('.discovery-result').evaluate(el=>el===document.activeElement),true);
 await p.keyboard.press('Tab');assert.equal(await p.locator('.completed-actions .primary').evaluate(el=>el===document.activeElement),true);
 if(i===0){await p.locator('.activity-host').evaluate(async el=>{await Promise.all([...el.querySelectorAll('img')].map(img=>img.decode().catch(()=>{})));});await p.screenshot({path:`.tmp/qa/result-${stage.id}.png`,animations:'disabled'});}
 if(process.env.QA_SKIP_VIDEO!=='1'){
 await p.getByRole('button',{name:'개념 영상 보기',exact:true}).click();await p.locator('.concept-dialog').waitFor();const v=p.locator('.concept-dialog video');await p.waitForFunction(()=>{const v=document.querySelector('video');return v?.readyState>=2&&v.videoWidth===1280;});
 const videoInfo=await v.evaluate(v=>({duration:v.duration,w:v.videoWidth,h:v.videoHeight,src:v.currentSrc}));
 assert.ok(Math.abs(videoInfo.duration-CONCEPT_SECONDS)<.1,`영상 길이 ${videoInfo.duration}`);
 await v.evaluate(v=>{v.pause();v.currentTime=4.2;});
 await p.waitForFunction(()=>{const video=document.querySelector('.concept-dialog video');return video&&!video.seeking&&Math.abs(video.currentTime-4.2)<.1;},null,{timeout:15000});
 assert.equal(await p.locator('[data-science-step].is-current').getAttribute('data-science-step'),'1','4.2초는 두 번째 장면');
 await bounds(task.id+'-video');
 if(i===0)await p.screenshot({path:`.tmp/qa/video-${stage.id}.png`});
 await p.keyboard.press('Escape');
 }
 const count=await p.evaluate(async id=>(await import('/src/state.js')).store.save.evidence[id].length,stage.id);assert.equal(count,i+1);
 await p.locator('.completed-actions .primary').click();
 assert.equal(new URL(p.url()).hash,i<3?`#stage/${stage.id}/${i+1}`:'#map');console.log('Completed',task.id);
}
// Finale and certificate are checked through the real completion flow.
await p.goto(QA+'/#finale');assert.equal(await p.locator('.begin-repair').isVisible(),true,'All five evidence popups are optional');
await p.getByRole('button',{name:'내 장치 연결하기'}).click();// 2026-12-05 F4: 코어 앞 마무리 대결(악당의 주장 셋을 증거 기록으로 반박) 뒤에 장치를 연결한다.
for(const c of DUEL_CLAIMS){await p.locator(`.duel-record[data-stage="${c.stage}"]`).click();await p.locator('.duel-next').click();}await p.getByRole('button',{name:'내 장치 연결하기'}).click();await press('.final-pump');await p.getByRole('button',{name:'복구 레버 당기기'}).click();
// 2026-11-21: 파이널은 전체 화면 한 편 영상(자막 포함) → 끝나거나 건너뛰면 인증서.
await p.locator('.story-film video').waitFor();await p.waitForFunction(()=>{const v=document.querySelector('.story-film video');return v&&v.readyState>=2&&v.videoWidth>0;});await p.locator('.story-film .film-skip').click();
await p.locator('.cert-paper').waitFor();await p.screenshot({path:'.tmp/qa/certificate.png'});await bounds('certificate');
// Reopening a completed task starts a new experiment, without auto-awarding stale drafts.
for(const stage of STAGES){
 const date=await p.evaluate(async id=>(await import('/src/state.js')).store.save.evidence[id][0].date,stage.id);
 await p.goto(`${QA}/#stage/${stage.id}/0`);await p.locator('.activity-screen').waitFor();await p.waitForTimeout(750);
 assert.equal(await p.locator('.discovery-result').count(),0,`${stage.id} must be replayable`);
 assert.equal(await p.evaluate(async id=>(await import('/src/state.js')).store.save.evidence[id][0].date,stage.id),date);
}
// Air flows from the start, so rotating alone completes the path, then replay continues to task 2.
await p.goto(QA+'/#stage/flow/0');await p.locator('.activity-screen').waitFor();await p.waitForTimeout(300);
const liveCells=createPipePuzzle(0),liveSolution=PIPE_PATTERNS[0].solved;
for(let j=0;j<9;j++)for(let k=0;k<(liveSolution[j]-liveCells[j].rotation+4)%4;k++){
 const cell=p.locator('.pipe-cell').nth(j);if(await cell.isDisabled())break;await cell.focus();await p.keyboard.press('Enter');
 if(!await cell.isDisabled())assert.equal(await cell.evaluate(el=>el===document.activeElement),true,`focus lost on cell ${j}: `+await p.evaluate(()=>document.activeElement?.outerHTML.slice(0,160)));
}
{const answer=p.getByRole('button',{name:STAGES[0].tasks[0].seen.answer,exact:true});await answer.focus();await p.keyboard.press('Enter');} // 본 것도 키보드로 고른다
await p.locator('.discovery-result').waitFor();await p.locator('.completed-actions .primary').click();assert.equal(new URL(p.url()).hash,'#stage/flow/1');
// Leaving during the fan celebration must not save an abandoned attempt.
await p.goto(QA+'/#stage/flow/0');
const beforeAbort=await p.evaluate(async()=>(await import('/src/state.js')).store.save.evidence.flow[0].date);
for(let j=0;j<9;j++)for(let k=0;k<(liveSolution[j]-liveCells[j].rotation+4)%4;k++){const cell=p.locator('.pipe-cell').nth(j);if(await cell.isDisabled())break;await cell.click();}
await p.getByRole('button',{name:'홈으로 가기'}).click();await p.waitForTimeout(800);
assert.equal(await p.evaluate(async()=>(await import('/src/state.js')).store.save.evidence.flow[0].date),beforeAbort);
assert.deepEqual(errors,[]);await fs.writeFile('.tmp/qa/journey.json',JSON.stringify({errors,report},null,2));console.log(`PASS: all 20 tasks, ${process.env.QA_SKIP_VIDEO==='1'?'':'videos, '}finale, certificate, replay, keyboard and abort`);await b.close();

// 2026-12-01: 무게 1·2번과 환경 관측소 1~3번은 해 보기 전에 예상을 먼저 고른다(qa-pace.mjs predictFirst: 예상 칸이 뜰 때까지 기다린다).
// 2026-12-11: 틀리면 보기가 쉬고 관찰한 곳 하나만 빛난다. 그곳을 눌러야 보기가 다시 열린다.
