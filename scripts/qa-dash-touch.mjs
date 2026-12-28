// 격리된 브라우저에서 실제 실험 → 미니게임 → 학생의 답 고르기까지 검사한다.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {STAGES} from '../src/data.js';
import {PIPE_PATTERNS,createPipePuzzle} from '../src/model.js';
import {pick,predictFirst,seenAnswer} from './qa-pace.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const base=process.env.QA_URL||'http://127.0.0.1:4176',out='.tmp/qa/dash-touch';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
async function play(kind,width,height,mode){
 const c=await browser.newContext({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});
 const p=await c.newPage(),errors=[];
 p.setDefaultTimeout(10000);
 p.on('pageerror',e=>errors.push(e.message));
 if(process.env.DEBUG_DASH)p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url());});
 const stage=STAGES.find(s=>s.tasks.some(t=>t.arcade===kind)),index=stage.tasks.findIndex(t=>t.arcade===kind),task=stage.tasks[index];
 const seed=Object.fromEntries(STAGES.map(s=>[s.id,(s===stage?s.tasks.slice(0,index):s.tasks).map(t=>({taskId:t.id,summary:'테스트'}))]));
 await c.addInitScript(evidence=>localStorage.setItem('gas-city-adventure-v1',JSON.stringify({version:1,introSeen:true,evidence,settings:{music:false,voice:false,sfx:false}})),seed);
 const root=p.locator('.air-dash'),obj=root.locator('.dash-object'),act=root.locator('.air-dash-act'),jump=root.locator('.run-jump');
 const shot=name=>p.screenshot({path:out+'/'+width+'-'+kind+'-'+name+'.png'});
 const cue=async name=>{await p.locator('.air-dash[data-cue='+name+']').waitFor();await p.waitForTimeout(170);};
 const value=name=>root.getAttribute('data-'+name);
 const touch=await c.newCDPSession(p);
 const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
 const center=async(el,id)=>{const r=await el.boundingBox();assert.ok(r&&r.width>=54&&r.height>=54&&r.x>=0&&r.x+r.width<=width&&r.y>=0&&r.y+r.height<=height,JSON.stringify(r));return {x:r.x+r.width/2,y:r.y+r.height/2,id};};
 let held=[];
 const start=async()=>{held=[await center(root.locator('[data-run-dir=right]'),1)];await send('touchStart',held);};
 const stop=async()=>{await send('touchEnd',[]);held=[];};
 const press=async(el,ms=65)=>{const point=await center(el,2);await send('touchStart',[...held,point]);await p.waitForTimeout(ms);await send('touchEnd',[point]);};
 try{
  await p.goto(base+'/#stage/'+stage.id+'/'+index);
  if(kind==='weight'){
   await predictFirst(p,stage.id,task,'tap');
   await p.tap('[data-action=remove]');await p.tap('.record-button');
   await pick(p,seenAnswer(stage.id,task),'tap');
  }else{
   const cells=createPipePuzzle(task.pattern),solved=PIPE_PATTERNS[task.pattern].solved;
   for(let i=0;i<9;i++)for(let n=0;n<(solved[i]-cells[i].rotation+4)%4;n++){
    const cell=p.locator('.pipe-cell').nth(i);if(await cell.isDisabled())break;await cell.tap();
   }
  }
  await root.waitFor();await p.waitForTimeout(250);await shot('start');
  assert.equal(await act.isVisible(),false);
  if(mode==='keys'){
   await p.keyboard.down('ArrowRight');
  }else{
   await start();await p.waitForTimeout(250);await send('touchCancel',[]);held=[];
   await p.waitForTimeout(80);const at=await value('f');await p.waitForTimeout(180);assert.equal(await value('f'),at);
   await start();
  }
  async function hop(name){
   await cue(name);await shot(name);
   if(mode==='keys')await p.keyboard.press('ArrowUp');
   else if(mode==='solo'){await stop();await press(jump);}
   else await press(jump);
   await p.waitForFunction(()=>{const s=document.querySelector('.air-dash')?.dataset;return s&&(s.ground==='false'||(s.cue!=='jump'&&s.cue!=='gap'));});
   if(mode==='solo'){await p.waitForFunction(()=>document.querySelector('.air-dash')?.dataset.ground==='true');await start();}
  }
  const action=async el=>{
   if(mode==='keys')return p.keyboard.press('KeyE');
   if(mode==='solo')await stop();
   await press(el);
   if(mode==='solo'&&await value('cue')!=='pump')await start();
  };
  if(kind==='weight'){
   await cue('step');await shot('first');await action(obj);assert.equal(await value('open'),'1');
   await hop('jump');await hop('gap');await cue('step');await p.waitForTimeout(500);await shot('second');
   await action(mode==='solo'?act:obj);await cue('pump');await shot('pump');
   assert.equal(await value('open'),'1');assert.equal(await value('plate'),'1');
   const air=Number(await value('air'));assert.ok(air<4);
   if(mode==='keys'){for(let a=air;a<4;a++)await action(act);}
   else if(mode==='solo'){await press(act,1250);await start();}
   else{
    await press(obj);assert.equal(Number(await value('air')),air+1);
    await press(obj,900);
   }
   assert.equal(await value('open'),'2');assert.equal(await value('air'),'4');
  }else{
   for(let i=0;i<3;i++){
    if(i===1||i===2)await hop('jump');
    await cue('ready');await shot('fan'+i);await action(i===1?act:obj);assert.equal(await value('spun'),String(i+1));
   }
  }
  await cue('end');if(mode==='keys')await p.keyboard.up('ArrowRight');else await stop();
  await root.waitFor({state:'detached'});assert.equal(await p.locator('.discovery-result').count(),0);
  await pick(p,task.answer,'tap');await p.locator('.discovery-result').waitFor();
  assert.deepEqual(errors,[]);console.log('PASS',kind,width,height,mode);
 }catch(e){
  console.error('FAIL',kind,mode,await p.locator('body').innerText(),await root.evaluateAll(els=>els.map(el=>({...el.dataset}))),errors);
  await shot('fail');throw e;
 }finally{await c.close();}
}
try{
 for(const [width,height,mode] of [[1024,768,'dual'],[1280,800,'solo'],[960,600,'keys']]){
  if(process.env.QA_MODE&&process.env.QA_MODE!==mode)continue;
  for(const kind of ['weight','wind'])await play(kind,width,height,mode);
 }
}finally{await browser.close();}
