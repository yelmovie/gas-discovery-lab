// 「공기 대시」 옆 달리기 화면(2026-12-22 2차). 생활 속 예 질문(보기 고르기) 대신 직접 달려 확인한다.
// 걷기·점프 물리는 산길(mountain-rules), 방향 버튼은 지도(map-controls), 버튼 모양은 산길 CSS를 그대로 쓴다.
import {createRunner,advanceRunner,groundAt} from './mountain-rules.js';
import {weightCourse,windCourse,createDash,touchPumps,onPlate,fanGust,syncCourse,reachedGoal,ballGrams,GUST_RANGE} from './air-dash-rules.js';
import {bindDirectionPad,mapKeyDirection} from '../map-controls.js';
import {voiceForText} from '../game-voices.js';
import {announce} from '../ui.js';
import {icon} from '../icons.js';
import {sound,cue,footstep} from '../audio.js';

let sheet;
const stylesheet=()=>sheet??=new Promise((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./run-stage.css',import.meta.url);link.onload=resolve;link.onerror=()=>{sheet=undefined;link.remove();reject(new Error('run-stage.css'));};document.head.append(link);});
const image=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error(src));img.src=src;});
const ART={student:'/assets/student-walk.webp',pump:'/assets/prop-pump.webp',scale:'/assets/prop-scale.webp',fan:'/assets/prop-fan.webp',grass:'/assets/run-stage/trail-grass.webp',rock:'/assets/run-stage/rock-face.webp',stone:'/assets/run-stage/stone-steps.webp',log:'/assets/run-stage/log-bridge.webp',gust:'/assets/visuals/air-gust-v1.webp',cloud:'/assets/run-stage/cloud.webp',backdrop:'/assets/run-stage/mountain-backdrop.webp'};

export const DASH_TEXT={
 weight:{place:'공 무게 저울 문',intro:'축구공에 공기를 더 넣으면 무게는 어떻게 될까요? 펌프를 모아 공에 공기를 넣고, 공을 저울 발판에 올려 문을 열어요.',action:'공 올리기',
  light:'공이 아직 가벼워 문이 덜 열렸어요. 지나온 길에 남은 펌프를 찾아 공기를 더 모아요.',open:'공이 무거워져 저울 발판이 내려가고 문이 열렸어요!',
  end:'공기를 더 넣은 공이 조금 무거워졌어요. 공기에도 무게가 있어요.'},
 wind:{place:'바람개비 다리',intro:'부채를 부쳐 바람개비 쪽으로 바람을 보내면 어떻게 될까요? 바람개비 앞에서 부채질해 다리를 놓아요.',action:'부채질',
  back:'바람이 반대쪽으로 갔어요. 바람개비를 바라보고 부채질해요.',far:'바람개비에 조금 더 가까이 가서 부채질해요.',spin:'바람에 밀려 바람개비가 돌고 다리가 놓였어요!',
  end:'바람에 밀려 바람개비가 돌아갔어요. 공기는 이동하며 물체를 밀 수 있어요.'}
};

/** host(.activity-host)를 덮는 달리기 화면을 연다. 끝까지 가면 onDone(), 「보기로 답하기」를 누르면 onClassic(). */
export async function mountAirDash(host,kind,ctx,{onDone,onClassic}){
 const [,art]=await Promise.all([stylesheet(),Promise.all(Object.entries(ART).map(async([k,src])=>[k,await image(src)])).then(Object.fromEntries)]);
 if(ctx.signal.aborted)return;
 const text=DASH_TEXT[kind],course=kind==='weight'?weightCourse():windCourse(),dash=createDash(course),runner=createRunner(course,0);
 const local=new AbortController(),{signal}=local;
 const root=document.createElement('div');root.className='run-stage air-dash';root.dataset.phase='run';root.dataset.kind=kind;
 root.innerHTML=`<canvas class="run-canvas" tabindex="0" aria-label="옆으로 달리는 길. 방향 버튼이나 A·D·방향키로 걷고, 점프 버튼이나 스페이스로 뛰고, ${text.action} 버튼이나 E로 ${text.action}를 해요."></canvas>
  <div class="run-top"><span class="run-place">${text.place}</span><span class="air-dash-meter" aria-live="polite"></span><button type="button" class="button secondary run-classic">보기로 답하기</button></div>
  <p class="run-speech" role="status"></p>
  <div class="run-pad air-dash-pad" role="group" aria-label="이동 방향"><button type="button" data-run-dir="left" aria-label="왼쪽으로 걷기">${icon('arrow')}</button><button type="button" data-run-dir="right" aria-label="오른쪽으로 걷기">${icon('arrow')}</button></div>
  <div class="run-actions"><button type="button" class="run-record air-dash-act" aria-label="${text.action}">${icon(kind==='weight'?'check':'sound')}<span>${text.action}</span></button><button type="button" class="run-jump" aria-label="점프">${icon('arrow')}<span>점프</span></button></div>`;
 // 활동 칸이 화면 아래로 이어져도 버튼이 잘리지 않게, 머리말 아래부터 화면 끝까지 덮는다.
 const place=()=>{root.style.top=`${Math.max(0,Math.round(host.getBoundingClientRect().top))}px`;};
 (host.closest('#app')||document.body).append(root);place();
 ctx.signal.addEventListener('abort',()=>{local.abort();root.remove();},{once:true});window.addEventListener('resize',place,{signal});
 const canvas=root.querySelector('canvas'),g=canvas.getContext('2d'),speech=root.querySelector('.run-speech'),meter=root.querySelector('.air-dash-meter'),act=root.querySelector('.air-dash-act');
 let said='',finished=false,facing=1,walk=0,gusts=[],plateDip=0,clock=0,cam=0;
 function say(line,{voice=false}={}){if(line===said)return;said=line;speech.textContent=line;speech.hidden=!line;if(line)announce(line);if(voice)voiceForText(speech,line,signal);}
 function paintMeter(){
  meter.textContent=kind==='weight'?`공기 ${dash.air}/${course.fullAir}칸 · 공 ${ballGrams(dash).toFixed(1)} g`:`돌린 바람개비 ${dash.spun.length}/${course.pinwheels.length}`;
  root.dataset.f=runner.f.toFixed(2);root.dataset.y=runner.y.toFixed(2);root.dataset.ground=String(runner.ground);root.dataset.facing=String(facing);root.dataset.air=String(dash.air);root.dataset.spun=String(dash.spun.length);root.dataset.plate=String(dash.ballOnPlate);
  act.disabled=finished||(kind==='weight'&&(dash.ballOnPlate||!onPlate(course,runner)));
 }
 say(text.intro);paintMeter();

 // ── 입력 ── 방향 버튼·키보드는 산길과 같은 방식. 여러 손가락: 방향을 누른 채로 점프·행동 버튼을 눌러도 된다.
 const held=new Set();let jumpQueued=false;
 const blocked=()=>finished||document.hidden||Boolean(document.querySelector('dialog[open]'));
 bindDirectionPad(root,'[data-run-dir]',b=>b.dataset.runDir,{signal,blocked,press:d=>held.add('pad:'+d),release:d=>held.delete('pad:'+d),tap:d=>{held.add('pad:'+d);setTimeout(()=>held.delete('pad:'+d),220);}});
 const press=(el,fn)=>{el.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();if(!blocked())fn();},{signal});el.addEventListener('click',e=>{if(e.detail===0&&!blocked())fn();},{signal});};
 press(root.querySelector('.run-jump'),()=>{jumpQueued=true;});
 press(act,doAction);
 document.addEventListener('keydown',e=>{
  if(blocked()||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
  const d=mapKeyDirection(e);
  if(d==='left'||d==='right'){e.preventDefault();held.add('key:'+d);return;}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)jumpQueued=true;}
  else if(e.code==='KeyE'||(e.code==='Enter'&&!e.target.closest?.('button,a'))){e.preventDefault();if(!e.repeat)doAction();}
 },{signal});
 document.addEventListener('keyup',e=>{const d=mapKeyDirection(e);if(d)held.delete('key:'+d);},{signal});
 window.addEventListener('blur',()=>held.clear(),{signal});
 root.querySelector('.run-classic').onclick=()=>{close();onClassic();};

 function doAction(){
  if(kind==='weight'){
   if(dash.ballOnPlate||!onPlate(course,runner))return;
   dash.ballOnPlate=true;syncCourse(course,dash);sound('measure');
   say(dash.air>=course.fullAir?text.open:text.light);
   if(dash.air<course.fullAir){setTimeout(()=>{if(!finished){dash.ballOnPlate=false;syncCourse(course,dash);paintMeter();}},1600);}
  }else{
   gusts.push({f:runner.f+facing*.6,dir:facing,life:0});cue('air');
   const hit=fanGust(course,dash,runner,facing);
   if(hit.length){syncCourse(course,dash);cue('fan',{delay:.15});say(text.spin);}
   else{const any=course.pinwheels.some((p,i)=>!dash.spun.includes(i)&&Math.abs(p.f-runner.f)<=GUST_RANGE+2);if(any)say(course.pinwheels.some((p,i)=>!dash.spun.includes(i)&&(p.f-runner.f)*facing<0&&Math.abs(p.f-runner.f)<=GUST_RANGE)?text.back:text.far);}
  }
  paintMeter();
 }
 function close(){finished=true;local.abort();root.remove();}

 // ── 그리기 ── 1칸 = 화면 높이의 1/8. 카메라는 학생을 왼쪽 1/3에 두고 따라간다.
 function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  g.setTransform(dpr,0,0,dpr,0,0);
  const u=h/8,floorY=h*.72,X=f=>(f-cam)*u+w*.33,Y=y=>floorY-y*u;
  const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#5fb3ea');sky.addColorStop(1,'#d8f1f6');g.fillStyle=sky;g.fillRect(0,0,w,h);
  // 원경은 한 장씩 좌우로 뒤집어 이어 붙여 이음매가 보이지 않게 한다.
  const bw=h*1.6,bh=bw*art.backdrop.height/art.backdrop.width,shift=cam*u*.25,first=Math.floor(shift/bw)-1;for(let i=first;i<first+Math.ceil(w/bw)+3;i++){const x=i*bw-shift;g.save();if(i%2){g.translate(x+bw,0);g.scale(-1,1);g.drawImage(art.backdrop,0,h*.12,bw,bh);}else g.drawImage(art.backdrop,x,h*.12,bw,bh);g.restore();}
  for(const [cf,cy,s] of [[2,.14,1.6],[14,.08,2],[26,.18,1.4],[40,.1,1.8]]){const x=(cf-cam*.5)*u+w*.33;g.globalAlpha=.9;g.drawImage(art.cloud,x,h*cy,s*u,s*u*.6);g.globalAlpha=1;}
  for(const p of course.platforms){
   const top=p.id==='plate'?p.top-plateDip:p.top,x0=X(p.f0),x1=X(p.f1),y=Y(top);if(x1<0||x0>w)continue;
   const tex=p.kind==='gate'?art.rock:p.kind==='stone'?art.stone:p.kind==='bridge'?art.log:art.grass;
   g.fillStyle=g.createPattern(art.rock,'repeat');g.fillRect(x0,y+u*.25,x1-x0,h-y);
   g.fillStyle=g.createPattern(tex,'repeat');g.fillRect(x0,y,x1-x0,p.kind==='gate'?Math.max(u*.25,(p.top-1.2)*u+u*.25):u*.3);
   if(p.kind==='gate'){g.strokeStyle='#5b4a33';g.lineWidth=3;g.strokeRect(x0,y,x1-x0,(p.top-1.2)*u+u*.25);}
   if(p.kind==='bridge'){g.fillStyle='#8a6a43';g.fillRect(x0,y-3,x1-x0,6);}
  }
  if(kind==='weight'){
   course.pumps.forEach((p,i)=>{if(dash.taken.includes(i))return;const bob=Math.sin(clock*3+i)*.08*u;g.drawImage(art.pump,X(p.f)-u*.45,Y(p.y)-u*.9+bob,u*.9,u*.9);});
   const px=X((course.plate.f0+course.plate.f1)/2);g.drawImage(art.scale,px-u*.9,Y(1.2-plateDip)-u*.55,u*1.8,u*.9);
   g.fillStyle='#173f42';g.font=`600 ${Math.round(u*.28)}px sans-serif`;g.textAlign='center';const label=dash.ballOnPlate?`${ballGrams(dash).toFixed(1)} g`:'0.0 g',ly=Y(1.2-plateDip)-u*(dash.ballOnPlate?1.25:.75),lw=g.measureText(label).width+u*.3;g.fillStyle='#fff9e6';g.fillRect(px-lw/2,ly-u*.3,lw,u*.42);g.fillStyle='#173f42';g.fillText(label,px,ly);
   if(dash.ballOnPlate)ball(px,Y(1.2-plateDip)-u*.7,u*.32);
   flag(course.goal);
  }else{
   course.pinwheels.forEach((p,i)=>pinwheel(X(p.f),Y(p.y),u*.55,dash.spun.includes(i)?clock*9:0));
   g.drawImage(art.fan,X(course.goal)-u*.6,Y(2)-u*1.2,u*1.2,u*1.2);
  }
  gusts=gusts.filter(s=>s.life<.7);for(const s of gusts){g.globalAlpha=1-s.life/.7;const x=X(s.f+s.dir*s.life*GUST_RANGE*1.4);g.save();g.translate(x,Y(runner.y+.9));if(s.dir<0)g.scale(-1,1);g.drawImage(art.gust,-u*.9,-u*.4,u*1.8,u*.8);g.restore();g.globalAlpha=1;}
  // 학생: 걷기 그림 4×4(1행 왼쪽, 2행 오른쪽). 무게 코스에서는 공을 들고 간다.
  const row=facing<0?1:2,col=runner.ground?(walk>0?Math.floor(walk*8)%4:0):1,sw=art.student.width/4,sh=art.student.height/4,size=u*1.7;
  g.drawImage(art.student,col*sw,row*sh,sw,sh,X(runner.f)-size/2,Y(runner.y)-size*.95,size,size);
  if(kind==='weight'&&!dash.ballOnPlate)ball(X(runner.f)+facing*u*.45,Y(runner.y)-u*.75,u*(.2+dash.air*.035));
 }
 function ball(x,y,r){g.fillStyle='#fff';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.strokeStyle='#26363a';g.lineWidth=Math.max(2,r*.12);g.stroke();g.fillStyle='#26363a';g.beginPath();for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;g.lineTo(x+Math.cos(a)*r*.38,y+Math.sin(a)*r*.38);}g.fill();}
 function pinwheel(x,y,r,turn){g.fillStyle='#6b4b2a';g.fillRect(x-r*.06,y,r*.12,r*2.2);g.save();g.translate(x,y);g.rotate(turn);for(const [i,c] of ['#ff7a59','#ffd23f','#3fb6a8','#7a8cff'].entries()){g.rotate(Math.PI/2);g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.lineTo(r,-r*.15);g.lineTo(r*.2,-r);g.closePath();g.fill();}g.restore();g.fillStyle='#fff';g.beginPath();g.arc(x,y,r*.12,0,Math.PI*2);g.fill();}
 function flag(f){const x=(f-cam)*(canvas.clientHeight/8)+canvas.clientWidth*.33,u=canvas.clientHeight/8,y=canvas.clientHeight*.72-1.2*u;g.fillStyle='#6b4b2a';g.fillRect(x,y-u*1.6,4,u*1.6);g.fillStyle='#ffd23f';g.beginPath();g.moveTo(x+4,y-u*1.6);g.lineTo(x+u*.8,y-u*1.35);g.lineTo(x+4,y-u*1.1);g.fill();}

 // ── 한 프레임 ──
 let last=performance.now();
 function frame(now){
  if(signal.aborted)return;
  const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;for(const s of gusts)s.life+=dt;
  if(!blocked()){
   let dir=0;for(const k of held){if(k.endsWith('left'))dir-=1;if(k.endsWith('right'))dir+=1;}dir=Math.sign(dir);
   if(dir)facing=dir;walk=dir&&runner.ground?walk+dt:0;
   const events=advanceRunner(runner,{x:0,f:dir,jump:jumpQueued},dt,course);jumpQueued=false;
   if(events.jumped)sound('rotate');if(events.landed&&dir)footstep?.();
   if(events.respawned)say(kind==='weight'?'괜찮아요, 앞 지점에서 다시 가요.':'괜찮아요. 바람개비에 바람을 보내 다리를 놓아요.');
   if(touchPumps(course,dash,runner).length){cue('pump');say(`공에 공기가 들어갔어요. 공 ${ballGrams(dash).toFixed(1)} g, 조금 무거워졌어요.`);}
   if(kind==='weight'&&!dash.ballOnPlate&&onPlate(course,runner)&&said!==text.open&&said!==text.light&&!said.startsWith('저울'))say(`저울 발판이에요. ${text.action} 버튼으로 공을 올려요.`);
   if(reachedGoal(course,runner)){finished=true;cue('success');say(text.end,{voice:true});setTimeout(()=>{if(!ctx.signal.aborted){close();onDone();}},3200/(ctx.getPlaybackSpeed?.()||1));}
  }
  plateDip+=((dash.ballOnPlate?Math.min(.5,dash.air*.12):0)-plateDip)*Math.min(1,dt*6);
  cam+=((runner.f)-cam)*Math.min(1,dt*5);
  draw();paintMeter();
  requestAnimationFrame(frame);
 }
 cam=runner.f;requestAnimationFrame(frame);
 canvas.focus({preventScroll:true});
}
