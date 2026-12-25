// 새 저장 상태에서 UI로 얻은 학생 기록만 사용한다. 교사 해금·학습 증거 주입은 하지 않는다.
import {createRequire} from 'node:module';
import {DUEL_CLAIMS} from '../src/finale-duel-rules.js';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {STAGES,WEIGHT_BASIS,CLIMATE_BASIS} from '../src/data.js';
import {createPipePuzzle,PIPE_PATTERNS} from '../src/model.js';
import {calm,seenAnswer,SEEN_SAME,hasPrediction,otherGas,relook} from './qa-pace.mjs';
import {playDash} from './qa-air-dash.mjs';
import {playWorkshop} from './qa-workshop.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const URL=process.env.QA_URL||'http://127.0.0.1:4176',OUT=process.env.QA_OUT||'.tmp/review-fix-20261123',KEY='gas-city-adventure-v1';
await fs.mkdir(OUT,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:Number(process.env.QA_W||1024),height:Number(process.env.QA_H||768)},hasTouch:true,locale:'ko-KR',storageState:process.env.QA_RESUME||{cookies:[],origins:[]}});
const page=await context.newPage();await page.clock.setFixedTime(new Date('2026-11-23T05:00:00.000Z'));const cdp=await context.newCDPSession(page),errors=[],log=[];
page.on('pageerror',e=>errors.push(e.message));
const mark=(label,details={})=>{log.push({label,...details});console.log(label,JSON.stringify(details));};
const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
const checkpoint=async name=>{await context.storageState({path:`${OUT}/student-${name}.json`});};
const shot=async name=>{await page.screenshot({path:`${OUT}/${name}.png`});};
const center=async loc=>{await loc.waitFor({state:'visible'});const r=await loc.boundingBox();assert.ok(r);return {x:r.x+r.width/2,y:r.y+r.height/2};};
async function tap(loc){await loc.waitFor({state:'visible'});await loc.evaluate(el=>{const r=el.getBoundingClientRect();if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))el.scrollIntoView({block:'center',inline:'center',behavior:'instant'});});assert.equal(await loc.isEnabled(),true);await page.waitForTimeout(120);if(await loc.evaluate(el=>el.matches('.choice,.weigh-compare button')))await calm(page); // 고르기·밸브는 한 박자 쉬고 누른다(2026-12-12 연타 무시)
 let hit=false;for(let i=0;i<30;i++){hit=await loc.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});if(hit)break;await page.waitForTimeout(80);}assert.equal(hit,true,'the physical touch point must hit its target');const p=await center(loc);await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(100);}
const button=name=>page.getByRole('button',{name,exact:true});
async function hold(loc,ms){const p=await center(loc);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});await page.waitForTimeout(ms);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(100);}
async function drag(from,to){const a=await center(from),b=await center(to);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...a,id:1}]});for(let i=1;i<=15;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/15,y:a.y+(b.y-a.y)*i/15,id:1}]});}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(130);}
const rgb=s=>s.match(/[\d.]+/g).map(Number);
function contrast(a,b){const lum=c=>c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
async function skipMatrix(label){for(const [width,height] of [[1280,800],[1024,768],[1024,600]]){await page.setViewportSize({width,height});const colors=await page.locator('.film-skip').evaluate(el=>({fg:getComputedStyle(el).color,bg:getComputedStyle(el).backgroundColor}));const ratio=contrast(rgb(colors.fg),rgb(colors.bg));assert.ok(ratio>=4.5);assert.equal(rgb(colors.bg)[3]??1,1);await shot(`${label}-${width}x${height}`);mark(`${label} contrast`,{width,height,...colors,ratio});}await page.setViewportSize({width:Number(process.env.QA_W||1024),height:Number(process.env.QA_H||768)});}
async function arrive(stage){await page.locator('.map-next').waitFor();await page.waitForTimeout(400);await tap(page.locator('.map-next'));await page.waitForURL(u=>u.hash.startsWith(`#stage/${stage.id}`),{timeout:20000});/* 하던 의뢰가 있으면 지도에서 바로 그 의뢰로 간다 */const start=page.locator('.stage-start .button').first();await start.or(page.locator('.activity-screen')).first().waitFor();if(await start.count())await tap(start);await page.locator('.activity-screen').waitFor();}
async function mapReward(stage){await page.locator('.map-canvas').waitFor();const attack=page.getByRole('button',{name:new RegExp(stage.name+'.*악당 공격')});await attack.waitFor({timeout:15000});for(let i=0;i<3;i++){await tap(attack);await page.waitForTimeout(470);}await page.locator('.rc-take.is-ready').waitFor({timeout:15000});await tap(page.locator('.rc-take'));const {mapHits}=await save();if(STAGES.every(s=>mapHits[s.id]===3)){/* 카드 다섯 장을 다 모은 저장에서만 축하 창이 뜬다 */await button('멋져요!').waitFor();await page.waitForFunction(()=>document.activeElement?.textContent==='멋져요!');await tap(button('멋져요!'));}await page.locator('#app[inert]').waitFor({state:'detached'});await page.waitForTimeout(400);mark('map reward closed',{stage:stage.id});}
async function mountain(){
 await page.locator('.run-stage[data-phase=predict]').waitFor();assert.equal(await page.locator('.climate-constants').textContent(),'공기 양·온도는 그대로');await tap(button('줄어들어요'));
 assert.equal((await save()).drafts['climate-4'].records.length,1);
 await page.keyboard.down('ArrowUp');await page.waitForFunction(()=>/점프 버튼/.test(document.querySelector('.run-speech')?.textContent||''),null,{timeout:10000});await page.keyboard.press('Space');await page.waitForTimeout(850);await page.keyboard.up('ArrowUp');
 assert.equal((await save()).drafts['climate-4'].checkpoint,1);await checkpoint('mountain-middle');await page.reload();await page.locator('.run-stage[data-checkpoint="1"]').waitFor();assert.equal((await save()).drafts['climate-4'].records.length,1);await shot('mountain-middle-restored');mark('mountain checkpoint 1 restored');
 await page.keyboard.down('ArrowUp');await page.waitForTimeout(1100);await page.keyboard.up('ArrowUp');await page.keyboard.down('ArrowRight');await page.waitForFunction(()=>document.querySelector('.run-stage').dataset.falls==='1',null,{timeout:8000});await page.keyboard.up('ArrowRight');assert.equal((await save()).drafts['climate-4'].checkpoint,1);assert.equal((await save()).evidence.climate.length,3);await shot('mountain-fall');mark('fall returned to checkpoint without evidence');
 await page.reload();await page.locator('.run-stage[data-checkpoint="1"]').waitFor();await page.keyboard.down('ArrowUp');
 for(let i=0;i<90&&await page.locator('.run-record').isDisabled();i++){await page.keyboard.press('Space');await page.waitForTimeout(240);}await page.keyboard.up('ArrowUp');assert.equal(await page.locator('.run-record').isDisabled(),false);assert.equal((await save()).drafts['climate-4'].checkpoint,3);
 await checkpoint('mountain-summit');await page.reload();await page.locator('.run-stage[data-checkpoint="3"]').waitFor();assert.equal(await page.locator('.run-record').isDisabled(),false);assert.equal((await save()).drafts['climate-4'].records.length,1);assert.equal((await save()).evidence.climate.length,3);await shot('mountain-summit-restored');mark('mountain summit restored before record, no award');
 // 2026-12-12: 먼저 본 것을 묻고, 틀리면 산꼭대기 기록이 지워져 다시 기록해야 한다.
 await tap(page.locator('.run-record'));await tap(button(SEEN_SAME));assert.equal(await page.locator('.discovery-result').count(),0);await page.locator('.run-stage[data-phase=run]').waitFor();await checkpoint('mountain-compare');await page.reload();await page.locator('.run-stage[data-phase=run]').waitFor();assert.equal((await save()).drafts['climate-4'].misses,1);assert.equal((await save()).drafts['climate-4'].records.length,1);
 await page.locator('.run-record:enabled').waitFor();await tap(page.locator('.run-record'));await tap(button(seenAnswer('climate',STAGES[2].tasks[3])));await tap(button(STAGES[2].tasks[3].answer));if(STAGES[2].tasks[3].askBasis)await tap(button(CLIMATE_BASIS.answer));
}
// 손가락 하나로 점들을 따라간다. at(i)는 i번째 점에 닿은 뒤 부르고, true면 거기서 손을 뗀다.
async function trace(points,{wait=24,at=()=>false}={}){
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...points[0],id:1}]});
 for(const [i,point] of points.entries()){if(i)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,id:1}]});await page.waitForTimeout(wait);if(await at(i))break;}
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(120);
}
// 12-25: 배송소 시험. 의뢰마다 다른 손짓(돌리기·누르기·흔들기·붓기)을 그대로 한다.
async function testByTouch(task,gas){
 await tap(page.locator(`.gas-result[data-gas=${gas}]`));const {gesture}=task.test;
 if(gesture==='turn'){const c=await center(page.locator('.gas-bench .gs-clock')),r=(await page.locator('.gas-bench .gs-clock').boundingBox()).width*.34;await trace(Array.from({length:27},(_,i)=>({x:c.x+r*Math.sin(i/12.5*Math.PI),y:c.y-r*Math.cos(i/12.5*Math.PI)})));}
 else if(gesture==='press')for(let n=0;n<3;n++){await hold(page.locator('.gas-bench .gs-bellows'),n?300:900);/* 한 번은 오래 눌렀다 뗀다: 터치에서는 click이 오지 않는다 */await page.waitForTimeout(300);}
 else if(gesture==='shake'){const c=await center(page.locator('.gas-bench .gs-bottle'));await trace(Array.from({length:18},(_,i)=>({x:c.x+(i%2?40:-40),y:c.y})));}
 else{const c=await center(page.locator('.gas-bench .gs-jug')),w=(await page.locator('.gas-bench .gas-scene').boundingBox()).width;await trace(Array.from({length:40},(_,i)=>({x:c.x-w*.32*Math.min(1,i/9),y:c.y})),{wait:50});}
 await page.locator(`.gas-result[data-gas=${gas}].is-known`).waitFor();await shot(`${task.id}-test-${gas}`);
}
// 12-25: 바람 3번. 깃털을 끌어 이음매를 하나씩 지나가다 흔들리는 자리에서 손을 떼고, 마개를 끌어다 끼운다.
async function plugByTouch(task){
 const box=await page.locator('.leak-feather').boundingBox(),grab={x:box.x+box.width/2,y:box.y+box.height*.7},shaking=page.locator('.leak-feather.is-shaking');
 const joints=await page.locator('.leak-joint').evaluateAll(list=>list.map(el=>{const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};}));let found=null;
 await trace([grab,...joints.map(j=>({x:j.x+grab.x-box.x-box.width/2,y:j.y+grab.y-box.y}))],{wait:90,at:async i=>{if(i&&await shaking.count())found=joints[i-1];return Boolean(found);}});
 assert.ok(found,'깃털이 흔들리는 이음매가 있다');await shot(`${task.id}-found`);
 const plug=await center(page.locator('.leak-plug'));await trace(Array.from({length:14},(_,i)=>({x:plug.x+(found.x-plug.x)*i/13,y:plug.y+(found.y-plug.y)*i/13})));
 assert.equal(await page.locator('.leak-plug.is-out').count(),1);assert.equal(await page.locator('.discovery-result').count(),0);await tap(page.locator('.leak-pump'));
}
async function solve(stage,task,index){
 if(task.leak)await plugByTouch(task);
 else if(stage.id==='flow'){
  const cells=createPipePuzzle(task.pattern),solved=PIPE_PATTERNS[task.pattern].solved;
  if(task.predict)await tap(page.locator('.pipe-cell').first());
  for(let j=0;j<9;j++)for(let k=0;k<(solved[j]-cells[j].rotation+4)%4;k++){const cell=page.locator('.pipe-cell').nth(j);if(await cell.isDisabled())break;await tap(cell);}
  if(task.seen){await page.locator('.evidence-slot .choice-group').waitFor();await tap(button(task.seen.answer));} // 12-12부터 본 것 고르기(바람 1~3번)
  if(task.transfer){if(task.arcade){await playDash(page,{shot:OUT});assert.equal(await page.locator('.discovery-result').count(),0,'달리기가 끝나도 답은 채워지지 않는다');await checkpoint(`dash-${task.id}`);}await page.locator('.evidence-slot .choice-group').waitFor();await tap(button(task.answer));} // 12-25: 달린 뒤 처음 질문에 답한다(바람 4번)
 }else if(stage.id==='weight'){
  if(!task.prepared){await tap(page.locator('[data-action=level]'));await tap(page.locator('[data-action=zero]'));await drag(page.locator('.scale-jar'),page.locator('.scale-scene'));}
  if(index===0){await predictFirst(page,stage.id,task);await tap(page.locator('.record-button'));assert.equal(await page.locator('.discovery-result').count(),0);}
  else await predictFirst(page,stage.id,task);
  for(let n=0;n<task.minDelta;n++)await tap(page.locator(`[data-action=${task.direction>0?'add':'remove'}]`));await tap(page.locator('.record-button'));
  await page.locator('.weigh-compare').waitFor();assert.equal(await page.locator('.discovery-result').count(),0);await tap(button(seenAnswer(stage.id,task))); // 12-25부터 저울 두 대에서 더 무거운 쪽 짚기
  if(task.transfer){if(task.arcade){await playDash(page,{shot:OUT,early:true});const seen=await page.locator('.choice').allTextContents();await page.waitForTimeout(3600);assert.deepEqual(await page.locator('.choice').allTextContents(),seen,'끝에서 「보기로 답하기」를 누르면 질문이 다시 바뀌지 않는다');assert.equal(await page.locator('.discovery-result').count(),0,'달리기가 끝나도 답은 채워지지 않는다');await checkpoint(`dash-${task.id}`);}await tap(button(task.answer));} // 12-25: 달린 뒤 처음 질문에 답한다(무게 2번)
  if(task.askBasis)await tap(button(WEIGHT_BASIS.answer)); // 12-22 2차: 근거는 첫 의뢰에만
 }else if(stage.id==='climate'){
  if(task.runStage){await checkpoint('before-mountain');await mountain();}
  else{await predictFirst(page,stage.id,task);const scene=page.locator('.climate-scene');const move=async()=>{const a=await center(scene);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...a,id:1}]});const b=task.mode==='temperature'?{x:a.x+(task.target===2?120:-120),y:a.y}:{x:a.x,y:a.y+85};await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...b,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
   // 12-12부터: 본 것 → 새 상황. 틀리면 기록이 지워져 직접 다시 바꿔야 보기가 열린다(1번에서 두 단계 모두 틀려 본다).
   const seen=seenAnswer(stage.id,task),redo=async()=>{assert.equal(await page.locator('.discovery-result').count(),0);await page.locator('.transfer-slot').waitFor({state:'hidden'});await page.waitForFunction(()=>!document.querySelector('.is-reviewing'));await page.waitForTimeout(150);await move();};
   await move();await button(seen).waitFor();if(index===0){await tap(button(SEEN_SAME));await redo();}await tap(button(seen));
   if(index===0){await tap(button(task.choices.find(x=>x!==task.answer)));await redo();await tap(button(seen));}await tap(button(task.answer));if(task.askBasis)await tap(button(CLIMATE_BASIS.answer));} // 12-12 오후: 다시 한 뒤에는 본 것부터, 결론 뒤 근거
 }else if(stage.id==='delivery'){
  if(index===0)await predictFirst(page,stage.id,task);
  // 12-25: 두 기체를 시험해야 보낼 수 있다. 하나만 시험하고 통을 누르면 시험대로 갈 뿐 실리지 않는다.
  await testByTouch(task,otherGas(task));assert.equal(await page.locator('.gas-card.selected').count(),0);await testByTouch(task,task.gas);
  if(index===0){await tap(page.locator('.gas-card[data-gas=oxygen]'));await tap(page.locator('.reason-slot:not(.delivery-predict) .choice').first());assert.equal(await page.locator('.discovery-result').count(),0);await relook(page,task.gas,'tap');await shot(`${task.id}-look-again`);} // 12-26: 틀리면 시험 그림을 다시 봐야 통이 실린다. 카드마다 그 기체의 성질만 보기로 나온다(12-02부터)
  if(index===3)await drag(page.locator(`.gas-card[data-gas=${task.gas}]`),page.locator('.facility-request'));else await tap(page.locator(`.gas-card[data-gas=${task.gas}]`));
  // 12-12부터: 틀리면 실은 기체가 내려져 기체 통을 다시 눌러야 보기가 열린다.
  if(index===0){await tap(page.locator('.reason-slot:not(.delivery-predict) .choice').filter({hasNotText:task.reason}).first());assert.equal(await page.locator('.discovery-result').count(),0);assert.equal(await page.locator('.gas-card.selected').count(),0);await relook(page,task.gas,'tap');await tap(page.locator(`.gas-card[data-gas=${task.gas}]`));}
  await tap(button(task.reason));
 }else await playWorkshop(page,index,{how:'tap',detour:true,miss:index===0,onStep:name=>name==='failed'?shot(`engineering-${index+1}-failed`):undefined});
 await page.locator('.discovery-result').waitFor();const s=await save();assert.equal(s.settings.adminUnlockAll,false);assert.equal(s.evidence[stage.id].filter(e=>e.taskId===task.id).length,1);await shot(task.id+'-complete');mark('student completed '+task.id,{count:s.evidence[stage.id].length});await checkpoint('latest');
}
// 12-22: 완료 표시 클래스(.pm-finished)가 없어져 마지막 미션 완료는 저장(won)으로 확인한다.
async function optionalMissions(){
 await tap(button('설정'));await tap(button('공기 장치 미션'));await page.locator('.play-mission').waitFor();const cell=n=>page.locator(`.play-mission [data-cell="${n}"]`),piece=n=>page.locator(`.play-mission [data-piece="${n}"]`),pump=()=>page.locator('.play-mission [data-pump]');
 const place=async(p,c)=>{await drag(piece(p),cell(c));},rotate=async(c,n)=>{for(let i=0;i<n;i++)await tap(cell(c));};
 await hold(pump(),200);assert.equal(await page.locator('.pm-finished').count(),0);
 for(const [p,c] of [[0,3],[2,4],[3,5]])await place(p,c);await hold(pump(),440);let state=await page.evaluate(()=>JSON.parse(localStorage.getItem('science-play-15-v1')));assert.equal(state.air[0],2);
 await tap(page.locator('.play-mission [data-close]'));await tap(button('설정'));await tap(button('공기 장치 미션'));assert.equal(await page.locator('.pm-air-meter').getAttribute('aria-label'),'공기 2 / 3');await hold(pump(),800);await tap(page.locator('.play-mission [data-next]'));
 for(const [p,c] of [[1,1],[0,2]])await place(p,c);for(const [c,n] of [[3,3],[0,1],[1,1],[5,2]])await rotate(c,n);await hold(pump(),1500);await tap(page.locator('.play-mission [data-next]'));
 for(const [p,c] of [[0,7],[2,8]])await place(p,c);for(const [c,n] of [[3,2],[6,2],[5,2]])await rotate(c,n);await hold(pump(),300);assert.equal(await page.locator('.pm-air-meter').getAttribute('aria-label'),'공기 0 / 5');await tap(page.locator('.play-mission [data-vent]'));await hold(pump(),1900);await page.waitForFunction(()=>JSON.parse(localStorage.getItem('science-play-15-v1')||'{}').won?.length===3);state=await page.evaluate(()=>JSON.parse(localStorage.getItem('science-play-15-v1')));assert.deepEqual(state.won,[0,1,2]);await shot('optional-three-complete');await tap(page.locator('.play-mission [data-close]'));mark('student optional three completed',state.won);
}
try{
 await page.goto(URL);await page.locator('.title-buttons').waitFor();
 if(!process.env.QA_RESUME){assert.equal(await page.evaluate(()=>localStorage.length),0);await tap(button('전체 소리 끄기'));await tap(button('시작하기'));await page.locator('.story-film video').waitFor();await skipMatrix('intro-skip');await page.locator('.map-canvas').waitFor({timeout:40000});mark('intro ended in muted fresh student context');}
 else{await page.goto(URL+'/#map');mark('resume from UI-earned storage',process.env.QA_RESUME);}
 for(const stage of STAGES){const initial=await save();if(initial.evidence[stage.id].length===stage.tasks.length)continue;await arrive(stage);for(let i=initial.evidence[stage.id].length;i<stage.tasks.length;i++){await page.locator('.activity-screen').waitFor();await page.waitForTimeout(280);await solve(stage,stage.tasks[i],i);await tap(page.locator('.completed-actions .primary'));}await mapReward(stage);await checkpoint(stage.id);}
 await checkpoint('all-tasks');if(!process.env.QA_SKIP_OPTIONAL)await optionalMissions();await page.clock.setFixedTime(new Date('2026-11-24T05:00:00.000Z'));await tap(page.locator('.map-next'));await page.locator('.begin-repair').waitFor({timeout:20000});await tap(button('내 장치 연결하기'));for(const c of DUEL_CLAIMS){await tap(page.locator(`.duel-record[data-stage="${c.stage}"]`));await tap(page.locator('.duel-next'));}await tap(button('내 장치 연결하기'));await hold(page.locator('.final-pump'),500);assert.equal(await page.locator('.repair-lever').count(),0);await hold(page.locator('.final-pump'),1500);await page.locator('.repair-lever').waitFor();await tap(page.locator('.repair-lever'));await page.locator('.story-film video').waitFor();await skipMatrix('ending-skip');await page.locator('.cert-paper').waitFor({timeout:40000});assert.equal((await save()).finaleCompletedAt,'2026-11-24T05:00:00.000Z');assert.match(await page.locator('.cert-date').textContent(),/2026. 11. 24./);await checkpoint('final');await shot('certificate-new-date');mark('first core completion uses next-day core date');
 assert.deepEqual(errors,[]);mark('PASS journey',{browser:browser.version(),viewport:`${process.env.QA_W||1024}×${process.env.QA_H||768}`,errors});
}catch(error){await checkpoint('failure').catch(()=>{});await shot('failure').catch(()=>{});mark('FAIL',{message:error.message,url:page.url(),body:(await page.locator('body').innerText().catch(()=>''))});throw error;}
finally{await fs.writeFile(OUT+'/student-journey.json',JSON.stringify({errors,log},null,2));await browser.close();}

// 2026-12-01: 무게 1·2번과 환경 관측소 1~3번은 해 보기 전에 예상을 먼저 고른다. 예상 칸이 보이면 첫 보기를 고르고 이어 간다.
async function predictFirst(page,stageId,task){if(hasPrediction(stageId,task))await tap(page.locator('.weight-predict .choice, .climate-predict .choice, .delivery-predict .choice').first());} // 예상이 있는 의뢰는 자료로 알고, 예상 칸이 뜰 때까지 기다린다
