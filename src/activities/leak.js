import {tracePipe,pipeJoints,leakPull,PIPE_PATTERNS} from '../model.js';
import {prop} from '../ui.js';
import {sound,cue} from '../audio.js';
import {pipeArtwork} from '../pipe-art.js';
import {fanArtwork} from '../device-art.js';
import {SLIP} from '../touch.js';
// 바람 동력소 3번(12-25): 관은 이미 이어져 있는데 이음매 한 곳에서 공기가 새어 팬이 느리다.
// 깃털 끝을 이음매에 대 보고, 흔들린 자리에 마개를 끼우고, 펌프로 공기를 다시 보낸다. 새는 곳은 깃털이 흔들릴 때만 알 수 있다.
export function mountLeak(host,task,ctx){
 const pattern=PIPE_PATTERNS[task.pattern],cells=pattern.types.map((type,i)=>({type,rotation:pattern.solved[i]})),path=tracePipe(cells).path;
 const rings=pipeJoints(cells,path),joints=rings.slice(1,-1); /* 양 끝은 펌프와 팬에 붙은 자리라 새지 않는다. 팬 쪽 끝을 막으면 팬이 멈춰야 맞다(12-26) */
 const joint=value=>Number.isInteger(value)&&value>=0&&value<joints.length?value:null,draft=joint(ctx.draft?.leak)===null?{}:ctx.draft;
 const place=({x,y})=>`--x:${x};--y:${y};--turn:${x===3?90:Number.isInteger(x)?-90:x>2?180:0}deg`; /* 바람은 관 옆으로 나온다: 누운 관은 위로, 선 관은 판 안쪽으로. 팬 쪽 끝 고리(x=3)는 둥근 쪽이 바깥을 본다 */
 const leak=joint(draft.leak)??Math.floor(Math.random()*joints.length);
 let plug=joint(draft.plug),felt=plug!==null,leaks=Number.isInteger(draft.leaks)&&draft.leaks>0?draft.leaks:0;
 let air=plug===null||draft.air===true,tip=null,tool='feather',done=false,timer=0; /* 마개를 끼우면 공기를 멈춰 두었다가 펌프로 다시 보낸다 */
 host.innerHTML=`<div class="flow-layout leak-layout">
  <section class="pipe-panel" aria-label="깃털로 새는 틈을 찾아 막는 바람길">
   <div class="pipe-station">
    <button type="button" class="pipe-end source-end leak-pump" aria-label="펌프로 공기 보내기">${prop('pump')}<span class="pipe-port-label">펌프</span></button>
    <div class="pipe-grid leak-board" role="group" aria-label="펌프부터 팬까지 이어진 관">
     ${cells.map((cell,i)=>`<span class="pipe-cell">${path.includes(i)?pipeArtwork(cell.type,cell.rotation,{flow:true}):''}</span>`).join('')}
     ${rings.map(ring=>`<i class="leak-ring" style="${place(ring)}"></i>`).join('')}
     ${joints.map((spot,i)=>`<button type="button" class="leak-joint" style="${place(spot)}" aria-label="${i+1}번째 이음매"></button>`).join('')}
     <button type="button" class="leak-tool leak-plug" aria-label="마개"><img src="/assets/visuals/leak-plug-v1.webp" alt="" draggable="false"></button>
     <button type="button" class="leak-tool leak-feather" style="--lean:${joints[leak].x>2?-16:16}deg" aria-label="깃털"><img src="/assets/visuals/leak-feather-v1.webp" alt="" draggable="false"></button>
    </div>
    <div class="pipe-end target-end">${fanArtwork('fan-target')}<span class="pipe-port-label">팬</span></div>
   </div>
   <p class="sr-only flow-status" role="status"></p>
  </section>
  <div class="evidence-slot"></div>
 </div>`;
 const layout=host.querySelector('.leak-layout'),board=host.querySelector('.leak-board'),feather=host.querySelector('.leak-feather'),stopper=host.querySelector('.leak-plug'),pump=host.querySelector('.leak-pump'),fan=host.querySelector('.fan-target'),status=host.querySelector('.flow-status'),gap=host.querySelectorAll('.leak-joint')[leak];
 const hints=['깃털 끝을 관 이음매에 천천히 대 봐요. 공기가 새는 곳에서만 깃털이 흔들려요.','펌프 쪽부터 팬 쪽까지 이음매를 차례로 살펴봐요.','깃털이 흔들린 자리에 마개를 끼우고 펌프를 눌러요.'];
 const say=(step,text,next)=>{
  if(!done)ctx.question?.(step,next==='.leak-feather'?'깃털로 공기가 새는 곳을 찾아요.':next==='.leak-pump'?'펌프를 눌러 팬이 도는지 확인해요.':'공기가 새는 곳에 마개를 끼워요.');
  ctx.guide?.(step,text,hints);ctx.nextAction?.(next);
 };
 const guide=()=>{const shaking=feather.classList.contains('is-shaking');return !felt?say('새는 틈 찾기','깃털 끝을 관 이음매에 대 봐요. 공기가 새면 흔들려요.','.leak-feather'):plug===null||tool==='plug'&&air&&!shaking?say('마개 끼우기','깃털이 흔들렸어요. 그 자리에 마개를 끼워요.','.leak-plug'):!air?say('공기 보내기','펌프를 눌러 공기를 다시 보내요.','.leak-pump'):shaking?say('마개 옮기기','깃털이 흔들려요. 마개를 이 자리로 옮겨요.','.leak-plug'):say('다시 찾기','팬이 아직 느려요. 깃털로 한 번 더 찾아봐요.','.leak-feather');};
 const save=()=>ctx.saveDraft({leak,plug,air,leaks});
 const mark=()=>{gap.classList.add('is-found');gap.setAttribute('aria-label',`${leak+1}번째 이음매, 깃털이 흔들린 자리`);}; /* 바람과 점선은 찾은 자리 하나에만 */
 const put=(el,at)=>{el.classList.toggle('is-out',Boolean(at));if(at){el.style.setProperty('--x',at.x.toFixed(3));el.style.setProperty('--y',at.y.toFixed(3));}};
 function paint(){
  layout.classList.toggle('is-weak',air&&!done);layout.classList.toggle('is-strong',done);layout.dataset.tool=tool;
  fan.classList.toggle('is-slow',air&&!done);fan.classList.toggle('device-powered',done);
  feather.setAttribute('aria-pressed',String(tool==='feather'));stopper.setAttribute('aria-pressed',String(tool==='plug'));stopper.setAttribute('aria-disabled',String(!felt));
  put(stopper,plug===null?null:joints[plug]);sense();
 }
 // 깃털 끝이 틈에 가까울수록 크게 흔들린다. 공기를 멈췄거나 틈을 막았으면 흔들리지 않는다.
 function sense(){
  const pull=tip&&air&&!done?leakPull(tip,joints[leak]):0,was=feather.classList.contains('is-shaking');
  feather.classList.toggle('is-shaking',pull>0);feather.style.setProperty('--pull',pull.toFixed(2));
  if(pull>0&&!was){sound('air');status.textContent='깃털이 흔들려요.';felt=true;mark();stopper.setAttribute('aria-disabled','false');guide();}
  else if(!pull&&was){status.textContent='깃털이 가만히 있어요.';if(plug!==null&&air&&!done)guide();} /* 다시 찾은 틈에서 깃털을 떼면 「이 자리」가 사라지므로 안내도 되돌린다 */
 }
 const holdFeather=at=>{tip=at;put(feather,tip);sense();};
 function fit(i){if(done||!felt)return;plug=i;air=false;tool='feather';sound('connect');save();paint();guide();}
 const nearest=({x,y})=>{const d=joints.map(j=>Math.hypot(j.x-x,j.y-y)),i=d.indexOf(Math.min(...d));return d[i]<.6?i:null;};
 const at=(x,y)=>{const r=board.getBoundingClientRect(),cell=r.width/3;return {x:(x-r.left)/cell,y:(y-r.top)/cell};};
 function use(point){ /* 고른 도구를 누른 자리에 놓는다 */
  if(done)return;const i=nearest(point);
  if(tool==='feather'){sound();holdFeather(i===null?point:joints[i]);if(!feather.classList.contains('is-shaking'))status.textContent=air?'깃털이 가만히 있어요.':'공기를 보내면 깃털로 살펴볼 수 있어요.';}
  else if(i!==null)fit(i);
 }
 function pick(next){if(done)return;if(next==='plug'&&!felt){say('새는 틈 찾기','먼저 깃털로 공기가 새는 자리를 찾아요.','.leak-feather');return;}tool=next;sound();paint();if(plug!==null&&air)guide();}
 const take=()=>{plug=null;air=true;save();paint();guide();}; /* 마개를 빼면 공기가 다시 샌다 */
 // 도구를 끄는 동안 그림이 손끝을 따라온다. 이음매 가까이 놓으면 그 이음매에 붙고, 판 밖에 놓으면 제자리로 돌아간다.
 function drag(el,name){
  let hold=null,moved=false;const stop=()=>{hold=null;el.classList.remove('is-held');};
  el.addEventListener('pointerdown',e=>{if(done||hold||e.button!==0||(name==='plug'&&!felt))return;const r=el.getBoundingClientRect();hold={id:e.pointerId,x:e.clientX,y:e.clientY,dx:r.left+r.width/2-e.clientX,dy:(name==='plug'?r.top+r.height/2:r.top)-e.clientY};moved=false;el.setPointerCapture(e.pointerId);},{signal:ctx.signal});
  el.addEventListener('pointermove',e=>{if(!hold||e.pointerId!==hold.id)return;if(!moved&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)<=SLIP)return;if(!moved){moved=true;tool=name;el.classList.add('is-held');if(name==='plug'&&plug!==null){plug=null;air=false;}paint();}const point=at(e.clientX+hold.dx,e.clientY+hold.dy);if(name==='feather')holdFeather(point);else put(el,point);},{signal:ctx.signal});
  el.addEventListener('pointerup',e=>{if(e.pointerId!==hold?.id)return;const point=at(e.clientX+hold.dx,e.clientY+hold.dy),i=nearest(point);stop();if(!moved)return;if(name==='plug'){if(i===null)take();else fit(i);}else holdFeather(point.x<-.35||point.x>3.35||point.y<-.35||point.y>3.35?null:i===null?point:joints[i]);},{signal:ctx.signal});
  for(const type of ['pointercancel','lostpointercapture'])el.addEventListener(type,e=>{if(e.pointerId!==hold?.id)return;stop();if(name==='plug'&&moved)take();else paint();},{signal:ctx.signal});
  el.addEventListener('click',e=>{e.stopPropagation();if(moved){moved=false;return;}if(name==='feather'&&tip&&e.detail){const spot=tool==='plug'&&el.classList.contains('is-shaking')?tip:at(e.clientX,e.clientY);if(nearest(spot)!==null){use(spot);return;}}pick(name);}); /* 관 위의 깃털은 뒤에 가려진 이음매를 누른 것으로 보고, 마개를 들고 흔들리는 깃털을 누르면 깃털 끝이 닿은 이음매로 본다 */
 }
 drag(feather,'feather');drag(stopper,'plug');
 board.addEventListener('click',e=>{const i=[...board.querySelectorAll('.leak-joint')].indexOf(e.target.closest('.leak-joint'));use(i<0?at(e.clientX,e.clientY):joints[i]);});
 pump.addEventListener('click',()=>{
  if(done||ctx.signal.aborted)return;sound('pump');pump.classList.remove('is-pumping');void pump.offsetWidth;pump.classList.add('is-pumping');
  if(air)return; /* 이미 공기를 보내고 있다 */
  air=true;
  if(plug!==leak){leaks++;save();paint();guide();status.textContent='팬이 아직 느리게 돌아요.';return;}
  done=true;tool='';holdFeather(null);paint();say('다 막았어요','팬이 빨라졌어요!',[]);status.textContent='팬이 빨라졌어요.';for(const b of layout.querySelectorAll('.leak-pump,.leak-joint,.leak-tool'))b.disabled=true;cue('fan');cue('success',{delay:.35});
  timer=setTimeout(()=>{if(!ctx.signal.aborted)ctx.complete(task.why,{path,leak,plug,attempts:leaks+1,firstTry:leaks===0});},1400/(ctx.getPlaybackSpeed?.()||1));
 });
 // 자동재생은 할 일만 짚어 주고 틈을 대신 찾지 않는다.
 ctx.playback?.({steps:()=>done?[]:[{label:'공기가 관을 지나 팬까지 가요.',target:'.leak-board',run:()=>{},wait:900},{label:'깃털로 새는 틈을 직접 찾아 막아요.',target:'.leak-feather',run:()=>false,wait:900}],onStop:()=>{if(!done)guide();}});
 ctx.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
 if(felt)mark();
 paint();guide();
}
