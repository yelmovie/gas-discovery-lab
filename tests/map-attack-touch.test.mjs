import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document=new EventTarget(); // 소리 모듈이 불러올 때 찾는다
const {mountMapEncounters}=await import('../src/map-encounters.js');
delete globalThis.document;

// 악당 하나 앞에 선 지도. 화면 요소는 이 시험에 필요한 만큼만 흉내 낸다.
function village(extra={}){
 const clock={now:1000},made=[];
 class El extends EventTarget{
  constructor(doc){super();Object.assign(this,{ownerDocument:doc,dataset:{},style:{setProperty(){}},classList:{add(){}},hidden:false,isConnected:true,clientWidth:1280,clientHeight:800});made.push(this);}
  append(){} after(){} remove(){} setAttribute(){} removeAttribute(){} getAttribute(){return null;} querySelector(){return null;} closest(){return null;} matches(){return false;}
  getBoundingClientRect(){return{left:0,top:0,right:0,bottom:0,width:0,height:0};}
 }
 const doc={hidden:false,defaultView:Object.assign(new EventTarget(),{performance:{now:()=>clock.now},HTMLElement:El}),createElement:()=>new El(doc),createElementNS:()=>new El(doc)};
 const hand=Object.assign(new El(doc),{parentElement:{dataset:{}}});
 doc.head=new El(doc);doc.querySelector=q=>q==='.map-hand'?hand:null;doc.querySelectorAll=()=>[];
 const saves=[],host=new El(doc),hero={x:0,y:0};
 const map=mountMapEncounters({host,stages:[{id:'flow',name:'바람 동력소',x:10,y:0}],art:{left:'a.webp'},onSave:s=>saves.push(s.flow),reduced:()=>true,...extra});
 const update=()=>map.update({hero,project:p=>({x:p.x+100,y:p.y+100})});update();
 const attack=made.find(el=>el.className==='map-encounter-attack');
 const send=(type,id,x=20)=>attack.dispatchEvent(Object.assign(new Event(type),{pointerId:id,isPrimary:id===1,pointerType:'touch',button:0,clientX:x,clientY:20}));
 return{saves,send,attack,map,wait:ms=>{clock.now+=ms;},shows:ms=>{clock.now=1000+ms;update();return !made.find(el=>el.className==='map-encounter-say').hidden;}};
}

test('손바닥이 먼저 닿아 있어도 다른 손가락으로 누른 공격이 한 번씩 먹는다',()=>{
 const {saves,send,wait}=village(); // 손바닥(1번 손가락)은 지도 위에 있어서 단추에는 아무 일도 보내지 않는다
 send('pointerdown',2);send('pointerup',2);assert.deepEqual(saves,[1]);
 wait(500);send('pointerdown',2);send('pointerup',2);assert.deepEqual(saves,[1,2]);
});

test('한 손가락은 브라우저가 click을 더 보내도 한 번만 먹고, 두 손가락으로 같이 눌러도 한 번이다',()=>{
 const {saves,send,attack,wait}=village();
 send('pointerdown',1);send('pointerup',1);attack.dispatchEvent(new Event('click'));assert.deepEqual(saves,[1]);
 wait(500);send('pointerdown',1);send('pointerdown',2);send('pointerup',1);send('pointerup',2);assert.deepEqual(saves,[1,2]);
});

test('단추 밖으로 끌고 나가거나 끊긴 손가락은 공격이 아니고, 다른 손가락이 끊겨도 누르던 것은 남는다',()=>{
 const {saves,send}=village();
 send('pointerdown',2);send('pointerup',2,60);assert.deepEqual(saves,[]);
 send('pointerdown',2);send('pointercancel',2);send('pointerup',2);assert.deepEqual(saves,[]);
 send('pointerdown',1);send('pointerdown',2);send('pointercancel',1);send('pointerup',2);assert.deepEqual(saves,[1]);
});

test('악당 말풍선은 목소리가 끝나고 0.2초 뒤까지, 길어도 6초까지 남고, 목소리가 없으면 원래 시간에 사라진다',()=>{
 const talk=()=>{const is={talking:false,held:false};return{is,...village({stages:[{id:'flow',name:'바람 동력소',x:10,y:0,lines:['내 바람길!']}],blocked:()=>is.held,speaking:text=>is.talking&&text==='내 바람길!'})};};
 let {is,shows}=talk();assert.deepEqual([2190,2210].map(shows),[true,false],'목소리 없음: 2.2초');
 ({is,shows}=talk());is.talking=true;assert.deepEqual([100,2300,4000].map(shows),[true,true,true]);is.talking=false;assert.deepEqual([4190,4210].map(shows),[true,false]);
 ({is,shows}=talk());is.talking=true;assert.deepEqual([5990,6010].map(shows),[true,false],'끝나지 않는 소리');
 ({is,shows}=talk());is.talking=is.held=true;assert.deepEqual([800,3000].map(shows),[true,true],'카드가 마지막 말을 기다리는 동안');is.talking=false;assert.deepEqual([3190,3210].map(shows),[true,false]);
 ({is,shows}=talk());is.held=true;assert.equal(shows(800),false,'목소리 없이 멈추면 바로 숨는다');
});

test('성취 카드가 기다리는 동안 마지막 말풍선은 무음이어도 2.75초간 보인다',()=>{
 let due=false;
 const {send,shows,map,saves}=village({progress:{flow:2},cardDue:()=>due});
 send('pointerdown',1);send('pointerup',1);due=true;
 assert.deepEqual(saves,[3]);
 for(const ms of [520,760,2200,2740]){assert.ok(shows(ms));assert.ok(map.farewellPending());}
 assert.equal(shows(2760),false);assert.equal(map.farewellPending(),false);
});

test('작별 녹음이 길면 카드도 마지막 말풍선의 여유 시간까지 기다린다',()=>{
 let due=false,talking=false;
 const {send,shows,map}=village({progress:{flow:2},cardDue:()=>due,speaking:()=>talking});
 send('pointerdown',1);send('pointerup',1);due=true;talking=true;
 assert.ok(shows(3400));talking=false;
 assert.ok(shows(3590));assert.ok(map.farewellPending());
 assert.equal(shows(3610),false);assert.equal(map.farewellPending(),false);
});
