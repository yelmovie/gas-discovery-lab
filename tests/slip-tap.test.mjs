import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// 12-26: 아이 손가락은 누르는 동안 조금 밀린다. 14px까지 밀린 것은 누른 것이고, 15px부터 끈 것이다.
const heard={};globalThis.addEventListener=(type,fn)=>{(heard[type]??=[]).push(fn);}; // 창 전체가 듣는 것
const under={now:null};
globalThis.window=new EventTarget();globalThis.document=Object.assign(new EventTarget(),{elementFromPoint:()=>under.now,body:{append(){}}});
class El extends EventTarget{
 constructor(name){super();Object.assign(this,{name,style:{},isConnected:true,disabled:false,classList:{add(){},remove(){}}});}
 closest(css){return css===':disabled'?this.disabled?this:null:css.split(',').includes(this.name)?this:null;} cloneNode(){return new El('ghost');} contains(){return true;}
 append(){} remove(){} setAttribute(){} removeAttribute(){} setPointerCapture(){} getBoundingClientRect(){return{left:0,top:0,width:90,height:90};}
}
globalThis.Node=El;globalThis.MouseEvent=class extends Event{constructor(type,init){super(type,init);Object.assign(this,{sent:init});}};
const {touchDrag}=await import('../src/touch.js'),{bindMapCameraPointer}=await import('../src/map-camera.js');
delete globalThis.addEventListener;
const tell=(type,event)=>{for(const fn of heard[type])fn(event);};
let now=0;
const finger=(on,x,y=0,identifier=1)=>({target:on,clientX:x,clientY:y,identifier});
/** 안드로이드에서 한 손가락이 path를 따라 밀렸다 떨어진다. 브라우저의 click은 안 온다. */
function tap(on,path,{hold=120,during,end=path.at(-1)??0}={}){
 now+=5000;tell('pointerdown',{});tell('touchstart',{timeStamp:now,touches:[1],changedTouches:[finger(on,100)]});
 for(const x of path)tell('touchmove',{timeStamp:now,changedTouches:[finger(on,100+x)]});
 during?.();tell('touchend',{timeStamp:now+hold,changedTouches:[finger(on,100+end)]});
}
const button=()=>{const el=new El('button');el.log=[];el.addEventListener('click',e=>el.log.push(e.sent));return el;};
/** 뒤따라 온 진짜 click이 버려지는가 */
const dropped=(detail=1,timeStamp=performance.now())=>{let stopped=false;tell('click',{isTrusted:true,detail,timeStamp,preventDefault(){},stopImmediatePropagation(){stopped=true;}});return stopped;};

test('6~14px 밀린 탭은 처음 누른 자리의 click 한 번이 된다. 똑바로 누른 것은 브라우저에 맡긴다',()=>{
 for(const px of [6,8,10,14]){const el=button();tap(el,[px/2,px]);assert.equal(el.log.length,1,`${px}px`);const {detail,bubbles,clientX,clientY}=el.log[0];assert.deepEqual({detail,bubbles,clientX,clientY},{detail:1,bubbles:true,clientX:100,clientY:0});}
 for(const [px,want] of [[10,1],[14,1],[15,0]]){const el=button();tap(el,[],{end:px});assert.equal(el.log.length,want,`밀린 동안 touchmove가 안 와도 ${px}px인 것을 안다`);}
 for(const px of [0,5]){const el=button();tap(el,[px]);assert.equal(el.log.length,0,`${px}px는 브라우저가 click을 보낸다`);}
});
test('끈 것, 화면을 민 것, 두 손가락, 오래 누른 것은 click이 되지 않는다',()=>{
 const none=(name,path,opt)=>{const el=button();tap(el,path,opt?.(el));assert.equal(el.log.length,0,name);};
 none('15px',[15]);none('60px',[30,60]);none('멀리 갔다 돌아옴',[40,8]);none('오래 누름',[10],()=>({hold:900}));
 none('화면이 밀림',[10],()=>({during:()=>tell('scroll',{})}));none('끊김',[10],()=>({during:()=>tell('touchcancel',{})}));
 none('누르던 손가락 옆에 다른 손가락이 닿음',[10],()=>({during:()=>tell('touchstart',{timeStamp:now,touches:[1,2],changedTouches:[finger(new El('canvas'),300,0,2)]})}));
 none('꺼진 단추',[10],el=>{el.disabled=true;});none('사라진 단추',[10],el=>({during:()=>{el.isConnected=false;}}));
});
// 12-27: 손바닥(1번)이 먼저 닿아 있으면 브라우저는 둘째 손가락에 click을 안 보낸다.
test('손바닥이 닿은 채 다른 손가락으로 누르면 한 번 눌린다. 끈 것, 1초 넘게 닿은 것, 끊긴 것은 아니다',()=>{
 const second=({px=0,hold=80,palm=0,during,off=false}={})=>{
  const el=button(),rest=button();el.disabled=off;now+=5000;
  tell('touchstart',{timeStamp:now,touches:[1],changedTouches:[finger(rest,10)]});tell('pointerdown',{});
  tell('touchstart',{timeStamp:now,touches:[1,2],changedTouches:[finger(el,100,0,2)]});
  if(palm)tell('touchmove',{timeStamp:now,changedTouches:[finger(rest,10+palm)]});during?.(rest);
  tell('touchend',{timeStamp:now+hold,changedTouches:[finger(el,100+px,0,2)]});tell('touchend',{timeStamp:now+hold+50,changedTouches:[finger(rest,10+palm)]});
  assert.equal(rest.log.length,0,'쉬던 손바닥은 누른 것이 아니다');return el.log.length;
 };
 assert.equal(second(),1);assert.equal(dropped(),true,'같은 탭에 진짜 click이 와도 두 번 세지 않는다');
 assert.equal(second({px:14}),1);assert.equal(second({px:15}),0);assert.equal(second({hold:1000}),1);assert.equal(second({hold:1001}),0);
 assert.equal(second({palm:40}),1,'손바닥이 밀려도');assert.equal(second({during:rest=>tell('touchend',{timeStamp:now,changedTouches:[finger(rest,10)]})}),1,'손바닥을 먼저 떼도');
 assert.equal(second({during:()=>tell('touchcancel',{})}),0);assert.equal(second({off:true}),0);
});
test('대신 보낸 뒤에 온 진짜 click은 버리고, 다음 탭과 키보드는 버리지 않는다',()=>{
 const el=button();tap(el,[]);assert.equal(dropped(),false,'똑바로 누른 것의 click은 산다');
 tap(el,[10]);assert.equal(dropped(),true,'같은 탭의 click은 두 번째로 세지 않는다');assert.equal(dropped(0),false,'키보드로 누른 것은 산다');assert.equal(dropped(1,performance.now()+800),false,'0.7초 뒤에 생긴 click은 산다');
 tell('pointerdown',{});assert.equal(dropped(),false,'손이나 마우스가 다시 닿으면 거르지 않는다');
});
const event=(type,x,target,pointerId=1)=>Object.defineProperty(Object.assign(new Event(type),{pointerId,button:0,clientX:x,clientY:0}),'target',{value:target});
test('카드는 14px까지는 들리지 않고, 15px부터 끌려서 놓인다',async()=>{
 for(const [px,want] of [[14,[]],[15,['놓음']]]){
  const el=new El('card'),log=[];under.now=new El('zone');touchDrag(el,{selector:'zone',onDrop:()=>log.push('놓음')});
  for(const [type,x] of [['pointerdown',0],['pointermove',px],['pointerup',px]])el.dispatchEvent(event(type,x,el));
  await new Promise(r=>setTimeout(r,5));assert.deepEqual(log,want,`${px}px`);
 }
});
test('지도는 14px까지 밀린 탭으로 손 모드가 켜지지 않는다',()=>{
 for(const [px,want] of [[0,['걷기']],[14,['걷기']],[15,['손 모드']]]){
  const log=[],surface=new El('map'),canvas=new El('canvas');
  bindMapCameraPointer(surface,{camera:{x:0,y:0,mode:'follow',pan(){}},player:()=>({x:0,y:0}),blocked:()=>false,onStart:()=>log.push('손 모드'),onMove(){},onTap:()=>log.push('걷기')});
  surface.dispatchEvent(event('pointerdown',0,canvas));surface.dispatchEvent(event('pointermove',px,canvas));window.dispatchEvent(event('pointerup',px,canvas));assert.deepEqual(log,want,`${px}px`);
 }
});
test('지도는 손가락을 놓칠 때까지 따라온다. 안쪽 그림이 잡고 있던 손가락을 지도에 넘길 때 오는 신호는 손을 뗀 것이 아니다',()=>{
 const pans=[],zooms=[],surface=new El('map'),canvas=new El('canvas'),lost=(on,id)=>window.dispatchEvent(event('lostpointercapture',0,on,id)),move=(x,id)=>surface.dispatchEvent(event('pointermove',x,surface,id));
 bindMapCameraPointer(surface,{camera:{x:0,y:0,scale:1,mode:'follow',world:at=>at,pan:(from,dx)=>pans.push(dx),zoomAt:scale=>zooms.push(scale)},player:()=>({x:0,y:0}),blocked:()=>false,onStart(){},onMove(){},onTap(){}});
 surface.dispatchEvent(event('pointerdown',0,canvas));move(15);lost(canvas);move(30);move(45);assert.deepEqual(pans,[15,30,45]);
 lost(surface);move(60);assert.deepEqual(pans,[15,30,45],'지도가 정말 놓치면 풀린다');
 for(const [id,x] of [[1,0],[2,100]])surface.dispatchEvent(event('pointerdown',x,canvas,id));
 lost(canvas,1);lost(canvas,2);move(200,2);assert.deepEqual(zooms,[2],'두 손가락 확대도 이어진다');
});
test('손바닥이 지도에 닿은 채 누른 이름표는 받고, 두 손가락으로 확대한 것은 받지 않는다',()=>{
 const surface=new El('map');bindMapCameraPointer(surface,{camera:{x:0,y:0,scale:1,mode:'follow',world:at=>at,pan(){},zoomAt(){}},player:()=>({x:0,y:0}),blocked:()=>false,onStart(){},onMove(){}});
 const click=trusted=>{const e=Object.defineProperty(Object.assign(new Event('click',{cancelable:true}),{detail:1}),'isTrusted',{value:trusted});surface.dispatchEvent(e);return !e.defaultPrevented;};
 for(const [slide,want] of [[16,true],[17,false]]){
  for(const [type,x,id] of [['pointerdown',0,1],['pointerdown',300,2],['pointermove',-slide,1]])surface.dispatchEvent(event(type,x,surface,id));
  assert.equal(click(false),want,`${slide}px`);assert.equal(click(true),!want,'진짜 click은 몸짓 뒤에 한 번 거른다');
  for(const id of [1,2])window.dispatchEvent(event('pointercancel',0,surface,id));
 }
});
test('공작소 부품, 새는 틈 도구, 기체 통도 같은 거리로 끌기와 누름을 가르고, 첫 화면부터 켜진다',()=>{
 const read=file=>readFileSync(new URL(`../src/${file}`,import.meta.url),'utf8');
 assert.match(read('touch.js'),/export const SLIP=14;/);
 for(const file of ['workshop/stage.js','activities/leak.js'])assert.match(read(file),/<= ?SLIP\)/,file);
 assert.match(read('activities/delivery.js'),/touchDrag\(card,/);
 assert.match(read('main.js'),/^import '\.\/touch\.js';/m);
});
test('꾹 누르는 단추는 손가락이 조금 밀려도 안드로이드가 누름을 끊지 않는다',()=>{
 const read=file=>readFileSync(new URL(`../src/${file}`,import.meta.url),'utf8');
 assert.match(read('learning-ux.css'),/\.final-pump,\.hold-pump\{touch-action:none\}/);
 assert.match(read('engineering-visuals.css'),/\.ws-steps button \{[^}]*touch-action: none/);
});
test('화면에 얹은 손바닥이 밀려도 브라우저가 화면 밀기로 보고 다른 손가락을 끊지 않는다',()=>{
 const read=file=>readFileSync(new URL(`../src/${file}`,import.meta.url),'utf8'),css=read('styles.css');
 assert.ok(css.includes('\nbody:not(.zoomed){touch-action:pinch-zoom}\n'));
 // overflow:auto인 칸은 넘치지 않아도 끊는다. 낮은 화면, 물음이 열린 옆 칸(보기가 잘린다), 마무리 대결은 밀어 봐야 하니 뺀다.
 assert.ok(css.includes('@media(min-width:701px) and (min-height:521px){body:not(.zoomed) :is(.play-mission,.buddy-speech,.comparison-panel:not(.has-transfer,.mountain-comparison),.records-panel:not(.has-transfer),.finale-panel:has(.final-pump)){touch-action:pinch-zoom}}'));
 // 확대한 동안에는(확대한 채 새로고침해도) 규칙을 풀어 한 손가락으로 화면을 옮겨 본다
 assert.ok(read('main.js').includes("document.body.classList.toggle('zoomed',window.visualViewport?.scale>1.01)"));
 assert.ok(read('main.js').includes("\nzoomed();window.visualViewport?.addEventListener('resize',zoomed);\n"));
});
