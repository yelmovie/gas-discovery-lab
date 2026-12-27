// 「공기 대시」 옆 달리기 화면(2026-12-22 2차). 생활 속 예 질문에 답하기 전에 직접 달려 확인한다.
// 12-25: 자막은 일어난 일까지만 말한다. 결론은 달리기가 끝난 뒤 학생이 처음 질문의 답을 골라서 낸다.
// 걷기·점프 물리는 산길(mountain-rules), 방향 버튼은 지도(map-controls), 버튼 모양은 산길 CSS를 그대로 쓴다.
import {createRunner,advanceRunner,obstacleAhead} from './mountain-rules.js';
import {weightCourse,windCourse,createDash,plateAt,weighBall,carryBall,pumpBall,leakAir,fanGust,gustTarget,windStep,syncCourse,reachedGoal,ballGrams,GUST_RANGE,DASH_TEXT} from './air-dash-rules.js';
import {bindDirectionPad,mapKeyDirection} from '../map-controls.js';
import {afterVoice,voiceForText} from '../game-voices.js';
import {announce} from '../ui.js';
import {icon} from '../icons.js';
import {sound,cue,footstep} from '../audio.js';

let sheet;
const stylesheet=()=>sheet??=new Promise((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./run-stage.css',import.meta.url);link.onload=resolve;link.onerror=()=>{sheet=undefined;link.remove();reject(new Error('run-stage.css'));};document.head.append(link);});
const image=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error(src));img.src=src;});
const ART={student:'/assets/student-walk.webp',pump:'/assets/prop-pump.webp',scale:'/assets/prop-scale.webp',fan:'/assets/prop-fan.webp',grass:'/assets/run-stage/trail-grass.webp',rock:'/assets/run-stage/rock-face.webp',stone:'/assets/run-stage/stone-steps.webp',log:'/assets/run-stage/log-bridge.webp',gust:'/assets/visuals/air-gust-v1.webp',cloud:'/assets/run-stage/cloud.webp',backdrop:'/assets/run-stage/mountain-backdrop.webp',ball:'/assets/run-stage/dash-ball.webp',flag:'/assets/run-stage/dash-flag.webp',bush:'/assets/run-stage/dash-bush.webp',gate:'/assets/run-stage/dash-gate.webp',blades:'/assets/run-stage/dash-blades.webp',pinwheel:'/assets/run-stage/pinwheel.webp'};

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
  <div class="run-actions"><button type="button" class="run-record air-dash-act" aria-label="${text.action}">${icon(kind==='weight'?'check':'leaf')}<span>${text.action}</span></button><button type="button" class="run-jump" aria-label="점프">${icon('arrow')}<span>점프</span></button></div>`;
 // 활동 칸이 화면 아래로 이어져도 버튼이 잘리지 않게, 머리말 아래부터 화면 끝까지 덮는다.
 const place=()=>{root.style.top=`${Math.max(0,Math.round(host.getBoundingClientRect().top))}px`;};
 (host.closest('#app')||document.body).append(root);place();
 ctx.signal.addEventListener('abort',()=>{local.abort();root.remove();},{once:true});window.addEventListener('resize',place,{signal});
 const canvas=root.querySelector('canvas'),g=canvas.getContext('2d'),speech=root.querySelector('.run-speech'),meter=root.querySelector('.air-dash-meter'),act=root.querySelector('.air-dash-act');
 let said='',finished=false,facing=1,walk=0,gusts=[],clock=0,cam=0,kick=0,aside=null,turns=(course.pinwheels||[]).map(()=>0);
 const dips=(course.gates||[]).map(()=>0),rise=(course.gates||[]).map(()=>3.8); /* 화면에만 쓰는 부드러운 움직임: 발판이 내려간 깊이, 문이 올라온 높이 */
 // 무게 코스의 행동 버튼은 하나다. 올린 공이 가벼워 문이 덜 열리면 같은 버튼으로 공기를 넣는다.
 const pumping=()=>dash.on!==null&&!dash.open[dash.on],canWeigh=()=>{const i=plateAt(course,runner);return i>=0&&dash.on===null&&!dash.open[i];};
 function say(line,{voice=false}={}){if(line===said)return;said=line;speech.textContent=line;speech.hidden=!line;if(line)announce(line);if(voice)voiceForText(speech,line,signal);}
 function paintMeter(){
  const scales=dash.weighed.map((g,i)=>`${i?'둘째':'첫'} 저울 ${g.toFixed(1)} g`).join(' · ');
  meter.textContent=kind==='weight'?scales||'공을 잴 저울 2개':`놓은 다리 ${dash.spun.length}/${course.pinwheels.length}`;
  Object.assign(root.dataset,{f:runner.f.toFixed(2),y:runner.y.toFixed(2),ground:String(runner.ground),facing:String(facing),air:String(dash.air),spun:String(dash.spun.length),plate:dash.on===null?'':String(dash.on),open:String(dash.open.filter(Boolean).length)});
  const label=pumping()?text.pump:text.action;if(act.getAttribute('aria-label')!==label){act.setAttribute('aria-label',label);act.querySelector('span').textContent=label;}
  act.disabled=finished||(kind==='weight'&&!pumping()&&!canWeigh());
 }
 say(text.intro);paintMeter();

 // 바람개비와 버튼은 실제로 바람이 닿을 때만 함께 강조한다.
 let target=-1;
 function guideWind(){
  target=gustTarget(course,dash,runner,facing);
  const cue=target>=0?'ready':obstacleAhead(runner,course)==='jump'?'jump':
   gustTarget(course,dash,runner,-facing)>=0?'back':'';
  if(root.dataset.cue===cue)return;
  root.dataset.cue=cue;
  if(cue)say(text[cue]);
  else if([text.ready,text.back,text.jump].includes(said))say('');
 }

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
   if(pumping()){pumpBall(course,dash);kick=1;cue('pump');gusts.push({f:course.gates[dash.on].pump+.5,dir:1,life:.35,y:course.gates[dash.on].floor+.7});say(pumping()?text.more:text.open);}
   else if(canWeigh()){weighBall(course,dash,plateAt(course,runner));aside=course.gates[dash.on].f0+.3;sound('measure');say(pumping()?text.light:text.open);}
   syncCourse(course,dash);
  }else{
   gusts.push({f:runner.f+facing*.6,dir:facing,life:0});cue('air');
   const hit=fanGust(course,dash,runner,facing);
   if(hit.length){syncCourse(course,dash);cue('fan',{delay:.15});say(text.spin);}
   else if(root.dataset.cue==='jump')say(text.jump);
   else if(gustTarget(course,dash,runner,-facing)>=0)say(text.back);
   else say(dash.spun.length===course.pinwheels.length?text.cross:text.far);
   guideWind();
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
  const bh=h,bw=bh*art.backdrop.width/art.backdrop.height,shift=cam*u*.25,first=Math.floor(shift/bw)-1;for(let i=first;i<first+Math.ceil(w/bw)+3;i++){const x=i*bw-shift;g.save();if(i%2){g.translate(x+bw,0);g.scale(-1,1);g.drawImage(art.backdrop,0,0,bw,bh);}else g.drawImage(art.backdrop,x,0,bw,bh);g.restore();}
  for(const [cf,cy,s] of [[2,.14,1.6],[14,.08,2],[26,.18,1.4],[40,.1,1.8]]){const x=(cf-cam*.5)*u+w*.33;g.globalAlpha=.9;g.drawImage(art.cloud,x,h*cy,s*u,s*u*.6);g.globalAlpha=1;}
  // 바람개비 기둥은 골짜기 바닥까지 내려간다. 땅과 다리가 그 앞을 가린다.
  course.pinwheels?.forEach(p=>{const k=u*.8/112;g.drawImage(art.pinwheel,106,226,18,90,X(p.f)-9*k,Y(p.y),18*k,h-Y(p.y));});
  for(const p of course.platforms){
   const n=Number(p.id.split('-')[1])-1,top=p.kind==='gate'?course.gates[n].floor:p.kind==='plate'?p.top-dips[n]:p.top,x0=X(p.f0),x1=X(p.f1),y=Y(top);if(x1<0||x0>w)continue;
   const tex=p.kind==='gate'||p.kind==='stone'?art.stone:p.kind==='bridge'?art.log:art.grass;
   if(p.kind!=='bridge'){g.fillStyle=g.createPattern(art.rock,'repeat');g.fillRect(x0,y+u*.25,x1-x0,h-y);}
   g.fillStyle=g.createPattern(tex,'repeat');g.fillRect(x0,y,x1-x0,u*.3);
   if(p.kind==='gate'){g.save();g.beginPath();g.rect(x0-u*.1,0,x1-x0+u*.2,y+2);g.clip();g.drawImage(art.gate,x0-u*.03,y-rise[n]*u,u*1.06,u*3.8);g.restore();} /* 문은 아래로 미끄러져 내려간다 */
   if(p.kind==='bridge'){g.fillStyle='#8a6a43';g.fillRect(x0,y-3,x1-x0,6);}
  }
  if(kind==='weight'){
   course.gates.forEach((c,i)=>{if(c.pump)g.drawImage(art.pump,X(c.pump)-u*.8,Y(c.floor)-u*1.55*(1-kick*.12),u*1.6,u*1.6*(1-kick*.12));if(dash.on!==i)scale(c,i);});
   g.drawImage(art.flag,X(course.goal)-u*.1,Y(1.2)-u*2.35,u*.96,u*2.4);
  }else{
   course.pinwheels.forEach((p,i)=>{
    if(i===target){
     g.save();g.beginPath();g.arc(X(p.f),Y(p.y),u*.93,0,Math.PI*2);
     g.lineWidth=8;g.strokeStyle='#205852';g.stroke();
     g.lineWidth=4;g.strokeStyle='#ffdf68';g.stroke();g.restore();
    }
    pinwheel(X(p.f),Y(p.y),u*.8,turns[i]);
   });
   g.drawImage(art.fan,X(course.goal)-u*.6,Y(2)-u*1.2,u*1.2,u*1.2);
  }
  gusts=gusts.filter(s=>s.life<.7);for(const s of gusts){g.globalAlpha=1-s.life/.7;const x=X(s.f+s.dir*s.life*GUST_RANGE*1.4);g.save();g.translate(x,Y(s.y??runner.y+.9));if(s.dir<0)g.scale(-1,1);g.drawImage(art.gust,-u*.9,-u*.4,u*1.8,u*.8);g.restore();g.globalAlpha=1;}
  // 학생: 걷기 그림 4×4(1행 왼쪽, 2행 오른쪽). 무게 코스에서는 공을 들고 간다.
  const on=plateAt(course,runner),feet=runner.y-(on<0?0:dips[on]),row=facing<0?1:2,col=runner.ground?(walk>0?Math.floor(walk*8)%4:0):1,sw=art.student.width/4,sh=art.student.height/4,size=u*1.7;
  g.drawImage(art.student,col*sw,row*sh,sw,sh,X(runner.f)-size/2,Y(feet)-size*.95,size,size);
  if(dash.on!==null)scale(course.gates[dash.on],dash.on); /* 공을 올린 저울은 학생보다 앞에 보인다 */
  else if(kind==='weight')ball(X(runner.f)+facing*u*.45,Y(feet)-u*.62);
  // 덤불은 학생 앞에 그려 덤불 속을 헤치고 지나가는 것으로 보인다.
  if(course.thorns)for(let f=course.thorns.f0,i=0;f<course.thorns.f1-.4;f+=1.2,i++){const x=X(f)+u*.85;if(x<-u||x>w+u)continue;g.save();g.translate(x,Y(1.2)+u*.08);if(i%2)g.scale(-1,1);g.drawImage(art.bush,-u*.85,-u*1.05,u*1.7,u*1.13);g.restore();}
 }
 // 저울 그림(362칸)의 숫자 칸은 가로 .396 세로 .765, 접시는 세로 .55 자리다.
 function scale(c,i){
  const u=canvas.clientHeight/8,size=u*1.9,x=(c.f1-.83-cam)*u+canvas.clientWidth*.33-size/2,y=canvas.clientHeight*.72-(c.floor-dips[i])*u-size*.94,on=dash.on===i;
  g.drawImage(art.scale,x,y,size,size);if(on)ball(x+size*.48,y+size*.55);
  const text=on?`${ballGrams(dash).toFixed(1)} g`:'0.0 g';let px=size*.125;g.textAlign='center';g.textBaseline='middle';g.font=`700 ${px}px sans-serif`;px*=Math.min(1,size*.38/g.measureText(text).width);g.font=`700 ${px}px sans-serif`;
  g.fillStyle='#7df0d2';g.fillText(text,x+size*.396,y+size*.768);
 }
 // 공기가 빠질수록 공이 작아지고 아래로 처진다.
 function ball(x,bottom){const u=canvas.clientHeight/8,k=dash.air/4,wide=u*(.6+.12*k),tall=wide*(.76+.24*k);g.drawImage(art.ball,x-wide/2,bottom-tall,wide,tall);}
 // 기둥은 땅보다 먼저 그려 두고, 날개만 여기서 돌린다(가운데 단추 111,112).
 function pinwheel(x,y,r,turn){const k=r/112;g.save();g.translate(x,y);g.rotate(turn);g.drawImage(art.blades,-111*k,-112*k,art.blades.width*k,art.blades.height*k);g.restore();}

 // ── 한 프레임 ──
 let last=performance.now();
 function frame(now){
  if(signal.aborted)return;
  const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;for(const s of gusts)s.life+=dt;
  if(!blocked()){
   let dir=0;for(const k of held){if(k.endsWith('left'))dir-=1;if(k.endsWith('right'))dir+=1;}dir=Math.sign(dir);
   if(dir)facing=dir;
   if(kind==='wind')dir=windStep(course,dash,runner,dir);
   /* 공을 올리면 저울 옆으로 비켜서서 숫자가 보이게 한다. 학생이 움직이면 바로 그만둔다 */
   if(aside!==null){const d=aside-runner.f;if(dir||Math.abs(d)<.05)aside=null;else runner.f+=Math.sign(d)*Math.min(Math.abs(d),dt*5);}
   walk=(dir||aside!==null)&&runner.ground?walk+dt:0;
   const events=advanceRunner(runner,{x:0,f:dir,jump:jumpQueued},dt,course);jumpQueued=false;
   if(events.jumped)sound('rotate');if(events.landed&&dir)footstep?.();
   if(events.respawned)say(kind==='weight'?'괜찮아요, 앞 지점에서 다시 가요.':'괜찮아요. 바람개비에 바람을 보내 다리를 놓아요.');
   if(leakAir(course,dash,runner,dt)){cue('air');gusts.push({f:runner.f,dir:-facing,life:.2});say(text.leak);}
   carryBall(course,dash,runner);syncCourse(course,dash);
   if(kind==='weight'&&canWeigh())say(text.step);
   if(kind==='wind')guideWind();
   if(reachedGoal(course,runner)){finished=true;cue('success');say(text.end,{voice:true});afterVoice(3200/(ctx.getPlaybackSpeed?.()||1),()=>{if(!signal.aborted){close();onDone();}});}
  }
  dips.forEach((d,i)=>{dips[i]+=((dash.on===i?.08+dash.air*.06:0)-d)*Math.min(1,dt*6);rise[i]+=(course.platforms.find(p=>p.id===`gate-${i+1}`).top-course.gates[i].floor-rise[i])*Math.min(1,dt*7);});
  turns=turns.map((a,i)=>dash.spun.includes(i)?a+dt*7:a);kick=Math.max(0,kick-dt*4);
  cam+=((runner.f)-cam)*Math.min(1,dt*5);
  draw();paintMeter();
  requestAnimationFrame(frame);
 }
 cam=runner.f;requestAnimationFrame(frame);
 canvas.focus({preventScroll:true});
}
