// 공기 대시 코스가 실제로 끝까지 갈 수 있고, 개념 규칙 없이 지나갈 수 없는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRunner,advanceRunner,groundAt,obstacleAhead} from '../src/run-stage/mountain-rules.js';
import {weightCourse,windCourse,createDash,plateAt,weighBall,carryBall,pumpBall,leakAir,fanGust,syncCourse,reachedGoal,gateTop,DASH_TEXT,windStep,gustTarget,GUST_RANGE} from '../src/run-stage/air-dash-rules.js';
import {STAGES} from '../src/data.js';

// 오른쪽으로 걷다가 앞이 높거나 비면 뛴다. act(runner)는 매 프레임 개념 행동(공 올리기·공기 넣기·부채질)을 하고, true면 멈춰 선다.
function play(course,dash,act,{seconds=40,hop=false}={}){
 const runner=createRunner(course,0);
 for(let t=0;t<seconds*60;t++){
  const ahead=groundAt(0,runner.f+.9,course),here=groundAt(0,runner.f,course);
  const jump=runner.ground&&(ahead===-Infinity||ahead-here>course.stepUp||(hop&&plateAt(course,runner)<0));
  const stop=act(runner);
  advanceRunner(runner,{x:0,f:stop?0:1,jump},1/60,course);
  leakAir(course,dash,runner,1/60);carryBall(course,dash,runner);syncCourse(course,dash);
  if(reachedGoal(course,runner))return runner;
 }
 return null;
}
// 저울 발판에서 공을 올리고, 문이 덜 열리면 잠깐 본 뒤 공기를 넣는다.
const weigher=(course,dash,seen=[])=>{let wait=0;return r=>{const i=plateAt(course,r);if(i<0||dash.open[i])return false;if(dash.on===null){weighBall(course,dash,i);seen.push(dash.open[i]===true);}else if(++wait>20){wait=0;pumpBall(course,dash);}syncCourse(course,dash);return !dash.open[i];};};
test('무게 코스: 가득한 공은 첫 문을 열고, 공기가 샌 공은 둘째 문을 열지 못한다',()=>{
 const course=weightCourse(),dash=createDash(course),seen=[];
 assert.ok(play(course,dash,weigher(course,dash,seen)),'끝까지 간다');
 assert.deepEqual(seen,[true,false]);assert.ok(dash.weighed[1]<dash.weighed[0],'공기가 빠진 공이 더 가볍다');assert.equal(dash.open.filter(Boolean).length,2);assert.equal(dash.air,course.fullAir);
 // 내내 뛰어도 덤불을 건너뛸 수 없어, 누구나 공기가 빠진 공을 재어 보게 된다.
 const c2=weightCourse(),d2=createDash(c2),seen2=[];assert.ok(play(c2,d2,weigher(c2,d2,seen2),{hop:true}));assert.equal(seen2.at(-1),false);
 const jump=course.jump**2/(2*course.gravity)+course.stepUp;
 for(const air of [1,2,3])assert.ok(gateTop(course,{air,on:1,open:[true]},1)-course.gates[1].floor>jump,`공기 ${air}칸이면 문을 뛰어넘을 수 없다`);
});
test('무게 코스: 공을 올리지 않으면 막힌다',()=>{
 const course=weightCourse(),dash=createDash(course);
 assert.equal(play(course,dash,()=>false,{seconds:20}),null);
});
// 12-25: 달리기 자막은 일어난 일까지만 말한다. 결론은 학생이 처음 질문의 답으로 고른다.
test('공기 대시 자막은 질문의 답을 말하지 않고, 처음과 끝이 같은 질문을 가리킨다',()=>{
 for(const [kind,word] of [['weight',/무거워|가벼워|무게가 있/],['wind',/밀려|밀 수|돌아/]]){
  const task=STAGES.flatMap(s=>s.tasks).find(t=>t.arcade===kind),{place,intro,action,pump,...lines}=DASH_TEXT[kind];
  for(const line of Object.values(lines))assert.doesNotMatch(line,word,line);
  for(const line of [intro,...Object.values(lines)])assert.ok(line.length<=80,line);
  assert.match(lines.end,/처음 질문/);assert.ok(task.choices.includes(task.answer));
 }
 const weight=STAGES.find(s=>s.id==='weight').tasks.find(t=>t.arcade);assert.equal(weight.direction,-1);assert.match(weight.transfer,/빠지면/);assert.match(DASH_TEXT.weight.intro,/빠지면/);
});
test('바람 코스: 바람개비 쪽으로 부채질해야 다리가 놓인다',()=>{
 const course=windCourse(),dash=createDash(course);
 assert.equal(play(course,dash,()=>false,{seconds:15}),null,'부채질 없이는 못 건넌다');
 const c2=windCourse(),d2=createDash(c2);
 const runner=play(c2,d2,r=>{const near=c2.pinwheels.findIndex((p,i)=>!d2.spun.includes(i)&&p.f-r.f>0&&p.f-r.f<2.6);if(near>=0&&r.ground){fanGust(c2,d2,r,1);syncCourse(c2,d2);}return false;});
 assert.ok(runner);assert.equal(d2.spun.length,3);
 const c3=windCourse(),d3=createDash(c3),r3=createRunner(c3,0);r3.f=5;
 assert.deepEqual(fanGust(c3,d3,r3,-1),[],'등 뒤 바람개비는 돌지 않는다');
});

test('바람 다리 세 곳 모두 방향을 길게 눌러도 안전하게 멈추고 직접 부채질해야 열린다',()=>{
 for(const dt of [1/60,1/30,.05]){
  const c=windCourse(),d=createDash(c),r=createRunner(c);
  const move=(dir=1,jump=false)=>advanceRunner(r,{f:windStep(c,d,r,dir),jump},dt,c);
  for(const [i,p] of c.pinwheels.entries()){
   for(let n=0;n<5/dt;n++)move(1,obstacleAhead(r,c)==='jump');
   assert.equal(r.ground,true);assert.ok(r.f<p.bridge.f0&&r.f>p.bridge.f0-1);
   assert.equal(r.falls,0);assert.equal(d.spun.length,i);
   assert.equal(windStep(c,d,r,-1),-1,'뒤로 이동할 수 있다');
   assert.equal(gustTarget(c,d,r,-1),-1);assert.deepEqual(fanGust(c,d,r,-1),[]);
   for(let n=0;n<1/dt;n++)move(1,n===0);
   assert.equal(r.falls,0);assert.equal(r.ground,true);assert.ok(r.f<p.bridge.f0);
   assert.equal(gustTarget(c,d,r,1),i);assert.deepEqual(fanGust(c,d,r,1),[i]);syncCourse(c,d);
   assert.equal(gustTarget(c,d,r,1),-1);assert.deepEqual(fanGust(c,d,r,1),[]);
   assert.equal(windStep(c,d,r,1),1);
  }
  for(let n=0;n<3/dt;n++)move();
  assert.ok(reachedGoal(c,r));
 }
});

test('부채 표시와 실제 판정이 사거리 경계, 반대 방향, 이미 열린 다리에서 일치한다',()=>{
 const c=windCourse();
 for(const [i,p] of c.pinwheels.entries())for(const extra of [-.01,0,.01])for(const facing of [-1,1]){
  const d=createDash(c),r={f:p.f-GUST_RANGE-extra},expected=extra<=0&&facing===1?i:-1;
  assert.equal(gustTarget(c,d,r,facing),expected);
  assert.deepEqual(fanGust(c,d,r,facing),expected<0?[]:[i]);
  assert.equal(gustTarget(c,d,r,facing),-1);
 }
});
