// QA 공통(2026-12-24). 공기 공작소 의뢰 4개를 끌지 않고(누르기·키보드) 끝까지 한다. 끌기로 하는 점검은 따로 둔다.
// 알맞은 설계를 적어 두지 않고 놀이와 같은 계산(src/workshop/rules.js)으로 찾는다. 규칙이 바뀌면 점검도 따라 바뀐다.
import assert from 'node:assert/strict';
import {ROCKET,AIM,STEP,fly,CAR,driveCar,parkedAt,CHAIN,PROPERTY,runChain} from '../src/workshop/rules.js';
import {calm} from './qa-pace.mjs';
export const WORKSHOP_ANSWERS=['눌렸다가 다시 커진 공기','따뜻해져 병 속 공기의 부피가 커졌어요','공기가 나가는 쪽의 반대쪽'];
const rocketPlan=(geo,id)=>{for(let lean=0;lean<30;lean++)for(const angle of [geo.hint-lean,geo.hint+lean])if(angle>=AIM[0]&&angle<=AIM[1])for(let n=4;n<35;n++)if([-1,0,1].every(d=>fly(geo,{angle,press:(n+d)*STEP,cap:true,nose:true}).hit===id))return{angle,n};throw Error('로켓이 닿는 설계가 없다: '+id);};
const carPlan=(x,goal)=>[1,2,3,4,5].flatMap(n=>[-90,90].map(turn=>{const to=driveCar(x,n/5,90-turn);return{n,turn,far:parkedAt(to)===goal?-1:Math.abs(to-CAR[goal].x)};})).sort((a,b)=>a.far-b.far)[0];
const chainPlan=geo=>{for(const sites of [['lift','cart','cannon'],['cannon','cart','lift']])for(const bottle of ['S','L'])for(let n=0;n<8;n++)if([-.02,0,.02].every(d=>runChain(geo,{sites,bottle,press:.3+n*.1+d,aim:180}).ok))return{sites,bottle,n};throw Error('구슬이 코어에 닿는 설계가 없다');};

/** how: 'click'(마우스) · 'tap'(터치) · 'keys'(키보드). detour: 먼저 안 되는 설계로 한 번 시험한다. miss: 물음에 두 번 틀려, 그때마다 장치를 다시 움직여야 열리는지 본다. onStep(이름): ready·failed·question에서 부른다. */
export async function playWorkshop(page,index,{how='click',detour=false,miss=false,onStep=async()=>{}}={}){
 const root=page.locator('.ws-root'),spot=id=>page.locator(`[data-spot="${id}"]`),data=()=>root.evaluate(el=>({...el.dataset})),until=(test,arg,timeout=20000)=>page.waitForFunction(test,arg,{timeout});
 const hit=async target=>{if(how==='keys'){await target.click({trial:true});await target.focus();await page.keyboard.press('Enter');}else await target[how]();};
 const press=id=>hit(spot(id)),open=()=>page.locator('.discovery-result').count();
 const fit=async(id,to)=>{await press(id);await press(`target:${to}`);await spot(`target:${to}`).waitFor({state:'detached'});await page.waitForTimeout(350);};
 /** 조절기: 누르기는 두 단추로, 키보드는 방향키로. back이면 아래쪽 키가 큰 쪽이다. */
 const slide=async(id,n,back=false)=>{if(!n)return;if(how==='keys'){await spot(id).click({trial:true});await spot(id).focus();for(let i=0;i<Math.abs(n);i++)await page.keyboard.press((n>0)===back?'ArrowDown':'ArrowUp');return;}await press(id);const step=page.locator(`.ws-steps:not([hidden]) [data-step="${Math.sign(n)}"]`);for(let i=0;i<Math.abs(n);i++)await step[how]();await press(id);};
 /** 시험을 시작하는 누름. 장치가 정말 움직였다가 멈출 때까지 기다린다(화면 표시는 한 장면 뒤에 바뀐다). */
 const trial=async id=>{const was=Number((await data()).trials);if(id==='fire')await page.locator('.ws-fire')[how]();else await press(id);await until(n=>{const d=document.querySelector('.ws-root').dataset;return Number(d.trials)>n&&!['blow','fly','land','run'].includes(d.phase);},was);};
 const answer=async text=>{const choice=page.locator('.ws-ask .choice');await choice.first().waitFor({timeout:25000});assert.equal(await choice.locator('mark').count(),0,'보기 글에 낱말 강조가 있다');assert.equal(await open(),0,'물음에 답하기 전에는 끝나지 않는다');await calm(page);await hit(text?choice.filter({hasText:text}):choice.filter({hasNotText:WORKSHOP_ANSWERS[index]}).first());};
 /** 12-26: 틀린 뒤 지도로 나갔다 와도 물음은 닫혀 있고, 같은 안내가 나온다. */
 const leave=async()=>{const here=page.url(),say=()=>page.locator('.mission-direction').textContent(),hint=await say();await page.goto(here.replace(/#.*/,'#map'));await page.waitForTimeout(400);await page.goto(here);await page.locator('.ws-root.is-ready').waitFor();await page.waitForTimeout(1600);assert.equal(await page.locator('.ws-ask .choice').count(),0,'나갔다 와도 장치를 다시 움직일 때까지 물음이 닫혀 있다');assert.equal(await say(),hint,'나갔다 와도 다시 볼 곳을 말한다');};
 /** 물음 → (틀리면 장치를 다시 움직여야 물음이 열린다) → 맞는 답 */
 /* 12-26: 물음이 열리면 장면이 작아지는데 이름표 글자는 그대로다. 서로 겹치면 근거를 못 본다 */
 const apart=async()=>{await page.waitForTimeout(1200);assert.deepEqual(await page.locator('.ws-chip:visible').evaluateAll(list=>{const all=list.map(el=>[el.textContent,el.getBoundingClientRect()]);
  return all.flatMap(([a,p],i)=>all.slice(i+1).filter(([,q])=>p.left<q.right&&q.left<p.right&&p.top<q.bottom&&q.top<p.bottom).map(([b])=>`${a} / ${b}`));}),[],'물음이 열렸을 때 이름표가 서로 겹친다');};
 const ask=async again=>{await page.locator('.ws-ask .choice').first().waitFor({timeout:25000});await onStep('question');for(let i=0;miss&&i<2;i++){await answer();await page.waitForTimeout(1600);assert.equal(await page.locator('.ws-ask .choice').count(),0,'틀리면 장치를 다시 움직일 때까지 물음이 닫혀 있다');assert.equal(await open(),0);if(i)await leave();await again(i);await page.locator('.ws-ask .choice').first().waitFor({timeout:25000});await apart();}await answer(WORKSHOP_ANSWERS[index]);};
 await root.waitFor();await page.locator('.ws-root.is-ready').waitFor();const tall=(await data()).layout;

 if(index===0){
  const geo=ROCKET[tall],idle=()=>until(()=>document.querySelector('.ws-root').dataset.phase==='ready');
  /* 로켓을 눌러 걸어 두고, 맞춤 단추(키보드는 방향키)로 기울기와 당기는 길이를 맞춘 뒤 쏜다 */
  const tune=async(kind,by)=>{for(let i=0;i<Math.abs(by);i++)if(how==='keys')await page.keyboard.press(kind==='aim'?(by>0?'ArrowUp':'ArrowDown'):(by>0?'ArrowLeft':'ArrowRight'));else await page.locator(`.ws-aim [data-kind=${kind}][data-step="${Math.sign(by)}"]`)[how]();};
  const shoot=async({angle,n})=>{await idle();await press('rocket');await page.locator('.ws-aim:not([hidden])').waitFor();const now=await data();await tune('aim',angle-Number(now.angle));await tune('pull',n-Math.round(Number(now.pull)));
   await until(([a,n])=>{const d=document.querySelector('.ws-root').dataset;return Number(d.angle)===a&&Math.abs(Number(d.pull)-n)<1;},[angle,n]);await trial(how==='keys'?'rocket':'fire');};
  for(const [part,to] of [['cap','end'],['nose','tip']])if((await data())[part]==='false')await fit(part,to);/* 자동재생이 이미 끼웠으면 그대로 쓴다 */await onStep('ready');
  if(detour){await shoot({angle:geo.hint,n:3});assert.equal((await data()).done,'0');assert.equal(await open(),0);await onStep('failed');}
  const order=how==='tap'?['far','near']:['near','far'];
  for(const [i,id] of order.entries()){
   if(how==='keys')await shoot(rocketPlan(geo,id));
   else{
    await idle();const was=(await data()).trials;
    await press('aim-'+id);
    await until(goal=>document.querySelector('.ws-root').dataset.destination===goal,id);
    assert.equal((await data()).trials,was,'섬을 누르면 조준만 한다');
    await trial('fire');
    assert.equal((await data()).last,id,'점선이 가리킨 섬에 도착한다');
   }
   await until(n=>Number(document.querySelector('.ws-root').dataset.done)>n,i);
  }
  await ask(()=>shoot({angle:geo.hint,n:5}));
 }
 if(index===1){
  const [first,second]=how==='tap'?['cold','warm']:['warm','cold'];
  const observe=async id=>{
   await press(id);
   await until(id=>{const d=document.querySelector('.ws-root').dataset;return d.bath===id&&d.phase!=='observing';},id);
   assert.equal((await data()).shape,id==='warm'?'out':'in');
  };
  if((await data()).sealed!=='true')await press('soap');
  await until(()=>document.querySelector('.ws-root').dataset.shape==='flat');await onStep('ready');
  await observe(first);
  assert.equal((await data()).done,'1');assert.equal(await open(),0);assert.equal(await page.locator('.ws-ask .choice').count(),0);
  if(detour){assert.equal(await spot(first).isVisible(),false,'같은 수조로 양쪽 관찰을 채울 수 없다');await onStep('failed');}
  await observe(second);
  await ask(async()=>observe((await data()).bath==='warm'?'cold':'warm'));
  await page.locator('.discovery-result').waitFor();
  const record=await page.evaluate(async()=> (await import('/src/state.js')).store.save.evidence.engineering.find(e=>e.taskId==='engineering-2'));
  assert.equal(record.details.attempts,miss?3:1);
  assert.deepEqual(record.details.observations.map(o=>o.bath),[first,second]);
  if(!miss)assert.equal(record.details.firstTry,true);
 }
 if(index===2){
  const run=async({n,turn})=>{for(let i=Number((await data()).air);i<n;i++){await press('balloon');await until(n=>Number(document.querySelector('.ws-root').dataset.air)>n,i);}await slide('nozzle',(turn-Number((await data()).turn))/45);await trial('cork');};
  const reach=async(goal,done)=>{for(let i=0;i<8&&(await data())[done]==='false';i++)await run(carPlan(Number((await data()).x),goal));assert.equal((await data())[done],'true',goal+'에 닿는다');};
  if(detour){const from=(await data()).x;await run({n:2,turn:0});assert.equal((await data()).x,from,'우리 쪽으로 나온 공기는 차를 못 민다');await onStep('failed');}else await onStep('ready');
  await reach('depot','loaded');await until(()=>document.querySelector('.ws-root').dataset.phase==='ready');await reach('station','home');
  /* 12-26: 먼저 도로 왼쪽 끝까지 민다. 거기서 또 틀리면 같은 쪽으로는 한 칸도 못 가서 물음이 닫혀 있고, 풍선을 불면 관을 돌리라고 한다(관이 갈 수 있는 쪽을 향할 때까지) */
  const says=async(want,why)=>assert.match(await page.locator('.mission-direction').textContent(),want,why);
  await ask(async i=>{if(!i)return run({n:5,turn:90});await run({n:1,turn:90});assert.equal(await page.locator('.ws-ask .choice').count(),0,'한 칸도 못 갔으면 물음은 닫혀 있다');await says(/도로 끝에 막혔어요/,'막힌 까닭을 말한다');
   await press('balloon');await until(()=>Number(document.querySelector('.ws-root').dataset.air)>0);await says(/관을 돌려/,'도로 끝에서는 관을 돌리라고 한다');await slide('nozzle',-1);await says(/관을 돌려/,'아직 막힌 쪽이면 계속 관을 돌리라고 한다');await run({n:1,turn:-90});});
 }
 if(index===3){
  const plan=chainPlan(CHAIN[tall]),roll=()=>trial('start');
  if(detour){for(const [i,id] of ['cart','lift','cannon'].entries())await fit(id,i);await onStep('ready');await roll();assert.equal((await data()).reason,'cart-wall');assert.equal(await open(),0);await onStep('failed');await until(()=>document.querySelector('.ws-root').dataset.phase==='ready');}
  for(const [i,id] of plan.sites.entries())if((await data()).order.split('>')[i]!==id)await fit(id,i);
  if(!detour)await onStep('ready');
  await slide('bottle',plan.bottle==='L'?1:0);await slide('press',plan.n,true);await slide('turn',-2);await roll();
  await until(()=>document.querySelector('.ws-root').dataset.phase==='card');await onStep('question');
  if(miss){await press('card-motion');await press(`target:${plan.sites.indexOf('lift')}`);await page.waitForTimeout(300);assert.equal((await data()).labels,'0','다른 성질은 붙지 않는다');assert.equal(await spot('card-motion').isDisabled(),true,'장치를 다시 보는 동안 이름표는 쉰다');}
  for(const [i,id] of plan.sites.entries()){assert.equal(await open(),0);await fit(`card-${PROPERTY[id]}`,i);}
 }
}
