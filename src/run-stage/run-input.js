// 방향은 누르는 동안, 점프는 누른 순간에만 받는다. 다른 손가락을 떼도 첫 손가락은 그대로 둔다.
import {bindDirectionPad,mapKeyDirection,MAP_VECTORS} from '../map-controls.js';

export function bindRunInput(root,{signal,blocked,sideView=false,action}){
 const jumpButton=root.querySelector('.run-jump'),keys=new Map();
 let pad=null,tap=null,tapTimer=0,jumpLeft=0,pressedAt=0;
 function step(d,duration){
  clearTimeout(tapTimer);tap=d;tapTimer=setTimeout(()=>tap=null,duration);
 }
 const reset=()=>{pad=tap=null;clearTimeout(tapTimer);keys.clear();jumpLeft=0;jumpButton.classList.remove('is-held');};
 bindDirectionPad(root,'[data-run-dir]',b=>b.dataset.runDir,{
  signal,blocked,press:d=>{tap=null;pad=d;pressedAt=performance.now();},
  release:(d,{cancelled})=>{
   pad=null;
   const left=110-(performance.now()-pressedAt);
   if(!cancelled&&left>0&&!blocked())step(d,left);
  },
  tap:d=>step(d,200)
 });
 function jump(){
  if(blocked())return;
  jumpLeft=.2;
  jumpButton.classList.add('is-held');
 }
 jumpButton.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();jump();},{signal});
 jumpButton.addEventListener('click',e=>{if(e.detail===0)jump();},{signal});
 root.addEventListener('contextmenu',e=>{if(e.target.closest('button'))e.preventDefault();},{signal});
 document.addEventListener('keydown',e=>{
  if(blocked()||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
  const d=mapKeyDirection(e),button=e.target.closest?.('button,a,summary');
  // 산길에서는 ↑가 전진이다. 교사용 빠른 이동은 산길에서 기존대로 유지한다.
  if(!sideView&&e.key.startsWith('Arrow')&&root.closest('.teacher-mode'))return;
  if((sideView&&d==='up')||(e.code==='Space'&&(!button||button.matches('.run-pad button,.run-jump')))){
   e.preventDefault();if(!e.repeat)jump();
  }else if(d&&(!sideView||d!=='down')){
   e.preventDefault();if(!e.repeat)keys.set(e.code||e.key,d);
  }else if((sideView&&e.code==='KeyE')||(e.code==='Enter'&&!button)){
   e.preventDefault();if(!e.repeat)action();
  }
 },{signal});
 document.addEventListener('keyup',e=>{keys.delete(e.code||e.key);},{signal});
 window.addEventListener('blur',reset,{signal});
 document.addEventListener('visibilitychange',reset,{signal});
 document.addEventListener('gas-dialog-open',reset,{signal});
 signal.addEventListener('abort',reset,{once:true});
 function read(runner,dt){
  if(blocked()){reset();return {x:0,f:0,jump:false};}
  let x=0,f=0;
  for(const d of [pad||tap,...keys.values()]){
   if(d){x+=MAP_VECTORS[d].x;f-=MAP_VECTORS[d].y;}
  }
  // 착지 직전에 누른 점프는 짧게 보관한다. 한 번 눌러 두 번 뛰지는 않는다.
  const jump=jumpLeft>0&&runner.ground&&runner.stun<=0&&dt>0;
  jumpLeft=jump?0:Math.max(0,jumpLeft-dt);
  if(!jumpLeft)jumpButton.classList.remove('is-held');
  return {x:sideView?0:Math.sign(x),f:Math.sign(sideView?x:f),jump};
 }
 return {read,reset};
}

// 버튼과 무대 속 그림이 같은 동작을 쓴다. 손을 떼거나 창을 벗어나면 길게 누르기도 끝낸다.
export function bindRunAction(element,{signal,blocked,action,canRepeat=()=>false}){
 let owner=null,timer=0;
 function stop(){clearInterval(timer);owner=null;element.classList.remove('is-held');}
 element.addEventListener('pointerdown',e=>{
  if(e.button!==0||owner!==null||blocked()||element.disabled)return;
  e.preventDefault();
  const repeat=canRepeat();
  owner=e.pointerId;
  try{element.setPointerCapture(owner);}catch{}
  element.classList.add('is-held');
  action();
  if(repeat&&canRepeat())timer=setInterval(()=>{
   if(blocked()||!canRepeat()){stop();return;}
   action();
   if(!canRepeat())stop();
  },380);
 },{signal});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>{if(e.pointerId===owner)stop();},{signal});
 element.addEventListener('click',e=>{if(e.detail===0&&!blocked()&&!element.disabled)action();},{signal});
 window.addEventListener('blur',stop,{signal});
 document.addEventListener('visibilitychange',stop,{signal});
 document.addEventListener('gas-dialog-open',stop,{signal});
 signal.addEventListener('abort',stop,{once:true});
}
