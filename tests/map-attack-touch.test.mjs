import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document=new EventTarget(); // 소리 모듈이 불러올 때 찾는다
const {mountMapEncounters}=await import('../src/map-encounters.js');
delete globalThis.document;

// 악당 하나 앞에 선 지도. 화면 요소는 이 시험에 필요한 만큼만 흉내 낸다.
function village(){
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
 const map=mountMapEncounters({host,stages:[{id:'flow',name:'바람 동력소',x:10,y:0}],art:{left:'a.webp'},onSave:s=>saves.push(s.flow),reduced:()=>true});
 map.update({hero,project:p=>({x:p.x+100,y:p.y+100})});
 const attack=made.find(el=>el.className==='map-encounter-attack');
 const send=(type,id,x=20)=>attack.dispatchEvent(Object.assign(new Event(type),{pointerId:id,isPrimary:id===1,pointerType:'touch',button:0,clientX:x,clientY:20}));
 return{saves,send,attack,wait:ms=>{clock.now+=ms;}};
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
