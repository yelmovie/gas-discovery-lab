// 공기 대시(12-22 2차)를 실제 브라우저에서 키보드로 끝까지 달린다. qa-student-review와 단독 점검이 같이 쓴다.
import {groundAt} from '../src/run-stage/mountain-rules.js';
import {weightCourse,windCourse,createDash,syncCourse} from '../src/run-stage/air-dash-rules.js';
export async function playDash(page,{timeout=90000,shot=process.env.QA_OUT}={}){
 const root=page.locator('.air-dash');await root.waitFor();
 const kind=await root.getAttribute('data-kind'),course=kind==='weight'?weightCourse():windCourse(),dash=createDash(course);
 await page.locator('.air-dash canvas').focus();
 const end=Date.now()+timeout;let holding=false,shotTaken=!shot;
 const hold=async on=>{if(on===holding)return;holding=on;await (on?page.keyboard.down('ArrowRight'):page.keyboard.up('ArrowRight'));};
 while(Date.now()<end){
  const s=await root.evaluate(el=>el.isConnected?{...el.dataset}:null).catch(()=>null);if(!s)break;
  const f=+s.f,y=+s.y,ground=s.ground==='true';
  if(!shotTaken&&f>course.goal*.55){shotTaken=true;await page.screenshot({path:`${shot}/dash-${kind}-${page.viewportSize().width}.png`});}
  dash.air=+s.air;dash.ballOnPlate=s.plate==='true';dash.spun=Array.from({length:+s.spun},(_,i)=>i);syncCourse(course,dash);
  if(kind==='weight'&&ground&&!dash.ballOnPlate&&f>=course.plate.f0+.3&&f<=course.plate.f1-.3&&dash.air>=course.fullAir){await hold(false);await page.waitForTimeout(150);await page.keyboard.press('KeyE');await page.waitForTimeout(400);continue;}
  if(kind==='wind'){const p=course.pinwheels.find((p,i)=>i>=dash.spun.length&&p.f-f>0&&p.f-f<2.4);if(p&&ground){await hold(false);await page.waitForTimeout(120);await page.keyboard.press('KeyE');await page.waitForTimeout(300);continue;}}
  const ahead=groundAt(0,f+1.1,course),here=groundAt(0,f,course);
  const pump=course.pumps?.find((p,i)=>!(dash.air-course.startAir>i)&&p.f-f<.7&&p.f-f>-.2&&p.y>y+1.2);
  await hold(true);
  if(ground&&(ahead===-Infinity||ahead-here>course.stepUp||pump))await page.keyboard.press('Space');
  if(await page.locator('.air-dash').count()===0)break;
  await page.waitForTimeout(25);
 }
 await hold(false);
 await page.locator('.air-dash').waitFor({state:'detached',timeout:15000});
 return kind;
}
