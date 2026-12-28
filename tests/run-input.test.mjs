import test from 'node:test';
import assert from 'node:assert/strict';
import {bindRunInput,bindRunAction} from '../src/run-stage/run-input.js';
import {createRunner,advanceRunner,stationAt,obstacleAhead} from '../src/run-stage/mountain-rules.js';
import {weightCourse,windCourse,createDash,dashStep,jumpCue,plateAt,weighBall,pumpBall,carryBall,leakAir,fanGust,syncCourse,reachedGoal} from '../src/run-stage/air-dash-rules.js';

class Control extends EventTarget{
 classList={add(){},remove(){}};
 closest(s){return s==='[data-run-dir]'&&this.dataset?this:null;}
 contains(){return true;}
}
function inputFixture(t,sideView=true){
 const win=globalThis.window=new Control(),doc=globalThis.document=new Control();
 const root=new Control(),right=new Control(),jump=new Control(),abort=new AbortController();
 right.dataset={runDir:'right'};
 root.querySelector=()=>jump;root.querySelectorAll=()=>[right];
 t.after(()=>{abort.abort();delete globalThis.window;delete globalThis.document;});
 const options={signal:abort.signal,sideView,blocked:()=>false,action:()=>{}};
 const controls=bindRunInput(root,options);
 const send=(el,type,props={})=>el.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),props));
 const direction=()=>{const e=Object.assign(new Event('pointerdown'),{pointerId:1,button:0});Object.defineProperty(e,'target',{value:right});root.dispatchEvent(e);};
 const key=(code,repeat=false)=>send(doc,'keydown',{key:code,code,repeat});
 const read=(ground=true)=>controls.read({ground,stun:0},.04);
 return {send,doc,win,jump,direction,key,read,options,abort};
}
test('→를 누른 채 두 번째 손가락으로 ↑를 누르고 떼도 계속 움직이고, 취소 시 멈춘다',t=>{
 const {direction,send,doc,jump,read}=inputFixture(t);
 direction();send(jump,'pointerdown',{pointerId:2,button:0});send(doc,'pointerup',{pointerId:2});
 assert.deepEqual(read(),{x:0,f:1,jump:true});assert.equal(read().f,1);
 send(doc,'pointercancel',{pointerId:1});assert.equal(read().f,0);
});
test('옆 달리기의 ↑는 점프 한 번, 착지 직전 입력은 보존하고 창을 떠나면 지운다',t=>{
 const {key,read,send,win}=inputFixture(t);
 key('ArrowRight');key('ArrowUp');assert.equal(read(false).jump,false);assert.deepEqual(read(),{x:0,f:1,jump:true});
 key('ArrowUp',true);assert.equal(read().jump,false);
 key('KeyW');for(let i=0;i<6;i++)read(false);assert.equal(read().jump,false);
 key('Space');send(win,'blur');assert.deepEqual(read(),{x:0,f:0,jump:false});
});
test('산길은 ↑ 전진과 점프를 따로 받는다',t=>{
 const {key,read}=inputFixture(t,false);
 key('ArrowUp');assert.deepEqual(read(),{x:0,f:1,jump:false});
 key('Space');assert.deepEqual(read(),{x:0,f:1,jump:true});
});
test('공 올리기를 길게 눌러도 자동 주입하지 않고, 펌프 누르기는 손을 떼면 멈춘다',t=>{
 t.mock.timers.enable({apis:['setInterval']});
 const {send,doc,options,abort}=inputFixture(t),b=new Control();
 let calls=0;
 bindRunAction(b,{...options,action:()=>calls++,canRepeat:()=>calls>0});
 const down=()=>send(b,'pointerdown',{button:0,pointerId:2});
 down();t.mock.timers.tick(800);assert.equal(calls,1);
 send(doc,'pointerup',{pointerId:2});down();send(b,'click',{detail:1});assert.equal(calls,2);
 send(doc,'pointerup',{pointerId:1});t.mock.timers.tick(400);assert.equal(calls,3);
 send(doc,'pointercancel',{pointerId:2});t.mock.timers.tick(500);assert.equal(calls,3);
 down();abort.abort();t.mock.timers.tick(900);assert.equal(calls,4);
});
for(const dt of [1/60,1/30,.05])test('한 손으로 턱과 틈을 건너고, 저울 두 곳과 바람개비 세 곳에서 기다린다 '+Math.round(1/dt)+' fps',()=>{
 for(const c of [weightCourse(),windCourse()]){
  const r=createRunner(c),d=createDash(c);
  function move(f,jump=false){
   const e=advanceRunner(r,{f:dashStep(c,d,r,f,jump),jump},dt,c);
   assert.ok(!e.respawned);
   leakAir(c,d,r,dt);carryBall(c,d,r);syncCourse(c,d);
  }
  const walk=()=>{for(let i=0;i<4/dt&&!reachedGoal(c,r);i++)move(1);};
  const hop=expected=>{
   assert.equal(jumpCue(c,r),expected);
   const start=r.f;move(1,true);while(!r.ground)move(1);
   assert.ok(r.f>start);walk();
  };
  walk();
  if(c.gates){
   assert.equal(plateAt(c,r),0);assert.equal(pumpBall(c,d),false);
   weighBall(c,d,0);syncCourse(c,d);walk();hop('jump');hop('gap');
   assert.equal(plateAt(c,r),1);assert.equal(pumpBall(c,d),false);
   weighBall(c,d,1);syncCourse(c,d);assert.ok(d.weighed[1]<d.weighed[0]);walk();
   assert.equal(d.on,1);assert.ok(!d.open[1]);while(pumpBall(c,d))syncCourse(c,d);
   assert.ok(d.open[1]);walk();
  }else{
   for(let i=0;i<3;i++){
    if(i)hop('jump');
    assert.deepEqual(fanGust(c,d,r,-1),[]);assert.deepEqual(fanGust(c,d,r,1),[i]);
    syncCourse(c,d);walk();
   }
  }
  assert.ok(reachedGoal(c,r));
 }
 const r=createRunner();
 for(let i=0;i<20/dt&&stationAt(r)!=='summit';i++)advanceRunner(r,{f:1,jump:obstacleAhead(r)==='jump'},dt);
 assert.equal(stationAt(r),'summit');
});
