// Pointer capture keeps touch dragging reliable even when a finger leaves the card.
// Taps and keyboard activation retain the existing select-then-place alternative.
/** 12-26: 아이 손가락은 누르는 동안 조금 밀린다. 14px까지는 끈 것이 아니라 누른 것이다. */
export const SLIP=14;
// 안드로이드 크롬은 8px 넘게 밀린 손가락에 click을 안 보낸다. 한 손가락이 14px 안에서 밀렸다 떨어지면 처음 누른 자리의 click을 여기서 대신 보낸다.
// 그래도 온 진짜 click은 다시 누를 때까지, 길어도 0.7초 버린다. pointer 신호는 밀리는 순간 끊기기도 해서(pointercancel) touch 신호로 잰다.
// 손바닥이 닿아 있으면 그다음 손가락에는 밀리지 않아도 click을 안 보낸다. 그 손가락들(others)도 1초 안에 떨어지면 누른 것으로 보낸다(12-27).
let press=null,deafUntil=0;const others=new Map();
const send=p=>{if(!p.on.isConnected||p.on.closest?.(':disabled'))return;p.on.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window,detail:1,clientX:p.x,clientY:p.y}));deafUntil=performance.now()+700;};
const slide=e=>{for(const t of e.changedTouches){const p=others.get(t.identifier);if(p)p.far=Math.max(p.far,Math.hypot(t.clientX-p.x,t.clientY-p.y));}};
const reach=e=>{const t=e.changedTouches[0];press.far=Math.max(press.far,Math.hypot(t.clientX-press.x,t.clientY-press.y));};
const listen=(type,fn,passive=true)=>globalThis.addEventListener?.(type,fn,{capture:true,passive});
listen('touchstart',e=>{
 const [first,...rest]=[...e.changedTouches].map(t=>({id:t.identifier,on:t.target,x:t.clientX,y:t.clientY,at:e.timeStamp,far:0}));
 press=e.touches.length===1?first:null;if(press)others.clear();
 for(const p of e.touches.length>e.changedTouches.length?[first,...rest]:rest)others.set(p.id,p);
});
listen('touchmove',e=>{slide(e);if(press)reach(e);});
for(const type of ['touchcancel','scroll'])listen(type,()=>{press=null;others.clear();}); /* 화면이 밀렸으면 누른 것이 아니다 */
listen('touchend',e=>{
 slide(e);
 for(const t of e.changedTouches){const p=others.get(t.identifier);others.delete(t.identifier);if(p&&p.far<=SLIP&&e.timeStamp-p.at<=1000)send(p);}
 if(!press)return;
 reach(e); /* 크롬은 조금 밀린 동안 touchmove를 안 보내기도 한다 */
 const p=press;press=null;
 if(p.far>5&&p.far<=SLIP&&e.timeStamp-p.at<=700)send(p);
});
listen('pointerdown',()=>{deafUntil=0;});
listen('click',e=>{if(e.isTrusted&&e.detail&&e.timeStamp<deafUntil){e.preventDefault();e.stopImmediatePropagation();}},false);

export function touchDrag(element,{signal,selector,onDrop}){
 let start=null,ghost=null,active=false,target=null;
 const clear=()=>{ghost?.remove();ghost=null;target?.classList.remove('touch-drop-ready');target=null;start=null;active=false;element.classList.remove('touch-dragging');};
 element.draggable=false;
 element.addEventListener('pointerdown',e=>{if(start||e.button!==0||element.disabled)return;start={x:e.clientX,y:e.clientY,id:e.pointerId};element.setPointerCapture(e.pointerId);},{signal});
 element.addEventListener('pointermove',e=>{if(!start||e.pointerId!==start.id)return;if(!active&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<=SLIP)return;if(!ghost){active=true;ghost=element.cloneNode(true);ghost.removeAttribute('id');ghost.setAttribute('aria-hidden','true');ghost.classList.add('drag-ghost');const r=element.getBoundingClientRect();ghost.style.width=`${r.width}px`;ghost.style.height=`${r.height}px`;(element.closest('dialog[open]')||document.body).append(ghost);element.classList.add('touch-dragging');}ghost.style.left=`${e.clientX}px`;ghost.style.top=`${e.clientY}px`;const next=document.elementFromPoint(e.clientX,e.clientY)?.closest(selector);if(target!==next){target?.classList.remove('touch-drop-ready');target=next;target?.classList.add('touch-drop-ready');}},{signal});
 element.addEventListener('pointerup',e=>{if(!start||e.pointerId!==start.id)return;const moved=active||Math.hypot(e.clientX-start.x,e.clientY-start.y)>SLIP,drop=document.elementFromPoint(e.clientX,e.clientY)?.closest(selector);clear();if(moved){const suppress=e=>{e.preventDefault();e.stopImmediatePropagation();};element.addEventListener('click',suppress,{once:true,capture:true});setTimeout(()=>element.removeEventListener('click',suppress,true),400);if(drop)setTimeout(()=>{if(!signal?.aborted&&drop.isConnected)onDrop(drop);},0);}},{signal});
 element.addEventListener('pointercancel',clear,{signal});element.addEventListener('lostpointercapture',clear,{signal});signal?.addEventListener('abort',clear,{once:true});
}

export function repeatPress(element,action,signal){
 let timer=0,repeated=false;
 function stop(){clearInterval(timer);timer=0;}
 element.addEventListener('pointerdown',e=>{if(e.button!==0)return;repeated=false;element.setPointerCapture(e.pointerId);timer=setInterval(()=>{repeated=true;action();},320);},{signal});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(type,stop,{signal});
 element.addEventListener('click',e=>{if(repeated){e.preventDefault();e.stopImmediatePropagation();repeated=false;}},{capture:true,signal});
 window.addEventListener('blur',stop,{signal});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();},{signal});signal?.addEventListener('abort',stop,{once:true});
}


