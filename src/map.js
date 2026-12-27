import { createMapCamera, bindMapCameraPointer, mapLabelGuard } from './map-camera.js';
import { mountMapEncounters } from './map-encounters.js';
import { encounterLook,encounterStage,loadEncounterActor,drawEncounterActor } from './map-encounter-theme.js';
import { buildingReveal, paintRestoredBuildings, restorationZones } from './building-restoration.js';
import { drawMapSprite } from './map-sprite.js';
import {loadAirshipArt,createFlight,stepFlight,drawFlight,drawPad,createTubes,createSpinners,drawRestoreSparkles,drawFountain,onFountain,mountVillainBase,mountVehicles} from './map-airship.js';
import { narration, voiceForText } from './game-voices.js';
import { voiceLines } from './voice-lines.js';
import {mountRepair} from './map-repair.js';
import {STAGES} from './data.js';
import {isStageOpen,completeStage} from './model.js';
import {canStand,findPath,movePoint,distance,validateMap} from './navigation.js';
import {button,announce} from './ui.js';
import {icon} from './icons.js';
import {sound,cue,preloadCues,footstep,preloadFootsteps,stageOpened} from './audio.js';
import {awardRewardCards,rewardCardDue,bindRewardSound} from './map-reward-cards.js';
// Swing on the press; the hit lands on the flinch peak (~90 ms); the third hit lets the air out as the villain shrinks away.
const encounterTone=(kind,hits)=>kind==='hit'?cue('hit',{delay:.09,rate:hits===2?.9:1}):kind==='finish'?(cue('finish',{delay:.09}),cue('exit',{delay:.3})):cue(kind);
// Achievement card cues (map-reward-cards.js) go through the same cue player.
bindRewardSound(cue);
// One voice at a time: a villain's short reaction never cuts another speaker. It waits up to 2 s for that line to end,
// otherwise it is skipped (the bubble still shows). A guide line that arrives while a villain speaks waits the same way.
const VILLAIN='바람 훼방꾼',isVillain=id=>voiceLines.find(l=>l.id===id)?.speaker===VILLAIN;
function afterVoice(ready,go,signal,skip=false){const until=performance.now()+2000;(function check(){if(signal.aborted)return;if(ready())go();else if(performance.now()<until)setTimeout(check,100);else if(!skip)go();})();}
// How a tapped facility is reached. It lasts for the session and is never saved.
let vehicle='balloon';
export function mountMap(host,ctx,[geometry,background,student,soli,atlas]){
 if(ctx.signal.aborted)return;
 const map=validateMap(geometry);
 if(background.naturalWidth!==map.width||background.naturalHeight!==map.height)throw new Error('배경 크기');
 host.innerHTML=`
  <canvas class="map-canvas" tabindex="0" aria-label="연구 마을. 시설 이름을 누르면 열기구로 날아가요. 길을 누르거나 방향키와 WASD로 걸어요. 시설 앞에서 Enter로 들어가요."></canvas>
  <div class="map-labels"></div>
  <section class="map-next-card map-destination" aria-label="지도 보기와 목적지">
   <div class="map-camera-actions" role="group" aria-label="지도 보기">
    <button class="map-tool map-recenter" aria-label="내 위치로" title="내 위치로" hidden>${icon('target')}</button>
    <button class="map-tool map-overview" aria-label="지도 전체 보기" title="지도 전체 보기" aria-pressed="false">${icon('fit')}</button>
    <button class="map-tool map-hand" aria-label="손으로 지도 이동" title="손으로 지도 이동" aria-pressed="false">${icon('hand')}</button>
   </div>
   <button class="map-next button gold"></button>
  </section>
  <button class="map-companion" aria-label="솔이에게 지도 힌트 받기" aria-expanded="false" aria-controls="map-speech"><span aria-hidden="true">?</span></button>
  <div class="map-speech" id="map-speech" hidden></div>`;
 if(ctx.save.settings.adminUnlockAll||STAGES.some(s=>completeStage(ctx.save,s.id)))mountRepair(host,{signal:ctx.signal,state:ctx.save,save:()=>ctx.persist(),preview:ctx.save.settings.adminUnlockAll,available:STAGES.map((s,i)=>({id:i,label:s.name,stage:s.id})).filter(s=>ctx.save.settings.adminUnlockAll||completeStage(ctx.save,s.stage))});
 const canvas=host.querySelector('canvas'),g=canvas.getContext('2d'),next=host.querySelector('.map-next'),speech=host.querySelector('.map-speech'),companion=host.querySelector('.map-companion');
 const returnBuilding=map.buildings.find(b=>b.id===ctx.returnFrom);let position=returnBuilding?{x:returnBuilding.return[0],y:returnBuilding.return[1]}:{...map.spawn};if(!canStand(map,position))position={...map.spawn};
 let follower={x:position.x-34,y:position.y+17},trail=[{...position}],path=[],goal=null,flight=null,lift=0,dir=0,walking=false,time=0,lastTime=0,frame=0,width=0,height=0,scale=1,cam={x:0,y:0},entered=false,stepWait=0;
 const held=new Set(),reduced=ctx.save.settings.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const camera=createMapCamera({width:map.width,height:map.height,baseZoom:w=>w<1000?1.1:1.2,focusY:.53,reduced:()=>ctx.save.settings.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches});
 // An open achievement card or card album makes #app inert: keys, the direction pad and the camera wait like under a dialog.
 const blocked=()=>entered||document.hidden||!!document.querySelector('dialog[open]')||!!host.querySelector('.map-repair[open]')||!!host.closest('[inert]');
 // 시설마다 다른 주민이 문 옆에 서 있다(악당은 문 바깥 마당, 주민은 문 옆 반대쪽).
 const residents=new Map(map.buildings.filter(b=>STAGES.some(s=>s.id===b.id)).map(b=>{const image=new Image();image.src=`/assets/map-residents/${b.id}.webp`;const [x,y]=b.return,[ex,ey]=map.nodes[b.entry],d=Math.hypot(x-ex,y-ey)||1,dx=(x-ex)/d,dy=(y-ey)/d;const options=[{x:ex-dy*40+dx*4,y:ey+dx*40+dy*4},{x:ex+dy*40+dx*4,y:ey-dx*40+dy*4}];return [b.id,{image,point:options.find(p=>canStand(map,p))??options[0]}];}));
 const encounterStages=ctx.save.settings.adminUnlockAll?[]:STAGES.flatMap((s,i)=>{
  const b=map.buildings.find(b=>b.id===s.id);
  if(!b||!completeStage(ctx.save,s.id))return [];
  const [x,y]=b.return,[ex,ey]=map.nodes[b.entry],distanceFromDoor=Math.hypot(x-ex,y-ey);
  // Patrol on the yard beside the road, clear of Soli and the returning researcher.
  const dx=(x-ex)/distanceFromDoor,dy=(y-ey)/distanceFromDoor;
  const candidates=[{x:x+dx*38-dy*18,y:y+dy*38+dx*18},{x:x+dx*38+dy*18,y:y+dy*38-dx*18},{x:x+dx*34,y:y+dy*34}];
  const p=candidates.find(p=>canStand(map,p))??{x,y};
  return [{...encounterStage(i,s.id,s.name,p),patrolRadius:18}];
 });
 const restoredIds=ctx.takeRestorations?.()??[];
 const airship=loadAirshipArt(),spinners=createSpinners(),tubes=createTubes(map),zones=restorationZones(map.width,map.height),defeated=()=>STAGES.filter(s=>ctx.save.mapHits?.[s.id]===3).length;
 mountVehicles(host,{current:()=>vehicle,choose:v=>{vehicle=v;sound();announce(v==='boots'?'걸어서 이동해요. 시설 이름을 누르면 길을 따라 걸어가요.':'열기구로 이동해요. 시설 이름을 누르면 날아가요.');},signal:ctx.signal});
 const villainBase=mountVillainBase(host,{defeated:defeated(),still:()=>reduced,signal:ctx.signal});
 const encounters=mountMapEncounters({requiredFoes:0,host,clearStage:()=>restoredIds.filter(id=>id!=='core').at(-1),stages:encounterStages,progress:ctx.save.mapHits,
  // A villain's third hit wins its achievement card: it opens once the exit has played, or after a dialog that opened meanwhile.
  // The card is marked before the save is announced, so the header keeps its slot empty until the card lands.
  // The card also waits for the villain's exit line to finish (at most 6 s), so the reveal never talks over it.
  onSave:patch=>{
   const before=ctx.save.mapHits,lineCap=performance.now()+6000;
   ctx.save.mapHits={...before,...patch};
   const gone=defeated();
   setTimeout(()=>{if(!ctx.signal.aborted)villainBase.set(gone);},reduced?0:450);
   awardRewardCards(before,ctx.save.mapHits,{delay:reduced?520:760,hits:()=>ctx.save.mapHits,state:()=>{
    if(ctx.signal.aborted)return 'gone';
    if(document.querySelector('dialog[open]'))return 'wait';
    const talking=narration.state.status==='playing'&&isVillain(narration.state.id);
    return performance.now()<lineCap&&(talking||encounters.farewellPending())?'wait':'open';
   }});
   ctx.persist();
  },
  // A card that is due holds the villains, so the all-villains finale always follows the card.
  blocked,cardDue:rewardCardDue,reduced:()=>reduced,tone:encounterTone,speaking:text=>narration.state.status==='playing'&&voiceLines.find(l=>l.id===narration.state.id)?.text===text,voice:text=>{const line=voiceLines.find(l=>l.text===text);if(!line)return;const free=()=>narration.state.status!=='playing'||isVillain(narration.state.id),say=()=>afterVoice(free,()=>narration.play(line.id),ctx.signal,true);
   // The exit line starts 300 ms after the third hit lands (the hit cue sits 90 ms after the press).
   if(encounterStages.some(s=>s.finish===text))setTimeout(say,390);else say();},reach:95,contact:24,canPatrol:p=>canStand(map,p),...encounterLook});
 if(encounterStages.length)preloadCues();
 preloadFootsteps();
 const heroPose=encounterStages.length?loadEncounterActor('hero'):null,allyPose=encounterStages.length?loadEncounterActor('ally'):null;
 const reveal=buildingReveal(reduced,restoredIds);
 const isRestored=id=>id==='core'?ctx.save.finaleCompleted:completeStage(ctx.save,id);
 const landscape=document.createElement('canvas');landscape.width=map.width;landscape.height=map.height;
 const land=landscape.getContext('2d');let lastRestoration=null;
 const guardLabels=mapLabelGuard(host,'.building-label','.map-encounter-body,.global-controls button,.villain-gauge,.map-vehicles button,.map-tool,.map-next,.map-companion,.map-speech,.map-repair[open],.map-repair summary');
 host.addEventListener('toggle',event=>{if(event.target.matches('.map-repair'))guardLabels();},{capture:true,signal:ctx.signal});
 const labels=new Map();const completed=()=>STAGES.filter(s=>completeStage(ctx.save,s.id)).length;
 const allDone=()=>completed()===5;
 const nextId=()=>STAGES.find(s=>!completeStage(ctx.save,s.id))?.id||'core';
 // The facility (or the core) that a just-finished stage opens gets one open-and-sparkle once the map settles.
 // restoredIds hold only this session's first completions and are taken once, so a redraw, reload or revisit stays quiet.
 const opened=ctx.save.settings.adminUnlockAll?[]:restoredIds.map(id=>STAGES.findIndex(s=>s.id===id)).filter(i=>i>=0&&(i+1<STAGES.length?isStageOpen(ctx.save,i+1)&&!completeStage(ctx.save,STAGES[i+1].id):allDone()&&!ctx.save.finaleCompleted));
 if(opened.length){let timer=setTimeout(function ring(){if(ctx.signal.aborted)return;if(blocked()||narration.state.status==='playing')timer=setTimeout(ring,300);else stageOpened();},900);ctx.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});} // 12-22: 열림 소리는 대사(악당 첫마디)가 끝난 뒤에 낸다
 function hint(text,recordedText=text){speech.textContent=text;speech.hidden=false;companion.setAttribute('aria-expanded','true');guardLabels();announce(text);const free=()=>!(narration.state.status==='playing'&&isVillain(narration.state.id));afterVoice(free,()=>{if(speech.textContent===text&&!speech.hidden)voiceForText(speech,recordedText,ctx.signal);},ctx.signal);}
 function hideHint(){speech.hidden=true;companion.setAttribute('aria-expanded','false');guardLabels();}
 function guideBusy(busy){
  if(busy===next.hasAttribute('aria-busy'))return;
  if(busy){next.setAttribute('aria-busy','true');next.setAttribute('aria-disabled','true');next.textContent=flight?'열기구로 이동 중…':'길을 따라 이동 중…';}
  else{next.removeAttribute('aria-busy');next.removeAttribute('aria-disabled');next.innerHTML=nextLabel;}
 }
 // A balloon ride is never cut short: it only pauses under a dialog and always lands at the door.
 function cancelRoute(){if(flight)return;path=[];goal=null;guideBusy(false);}
 function canVisit(id){return id==='core'?allDone()||ctx.save.settings.adminUnlockAll:isStageOpen(ctx.save,STAGES.findIndex(s=>s.id===id));}
 function routeTo(id,guided=false){
  if(flight||entered||document.hidden||document.querySelector('dialog[open]')||host.querySelector('.map-repair[open]')||(guided&&next.hasAttribute('aria-busy')))return;
  cancelRoute();
  if(!canVisit(id)){tryEnter(id);return;}
  const b=map.buildings.find(b=>b.id===id),[x,y]=map.nodes[b.entry],walk=vehicle==='boots'?findPath(map,position,{x,y}):null;
  if(vehicle==='boots'&&!walk){hint('그곳까지 갈 길을 찾지 못했어요. 흙길이나 다른 입구를 눌러 보아요.');return;}
  held.clear();hideHint();narration.stop();follow();
  syncTools();sound();
  if(reduced){position={x,y};tryEnter(id);return;}
  if(walk){path=walk;goal=id;if(guided)guideBusy(true);canvas.focus({preventScroll:true});return;}
  flight=createFlight(position,{x,y},id);guideBusy(true);announce(`열기구를 타고 ${b.id==='core'?'중앙 공기 코어':STAGES.find(s=>s.id===id).name}로 날아가요.`);
  canvas.focus({preventScroll:true});
 }
 function tryEnter(id){if(entered)return;cancelRoute();const index=STAGES.findIndex(s=>s.id===id),allowed=canVisit(id);
  if(!allowed){
   const previous=id==='core'?'다섯 시설의 의뢰':STAGES[index-1].name+'의 의뢰';
   const recorded=voiceLines.find(line=>line.id===`map-locked-${id}`);
   hint(`먼저 ${previous}를 마쳐요.`,recorded?.text);
   return;
  }
  entered=true;ctx.enter(id);
 }
 const teacher=ctx.save.settings.adminUnlockAll===true,target=STAGES.find(s=>s.id===nextId()),targetName=target?.name||'중앙 공기 코어';
 const mapLabels=host.querySelector('.map-labels');
 map.buildings.forEach(b=>{
  const index=STAGES.findIndex(s=>s.id===b.id),stage=STAGES[index],name=stage?.name||'중앙 공기 코어';
  const done=stage?completeStage(ctx.save,b.id):ctx.save.finaleCompleted;
  const open=canVisit(b.id),current=b.id===nextId()&&!ctx.save.finaleCompleted;
  // Every facility keeps its name; the state is the small icon in front (the door pad shows where to go next).
  const contents=`${done?icon('check'):open?'':icon('lock')}<span>${name}</span>`;
  const label=button(contents,()=>routeTo(b.id,current),`building-label ${done?'restored':open?'open':'locked'}${current?' current':''}`);
  label.setAttribute('aria-label',`${name} · ${done?'복구됨, 가기':open?'가기':'잠김 안내'}`);
  label.title=name;
  mapLabels.append(label);
  labels.set(b.id,label);
 });
 next.hidden=ctx.save.finaleCompleted;
 next.classList.toggle('map-next-cue',!teacher);
 const nextLabel=teacher?`${targetName} 바로 입장 ${icon('skip')}`:`${targetName}로 가기 ${icon('arrow')}`;
 next.innerHTML=nextLabel;
 next.onclick=()=>{if(flight)return;if(teacher&&!ctx.save.finaleCompleted){const b=map.buildings.find(b=>b.id===nextId());position={x:map.nodes[b.entry][0],y:map.nodes[b.entry][1]};path=[];sound();tryEnter(b.id);return;}routeTo(nextId(),true);};
 const handButton=host.querySelector('.map-hand'),overviewButton=host.querySelector('.map-overview'),recenter=host.querySelector('.map-recenter');
 function syncTools(){
  const hand=camera.mode==='hand',overview=camera.mode==='overview';
  handButton.setAttribute('aria-pressed',String(hand));overviewButton.setAttribute('aria-pressed',String(overview));
  overviewButton.setAttribute('aria-label',overview?'이전 지도 보기':'지도 전체 보기');overviewButton.title=overviewButton.getAttribute('aria-label');
  recenter.hidden=!hand;canvas.classList.toggle('hand-on',hand);
 }
 function follow(){clearPointer();if(camera.mode!=='follow'){camera.follow(position);syncTools();}}
 handButton.onclick=()=>{if(blocked())return;clearPointer();cancelRoute();held.clear();camera.hand(position);sound();syncTools();announce(camera.mode==='hand'?'손 모드예요. 지도를 끌어서 둘러봐요.':'걷기 모드예요. 길을 누르면 걸어가요.');};
 overviewButton.onclick=()=>{if(blocked())return;clearPointer();cancelRoute();held.clear();camera.overview(position);sound();syncTools();};
 recenter.onclick=()=>{clearPointer();cancelRoute();follow();canvas.focus({preventScroll:true});};
 companion.onclick=()=>{cancelRoute();if(!speech.hidden){hideHint();if(!isVillain(narration.state.id))narration.stop();return;}hint(ctx.save.finaleCompleted?'복구된 시설에 들어가 다시 탐구할 수 있어요.':`다음은 ${targetName}예요. 시설 이름이나 흙길을 누르면 같이 걸어가요. 방향키로도 걸을 수 있어요.`);};
 const onKey=e=>{if(e.type==='keyup'){held.delete(e.code);return;}if(flight||blocked()||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;const keys={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};if(keys[e.code]){e.preventDefault();cancelRoute();follow();held.add(e.code);}if(e.code==='Enter'&&e.type==='keydown'&&!e.repeat&&!e.target.closest('button,a')){const b=map.buildings.find(b=>distance(position,{x:map.nodes[b.entry][0],y:map.nodes[b.entry][1]})<48);if(b)tryEnter(b.id);}};
 window.addEventListener('keydown',onKey,{signal:ctx.signal});window.addEventListener('keyup',onKey,{signal:ctx.signal});
 window.addEventListener('blur',()=>{held.clear();cancelRoute();},{signal:ctx.signal});document.addEventListener('visibilitychange',()=>{held.clear();cancelRoute();lastTime=0;},{signal:ctx.signal});
 function walkTo(e){
  if(flight)return;cancelRoute();const rect=canvas.getBoundingClientRect(),target=camera.world({x:e.clientX-rect.left,y:e.clientY-rect.top});
  // A tap on the fountain itself walks to its front edge, where the walker stays in view.
  if(map.fountain&&onFountain(map.fountain,target))target.y=map.fountain.y+map.fountain.ry+2;
  const result=findPath(map,position,target);
  if(result){path=result;goal=null;held.clear();hideHint();narration.stop();follow();if(reduced){position=result.at(-1);path=[];}}
  else hint('그곳은 걸을 수 없어요. 밝은 흙길이나 시설 이름을 눌러 주세요.');
  canvas.focus({preventScroll:true});
 }
 const clearPointer=bindMapCameraPointer(host,{camera,player:()=>position,blocked,signal:ctx.signal,
  control:el=>!!el.closest('.map-vehicles,.map-next-card,.map-companion,.map-speech,.map-repair,.map-encounter-attack'),
  onStart(){cancelRoute();held.clear();hideHint();narration.stop();},
  onMove:syncTools,onTap:e=>{if(e.target!==canvas)return;if(camera.mode!=='hand')walkTo(e);else canvas.focus({preventScroll:true});}
 });
 function resize(){width=host.clientWidth;height=host.clientHeight;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);g.setTransform(dpr,0,0,dpr,0,0);camera.resize(width,height,position);}
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 // Scale the full image from the ground contact, so both facing directions keep the paws on the path.
 const soliPivot={x:.31,y:.975},soliHeight=63;
 function drawSoli(p,pose){
  if(drawEncounterActor(g,allyPose,{x:p.x*scale-cam.x,y:p.y*scale-cam.y},63*scale,pose?{...pose,dx:pose.dx*scale}:null))return;
  const h=soliHeight*scale/soliPivot.y,w=h*soli.naturalWidth/soli.naturalHeight;
  const bob=walking&&!reduced?Math.sin(time*15)*3:0;
  g.save();g.translate(p.x*scale-cam.x,p.y*scale-cam.y+bob);
  if(dir===1)g.scale(-1,1);
  g.imageSmoothingEnabled=true;drawMapSprite(g,soli,0,0,soli.naturalWidth,soli.naturalHeight,-w*soliPivot.x,-h*soliPivot.y,w,h);
  g.restore();
 }
 function drawStudent(p,pose){
  if(drawEncounterActor(g,heroPose,{x:p.x*scale-cam.x,y:p.y*scale-cam.y},91*scale,pose?{...pose,dx:pose.dx*scale}:null))return;
  const f=atlas.atlas.student.frames[dir*4+(walking&&!reduced?Math.floor(time*8)%4:0)],factor=91/f.pivotY;
  const x=p.x*scale-cam.x-f.pivotX*factor*scale,y=p.y*scale-cam.y-f.pivotY*factor*scale;
  drawMapSprite(g,student,f.left,f.top,f.width,f.height,x,y,f.width*factor*scale,f.height*factor*scale);
 }
 // The plaza fountain's pinwheel turns faster with every restored facility (still when motion is reduced).
 const fountain=map.fountain,fountainWind=.7*completed();let fountainTurn=0;
 let lastLabelView='',lastGuard=0;
 function draw(now){if(ctx.signal.aborted)return;const dt=lastTime?Math.min((now-lastTime)/1000,.04):0;lastTime=now;time+=dt;
  const paused=Boolean(document.querySelector('dialog[open]')||host.querySelector('.map-repair[open]')||host.closest('[inert]'))||document.hidden;
  if(paused){held.clear();cancelRoute();walking=false;stepWait=0;}else{
   const before={...position};let dx=0,dy=0;
   if(flight){const p=stepFlight(flight,dt);position={x:p.x,y:p.y};lift=p.lift;walking=false;stepWait=0;if(flight.t>=1){const id=flight.id;flight=null;lift=0;held.clear();follower={x:position.x-34,y:position.y+17};trail=[{...position}];guideBusy(false);tryEnter(id);}}
   else{for(const code of held){if(['ArrowUp','KeyW','up'].includes(code))dy--;if(['ArrowDown','KeyS','down'].includes(code))dy++;if(['ArrowLeft','KeyA','left'].includes(code))dx--;if(['ArrowRight','KeyD','right'].includes(code))dx++;}
   if(dx||dy){const length=Math.hypot(dx,dy);position=movePoint(map,position,dx/length*185*dt,dy/length*185*dt);}
   else if(path.length){const target=path[0],d=distance(position,target);if(d<5){position={...target};path.shift();}else position=movePoint(map,position,(target.x-position.x)/d*185*dt,(target.y-position.y)/d*185*dt);}
   walking=!flight&&!lift&&distance(before,position)>.05;
   // Footsteps every 0.3 s while the walker really moves (held keys, pad or a tapped route); none when a wall stops it.
   if(walking){stepWait-=dt;if(stepWait<=0){stepWait=.3;footstep();}}else stepWait=0;
   if(walking){const dx=position.x-before.x,dy=position.y-before.y;dir=Math.abs(dx)>Math.abs(dy)?dx>0?2:1:dy>0?0:3;if(distance(trail.at(-1),position)>5)trail.push({...position});if(trail.length>80)trail.shift();let d=0,target=trail[0];for(let i=trail.length-1;i>0;i--){d+=distance(trail[i],trail[i-1]);if(d>59){target=trail[i-1];break;}}follower={...target};}
   }
   if(goal&&!path.length){const b=map.buildings.find(b=>b.id===goal);if(distance(position,{x:map.nodes[b.entry][0],y:map.nodes[b.entry][1]})<35)tryEnter(goal);else cancelRoute();}
   if(entered||ctx.signal.aborted)return;
  }
  if(!paused)camera.update(position,dt);
  scale=camera.scale;cam.x=-camera.x;cam.y=-camera.y;
  g.clearRect(0,0,width,height);g.imageSmoothingEnabled=false;const progress=reveal(now),key=restoredIds.map(id=>progress(id)).join('|');
  if(key!==lastRestoration){land.clearRect(0,0,map.width,map.height);paintRestoredBuildings(land,{width:map.width,height:map.height,completed:isRestored,progress,background});lastRestoration=key;}
  g.drawImage(background,-cam.x,-cam.y,map.width*scale,map.height*scale);g.drawImage(landscape,-cam.x,-cam.y,map.width*scale,map.height*scale);
  const project=p=>({x:p.x*scale-cam.x,y:p.y*scale-cam.y});
  tubes(g,airship,{project,scale,time,restored:isRestored,still:reduced,cam});
  spinners(g,airship,{background,landscape,project,scale,dt:paused?0:dt,time,restored:isRestored,amount:progress,cam,size:map,still:reduced});
  drawRestoreSparkles(g,airship,{zones,amount:id=>restoredIds.includes(id)?progress(id):1,project,scale,time});
  villainBase.draw(g,airship,{project,scale,now});
  for(const b of map.buildings){const done=b.id==='core'?ctx.save.finaleCompleted:completeStage(ctx.save,b.id);if(done||b.id===nextId()){const [x,y]=map.nodes[b.entry];if(!(flight&&flight.id===b.id))drawPad(g,airship,project({x,y}),scale,{lit:!done,time,still:reduced});}const resident=residents.get(b.id);if(resident?.image.complete&&resident.image.naturalWidth){const h=66*scale,w=h*resident.image.naturalWidth/resident.image.naturalHeight,bob=reduced?0:Math.sin(time*2.2+b.label[0])*1.6*scale,px=resident.point.x*scale-cam.x,py=resident.point.y*scale-cam.y;g.save();g.globalAlpha=.28;g.fillStyle='#1d2b22';g.beginPath();g.ellipse(px,py,w*.34,5*scale,0,0,Math.PI*2);g.fill();g.restore();g.drawImage(resident.image,px-w/2,py-h+bob,w,h);}const label=labels.get(b.id),lx=b.label[0]*scale-cam.x,ly=b.label[1]*scale-cam.y;label.style.visibility=lx<-60||lx>width+60||ly<-60||ly>height+60?'hidden':'';label.style.left=`${Math.max(86,Math.min(width-86,lx))}px`;label.style.top=`${Math.max(Math.max(98,villainBase.bottom()+28),Math.min(height-(width<600?254:150),ly))}px`;}
  const riding=Boolean(flight);
  if(companion.hidden!==riding)companion.hidden=riding;
  const reactions=encounters.update({hero:riding?null:position,ally:riding?null:follower,project,scale,now});
  // Whoever stands lower on the map is drawn later: walkers pass behind the fountain or in front of it. The balloon flies over it.
  if(!paused&&!reduced)fountainTurn+=dt*fountainWind;
  const layers=[[position.y,()=>drawStudent(position,reactions.hero)],[follower.y,()=>drawSoli(follower,reactions.ally)]];
  const plaza=()=>fountain&&drawFountain(g,airship,fountain,{project,scale,angle:fountainTurn});
  if(riding)plaza();else if(fountain)layers.push([fountain.y,plaza]);
  if(!(riding&&drawFlight(g,airship,{flight,lift,project,position,scale,time,still:reduced})))layers.sort((a,b)=>a[0]-b[0]).forEach(layer=>layer[1]());
  const labelView=`${width},${height},${scale},${cam.x},${cam.y}`;
  // Villains patrol while the view stands still, so the label check also runs twice a second.
  if(lastLabelView!==labelView||now-lastGuard>500){lastLabelView=labelView;lastGuard=now;guardLabels();}
  const sx=follower.x*scale-cam.x,sy=follower.y*scale-cam.y;
  companion.style.left=`${Math.max(24,Math.min(width-24,sx-26))}px`;
  companion.style.top=`${Math.max(100,Math.min(height-24,sy-soliHeight*scale+3))}px`;
  speech.style.left=`${Math.max(14,Math.min(width-280,sx+30))}px`;
  speech.style.top=`${Math.max(80,Math.min(height-160,sy-140))}px`;
  frame=requestAnimationFrame(draw);
 }
 frame=requestAnimationFrame(draw);ctx.signal.addEventListener('abort',()=>{encounters.destroy();cancelAnimationFrame(frame);ro.disconnect();held.clear();},{once:true});
}
