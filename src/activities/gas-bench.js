import {sound} from '../audio.js';
import {SLIP} from '../touch.js';
// 배송소 시험대(12-25): 네 의뢰가 저마다 다른 시험을 한다. 그림 층을 겹쳐 두고, 넣은 기체(data-gas)와 진행(--p 0~1)에 따라 CSS가 바꾼다.
// 카드 아래에 남는 작은 결과 그림도 같은 층을 「다 끝난 모습」으로 쓴다.
const pic=(name,layer='')=>`<img${layer?` class="${layer}"`:''} src="/assets/visuals/${name}.webp" alt="" draggable="false">`;
const SCENES={
 pouch:`<span class="gs-object gs-pouch">${pic('test-pouch-fresh-v1','is-fresh')}${pic('test-pouch-brown-v1','is-brown')}${pic('test-pouch-flat-v1','is-flat')}</span><span class="gs-tool gs-clock">${pic('test-clock-v1')}${pic('test-clock-hand-v1','is-hand')}</span>`,
 robot:`<span class="gs-tool gs-bellows">${pic('pneumatic-bellows-v3')}</span>${pic('air-gust-v1','gs-tool gs-puff')}<span class="gs-object gs-robot">${pic('test-robot-rest-v1','is-rest')}${pic('test-robot-green-v1','is-green')}${pic('test-robot-amber-v1','is-amber')}<i>${'<img src="/assets/prop-balloon.webp" alt="" draggable="false">'}</i></span>`,
 bottle:`<span class="gs-object gs-bottle">${pic('test-bottle-full-v2','is-full')}${pic('test-bottle-dent-v2','is-dent')}${pic('test-bottle-flat-v2','is-flat')}</span>`,
 candle:`<span class="gs-object gs-candle">${pic('test-candle-v1','is-candle')}<i class="is-flame">${pic('test-flame-v1')}</i>${pic('test-smoke-v1','is-smoke')}</span>${pic('air-gust-v1','gs-tool gs-fall')}<span class="gs-tool gs-jug">${pic('test-jug-v1')}</span>`
};
export function sceneMarkup(art,gas){return `${SCENES[art]}<span class="gs-tank" style="--gas-color:${gas.color}">${pic(`gas-${gas.id}-v1`)}<b>${gas.symbol}</b></span>`;}
/** 시험 하나를 손으로 해 본다. 돌리기·누르기·흔들기·붓기는 의뢰마다 다르고, 톡톡 세 번 누르기와 Enter로도 똑같이 끝난다. 돌려주는 함수는 한 번 누른 것과 같다(자동재생이 쓴다). */
export function runGasTest(scene,gesture,{signal,onDone}){
 let p=0,done=false,down=null,travel=0,pouring=0;
 const on=(type,run)=>scene.addEventListener(type,run,{signal});
 const grow=amount=>{if(done||signal.aborted||amount<=0)return;p=Math.min(1,p+amount);scene.style.setProperty('--p',p.toFixed(3));if(p>.999){done=true;stop();scene.dataset.stage='done';onDone();}};
 const stop=()=>{clearInterval(pouring);pouring=0;down=null;scene.classList.remove('is-held','is-shaking','is-pouring');scene.style.removeProperty('--reach');};
 const angle=e=>{const r=scene.querySelector('.gs-clock').getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2);};
 const breathe=()=>{scene.classList.add('is-breathing');sound('pump');setTimeout(()=>scene.classList.remove('is-breathing'),420);};
 const pour=()=>{if(pouring)return;sound('air');scene.classList.add('is-pouring');pouring=setInterval(()=>grow(.09),90);};
 const HOLD={
  turn:{move:e=>{const now=angle(e);let turn=now-down.angle;if(turn>Math.PI)turn-=2*Math.PI;if(turn<-Math.PI)turn+=2*Math.PI;down.angle=now;grow(turn/(2*Math.PI));},step:()=>sound('rotate')},
  press:{step:breathe},
  shake:{move:(e,dx)=>{scene.classList.add('is-shaking');grow(Math.abs(dx)/420);},step:()=>{scene.classList.add('is-shaking');setTimeout(()=>{if(!down)scene.classList.remove('is-shaking');},360);}},
  // 컵은 손가락을 따라 촛불 위로 오고, 가까워질수록 기운다. 촛불 위에 있는 동안 기체가 부어진다.
  pour:{move:e=>{const r=scene.getBoundingClientRect(),reach=Math.max(0,Math.min(1,down.reach+(down.x-e.clientX)/(r.width*.3)));scene.style.setProperty('--reach',reach.toFixed(3));if(reach>.8)pour();else{clearInterval(pouring);pouring=0;scene.classList.remove('is-pouring');}},step:()=>{scene.style.setProperty('--reach',1);scene.classList.add('is-pouring');sound('air');setTimeout(()=>{if(!down){scene.style.removeProperty('--reach');scene.classList.remove('is-pouring');}},750);}}
 }[gesture];
 on('pointerdown',e=>{if(done||e.button!==0)return;travel=0;down={x:e.clientX,y:e.clientY,last:e.clientX,reach:0,angle:gesture==='turn'?angle(e):0};scene.setPointerCapture(e.pointerId);scene.classList.add('is-held');});
 on('pointermove',e=>{if(!down||done)return;const dx=e.clientX-down.last;travel=Math.max(travel,Math.hypot(e.clientX-down.x,e.clientY-down.y));down.last=e.clientX;if(travel>SLIP)HOLD.move?.(e,dx);});
 const step=()=>{if(done)return;HOLD.step();grow(.34);};
 /* 누름은 손을 떼는 순간 센다: 오래 눌렀다 떼면 click이 오지 않는 태블릿이 있다. 끌었다 놓은 것은 누름이 아니다(누르기 시험만 빼고). */
 on('pointerup',()=>{const tap=down&&(gesture==='press'||travel<=SLIP);if(down)stop();if(tap)step();});
 for(const type of ['pointercancel','lostpointercapture'])on(type,()=>{if(down)stop();});
 on('click',e=>{if(!e.detail)step();});
 on('contextmenu',e=>e.preventDefault());
 on('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();step();});
 signal.addEventListener('abort',stop,{once:true});
 return step;
}
