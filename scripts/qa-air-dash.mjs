// 공기 대시(12-22 2차)를 실제 브라우저에서 키보드로 끝까지 달린다. qa-student-review와 단독 점검이 같이 쓴다.
import {groundAt} from '../src/run-stage/mountain-rules.js';
import {weightCourse,windCourse,createDash,plateAt,syncCourse} from '../src/run-stage/air-dash-rules.js';
/** early면 끝에 닿자마자 「보기로 답하기」를 누른다. */
export async function playDash(page,{timeout=90000,shot=process.env.QA_OUT,watch=()=>{},early=false}={}){
 const root=page.locator('.air-dash');await root.waitFor();
 const kind=await root.getAttribute('data-kind'),course=kind==='weight'?weightCourse():windCourse(),dash=createDash(course);
 await page.locator('.air-dash canvas').focus();
 const end=Date.now()+timeout;let holding=false,shotTaken=!shot;
 const hold=async on=>{if(on===holding)return;holding=on;await (on?page.keyboard.down('ArrowRight'):page.keyboard.up('ArrowRight'));};
 while(Date.now()<end){
  const s=await root.evaluate(el=>el.isConnected?{...el.dataset}:null).catch(()=>null);if(!s)break;
  const f=+s.f,y=+s.y,ground=s.ground==='true';
  if(early&&ground&&f>=course.goal){await hold(false);await page.locator('.air-dash .run-classic').click();break;}
  if(!shotTaken&&f>course.goal*.55){shotTaken=true;await page.screenshot({path:`${shot}/dash-${kind}-${page.viewportSize().width}.png`});}
  dash.air=+s.air;dash.on=s.plate===''?null:+s.plate;dash.open=Array.from({length:+s.open},()=>true);dash.spun=Array.from({length:+s.spun},(_,i)=>i);syncCourse(course,dash);await watch(s);
  // 저울 발판에 서면 공을 올리고, 문이 덜 열렸으면 같은 버튼으로 공기를 넣는다.
  if(kind==='weight'){const i=plateAt(course,{f,ground});if(i>=0&&!dash.open[i]&&f>=course.gates[i].f0+.4){await hold(false);await page.waitForTimeout(150);await page.keyboard.press('KeyE');await page.waitForTimeout(350);continue;}}
  if(kind==='wind'){const p=course.pinwheels.find((p,i)=>i>=dash.spun.length&&p.f-f>0&&p.f-f<2.4);if(p&&ground){await hold(false);await page.waitForTimeout(120);await page.keyboard.press('KeyE');await page.waitForTimeout(300);continue;}}
  const ahead=groundAt(0,f+1.1,course);
  await hold(true);
  if(ground&&(ahead===-Infinity||ahead-y>course.stepUp))await page.keyboard.press('Space');
  if(await page.locator('.air-dash').count()===0)break;
  await page.waitForTimeout(25);
 }
 await hold(false);
 await page.locator('.air-dash').waitFor({state:'detached',timeout:15000});
 return kind;
}
