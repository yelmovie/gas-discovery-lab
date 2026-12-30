// QA 공통(2026-12-12). 고르기·밸브 열기는 앞 누름에서 1.2초가 지나야 받는다(src/tap-pace.js). QA도 학생처럼 한 박자 쉬고 누른다.
import assert from 'node:assert/strict';
import {GAP} from '../src/tap-pace.js';
export const calm=page=>page.waitForTimeout(GAP+150);
/** 보일 때까지 기다리고, 한 박자 쉰 뒤 누른다. how: 'click'(마우스) 또는 'tap'(터치). */
export async function paced(page,locator,how='click'){await locator.waitFor();await calm(page);await locator[how]();}
/** 고르기 전에 보기 글에 낱말 강조가 없는지도 본다(12-26: 강조가 있거나 더 많은 보기가 답으로 읽히지 않게). */
export async function pick(page,name,how){const b=page.getByRole('button',{name,exact:true});await b.waitFor();assert.equal(await page.locator('.choice mark').count(),0,`보기 글에 낱말 강조가 있다: ${name}`);await paced(page,b,how);}
/** 실험 뒤 먼저 묻는 「본 것」의 정답 글. 없는 의뢰는 null. */
export function seenAnswer(stageId,task){
 if(stageId==='flow')return task.seen?.answer??null;
 if(stageId==='weight')return task.direction>0?'오른쪽 저울이 더 무거워요':'왼쪽 저울이 더 무거워요'; // 12-25: 저울 그림에서 짚는다
 if(stageId!=='climate')return null;
 if(task.runStage)return '더 부풀었어요';
 const more=task.target>(task.baseline??1);
 return task.mode==='temperature'?(more?'커졌어요':'작아졌어요'):(more?'좁아졌어요':'넓어졌어요');
}
/** 관측·무게의 「본 것」에서 늘 틀린 보기. */
export const SEEN_SAME='그대로였어요',SCALE_SAME='둘이 같아요';
/** 예상이 있는 의뢰인지는 자료에서 읽는다. 있으면 예상 칸이 뜰 때까지 기다렸다가 첫 보기를 고른다(시간 어림으로 건너뛰지 않는다). */
export const hasPrediction=(stageId,task)=>(stageId==='weight'&&task.predict===true)||(stageId==='climate'&&!task.runStage);
export async function predictFirst(page,stageId,task,how='click'){if(hasPrediction(stageId,task))await paced(page,page.locator('.weight-predict .choice, .climate-predict .choice').first(),how);}
/** 12-22 2차: 공기 대시(생활 속 예를 달려서 확인)는 qa-student-review가 직접 달린다. 다른 점검은 「보기로 답하기」로 예전 보기를 연다. */
export const classicDash=context=>context.addInitScript(()=>{new MutationObserver(()=>document.querySelector('.air-dash .run-classic')?.click()).observe(document,{childList:true,subtree:true});});
export async function sendGas(page,task,how='click'){
 const card=page.locator(`.gas-card[data-gas=${task.gas}]`);
 await card[how]();
 await page.locator('.reason-slot .choice').first().waitFor();
 assert.equal(await card.getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('.reason-slot .choice').count(),3);
}
/** 12-25: 바람 3번. 깃털을 이음매마다 대 보아 흔들리는 자리를 찾고, 마개를 끼운 뒤 펌프를 누른다. miss면 엉뚱한 자리에 먼저 끼워 본다.깃털이 아래 이음매를 가려도 그 자리를 그대로 누른다(force). */
export async function plugLeak(page,{how='click',miss=false}={}){
 const joints=page.locator('.leak-joint'),count=await joints.count();let found=-1;
 for(let i=0;i<count&&found<0;i++){await joints.nth(i)[how]({force:true});if(await page.locator('.leak-feather.is-shaking').count())found=i;}
 if(found<0)throw Error('깃털이 흔들리는 이음매를 찾지 못했다');
 for(const spot of miss?[(found+1)%count,found]:[found]){
  await page.locator('.leak-plug')[how]();
  const seen=await joints.evaluateAll(list=>({rings:[...document.querySelectorAll('.leak-ring')].filter(e=>e.offsetWidth).length,marks:list.flatMap((el,i)=>getComputedStyle(el).borderTopStyle==='dashed'||getComputedStyle(el,'::after').content!=='none'?[i]:[])}));
  if(seen.rings!==count+2||seen.marks.join()!==String(found))throw Error(`이음매는 모두 고리로 이어 보이고, 점선과 바람은 깃털이 흔들린 자리(${found}) 하나에만 있어야 한다: ${JSON.stringify(seen)}`);
  if(spot===found)await page.locator('.leak-feather')[how]({force:true}); // 흔들리는 깃털 한가운데를 눌러도 깃털 끝이 닿은 이음매에 끼워진다
  else await joints.nth(spot).dispatchEvent('click'); // 깃털이 이 이음매를 덮고 있으면 그냥 눌러서는 맞는 자리에 끼워진다
  await page.locator('.leak-pump')[how]();if(spot!==found)await page.locator('.fan-target.is-slow').waitFor();
 }
 return found;
}

// 처음으로 모든 의뢰를 해결한 경우만 시설별 대표 영상 한 편이 열린다.
const finalClip={flow:'flow',weight:'weight',climate:'pressure',delivery:'extinguisher',engineering:'engineering'};
export async function checkMissionFilm(page,{completedStage=null,waitForPlayback=true,finish=false}={}){
 const film=page.locator('dialog.mission-film[open]'),skip=film.getByRole('button',{name:'건너뛰기',exact:true});
 if(!completedStage){
  assert.equal(await film.count(),0,'중간 의뢰와 재도전에서는 자동 재생하지 않는다');
  assert.equal(await page.locator('.success-next').isEnabled(),true,'영상 대기 없이 다음 행동을 할 수 있다');
  if((await page.locator('.success-next').textContent()).includes('다음 의뢰')){
   assert.equal(await page.locator('.concept-replay').count(),0);
  }
  return;
 }
 await skip.waitFor();
 assert.equal(await film.locator('video').getAttribute('poster'),'/assets/concepts-v2/'+finalClip[completedStage]+'.webp');
 assert.equal(await film.count(),1);
 if(waitForPlayback){
  await page.waitForFunction(()=>{const video=document.querySelector('dialog.mission-film[open] video');return video&&!video.paused&&video.currentTime>0;},null,{timeout:12000});
  assert.equal(await skip.isVisible(),true);
 }
 const target=await skip.evaluate(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.right<=innerWidth&&r.top>=0&&r.bottom<innerHeight/3&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));});
 assert.ok(target,'건너뛰기 버튼이 다른 요소에 가려지지 않는다');
 if(!finish)await skip.click();
 await film.waitFor({state:'detached',timeout:35000});
 await page.locator('.success-next:enabled').waitFor();
 assert.equal(await film.count(),0,'같은 영상을 다시 열지 않는다');
 assert.equal(await page.locator('.discovery-result').isVisible(),true);
 assert.equal(await page.locator('.concept-replay').isEnabled(),true);
}
