const QA=process.env.QA_URL||'http://127.0.0.1:4176';
import {createRequire} from 'node:module';
import {DUEL_CLAIMS} from '../src/finale-duel-rules.js';
import {playWorkshop} from './qa-workshop.mjs';
import {testGas,otherGas,plugLeak} from './qa-pace.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core');
import {STAGES} from '../src/data.js';
import {voiceLines} from '../src/voice-lines.js';
import {CONCEPT_SECONDS} from '../src/concept-clips.js';
import {createPipePuzzle,PIPE_PATTERNS} from '../src/model.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
// 3D 산길로 먼저 열리는 의뢰는 「기존 방식으로 하기」로 바꿔 기존 조작을 검사한다(3D 경로는 qa-run-stage.mjs).
const classicScreen=async page=>{await page.locator('.run-classic,.condition-slider,.mountain-classic').first().waitFor();if(await page.locator('.run-classic').count())await page.locator('.run-classic').click();};
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']}),isolated=await b.newContext({storageState:{cookies:[],origins:[]},viewport:{width:Number(process.env.QA_WIDTH)||1280,height:Number(process.env.QA_HEIGHT)||800}}),p=await isolated.newPage(),errors=[],report=[];
await fs.mkdir('.tmp/qa',{recursive:true});
p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(() => {
 const NativeContext=window.AudioContext;window.__gains=[];window.AudioContext=class extends NativeContext {createGain(){const g=super.createGain();window.__gains.push(g);return g;}createMediaElementSource(el){const s=super.createMediaElementSource(el),c=s.connect.bind(s);s.connect=g=>{el.__gain=g;return c(g);};return s;}};window.__lvl=a=>a&&(a.__gain?a.__gain.gain.value:a.volume);const MusicAudio=window.Audio;window.__music=[];window.Audio=function(...a){const el=new MusicAudio(...a);if(String(a[0]||'').includes('/bgm/'))window.__music.push(el);return el;};window.Audio.prototype=MusicAudio.prototype;
 const NativeAudio=window.Audio; window.__voiceEnded=[];
 window.Audio=class extends NativeAudio { constructor(...args){super(...args);this.addEventListener('play',()=>{this.playbackRate=4;});this.addEventListener('ended',()=>window.__voiceEnded.push(this.currentSrc));} };
});
const verified=[];
async function voice(id){
 const row=p.locator(`[data-voice-id="${id}"]`); await row.waitFor();
 if(await row.getAttribute('data-state')==='playing')await row.locator('button').click();
 await p.evaluate(()=>window.__voiceEnded=[]); await row.locator('button').click();
 if(id==='welcome'){await p.waitForTimeout(650);assert.ok(await p.evaluate(()=>(window.__lvl(window.__music.find(a=>!a.paused))??1)<.48),'BGM ducks under dialogue');}
 await p.waitForFunction(id=>window.__voiceEnded.some(url=>url.endsWith('/'+id+'.mp3')||url.endsWith('/'+id+'-lv.mp3')),id,{timeout:30000});
 if(id==='welcome'){await p.waitForTimeout(350);assert.ok(await p.evaluate(()=>(window.__lvl(window.__music.find(a=>!a.paused))??0)>.5),'BGM returns after dialogue');}
 verified.push(id); console.log('Voice ended',id);
}
// 첫 화면 우당탕 양식(2026-11-22): 환영 인사는 설정 「안내 목소리 듣기」, 친구들 이야기는 설정 「에어와 친구들 이야기」에서 연다.
await p.goto(QA);await p.locator('.settings-button').click();await p.evaluate(()=>window.__voiceEnded=[]);await p.locator('.welcome-voice').click();
await p.waitForTimeout(650);assert.ok(await p.evaluate(()=>(window.__lvl(window.__music.find(a=>!a.paused))??1)<.48),'BGM ducks under dialogue');
await p.waitForFunction(()=>window.__voiceEnded.some(url=>url.endsWith('/welcome-lv.mp3')),null,{timeout:30000});
await p.waitForTimeout(350);assert.ok(await p.evaluate(()=>(window.__lvl(window.__music.find(a=>!a.paused))??0)>.5),'BGM returns after dialogue');verified.push('welcome');console.log('Voice ended','welcome');
await p.locator('.npc-talk').click();await voice('title-buddy');await p.keyboard.press('Escape');
await p.locator('.start-button').click();for(let i=1;i<=3;i++){await voice('story-'+i);await p.locator('.story-actions button').click();}
await p.evaluate(()=>localStorage.clear());
await p.goto(QA);assert.equal(await p.evaluate(()=>localStorage.length),0,'QA must use a new isolated empty browser context');await p.evaluate(async()=>{const {store}=await import('/src/state.js');store.save.introSeen=true;store.save.settings.music=false;store.save.settings.sfx=true;localStorage.setItem('gas-city-adventure-v1',JSON.stringify(store.save));});await p.reload();
async function press(selector,ms=1200){const r=await p.locator(selector).boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up();await p.waitForTimeout(80);}
async function drag(from,to){const a=await p.locator(from).boundingBox(),z=await p.locator(to).boundingBox();await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(z.x+z.width/2,z.y+z.height/2,{steps:12});await p.mouse.up();await p.waitForTimeout(80);}
async function bounds(label){const x=await p.evaluate(()=>({panels:[...document.querySelectorAll('.activity-host .lab-panel')].map(e=>({name:e.className,overflow:e.scrollHeight-e.clientHeight})),dialogs:[...document.querySelectorAll('dialog[open]')].map(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,overflow:e.scrollHeight-e.clientHeight};})}));report.push({label,...x});}
for(const stage of STAGES)for(const task of stage.tasks){
 const i=stage.tasks.indexOf(task);
 if(i===0){await p.goto(QA+'/#map');await p.locator('.map-companion').click();await voice('map-next-'+stage.id);await p.goto(QA+'/#stage/'+stage.id);await voice('stage-'+stage.id);}
 await p.goto(`${QA}/#stage/${stage.id}/${i}`);await p.locator('.activity-screen').waitFor();await p.waitForTimeout(300);
 if(stage.id==='flow'){
  if(task.predict)await p.locator('.pipe-cell').first().click();
  if(task.leak)await plugLeak(p);else{const cells=createPipePuzzle(task.pattern),solved=PIPE_PATTERNS[task.pattern].solved;for(let j=0;j<9;j++)for(let k=0;k<(solved[j]-cells[j].rotation+4)%4;k++){const cell=p.locator('.pipe-cell').nth(j);if(await cell.isDisabled())break;await cell.click();}}
 }else if(stage.id==='weight'){
  if(!task.prepared){await p.locator('[data-action=level]').click();await p.locator('[data-action=zero]').click();await drag('.scale-jar','.scale-scene');}
  await predictFirst(p);for(let n=0;n<task.minDelta;n++)await p.locator(`[data-action=${task.direction>0?'add':'remove'}]`).click();await p.locator('.record-button').click();
 }else if(stage.id==='climate'){
  if(task.runStage)await classicScreen(p);
  if(task.runStage){await p.getByRole('button',{name:'더 부풀어요',exact:true}).click();await p.locator('.mountain-stations [data-station="summit"]').click();await p.locator('.mountain-record').click();}
  else{await predictFirst(p);await p.locator('.condition-slider').fill(String(task.target));await p.locator('.condition-slider').dispatchEvent('change');}await bounds(task.id+'-question');
 await p.locator('.transfer-slot .choice').filter({hasNotText:task.answer}).first().click();await voice('retry-climate-'+(i+1));
 await p.locator('.look-again').click(); // 12-11: 틀리면 부피 막대를 다시 눌러야 보기가 열린다
 await p.getByRole('button',{name:task.answer,exact:true}).click();
 }else if(stage.id==='delivery'){
  // 12-25: 두 기체를 시험하면 그때마다 본 것을 말하고, 틀리게 보내면 그 기체의 시험 그림을 다시 보라고 말한다.
  for(const gas of [otherGas(task),task.gas]){await testGas(p,gas);await voice(voiceLines.find(line=>line.text===task.test.seen[gas]).id);}
  if(i===0){await p.locator('.gas-card[data-gas=oxygen]').click();await p.locator('.reason-slot:not(.delivery-predict) .choice').first().click();await voice('retry-gas-oxygen');
   await relook(p,'nitrogen');await p.locator('.gas-card[data-gas=nitrogen]').click();await p.locator('.reason-slot:not(.delivery-predict) .choice').filter({hasNotText:task.reason}).first().click();await voice('retry-delivery-reason');await relook(p,task.gas);}
  await p.locator(`.gas-card[data-gas=${task.gas}]`).click();if(i===3)await p.locator('.facility-request').click();await p.getByRole('button',{name:task.reason,exact:true}).click();
 }else await playWorkshop(p,i);
 await p.locator('.discovery-result').waitFor();await bounds(task.id);
 assert.equal(await p.locator('dialog[open]').count(),0,'Completion must keep the experiment visible');
 assert.equal(await p.evaluate(async id=>Boolean((await import('/src/state.js')).store.save.drafts[id]),task.id),false,'A replay must start with a new draft');
 assert.equal(await p.locator('.discovery-result').evaluate(el=>el===document.activeElement),true);
 await p.keyboard.press('Tab');assert.equal(await p.locator('.completed-actions .primary').evaluate(el=>el===document.activeElement),true);
 if(i===stage.tasks.length-1)await voice('reward-'+stage.id);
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
await p.goto(QA+'/#map');await p.locator('.map-companion').click();await voice('map-next-core');await p.goto(QA+'/#finale');await voice('finale-ready');assert.equal(await p.locator('.begin-repair').isVisible(),true,'All five evidence popups are optional');
await p.getByRole('button',{name:'내 장치 연결하기'}).click();for(const c of DUEL_CLAIMS){await p.locator(`.duel-record[data-stage="${c.stage}"]`).click();await p.locator('.duel-next').click();}await p.getByRole('button',{name:'내 장치 연결하기'}).click();await press('.final-pump');await voice('finale-charged');await p.getByRole('button',{name:'복구 레버 당기기'}).click();
for(let i=0;i<3;i++){await voice('ending-'+(i+1));const next=p.locator('.ending-actions button');await next.click();}
await p.locator('.certificate').waitFor();await p.screenshot({path:'.tmp/qa/certificate.png'});await bounds('certificate');
await p.goto(QA+'/#map');await p.locator('.map-companion').click();await voice('map-done');
assert.equal(new Set(verified).size,33);
await p.goto(QA+'/#stage/flow');
const stageVoice=p.locator('[data-voice-id="stage-flow"]');
if(await stageVoice.getAttribute('data-state')!=='playing')await stageVoice.locator('button').click();
assert.equal(await stageVoice.getAttribute('data-state'),'playing');await p.locator('.sound-button').click();
assert.equal(await p.evaluate(async()=> (await import('/src/game-voices.js')).narration.state.status),'idle');
await stageVoice.locator('button').click();assert.equal(await stageVoice.getAttribute('data-state'),'muted');
await p.locator('.sound-button').click();await stageVoice.locator('button').click();assert.equal(await stageVoice.getAttribute('data-state'),'playing');
await p.locator('.home-button').click();assert.equal(await p.evaluate(async()=> (await import('/src/game-voices.js')).narration.state.status),'idle');
await fs.writeFile('.tmp/qa/voice-screen-report.json',JSON.stringify({verified,errors,playbackRate:4,humanListening:false},null,2));
assert.equal(errors.length,0);await b.close();

// 2026-12-01: 무게 1·2번과 환경 관측소 1~3번은 해 보기 전에 예상을 먼저 고른다. 예상 칸이 보이면 첫 보기를 고르고 이어 간다.
async function predictFirst(page){const choice=page.locator('.weight-predict .choice, .climate-predict .choice').first();if(await choice.isVisible().catch(()=>false)){await choice.click();await page.waitForTimeout(60);}}
