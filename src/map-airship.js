// Map-only rewards for the gas city: balloon rides, glass delivery tubes, spinning fans and the balloon villain's base.
// Nothing here changes learning progress. It reads stage completion and the existing villain hit record (mapHits).
// Everything visible is pixel art from /assets/map-airship/; the canvas only places, moves, fades and lights it.
const art='/assets/map-airship/';
const NAMES=['balloon','flame','base','base-sag','base-deflated','puff-a','puff-b','plug','sparkle','tube','joint','capsule','pinwheel','pole','pad','dot','fountain'];
const ready=image=>image?.complete&&image.naturalWidth>0;
const canFilter=g=>'filter' in g;
const clamp01=v=>Math.min(1,Math.max(0,v));
export function loadAirshipArt(){
 return Object.fromEntries(NAMES.map(name=>{const image=new Image();image.decoding='async';image.src=`${art}${name}.webp`;return [name,image];}));
}
// Draw a sprite by its height, anchored at (ax, ay) of its box.
function sprite(g,image,x,y,h,{ax=.5,ay=1,rot=0,alpha=1,sx=1,sy=1}={}){
 if(!ready(image)||alpha<=0)return;
 const w=h*image.naturalWidth/image.naturalHeight;
 g.save();g.globalAlpha*=alpha;g.translate(x,y);if(rot)g.rotate(rot);g.scale(sx,sy);g.drawImage(image,-w*ax,-h*ay,w,h);g.restore();
}
function shadow(g,x,y,rx,ry,alpha){g.save();g.globalAlpha=alpha;g.fillStyle='#1d2b22';g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();g.restore();}

// A ride is a fixed straight air route from where the learner stands to the facility door, eased at both ends.
export function createFlight(from,to,id){
 const length=Math.hypot(to.x-from.x,to.y-from.y);
 return {id,from:{...from},to:{...to},t:0,duration:Math.min(3,Math.max(1.5,length/300))};
}
export function stepFlight(flight,dt){
 flight.t=Math.min(1,flight.t+dt/flight.duration);
 const t=flight.t,e=t<.5?2*t*t:1-(-2*t+2)**2/2;
 return {x:flight.from.x+(flight.to.x-flight.from.x)*e,y:flight.from.y+(flight.to.y-flight.from.y)*e,lift:Math.sin(t*Math.PI)**.6};
}
// The landing pad at a facility door: lit and breathing for the next destination, plain where the work is done.
export function drawPad(g,images,p,scale,{lit=false,time=0,still=false}={}){
 const pulse=lit&&!still?Math.sin(time*4):0;
 g.save();if(lit){g.shadowColor='#ffe08a';g.shadowBlur=(14+6*pulse)*scale;}
 sprite(g,images.pad,p.x,p.y,40*scale*(1+.05*pulse),{ay:.5,alpha:lit?1:.82});
 g.restore();
}
// Dotted route, puffs at take-off and landing, then the balloon with its burner flame. Returns false until the art has loaded.
export function drawFlight(g,images,{flight,lift,project,position,scale,time,still}){
 if(!ready(images.balloon))return false;
 const p=project(position),end=project(flight.to),t=flight.t;
 const length=Math.hypot(flight.to.x-position.x,flight.to.y-position.y),steps=Math.floor(length/30);
 for(let i=1;i<steps;i++){const k=i/steps;sprite(g,images.dot,p.x+(end.x-p.x)*k,p.y+(end.y-p.y)*k-4*scale,15*scale,{ay:.5,alpha:.7+.3*Math.sin(time*6-i*.9)**2});}
 drawPad(g,images,end,scale,{lit:true,time,still});
 // Two beats at each end: a ground puff, then the balloon swells up (or settles down).
 for(const [at,point] of [[t/.22,project(flight.from)],[(1-t)/.2,end]])if(at<1){const k=clamp01(at);for(const side of [-1,1])sprite(g,images['puff-b'],point.x+side*(14+30*k)*scale,point.y-4*scale,(16+18*k)*scale,{ay:.5,alpha:.8*(1-k)});}
 const grow=.72+.28*clamp01(t/.14),h=188*scale*grow,w=h*images.balloon.naturalWidth/images.balloon.naturalHeight;
 const sway=still?0:Math.sin(time*2.1)*.05*lift,bob=still?0:Math.sin(time*3.2)*3*scale*lift,y=p.y-lift*84*scale+bob;
 shadow(g,p.x,p.y,w*.3*(1-.3*lift),6*scale,.26*(1-.45*lift));
 g.save();g.translate(p.x,y);g.rotate(sway);
 sprite(g,images.balloon,0,0,h);
 sprite(g,images.flame,0,-h*FLAME_AT,20*scale*(.85+.3*Math.abs(Math.sin(time*23))),{alpha:.6+.4*lift});
 g.restore();
 return true;
}
const FLAME_AT=.42;

// Glass delivery tubes between neighbouring facilities (map pixels: start, bend, end). A capsule runs once both ends are restored.
const TUBES=[['flow','core',[455,256],[566,176],[690,248],0],['weight','delivery',[1452,332],[1562,392],[1478,456],.35],['climate','engineering',[455,640],[548,600],[652,702],.6],['engineering','delivery',[1016,690],[1110,606],[1192,634],.15]];
const bez=(a,c,b,t)=>{const u=1-t;return {x:u*u*a[0]+2*u*t*c[0]+t*t*b[0],y:u*u*a[1]+2*u*t*c[1]+t*t*b[1]};};
const TUBE_H=22,JOINT_H=54,JOINT_RING=.24;
export function createTubes(size){
 let layer=null,key='';
 // The glass and the joints never move: they are painted once per restoration state on a map-sized layer.
 function paint(images,restored){
  layer??=Object.assign(document.createElement('canvas'),{width:size.width,height:size.height});
  const c=layer.getContext('2d');c.clearRect(0,0,size.width,size.height);
  for(const [a,b,p0,m,p1] of TUBES){
   const on=restored(a)&&restored(b);
   c.save();if(!on){if(canFilter(c))c.filter='grayscale(1) brightness(.92)';c.globalAlpha=.9;}
   const count=Math.ceil((Math.hypot(m[0]-p0[0],m[1]-p0[1])+Math.hypot(p1[0]-m[0],p1[1]-m[1]))/12);
   for(let i=0;i<count;i++){
    const s=bez(p0,m,p1,i/count),e=bez(p0,m,p1,(i+1)/count),w=Math.hypot(e.x-s.x,e.y-s.y)+2.5;
    c.save();c.translate((s.x+e.x)/2,(s.y+e.y)/2);c.rotate(Math.atan2(e.y-s.y,e.x-s.x));c.drawImage(images.tube,images.tube.naturalWidth*.2,0,images.tube.naturalWidth*.6,images.tube.naturalHeight,-w/2,-TUBE_H/2,w,TUBE_H);c.restore();
   }
   for(const t of [0,.5,1]){const p=bez(p0,m,p1,t);sprite(c,images.joint,p.x,p.y,JOINT_H,{ay:JOINT_RING});}
   c.restore();
  }
 }
 return function draw(g,images,{project,scale,time,restored,still,cam}){
  if(!ready(images.tube)||!ready(images.joint))return;
  const state=TUBES.map(([a,b])=>restored(a)&&restored(b)?1:0).join('');
  if(state!==key){key=state;paint(images,restored);}
  g.drawImage(layer,-cam.x,-cam.y,size.width*scale,size.height*scale);
  for(const [a,b,p0,m,p1,phase] of TUBES){
   if(!restored(a)||!restored(b))continue;
   const t=still?.5:(time*.17+phase)%1,p=project(bez(p0,m,p1,t)),q=bez(p0,m,p1,Math.min(1,t+.01)),r=bez(p0,m,p1,Math.max(0,t-.01)),angle=Math.atan2(q.y-r.y,q.x-r.x);
   // Fade in and out at the tube mouths so the capsule never pops into view.
   sprite(g,images.capsule,p.x,p.y,17*scale,{ay:.5,rot:angle,sy:Math.cos(angle)<0?-1:1,alpha:clamp01(Math.min(t,1-t)*12)});
  }
 };
}

// A red balloon is jammed into every stopped fan. Restoring the facility pops it and the fan turns again:
// the painted flow fan and workshop gear rotate in place, the others are pinwheel poles.
const PAINTED=[['flow',248,268,37,1.8],['engineering',820,708,28,-1]];
const POLES=[['weight',1180,300],['climate',470,560],['delivery',1565,600],['core',1012,150]];
const POLE_H=46,WHEEL_H=34;
export function createSpinners(){
 const turn=new Map();
 function plug(g,images,p,scale,on,a,time,still,seed,size){
  if(!on){sprite(g,images.plug,p.x,p.y+size*.3*scale,size*scale,{rot:still?0:Math.sin(time*1.7+seed)*.07});return;}
  if(a>=1)return;
  // Pop: the balloon swells and bursts into an air puff.
  sprite(g,images.plug,p.x,p.y+size*.3*scale,size*scale*(1+a*1.6),{alpha:1-clamp01(a*3.2)});
  sprite(g,images['puff-a'],p.x,p.y-6*scale,(22+70*a)*scale,{ay:.5,alpha:clamp01(a*6)*(1-a)});
 }
 return function draw(g,images,{background,landscape,project,scale,dt,time,restored,amount,cam,size,still}){
  for(const [id,x,y,r,speed] of PAINTED){
   const on=restored(id),a=on?amount(id):0,p=project({x,y});
   if(on){
    const angle=(turn.get(id)??0)+(still?0:dt*speed*a);turn.set(id,angle);
    g.save();g.beginPath();g.arc(p.x,p.y,r*scale,0,Math.PI*2);g.clip();
    g.save();g.translate(p.x,p.y);g.rotate(angle);g.translate(-p.x,-p.y);g.drawImage(background,-cam.x,-cam.y,size.width*scale,size.height*scale);g.restore();
    g.drawImage(landscape,-cam.x,-cam.y,size.width*scale,size.height*scale);
    g.restore();
   }
   plug(g,images,p,scale,on,a,time,still,x,r*1.25);
  }
  for(const [id,x,y] of POLES){
   const on=restored(id),a=on?amount(id):0,p=project({x,y}),top={x:p.x,y:p.y-(POLE_H-6)*scale};
   const angle=(turn.get(id)??0)+(on&&!still?dt*3.4*a:0);turn.set(id,angle);
   shadow(g,p.x,p.y,9*scale,3*scale,.25);
   g.save();if(!on){if(canFilter(g))g.filter='grayscale(1) brightness(.88)';else g.globalAlpha=.75;}
   sprite(g,images.pole,p.x,p.y+3*scale,POLE_H*scale);
   sprite(g,images.pinwheel,top.x,top.y,WHEEL_H*scale,{ay:.5,rot:angle});
   g.restore();
   plug(g,images,top,scale,on,a,time,still,x,30);
  }
 };
}
// The pinwheel fountain in the middle of the plaza. `at` is its ground ellipse from world-map.json ("fountain"), which the
// walk rule keeps closed. The art sits on that ellipse (GROUND of its height from the top) and the pinwheel turns on its pole.
const FOUNTAIN_H=99,FOUNTAIN_GROUND=.805,FOUNTAIN_WHEEL=27;
export function drawFountain(g,images,at,{project,scale,angle}){
 if(!ready(images.fountain))return;
 const p=project(at);
 shadow(g,p.x+4*scale,p.y+3*scale,62*scale,22*scale,.2);
 sprite(g,images.fountain,p.x,p.y,FOUNTAIN_H*scale,{ay:FOUNTAIN_GROUND});
 sprite(g,images.pinwheel,p.x,p.y-FOUNTAIN_H*FOUNTAIN_GROUND*scale,FOUNTAIN_WHEEL*scale,{ay:.5,rot:angle});
}
// True where a map point lies on the fountain picture: the basin, or the globe and pinwheel standing above it.
export function onFountain(at,p){
 const dx=Math.abs(p.x-at.x),up=at.y-p.y,top=FOUNTAIN_H*FOUNTAIN_GROUND+FOUNTAIN_WHEEL/2;
 return up>-at.ry&&(up<40&&dx<58||up<top&&dx<20);
}
// Sparkles ride the golden ripple while a district gets its colour back (zones come from building-restoration.js).
export function drawRestoreSparkles(g,images,{zones,amount,project,scale,time}){
 for(const z of zones){
  const a=amount(z.id);if(a<=0||a>=1)continue;
  const fade=Math.sin(a*Math.PI);
  for(let i=0;i<14;i++){
   const angle=i*Math.PI*2/14+z.x,p=project({x:z.x+Math.cos(angle)*z.rx*a*1.1,y:z.y+Math.sin(angle)*z.ry*a*1.1});
   sprite(g,images.sparkle,p.x,p.y,(10+12*Math.abs(Math.sin(time*7+i*1.9)))*scale*fade,{ay:.5,alpha:fade});
  }
 }
}

// The balloon villain's base hovers over the trees. Each villain driven off lets one gauge balloon out and shakes the base;
// from the third it sags, and after the fifth it sinks to the ground. A map show only: the finale video keeps its own rule.
const STYLE=`
.villain-gauge{position:absolute;top:14px;left:50%;z-index:4;width:400px;padding-bottom:4.8%;box-sizing:content-box;transform:translateX(-50%);pointer-events:none;filter:drop-shadow(0 4px 5px #1726246b);transition:opacity .18s}
.villain-gauge .vg-frame{display:block;width:100%;height:auto}
.villain-gauge .vg-row{position:absolute;left:12.5%;right:13%;top:3%;bottom:0;display:flex;justify-content:space-between}
.villain-gauge i{position:relative;display:block;width:18.8%;height:100%}
.villain-gauge i img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 0}
.villain-gauge i .flat{left:-12%;width:124%;top:20%;height:60%}
.villain-gauge i .flat,.villain-gauge i .puff{opacity:0}
.villain-gauge i.out .full{opacity:0}.villain-gauge i.out .flat{opacity:1}
.villain-gauge i.pop .full{animation:vg-squeeze .5s ease-in both}
.villain-gauge i.pop .puff{animation:vg-puff .55s .42s ease-out both}
.villain-gauge i.pop .flat{animation:vg-drop .5s .5s cubic-bezier(.3,1.5,.5,1) both}
@keyframes vg-squeeze{0%{opacity:1;transform:none}35%{opacity:1;transform:scale(1.22) rotate(-7deg)}70%{opacity:1;transform:scale(.92,1.14) rotate(8deg)}100%{opacity:0;transform:scale(.3,.55) translateY(30%)}}
@keyframes vg-puff{0%{opacity:.95;transform:scale(.3)}100%{opacity:0;transform:scale(1.9) translateY(-28%)}}
@keyframes vg-drop{0%{opacity:0;transform:translateY(-40%) scale(.6)}100%{opacity:1;transform:none}}
.villain-gauge~.map-encounter-layer .map-encounter-clear{top:calc(var(--vg-bottom-edge,84px) + 8px)}
.map-vehicles{position:absolute;left:20px;bottom:18px;z-index:3;display:flex;gap:12px;margin:0 0 env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);transition:opacity .18s}
.map-vehicles button{appearance:none;width:72px;height:72px;padding:0;border:0;border-radius:50%;background:none;cursor:pointer;touch-action:manipulation;filter:saturate(.55) brightness(.9) drop-shadow(0 3px 0 #2b2417) drop-shadow(0 4px 6px #17262466);transition:transform .16s,filter .16s}
.map-vehicles button img{display:block;width:100%;height:100%;pointer-events:none}
.map-vehicles button[aria-pressed="true"]{transform:scale(1.1);filter:drop-shadow(0 0 7px #ffe08a) drop-shadow(0 0 2px #fff6cf) drop-shadow(0 4px 5px #17262466)}
.map-vehicles button:active{transform:scale(.96)}
.map-vehicles button:focus-visible{outline:3px solid #fff;outline-offset:3px}
@media(max-height:680px),(max-width:760px){.map-vehicles{left:12px;bottom:10px;gap:8px}.map-vehicles button{width:56px;height:56px}}
#app[inert] :is(.map-labels,.villain-gauge,.map-vehicles,.map-next-card,.map-companion,.map-speech){opacity:0}
.reduce-motion .villain-gauge i.pop :is(.full,.puff,.flat){animation:none}
@media(prefers-reduced-motion:reduce){.villain-gauge i.pop :is(.full,.puff,.flat){animation:none}.map-vehicles button{transition:none}}`;
function styles(doc){if(!doc.querySelector('style[data-map-airship]')){const style=doc.createElement('style');style.dataset.mapAirship='';style.textContent=STYLE;doc.head.append(style);}}

// Two travel medals in the bottom-left corner. They only change how a tapped facility is reached.
export function mountVehicles(host,{current,choose,signal}){
 styles(host.ownerDocument);
 const row=host.ownerDocument.createElement('div');row.className='map-vehicles';row.setAttribute('role','group');row.setAttribute('aria-label','이동 방법');
 row.innerHTML=`<button type="button" data-vehicle="balloon" aria-label="열기구로 이동" title="열기구로 이동"><img src="${art}btn-balloon.webp" alt=""></button><button type="button" data-vehicle="boots" aria-label="걸어서 이동" title="걸어서 이동"><img src="${art}btn-boots.webp" alt=""></button>`;
 const sync=()=>{for(const b of row.children)b.setAttribute('aria-pressed',String(b.dataset.vehicle===current()));};
 row.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;choose(b.dataset.vehicle);sync();},{signal});
 sync();host.append(row);
 return row;
}

const HOME={x:1088,y:290},GROUND={x:1088,y:322};
export function mountVillainBase(host,{defeated,still,signal}){
 const doc=host.ownerDocument;styles(doc);
 const gauge=doc.createElement('div');gauge.className='villain-gauge';gauge.setAttribute('role','img');
 gauge.innerHTML=`<img class="vg-frame" src="${art}gauge-frame.webp" alt=""><span class="vg-row">${`<i><img class="full" src="${art}gauge-full.webp" alt=""><img class="flat" src="${art}gauge-flat.webp" alt=""><img class="puff" src="${art}puff-b.webp" alt=""></i>`.repeat(5)}</span>`;
 host.append(gauge);
 const row=gauge.querySelector('.vg-row');
 // Sit in the free space between the left and right header buttons, whatever the screen width.
 function place(){
  const bar=doc.querySelector('.global-controls'),l=bar?.querySelector('.controls-left')?.getBoundingClientRect(),r=bar?.querySelector('.controls-right')?.getBoundingClientRect(),box=host.getBoundingClientRect();
  if(!l?.width||!r?.width||!box.width)return;
  const repair=host.querySelector('.map-repair summary')?.getBoundingClientRect(),from=l.right+14,to=Math.min(r.left,repair?.width?repair.left:Infinity)-14;
  const width=Math.max(150,Math.min(400,to-from)),mid=Math.max(from+width/2,Math.min(to-width/2,box.left+box.width/2));
  gauge.style.width=`${width}px`;gauge.style.left=`${mid-box.left}px`;
  gauge.style.top=`${Math.max(4,l.top+l.height/2-box.top-width*(gauge.firstChild.naturalHeight/gauge.firstChild.naturalWidth||.24)/2)}px`;
  gauge.style.setProperty('--vg-bottom-edge',`${Math.round(gauge.offsetTop+gauge.offsetHeight)}px`);
 }
 gauge.firstChild.addEventListener('load',place,{once:true});
 const observer=new ResizeObserver(place);observer.observe(host);place();
 signal?.addEventListener('abort',()=>{observer.disconnect();gauge.remove();},{once:true});
 let count=Math.min(5,defeated),hitAt=-Infinity,fallAt=count>=5?-Infinity:null;
 function sync(pop=-1){
  [...row.children].forEach((el,i)=>{el.classList.toggle('out',i<count);el.classList.toggle('pop',i===pop&&!still());});
  gauge.setAttribute('aria-label',count>=5?'풍선 악당 본거지가 내려앉았어요.':`풍선 악당 본거지 · 남은 풍선 ${5-count}개`);
 }
 sync();
 return {
  // Lowest pixel of the gauge inside the map: labels and messages start below it.
  bottom:()=>gauge.offsetTop+gauge.offsetHeight,
  set(n){n=Math.min(5,n);if(n<=count)return;count=n;sync(n-1);hitAt=performance.now();if(count>=5)fallAt=still()?-Infinity:performance.now();},
  draw(g,images,{project,scale,now}){
   const calm=still(),k=fallAt===null?0:clamp01((now-fallAt)/2300),ground=project(GROUND),home=project(HOME);
   shadow(g,ground.x,ground.y,(64-20*k)*scale,10*scale,.22);
   if(k<.82){
    const sag=count>=3,image=sag?images['base-sag']:images.base,since=now-hitAt,hit=calm?1:clamp01(since/900);
    const rattle=calm?0:(1-hit)+(k>0?clamp01(1-k/.82)*.7:0),dx=Math.sin(now/36)*8*scale*rattle,bob=calm?0:Math.sin(now/620)*5*scale;
    const sink=clamp01((k-.3)/.52),size=(sag?196:226)*(1-.035*Math.min(count,4))*(1-.42*sink)*scale;
    const y=home.y+(ground.y-home.y)*sink+bob*(1-sink),squash=1-.13*Math.sin(Math.PI*hit);
    sprite(g,image,home.x+dx,y,size,{rot:Math.sin(now/90)*.09*sink,sx:2-squash,sy:squash,alpha:1-clamp01((k-.66)/.16)});
    // Air escapes: three puffs fly off on every hit, a steady spray while the base goes down.
    const spray=k>0?(now/700)%1:hit;
    if(!calm&&(hit<1||k>0))for(let i=0;i<3;i++){const a=-2.4+i*.9+(k>0?Math.sin(now/200+i):0)*.3,d=(34+96*spray)*scale;sprite(g,images[i===1?'puff-a':'puff-b'],home.x+dx+Math.cos(a)*d,y-size*.55+Math.sin(a)*d*.7,(20+34*spray)*scale,{ay:.5,alpha:.9*(1-spray)});}
   }
   if(k>.7){
    const land=clamp01((k-.7)/.3),bounce=1+.28*Math.sin(land*Math.PI)*(1-land);
    sprite(g,images['base-deflated'],ground.x,ground.y+8*scale,118*scale,{sx:bounce,sy:2-bounce,alpha:clamp01(land*3)});
    if(land<1)for(const side of [-1,1])sprite(g,images['puff-b'],ground.x+side*(40+50*land)*scale,ground.y-6*scale,(22+26*land)*scale,{ay:.5,alpha:.85*(1-land)});
   }
  }
 };
}
