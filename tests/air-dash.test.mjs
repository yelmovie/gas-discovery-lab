// 공기 대시 코스가 실제로 끝까지 갈 수 있고, 개념 규칙 없이 지나갈 수 없는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRunner,advanceRunner,groundAt} from '../src/run-stage/mountain-rules.js';
import {weightCourse,windCourse,createDash,touchPumps,onPlate,fanGust,syncCourse,reachedGoal,gateTop,ballGrams} from '../src/run-stage/air-dash-rules.js';

// 오른쪽으로 걷다가 앞이 높거나 비면 뛴다. act(runner)는 매 프레임 개념 행동(공 올리기·부채질)을 한다.
function play(course,dash,act,seconds=40){
 const runner=createRunner(course,0);
 for(let t=0;t<seconds*60;t++){
  const ahead=groundAt(0,runner.f+.9,course),here=groundAt(0,runner.f,course);
  const jump=runner.ground&&(ahead===-Infinity||ahead-here>course.stepUp||course.pumps?.some((p,i)=>!dash.taken.includes(i)&&Math.abs(p.f-runner.f)<.4&&p.y>runner.y+1.2));
  const stop=act(runner);
  advanceRunner(runner,{x:0,f:stop?0:1,jump},1/60,course);
  touchPumps(course,dash,runner);syncCourse(course,dash);
  if(reachedGoal(course,runner))return runner;
 }
 return null;
}
test('무게 코스: 펌프를 다 모아 공을 발판에 올려야 문이 열린다',()=>{
 const course=weightCourse(),dash=createDash(course);
 assert.equal(gateTop(course,dash),5);
 const runner=play(course,dash,r=>{if(onPlate(course,r)&&!dash.ballOnPlate){dash.ballOnPlate=true;syncCourse(course,dash);}return false;});
 assert.ok(runner,'끝까지 간다');assert.equal(dash.air,4);assert.ok(ballGrams(dash)>ballGrams({air:1}));
 const light=weightCourse(),less={...createDash(light),air:3,ballOnPlate:true};assert.ok(gateTop(light,less)-1.2>light.stepUp+light.jump**2/(2*light.gravity),'공기가 모자라면 문을 뛰어넘을 수 없다');
});
test('무게 코스: 공을 올리지 않으면 막힌다',()=>{
 const course=weightCourse(),dash=createDash(course);
 assert.equal(play(course,dash,()=>false,20),null);
});
test('바람 코스: 바람개비 쪽으로 부채질해야 다리가 놓인다',()=>{
 const course=windCourse(),dash=createDash(course);
 assert.equal(play(course,dash,()=>false,15),null,'부채질 없이는 못 건넌다');
 const c2=windCourse(),d2=createDash(c2);
 const runner=play(c2,d2,r=>{const near=c2.pinwheels.findIndex((p,i)=>!d2.spun.includes(i)&&p.f-r.f>0&&p.f-r.f<2.6);if(near>=0&&r.ground){fanGust(c2,d2,r,1);syncCourse(c2,d2);}return false;});
 assert.ok(runner);assert.equal(d2.spun.length,3);
 const c3=windCourse(),d3=createDash(c3),r3=createRunner(c3,0);r3.f=5;
 assert.deepEqual(fanGust(c3,d3,r3,-1),[],'등 뒤 바람개비는 돌지 않는다');
});
