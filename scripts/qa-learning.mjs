const QA=process.env.QA_URL||'http://127.0.0.1:4176';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core');
import {STAGES,GASES,WEIGHT_BASIS,CLIMATE_BASIS} from '../src/data.js';
import {calm,pick,predictFirst,seenAnswer,SEEN_SAME,SCALE_SAME,classicDash,testGas,otherGas,relook,plugLeak} from './qa-pace.mjs';
import {playWorkshop} from './qa-workshop.mjs';
import {DUEL_CLAIMS} from '../src/finale-duel-rules.js';
import {CONCEPT_SECONDS} from '../src/concept-clips.js';
import {voiceLines} from '../src/voice-lines.js';
import {createPipePuzzle,PIPE_PATTERNS} from '../src/model.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
// 3D 산길로 먼저 열리는 의뢰는 「기존 방식으로 하기」로 바꿔 기존 조작을 검사한다(3D 경로는 qa-run-stage.mjs).
const classicScreen=async page=>{await page.locator('.run-classic,.condition-slider,.mountain-classic').first().waitFor();if(await page.locator('.run-classic').count())await page.locator('.run-classic').click();};
const b=await chromium.launch({channel:'chrome',headless:true}),isolated=await b.newContext({storageState:{cookies:[],origins:[]},viewport:{width:Number(process.env.QA_WIDTH)||1280,height:Number(process.env.QA_HEIGHT)||800}}),p=await classicDash(isolated).then(()=>isolated.newPage()),errors=[],report=[];
await fs.mkdir('.tmp/qa',{recursive:true});
p.on('pageerror',e=>errors.push(e.message));
await p.goto(QA);assert.equal(await p.evaluate(()=>localStorage.length),0,'QA must use a new isolated empty browser context');await p.evaluate(async()=>{const {store}=await import('/src/state.js');store.save.introSeen=true;store.save.settings.music=false;store.save.settings.sfx=false;localStorage.setItem('gas-city-adventure-v1',JSON.stringify(store.save));});await p.reload();
async function press(selector,ms=1200){const r=await p.locator(selector).boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up();await p.waitForTimeout(80);}
async function drag(from,to){const a=await p.locator(from).boundingBox(),z=await p.locator(to).boundingBox();await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(z.x+z.width/2,z.y+z.height/2,{steps:12});await p.mouse.up();await p.waitForTimeout(80);}
async function bounds(label){const x=await p.evaluate(()=>({panels:[...document.querySelectorAll('.activity-host .lab-panel')].map(e=>({name:e.className,overflow:e.scrollHeight-e.clientHeight})),dialogs:[...document.querySelectorAll('dialog[open]')].map(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,overflow:e.scrollHeight-e.clientHeight};})}));report.push({label,...x});}
for(const stage of STAGES)for(const task of stage.tasks){
 // 12-25: 새는 틈을 첫 이음매로 정해 둔다. 바로 아래 이음매에 잘못 끼운 마개가 깃털에 가려 안 잡히던 자리를 늘 확인한다.
 if(task.leak)await p.evaluate(async id=>{const {store}=await import('/src/state.js');store.save.drafts[id]={leak:0};},task.id);
 const i=stage.tasks.indexOf(task);await p.goto(`${QA}/#stage/${stage.id}/${i}`);await p.locator('.activity-screen').waitFor();await p.waitForTimeout(300);
 if(stage.id==='flow'&&task.leak){
  // 12-25: 새는 틈 찾기. 깃털이 흔들리기 전에는 마개를 쓸 수 없고, 엉뚱한 자리에 끼우면 팬이 그대로 느리다.
  await p.locator('.leak-plug').click({force:true});assert.equal(await p.locator('.leak-plug').getAttribute('aria-pressed'),'false','깃털로 찾기 전에는 마개를 쓸 수 없다');
  assert.equal(await p.locator('.fan-target.is-slow').count(),1,'처음에는 팬이 느리다');await plugLeak(p,{miss:true});
 }else if(stage.id==='flow'){
  if(task.predict){await p.locator('.pipe-cell').first().click();assert.equal(await p.locator('.pipe-cell.is-predicted').count(),1,'첫 누름은 예측만 하고 관을 돌리지 않는다');}
  const solved=PIPE_PATTERNS[task.pattern].solved,rotations=async()=>p.evaluate(async id=>(await import('/src/state.js')).store.save.drafts[id]?.cells?.map(c=>c.rotation),task.id);
  const solve=async(now)=>{for(let j=0;j<9;j++)for(let k=0;k<(solved[j]-now[j]+4)%4;k++){const cell=p.locator('.pipe-cell').nth(j);if(await cell.isDisabled())break;await cell.click();}};
  await solve(createPipePuzzle(task.pattern).map(c=>c.rotation));
  // 12-12 오후: 틀리면 팬 가까운 관 한 칸이 돌아가 바람이 끊긴다. 관을 직접 다시 이어야 첫 질문부터 다시 열린다.
  const rebuild=async()=>{await p.locator('.fan-target:not(.device-powered)').waitFor();assert.equal(await p.locator('.discovery-result').count(),0);const now=await rotations(),say=()=>p.locator('.mission-direction').textContent();assert.ok(now,'끊긴 관 상태가 저장된다');assert.match(await say(),/관을 눌러/,'관이 끊긴 동안에는 안내도 관을 이으라고 말한다');await solve(now);await p.locator('.evidence-slot .choice-group').waitFor();assert.doesNotMatch(await say(),/관을 눌러/,'질문이 다시 열리면 안내도 바뀐다');};
  // 1~3번(2026-12-12): 팬이 돈 뒤 본 것을 하나 고른다. 틀리면 팬을 다시 봐야 보기가 열린다.
  if(task.seen){await p.locator('.evidence-slot .choice-group').waitFor();assert.equal(await p.locator('.discovery-result').count(),0,'본 것을 고르기 전에는 완료되지 않는다');if(i===0){await pick(p,task.seen.options.find(x=>x!==task.seen.answer));assert.equal((await p.locator('.mission-direction').textContent()).includes(task.seen.answer),false,'오답 안내가 정답을 말하지 않는다');await rebuild();}await pick(p,task.seen.answer);}
  if(task.transfer){await p.locator('.evidence-slot .choice-group').waitFor();assert.equal(await p.locator('.discovery-result').count(),0,'질문에 답하기 전에는 완료되지 않는다');for(const wrong of task.choices.filter(x=>x!==task.answer)){await pick(p,wrong);assert.equal((await p.locator('.mission-direction').textContent()).includes(task.answer),false,'오답 안내가 정답을 말하지 않는다');await rebuild();}await pick(p,task.answer);}
 }else if(stage.id==='weight'){
  if(!task.prepared){await p.locator('[data-action=level]').click();await p.locator('[data-action=zero]').click();await drag('.scale-jar','.scale-scene');}
  const measure=async()=>{for(let n=0;n<task.minDelta;n++)await p.locator(`[data-action=${task.direction>0?'add':'remove'}]`).click();await p.locator('.record-button').click();};
  // 2026-12-12: 틀리면 나중 기록이 지워지고, 공기를 직접 다시 바꿔 재야 같은 질문이 열린다.
  const redo=async()=>{await p.locator('.weight-transfer').waitFor({state:'hidden'});await p.locator('.activity-host.is-reviewing').waitFor({state:'detached'});/* 12-22 2차: 지우기 전 기록을 1.3초 더 보여 준다 */assert.equal(await p.locator('.measurement-card').count(),1,'틀리면 처음 기록만 남는다');assert.equal(await p.locator('.record-button').isEnabled(),true);await measure();};
  await predictFirst(p,stage.id,task);await measure();
  // 다시 잰 것만으로는 끝나지 않는다. 12-25: 나란히 놓인 저울 두 대에서 더 무거운 쪽을 짚는다(1번은 틀려 보고 다시 잰다).
  await p.locator('.weigh-compare').waitFor();assert.equal(await p.locator('.discovery-result').count(),0,'본 것을 짚기 전에는 완료되지 않는다');
  assert.equal(await p.locator('.weight-transfer .choice').count(),0,'본 것을 글 보기로 묻지 않는다');assert.equal(await p.locator('.weight-comparison').isVisible(),false,'짚기 전에는 무게 차이를 보여 주지 않는다');
  assert.deepEqual(await p.locator('.weigh-tag').allTextContents(),task.direction>0?['1회차 · 넣기 전','2회차 · 넣은 뒤']:['1회차 · 빼기 전','2회차 · 뺀 뒤'],'먼저 잰 저울이 왼쪽');
  if(i===0){await pick(p,SCALE_SAME);await redo();}
  await pick(p,seenAnswer(stage.id,task));
  // 4번 생활 속 예(2026-12-01): 틀려도 정답을 말하지 않는다.
  // 12-12 오후: 1~3번도 본 것 뒤에 결론·근거를 하나 더 고른다. 틀리면 다시 재고 본 것부터 다시 묻는다(4번에서 틀려 본다).
  if(task.transfer){assert.equal(await p.locator('.discovery-result').count(),0,'질문에 답하기 전에는 완료되지 않는다');if(i===stage.tasks.length-1){await pick(p,task.choices.find(x=>x!==task.answer));assert.equal((await p.locator('.mission-direction').textContent()).includes(task.answer),false,'오답 안내가 정답을 말하지 않는다');await redo();await pick(p,seenAnswer(stage.id,task));}await pick(p,task.answer);}
  // 12-12 오후: 결론 뒤 「어떻게 알았나요?」(근거). 2번에서 틀려 보면 다시 재고 본 것부터 다시 묻는다.
  if(task.askBasis){assert.equal(await p.locator('.discovery-result').count(),0,'근거를 고르기 전에는 완료되지 않는다');await pick(p,WEIGHT_BASIS.options.find(x=>x!==WEIGHT_BASIS.answer));await redo();await pick(p,seenAnswer(stage.id,task));await pick(p,task.answer);await pick(p,WEIGHT_BASIS.answer);} // 12-22 2차: 근거는 첫 의뢰에만
 }else if(stage.id==='climate'){
  if(task.runStage)await classicScreen(p);
  const observe=async()=>{if(task.runStage){await p.locator('.mountain-stations [data-station="summit"]').click();await p.locator('.mountain-record').click();}else{await p.locator('.condition-slider').fill(String(task.target));await p.locator('.condition-slider').dispatchEvent('change');}};
  // 2026-12-12: 틀리면 바꾼 뒤 기록이 지워지고, 직접 다시 바꿔 기록해야 같은 질문이 열린다.
  const redo=async()=>{await p.locator('.transfer-slot').waitFor({state:'hidden'});await p.locator('.activity-host.is-reviewing').waitFor({state:'detached'});assert.equal(await p.locator('.discovery-result').count(),0);await observe();};
  if(task.runStage)await pick(p,'더 부풀어요');else await predictFirst(p,stage.id,task);
  await observe();await bounds(task.id+'-question');
  // 먼저 본 것을 고른다(1·4번은 틀려 보고 다시 실험한다). 이어서 생활 속 새 상황(3번은 틀려 본다).
  assert.equal(await p.locator('.transfer-slot .choice').count(),3,'본 것 보기 셋');
  if(i===0||task.runStage){await pick(p,SEEN_SAME);assert.equal((await p.locator('.mission-direction').textContent()).includes(seenAnswer(stage.id,task)),false);assert.equal(await p.locator(`.mission-direction [data-voice-id="retry-climate-${i+1}"]`).count(),1,'본 것을 틀리면 예전 녹음 안내가 그대로 나온다');await redo();}
  await pick(p,seenAnswer(stage.id,task));assert.equal(await p.locator('.discovery-result').count(),0,'본 것만 골라서는 끝나지 않는다');assert.equal(await p.locator('.transfer-slot .choice').count(),3,'새 상황 보기 셋');
  if(i===2){await pick(p,task.choices.find(x=>x!==task.answer));assert.equal((await p.locator('.mission-direction').textContent()).includes(task.answer),false,'오답 안내가 정답을 말하지 않는다');await redo();await pick(p,seenAnswer(stage.id,task));} // 다시 한 뒤에는 본 것부터 다시 묻는다
  await pick(p,task.answer);
  if(task.askBasis){assert.equal(await p.locator('.discovery-result').count(),0,'근거를 고르기 전에는 완료되지 않는다');await pick(p,CLIMATE_BASIS.answer);} // 12-22 2차: 근거는 첫 의뢰에만
 }else if(stage.id==='delivery'){
  // 12-25: 두 기체를 시험해야 고를 수 있다. 하나만 시험하고 통을 누르면 실리지 않고 시험대로 간다.
  const card=p.locator(`.gas-card[data-gas=${task.gas}]`);await testGas(p,otherGas(task));
  await p.locator(`.bench-note [data-voice-id="${voiceLines.find(v=>v.text===task.test.seen[otherGas(task)]).id}"][data-state=playing]`).waitFor({timeout:3000}); // 결과 목소리가 안내에 끊기지 않고 나온다(글이 같은 두 기체는 녹음 하나를 같이 쓴다)
  await card.click();
  assert.equal(await p.locator('.gas-card.selected').count(),0,'한 기체만 시험하고는 고를 수 없다');assert.equal(await p.locator('.reason-slot:not(.delivery-predict)').isHidden(),true);
  for(let n=0;n<3;n++)await p.locator('.gas-bench .gas-scene').press('Enter');await p.locator('.gas-result.is-known').nth(1).waitFor();
  assert.equal((await p.locator('.bench-note').textContent()).trim().startsWith(task.test.seen[task.gas]),true,'시험한 뒤 본 것을 말한다');
  if(task.id==='delivery-4'){await card.click();await p.locator(`.gas-result[data-gas=${otherGas(task)}]`).click();await p.locator('.facility-request').click();assert.equal(await p.locator('.gas-card.selected').count(),0,'다른 결과를 다시 보면 살펴보던 통은 내려놓는다');await card.click();assert.equal(await p.locator('.reason-slot .choice[aria-pressed=true]').count(),0);assert.equal(await p.locator('.gas-card.selected').count(),0,'4번은 눌러서는 실리지 않고 살펴보기만');await drag(`.gas-card[data-gas="${task.gas}"]`,'.facility-request');await p.locator('.gas-card.selected').waitFor();}else await card.click();
  // 2026-12-12: 틀리면 실은 기체가 내려지고, 기체 통을 다시 눌러야 보기가 열린다(2번에서 틀려 본다). 12-26: 그 전에 시험 그림을 다시 봐야 통이 실리고, 키보드 초점은 다시 볼 그림에 가 있다.
  if(i===1){await pick(p,GASES.find(g=>g.id===task.gas).facts.find(f=>f!==task.reason));assert.equal(await p.locator('.discovery-result').count(),0);assert.equal(await p.locator('.gas-card.selected').count(),0,'틀리면 기체가 내려진다');assert.equal(await p.locator('.mission-direction [data-voice-id="retry-delivery-reason"]').count(),1,'예전 녹음 안내가 그대로 나온다');assert.equal(await p.locator('.reason-slot:not(.delivery-predict)').isHidden(),true);
   assert.equal(await p.evaluate(()=>document.activeElement.matches('.gas-result.is-next-action')),true,'초점이 다시 볼 그림에 있다');
   // 12-26: 지도로 나갔다 와도 통은 그대로 쉬고, 같은 안내가 나온다.
   await p.goto(QA+'/#map');await p.waitForTimeout(400);await p.goto(`${QA}/#stage/delivery/${i}`);await p.locator('.activity-screen .gas-card').first().waitFor();assert.ok(await p.locator('.gas-card[aria-disabled=true]').count(),'나갔다 와도 통은 쉰다');assert.equal(await p.locator('.mission-direction [data-voice-id="retry-delivery-reason"]').count(),1,'나갔다 와도 다시 볼 곳을 말한다');
   await relook(p,task.gas);await card.click();}
  await pick(p,task.reason);
 }else await playWorkshop(p,i,{detour:true,miss:true,onStep:name=>name==='question'?bounds(task.id+'-question'):undefined}); // 12-24: 공작소는 장치 놀이로 바뀌었다
 await p.locator('.discovery-result').waitFor();await bounds(task.id);
 // 12-25: 무게와 바람도 틀린 횟수가 성취 기록에 남는다(이 점검에서 일부러 틀린 횟수+1).
 {const missed={'flow-1':2,'flow-2':1,'flow-3':2,'flow-4':3,'weight-1':3,'weight-2':2}[task.id];if(missed)assert.equal(await p.evaluate(async id=>(await import('/src/state.js')).store.save.achievement[id].tries,task.id),missed,`${task.id} 시도 횟수`);}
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
 assert.equal(new URL(p.url()).hash,i<stage.tasks.length-1?`#stage/${stage.id}/${i+1}`:'#map');console.log('Completed',task.id);
}
// Finale and certificate are checked through the real completion flow.
await p.goto(QA+'/#finale');assert.equal(await p.locator('.begin-repair').isVisible(),true,'All five evidence popups are optional');
await p.getByRole('button',{name:'내 장치 연결하기'}).click();// 2026-12-05 F4: 코어 앞 마무리 대결(악당의 주장 셋을 증거 기록으로 반박) 뒤에 장치를 연결한다.
for(const c of DUEL_CLAIMS){await p.locator(`.duel-record[data-stage="${c.stage}"]`).click();await p.locator('.duel-next').click();}await p.getByRole('button',{name:'내 장치 연결하기'}).click();await press('.final-pump');await p.getByRole('button',{name:'복구 레버 당기기'}).click();
// 2026-11-21: 파이널은 전체 화면 한 편 영상(자막 포함) → 끝나거나 건너뛰면 인증서.
await p.locator('.story-film video').waitFor();await p.waitForFunction(()=>{const v=document.querySelector('.story-film video');return v&&v.readyState>=2&&v.videoWidth>0;});await p.locator('.story-film .film-skip').click();
await p.locator('.cert-paper').waitFor();await p.screenshot({path:'.tmp/qa/certificate.png'});await bounds('certificate');
await p.getByRole('button',{name:'닫기',exact:true}).click();assert.equal(new URL(p.url()).hash,'#map');await p.goto(QA+'/#certificate');await p.locator('.cert-paper').waitFor(); // 2026-12-24: 닫아도 인증서를 다시 열 수 있다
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
assert.deepEqual(errors,[]);await fs.writeFile('.tmp/qa/journey.json',JSON.stringify({errors,report},null,2));console.log(`PASS: all ${STAGES.reduce((count,stage)=>count+stage.tasks.length,0)} tasks, ${process.env.QA_SKIP_VIDEO==='1'?'':'videos, '}finale, certificate, replay, keyboard and abort`);await b.close();

// 2026-12-01: 무게 1·2번과 환경 관측소 1~3번은 해 보기 전에 예상을 먼저 고른다(qa-pace.mjs predictFirst: 예상 칸이 뜰 때까지 기다린다).
// 2026-12-11: 틀리면 보기가 쉬고 관찰한 곳 하나만 빛난다. 그곳을 눌러야 보기가 다시 열린다.
