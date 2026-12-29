import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {STAGES,WEIGHT_BASIS,CLIMATE_BASIS} from '../src/data.js';
import {createPipePuzzle,PIPE_PATTERNS} from '../src/model.js';
import {checkMissionFilm,calm,pick,predictFirst,seenAnswer,classicDash,sendGas,plugLeak} from './qa-pace.mjs';
import {playWorkshop} from './qa-workshop.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core');
// 3D 산길로 먼저 열리는 의뢰는 「기존 방식으로 하기」로 바꿔 기존 조작을 검사한다(3D 경로는 qa-run-stage.mjs).
const classicScreen=async page=>{await page.locator('.run-classic,.condition-slider,.mountain-classic').first().waitFor();if(await page.locator('.run-classic').count())await page.locator('.run-classic').click();};
const root=path.resolve(import.meta.dirname,'..');
const output=path.resolve(root,process.env.QA_OUTPUT||'.tmp/qa/responsive');
await fs.mkdir(output,{recursive:true});
const base=process.env.QA_URL||'http://127.0.0.1:4176';
const viewports=process.env.QA_VIEWPORTS
  ?process.env.QA_VIEWPORTS.split(',').map(x=>x.split('x').map(Number))
  :[[1920,1080],[1366,768],[1280,800],[1024,768],[1024,600],[906,755],[873,580],[915,412],[740,360],[800,1280],[390,844]];
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  `--disk-cache-dir=${root}/.tmp/browser/cache`,
  `--crash-dumps-dir=${root}/.tmp/browser/crashes`,'--disable-crash-reporter'
]});
const report=[],errors=[],resources=[];

// Runs against rendered text ranges, not scrollHeight (which includes art and
// decorative shadows). Off-screen content inside a usable scroll area is valid.
function audit(){
  const issues=[],seen=new Set();
  const add=(kind,el,detail='')=>{const name=(el.getAttribute('aria-label')||el.textContent||el.className).trim().slice(0,70),key=kind+name+detail;if(!seen.has(key)){issues.push({kind,name,detail});seen.add(key);}};
  const shown=el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)!==0&&r.width>0&&r.height>0&&!el.closest('[hidden],[inert]')&&!el.closest('details:not([open]) > :not(summary)');};
  const scope=document.querySelector('.activity-screen,.stage-screen,.finale-screen');
  if(!scope)throw Error('Expected an actual facility or experiment screen');
  const prompt=scope.querySelector('.mission-heading[data-question] .mission-prompt');
  if(scope.matches('.activity-screen:not(.activity-complete)')&&!prompt)add('missing-question',scope);
  if(prompt){
    const r=prompt.getBoundingClientRect(),title=prompt.querySelector('h1');
    if(!shown(title)||!title.textContent.trim()||r.top<0||r.bottom>innerHeight||Math.abs(r.left+r.width/2-innerWidth/2)>4)add('question-position',prompt);
    if(parseFloat(getComputedStyle(title).fontSize)<20)add('question-size',title);
    for(const button of document.querySelectorAll('.global-controls button,.weigh-compare button,.choice-group .choice,.gas-card')){
      if(!shown(button))continue;
      const b=button.getBoundingClientRect();
      if(r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top)add('question-overlap',button);
    }
    const scales=scope.querySelector('.weigh-compare');
    if(scales&&shown(scales)&&!scope.querySelector('.is-reviewing')&&title.textContent!=='더 무거운 쪽을 눌러 봐요.')add('wrong-comparison-question',title);
  }
  const experiment=scope.querySelector('.activity-host');
  if(experiment&&experiment.clientHeight<80)add('experiment-area-too-short',experiment,`${experiment.clientHeight}px`);
  const inView=r=>r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;
  const clipped=(el,r)=>{for(let a=el.parentElement;a;a=a.parentElement){const s=getComputedStyle(a),b=a.getBoundingClientRect(),top=b.top+a.clientTop,left=b.left+a.clientLeft;if(/hidden|clip|auto|scroll/.test(s.overflowY)&& (r.top<top||r.bottom>top+a.clientHeight))return true;if(/hidden|clip|auto|scroll/.test(s.overflowX)&&(r.left<left||r.right>left+a.clientWidth))return true;}return false;};
  const permanentlyClipped=(el,r)=>{
    let scrollX=false,scrollY=false;
    for(let a=el.parentElement;a;a=a.parentElement){
      const s=getComputedStyle(a),b=a.getBoundingClientRect();
      if(/auto|scroll/.test(s.overflowX)&&a.scrollWidth>a.clientWidth+2)scrollX=true;
      if(/auto|scroll/.test(s.overflowY)&&a.scrollHeight>a.clientHeight+2)scrollY=true;
      if(!scrollX&&/hidden|clip/.test(s.overflowX)&&(r.left<b.left-2||r.right>b.right+2))return a.className;
      if(!scrollY&&/hidden|clip/.test(s.overflowY)&&(r.top<b.top-2||r.bottom>b.bottom+2))return a.className;
      if(a.classList.contains('ws-root'))break; // 공작소 장면은 화면 전체를 덮어 바깥 칸(.activity-host)에 잘리지 않는다(12-24)
    }
    return '';
  };
  if(document.documentElement.scrollWidth>innerWidth+2)add('horizontal-page-overflow',scope);
  for(const el of scope.querySelectorAll('.activity-host,.lab-panel,.mission-rail,.stage-intro,.finale-layout')){
    if(shown(el)&&el.scrollWidth>el.clientWidth+3)add('horizontal-panel-overflow',el,`${el.scrollWidth-el.clientWidth}px`);
    if(scope.classList.contains('activity-screen')&&shown(el)&&el.scrollHeight>el.clientHeight+3)add('activity-needs-scroll',el,`${el.scrollHeight-el.clientHeight}px`);
  }
  for(const el of document.querySelectorAll('button,input,[role="slider"],[role="button"],summary')){
    if(!shown(el)||el.disabled)continue;
    const r=el.getBoundingClientRect();
    const clipping=permanentlyClipped(el,r);if(clipping)add('clipped-control',el,String(clipping));
    if(r.width<43||r.height<43)add('small-touch-target',el,`${Math.round(r.width)}×${Math.round(r.height)}`);
    if(el.matches('.pipe-cell,[data-action="add"],[data-action="remove"],.condition-slider,.ws-spot,.gas-card,.scale-jar,[role="slider"]')&&(r.width<48||r.height<48))add('small-repeated-touch-target',el,`${Math.round(r.width)}×${Math.round(r.height)}`);
    if(!inView(r)){
      let reachable=false;
      for(let a=el.parentElement;a;a=a.parentElement){const s=getComputedStyle(a);if(/auto|scroll/.test(s.overflowY)&&a.scrollHeight>a.clientHeight+2)reachable=true;}
      if(!reachable)add('unreachable-control',el);
      continue;
    }
    const x=r.x+r.width/2,y=r.y+r.height/2;
    if(x<0||x>innerWidth||y<0||y>innerHeight||clipped(el,{left:x,right:x,top:y,bottom:y}))continue;
    const top=document.elementFromPoint(x,y);
    if(top&&!el.contains(top))add('covered-control',el,top.className?.baseVal??top.className);
  }
  const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const node=walker.currentNode,el=node.parentElement;
    if(!node.textContent.trim()||!shown(el)||el.closest('svg,.sr-only,script,style'))continue;
    const range=document.createRange();range.selectNodeContents(node);
    const parent=el.getBoundingClientRect();
    for(const r of range.getClientRects()){
      if(r.width<1||r.height<1)continue;
      if(r.left<parent.left-2||r.right>parent.right+2)add('text-outside-label',el,node.textContent.trim().slice(0,45));
      const clipping=permanentlyClipped(el,r);if(clipping)add('clipped-text',el,String(clipping));
      const button=el.closest('button');
      if(button&&!el.matches('.weigh-readout'))for(const art of button.querySelectorAll('.icon,.radio-dot,.prop')){ // 저울 숫자는 저울 그림의 표시창 위에 얹는다
        const a=art.getBoundingClientRect();
        if(Math.min(r.right,a.right)-Math.max(r.left,a.left)>2&&Math.min(r.bottom,a.bottom)-Math.max(r.top,a.top)>2)add('icon-text-overlap',button,art.className?.baseVal??art.className);
      }
      if(!inView(r)||clipped(el,r))continue;
      const size=parseFloat(getComputedStyle(el).fontSize),min=innerWidth>=1600?18:14;
      if(size<min)add('small-text',el,`${size}px`);
      // 손가락이 지나가게 둔 글(pointer-events:none)은 잠깐 눌리게 해 놓고 맨 위에 그려졌는지 본다. 공작소의 만지는 자리(.ws-spot)는 투명하다(12-24).
      const pass=getComputedStyle(el).pointerEvents==='none';if(pass)el.style.pointerEvents='auto';
      const x=r.x+r.width/2,y=r.y+r.height/2,top=document.elementFromPoint(x,y);if(pass)el.style.pointerEvents='';
      if(top&&!el.contains(top)&&!top.contains(el)&&!top.matches('.ws-spot'))add('covered-text',el,top.className?.baseVal??top.className);
      // Pointer-transparent save notices are still visually opaque.
      const status=document.querySelector('.save-status');
      if(status){const a=status.getBoundingClientRect();if(Math.min(r.right,a.right)-Math.max(r.left,a.left)>2&&Math.min(r.bottom,a.bottom)-Math.max(r.top,a.top)>2)add('covered-text',el,'save-status');}
    }
  }
  // 아직 받는 중인 그림(검사 타이밍)과 받았는데 못 그린 그림(실제 문제)을 나눠 적는다.
  for(const img of scope.querySelectorAll('img'))if(shown(img)){if(!img.complete)add('image-still-loading',img,img.getAttribute('src'));else if(!img.naturalWidth)add('broken-image',img,img.getAttribute('src'));}
  return issues;
}

try{
for(const [width,height] of viewports){
  const context=await browser.newContext({viewport:{width,height},storageState:{cookies:[],origins:[]},reducedMotion:'reduce'});await classicDash(context);
  // Seed before any app module loads, so the normal persistence guard is intact.
  const save={version:1,introSeen:true,evidence:Object.fromEntries(STAGES.map(s=>[s.id,s.tasks.map(t=>({taskId:t.id,summary:'격리된 반응형 검증',details:{}}))])),drafts:{},settings:{music:false,sfx:false,musicVolume:0,adminUnlockAll:false}};
  await context.addInitScript(value=>{if(!localStorage.getItem('gas-city-adventure-v1'))localStorage.setItem('gas-city-adventure-v1',JSON.stringify(value));},save);
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push({width,height,message:e.message}));
  page.on('response',r=>{if(r.status()>=400)resources.push({url:r.url(),status:r.status()});});
  // 응답 없이 끊긴 요청도 남긴다(화면을 바꾸며 취소한 요청은 빼고).
  page.on('requestfailed',r=>{const reason=r.failure()?.errorText||'';if(!reason.includes('ERR_ABORTED'))resources.push({url:r.url(),status:reason});});
  async function check(route,state='initial',shot=false){
    // 주소만 바뀌는 이동이라 화면 껍데기(.activity-screen)가 실험 칸보다 먼저 생긴다. 이전 화면 내용에 표시를 해 두고,
    // 새 화면 내용이 실제로 붙은 뒤에 그림을 기다린다(껍데기만 보고 기다리면 늦게 붙는 그림을 아직 받는 중으로 잡는다).
    const content=':is(.activity-screen .activity-host>*,.stage-screen .stage-intro,.finale-screen .finale-layout)';
    if(route){
      await page.evaluate(sel=>document.querySelectorAll(sel).forEach(el=>el.dataset.qaOld='1'),content);
      await page.goto(`${base}/#${route}`);
      await page.locator(`${content}:not([data-qa-old])`).first().waitFor();
    }
    await page.locator('.activity-screen,.stage-screen,.finale-screen').waitFor();
    if(await page.locator('.ws-root').count())await page.locator('.ws-root.is-ready').waitFor(); // 공기 공작소는 첫 장면을 그린 뒤에 자리가 잡힌다(12-24)
    // 활동 화면은 모듈을 늦게 불러와 그림이 뒤늦게 붙는다. 그림이 다 올 때까지 기다린 뒤 검사한다.
    await page.waitForFunction(()=>[...document.images].every(img=>img.complete),null,{timeout:20000}).catch(()=>{});
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(x=>x.decode().catch(()=>{})));});
    const issues=await page.evaluate(audit);
    const label=route||new URL(page.url()).hash.slice(1);
    report.push({width,height,route:label,state,issues});
    if(shot||issues.length)await page.screenshot({path:path.join(output,`${width}x${height}-${label.replaceAll('/','-')}-${state}.png`),animations:'disabled'});
  }
  if(process.env.QA_MODE!=='teacher'){
  for(const stage of STAGES){
    await check(`stage/${stage.id}`,'initial',width===1280||width===390);
    for(let i=0;i<stage.tasks.length;i++){
      await check(`stage/${stage.id}/${i}`,'initial',i===0);
      if(stage.id==='weight'){
        for(const action of ['level','zero','place']){const button=page.locator(`[data-action=${action}]`);if(await button.isVisible()&&await button.isEnabled())await button.click();}
        await check(null,'prepared',i===0);
        if(process.env.QA_HISTORY==='1'){
          await page.locator('.record-button').click();
          const opposite=stage.tasks[i].direction>0?'remove':'add';
          for(let n=0;n<2;n++){await page.locator(`[data-action=${opposite}]`).click();await page.locator('.record-button').click();}
          await check(null,'history',true);
        }
      }
      if(stage.id==='climate'){
        if(stage.tasks[i].runStage)await classicScreen(page);
        if(stage.tasks[i].runStage){await pick(page,'더 부풀어요');await page.locator('.mountain-stations [data-station="summit"]').click();await page.locator('.mountain-record').click();}
        else{await predictFirst(page,stage.id,stage.tasks[i]);await page.locator('.condition-slider').fill(String(stage.tasks[i].target));await page.locator('.condition-slider').dispatchEvent('change');}
        await check(null,'comparison',i===0);
      }
      if(stage.id==='delivery'){
        await check(null,'gas-selection',true);
        await sendGas(page,stage.tasks[i]);await check(null,'reason-question',true);
        await page.locator('.reason-slot .choice').filter({hasNotText:stage.tasks[i].reason}).first().click();
        await check(null,'reason-retry',true);
      }
      if(process.env.QA_COMPLETE==='1'){
        const task=stage.tasks[i];
        if(task.leak){await plugLeak(page);
        }else if(stage.id==='flow'){
          const cells=createPipePuzzle(task.pattern),solution=PIPE_PATTERNS[task.pattern].solved;
          // 바람은 처음부터 흐르고, 길이 이어지면 바로 완료된다(2026-11-16).
          if(task.predict)await page.locator('.pipe-cell').first().click();
          for(let j=0;j<9;j++)for(let k=0;k<(solution[j]-cells[j].rotation+4)%4;k++){const cell=page.locator('.pipe-cell').nth(j);if(await cell.isDisabled())break;await cell.click();}
          // 팬이 돈 뒤 본 것(1번), 생활 속 예(4번)를 골라야 끝난다. 2·3번은 물음 없이 끝난다(12-22 2차).
          if(task.seen||task.transfer){await page.locator('.evidence-slot .choice-group').waitFor();await check(null,task.seen?'seen-question':'transfer-question',true);await pick(page,task.seen?task.seen.answer:task.answer);}
        }else if(stage.id==='weight'){
          for(const action of ['level','zero']){const b=page.locator(`[data-action=${action}]`);if(await b.isEnabled())await b.click();}
          // 용기를 올리면 처음 무게가 자동으로 기록된다(2026-11-16).
          const place=page.locator('[data-action=place]');if(await place.isVisible())await place.click();
          if(await page.locator('.scale-jar.off-scale').count()){const a=await page.locator('.scale-jar').boundingBox(),z=await page.locator('.scale-scene').boundingBox();await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(z.x+z.width/2,z.y+z.height/2,{steps:12});await page.mouse.up();await page.waitForTimeout(80);}
          await predictFirst(page,stage.id,task);for(let n=0;n<task.minDelta;n++)await page.locator(`[data-action=${task.direction>0?'add':'remove'}]`).click();
          await page.locator('.record-button').click();
          // 2026-12-12: 다시 잰 뒤 저울에서 본 것을 고르고, 4번은 이어서 생활 속 예를 고른다.
          await page.locator('.weigh-compare').waitFor();await check(null,'seen-question',true);await pick(page,seenAnswer(stage.id,task));
          if(task.transfer){await check(null,'transfer-question',true);await pick(page,task.answer);}
          if(task.askBasis){await check(null,'basis-question',true);await pick(page,WEIGHT_BASIS.answer);} // 12-12 오후 근거
        }else if(stage.id==='climate'){
          await pick(page,seenAnswer(stage.id,task));await check(null,'transfer-question',true);
          await pick(page,task.answer);if(task.askBasis){await check(null,'basis-question',true);await pick(page,CLIMATE_BASIS.answer);}
        }else if(stage.id==='delivery'){
          await pick(page,task.reason);
        }else await playWorkshop(page,i,{onStep:name=>check(null,name,name==='question'||i===0)});
        await page.locator('.discovery-result').waitFor();
        await checkMissionFilm(page);
        await check(null,'complete',i===0);
        // Auto-scroll the actual next action to prove it can be reached, then
        // inspect the bottom of the result panel as well as its starting state.
        await page.locator('.completed-actions .primary').scrollIntoViewIfNeeded();
        await check(null,'complete-actions');
      }
    }
  }
  await check('finale');
  }else{
    await page.goto(`${base}/#map`);
    await page.locator('.map-screen').waitFor();
  }
  // Include the real teacher toolbar, without giving the student evidence.
  await page.evaluate(async()=>{const {setTeacherPreview}=await import('/src/state.js');setTeacherPreview(true);});
  for(const s of STAGES){
    await check(`stage/${s.id}`,'teacher');
    await check(`stage/${s.id}/0`,'teacher',true);
  }
  await check('finale','teacher');
  await context.close();
  await fs.writeFile(path.join(output,'report.json'),JSON.stringify({viewports,report,errors,resources},null,2));
  console.log(`Checked ${width}×${height}`);
}
}finally{
  await fs.writeFile(path.join(output,'report.json'),JSON.stringify({viewports,report,errors,resources},null,2));
  await browser.close();
}
const failures=report.filter(x=>x.issues.length);
console.log(JSON.stringify({screens:report.length,errors,resources,failures},null,2));
assert.equal(errors.length,0,'No JavaScript errors');
assert.equal(resources.length,0,'No missing resources');
assert.equal(failures.length,0,'No text overlaps, clipping, unreachable controls or horizontal overflow');
