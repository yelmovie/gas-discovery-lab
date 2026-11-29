// Map-only rewards for the gas city: balloon rides, glass delivery tubes, spinning fans and the balloon villain's base.
// Nothing here changes learning progress. It reads stage completion and the existing villain hit record (mapHits).
const art='/assets/map-airship/';
const load=src=>{const image=new Image();image.decoding='async';image.src=src;return image;};
const ready=image=>image.complete&&image.naturalWidth>0;
const canFilter=g=>'filter' in g;
export function loadAirshipArt(){
 return {balloon:load(art+'balloon.webp'),base:load(art+'base.webp'),flat:load(art+'base-deflated.webp'),rotor:load('/assets/visuals/fan-rotor-v1.webp'),pipe:load('/assets/visuals/pipe-straight-v1.webp')};
}

// A ride is a fixed straight air route from where the learner stands to the facility door, eased at both ends.
export function createFlight(from,to,id){
 const length=Math.hypot(to.x-from.x,to.y-from.y);
 return {id,from:{...from},to:{...to},t:0,duration:Math.min(2.8,Math.max(1.3,length/330))};
}
export function stepFlight(flight,dt){
 flight.t=Math.min(1,flight.t+dt/flight.duration);
 const t=flight.t,e=t<.5?2*t*t:1-(-2*t+2)**2/2;
 return {x:flight.from.x+(flight.to.x-flight.from.x)*e,y:flight.from.y+(flight.to.y-flight.from.y)*e,lift:Math.sin(t*Math.PI)**.6};
}
// Draws the balloon with the hero and the fox in its basket. Returns false until the art has loaded.
export function drawBalloon(g,images,p,lift,scale,time,still){
 const image=images.balloon;if(!ready(image))return false;
 const h=128*scale,w=h*image.naturalWidth/image.naturalHeight,bob=still?0:Math.sin(time*3.2)*2.5*scale*lift;
 g.save();g.globalAlpha=.24*(1-.45*lift);g.fillStyle='#1d2b22';g.beginPath();g.ellipse(p.x,p.y,w*.34*(1-.3*lift),6*scale,0,0,Math.PI*2);g.fill();g.restore();
 g.drawImage(image,p.x-w/2,p.y-h-lift*78*scale+bob,w,h);
 return true;
}

// Glass delivery tubes between neighbouring facilities (map pixels: start, bend, end). A capsule runs once both ends are restored.
const TUBES=[['flow','core',[455,256],[566,176],[690,248],0],['core','weight',[985,250],[1092,168],[1198,252],.35],['climate','engineering',[455,640],[548,600],[652,702],.6],['engineering','delivery',[1016,690],[1110,606],[1192,634],.15]];
const bez=(a,c,b,t)=>{const u=1-t;return {x:u*u*a[0]+2*u*t*c[0]+t*t*b[0],y:u*u*a[1]+2*u*t*c[1]+t*t*b[1]};};
export function drawTubes(g,images,{project,scale,time,restored,still}){
 g.save();g.lineCap='round';
 for(const [a,b,p0,c,p1,phase] of TUBES){
  const on=restored(a)&&restored(b),s=project({x:p0[0],y:p0[1]}),m=project({x:c[0],y:c[1]}),e=project({x:p1[0],y:p1[1]});
  const curve=()=>{g.beginPath();g.moveTo(s.x,s.y);g.quadraticCurveTo(m.x,m.y,e.x,e.y);};
  curve();g.strokeStyle='rgba(28,58,56,.55)';g.lineWidth=15*scale;g.stroke();
  curve();g.strokeStyle=on?'rgba(198,248,240,.62)':'rgba(176,184,182,.5)';g.lineWidth=11*scale;g.stroke();
  g.save();g.translate(0,-3*scale);curve();g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=2.2*scale;g.stroke();g.restore();
  // Brass collars cut from the pipe material that the activities use (pipe-art.js).
  for(const t of [0,.5,1]){
   const p=project(bez(p0,c,p1,t)),q=project(bez(p0,c,p1,Math.min(1,t+.02))),r=project(bez(p0,c,p1,Math.max(0,t-.02)));
   g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(q.y-r.y,q.x-r.x));
   if(ready(images.pipe))g.drawImage(images.pipe,10,196,70,120,-5*scale,-10*scale,10*scale,20*scale);
   else{g.fillStyle='#c99a3c';g.fillRect(-4*scale,-9*scale,8*scale,18*scale);}
   g.restore();
  }
  if(!on)continue;
  const t=still?.5:(time*.2+phase)%1,p=project(bez(p0,c,p1,t)),q=project(bez(p0,c,p1,Math.min(1,t+.01))),r=project(bez(p0,c,p1,Math.max(0,t-.01)));
  g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(q.y-r.y,q.x-r.x));
  g.shadowColor='#fff0b0';g.shadowBlur=8*scale;g.fillStyle='#d8a644';g.beginPath();g.roundRect(-10*scale,-4.5*scale,20*scale,9*scale,4.5*scale);g.fill();
  g.shadowBlur=0;g.fillStyle='#5fd3c4';g.fillRect(-4*scale,-2.6*scale,8*scale,5.2*scale);
  g.restore();
 }
 g.restore();
}

// Fans come back to life with their facility: the painted flow fan and workshop gear turn, and wind poles spin.
const PAINTED=[['flow',248,268,37,1.8],['engineering',820,708,28,-1]];
const POLES=[['weight',1180,300],['climate',470,560],['delivery',1565,600],['core',1012,150]];
export function createSpinners(){
 const turn=new Map();
 return function draw(g,images,{background,landscape,project,scale,dt,restored,amount,cam,size,still}){
  for(const [id,x,y,r,speed] of PAINTED){
   if(!restored(id))continue;
   const angle=(turn.get(id)??0)+(still?0:dt*speed*amount(id));turn.set(id,angle);
   const p=project({x,y});
   g.save();g.beginPath();g.arc(p.x,p.y,r*scale,0,Math.PI*2);g.clip();
   g.save();g.translate(p.x,p.y);g.rotate(angle);g.translate(-p.x,-p.y);g.drawImage(background,-cam.x,-cam.y,size.width*scale,size.height*scale);g.restore();
   g.drawImage(landscape,-cam.x,-cam.y,size.width*scale,size.height*scale);
   g.restore();
  }
  for(const [id,x,y] of POLES){
   const on=restored(id),p=project({x,y}),angle=(turn.get(id)??0)+(on&&!still?dt*3.4*amount(id):0);turn.set(id,angle);
   g.save();g.strokeStyle='#6d5126';g.lineWidth=3.2*scale;g.lineCap='round';g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x,p.y-34*scale);g.stroke();
   g.fillStyle='rgba(29,43,34,.25)';g.beginPath();g.ellipse(p.x,p.y,7*scale,2.5*scale,0,0,Math.PI*2);g.fill();
   if(ready(images.rotor)){
    if(!on){if(canFilter(g))g.filter='grayscale(1) brightness(.85)';else g.globalAlpha=.7;}
    g.translate(p.x,p.y-34*scale);g.rotate(angle);g.drawImage(images.rotor,-15*scale,-15*scale,30*scale,30*scale);
   }
   g.restore();
  }
 };
}

// The balloon villain's base hovers over the trees. Each villain driven off lets one gauge balloon out;
// after the fifth the base itself sags to the ground. It is a map show only; the finale video keeps its own rule.
const BALLOON='<svg viewBox="0 0 32 40" aria-hidden="true"><path class="b" d="M16 2C8 2 4 8 4 14c0 8 7 14 12 16 5-2 12-8 12-16 0-6-4-12-12-12z"/><ellipse class="h" cx="11" cy="10" rx="2.4" ry="4" transform="rotate(-20 11 10)"/><path class="f" d="M7 31c1-5 2-8 6-8 3 0 2 3 5 2 3-1 6 2 4 5-1 2 0 3-3 3-3 0-3-2-6-1-3 1-6 2-6-1z"/><path class="k" d="M14 30h4l-1 3h-2z"/><path class="s" d="M16 33c-2 2 2 3 0 6"/></svg>';
const STYLE=`
.villain-gauge{position:absolute;top:20px;left:50%;z-index:4;display:flex;gap:6px;align-items:center;height:48px;padding:0 14px;border:2px solid #c9a24f;border-radius:999px;background:#fff7dfeb;box-shadow:0 3px 0 #8c6b2c,0 2px 12px #17262455;transform:translateX(-50%);pointer-events:none}
.villain-gauge i{display:block;width:26px;height:34px}
.villain-gauge svg{display:block;width:100%;height:100%;overflow:visible}
.villain-gauge .b{fill:#e5483b;stroke:#7a1e1a;stroke-width:1.6}.villain-gauge .h{fill:#ffffff9e}.villain-gauge .k{fill:#7a1e1a}.villain-gauge .s{fill:none;stroke:#6b5a45;stroke-width:1.4;stroke-linecap:round}
.villain-gauge .f{display:none;fill:#c9675d;stroke:#6b2a24;stroke-width:1.4;stroke-linejoin:round}
.villain-gauge i.out .b,.villain-gauge i.out .h{display:none}.villain-gauge i.out .f{display:block}.villain-gauge i.out .k{transform:translateY(-1px)}
.villain-gauge i.pop{animation:villain-gauge-pop .9s ease-out}
@keyframes villain-gauge-pop{0%{transform:scale(1.35)}25%{transform:scale(.6) rotate(-16deg)}50%{transform:scale(1.12) rotate(12deg)}75%{transform:scale(.94) rotate(-5deg)}100%{transform:none}}
.villain-gauge~.map-encounter-layer .map-encounter-clear{top:84px}
@media(max-height:680px){.villain-gauge{top:14px}}
@media(max-width:760px){.villain-gauge{height:42px;gap:3px;padding:0 10px}.villain-gauge i{width:22px;height:29px}}
@media(prefers-reduced-motion:reduce){.villain-gauge i.pop{animation:none}}`;
const HOME={x:1105,y:262},GROUND={x:1105,y:302};
export function mountVillainBase(host,{defeated,still,signal}){
 const doc=host.ownerDocument;
 if(!doc.querySelector('style[data-villain-gauge]')){const style=doc.createElement('style');style.dataset.villainGauge='';style.textContent=STYLE;doc.head.append(style);}
 const gauge=doc.createElement('div');gauge.className='villain-gauge';gauge.setAttribute('role','img');
 gauge.innerHTML=Array.from({length:5},()=>`<i>${BALLOON}</i>`).join('');
 host.append(gauge);signal?.addEventListener('abort',()=>gauge.remove(),{once:true});
 let count=Math.min(5,defeated),shakeAt=-Infinity,fallAt=count>=5?-Infinity:null;
 function sync(pop=-1){
  [...gauge.children].forEach((el,i)=>{el.classList.toggle('out',i<count);if(i===pop&&!still()){el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');}});
  gauge.setAttribute('aria-label',count>=5?'풍선 악당 본거지가 내려앉았어요.':`풍선 악당 본거지 · 남은 풍선 ${5-count}개`);
 }
 sync();
 return {
  set(n){n=Math.min(5,n);if(n<=count)return;count=n;sync(n-1);shakeAt=performance.now();if(count>=5)fallAt=still()?-Infinity:performance.now();},
  draw(g,images,{project,scale,now}){
   const calm=still(),k=fallAt===null?0:Math.min(1,(now-fallAt)/1600),ground=project(GROUND);
   g.save();g.globalAlpha=.22;g.fillStyle='#1d2b22';g.beginPath();g.ellipse(ground.x,ground.y,(58-18*k)*scale,9*scale,0,0,Math.PI*2);g.fill();g.restore();
   if(k<1&&ready(images.base)){
    const shake=calm?0:Math.max(0,1-(now-shakeAt)/700),dx=Math.sin(now/38)*7*scale*shake,bob=calm?0:Math.sin(now/620)*4*scale*(1-k);
    const h=(150-8*count)*scale,w=h*images.base.naturalWidth/images.base.naturalHeight,home=project(HOME),y=home.y+(ground.y-home.y)*k+bob;
    g.save();g.globalAlpha=1-k;g.translate(home.x+dx,y);g.scale(1+.25*k,1-.55*k);g.drawImage(images.base,-w/2,-h,w,h);g.restore();
    // Air puffs escape while the base sags.
    if(k>0)for(let i=0;i<6;i++){const a=i*1.05+.4,r=(16+70*k)*scale;g.save();g.globalAlpha=.55*(1-k);g.fillStyle='#f4fbff';g.beginPath();g.arc(home.x+Math.cos(a)*r,y-60*scale+Math.sin(a)*r*.6,(7+9*k)*scale,0,Math.PI*2);g.fill();g.restore();}
   }
   if(k>0&&ready(images.flat)){const h=86*scale,w=h*images.flat.naturalWidth/images.flat.naturalHeight;g.save();g.globalAlpha=k;g.drawImage(images.flat,ground.x-w/2,ground.y-h+6*scale,w,h);g.restore();}
  }
 };
}
