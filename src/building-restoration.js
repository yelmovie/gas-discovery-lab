// Same map-space compositing contract across the science maps; each facade is traced on its own terrain art.
const facades = [['flow', [[102,156],[104,124],[120,108],[131,89],[147,72],[176,68],[195,94],[223,102],[234,131],[234,169],[206,194],[166,195],[121,179]], [[173,112,9,19],[198,123,9,18],[210,140,11,19]], [126,138,'fan']],
  ['weight', [[603,151],[613,118],[629,92],[653,75],[694,73],[717,86],[740,114],[751,136],[749,164],[720,183],[669,194],[622,179]], [[635,122,12,13],[698,131,10,18],[720,130,8,13]], [681,98,'scale']],
  ['climate', [[98,311],[103,272],[123,249],[148,233],[196,232],[220,248],[235,279],[231,329],[207,347],[159,349],[116,331]], [[136,294,11,18],[153,298,11,18],[205,299,11,19]], [162,264,'thermometer']],
  ['delivery', [[608,275],[624,255],[644,235],[674,224],[709,226],[728,240],[750,256],[774,270],[781,307],[765,341],[713,351],[666,357],[627,342],[607,331]], [[632,288,13,20],[686,267,12,19],[733,300,16,20]], [755,294,'bubbles']],
  ['engineering', [[325,384],[330,358],[359,331],[385,314],[431,313],[469,326],[496,344],[518,365],[513,403],[487,423],[441,438],[365,432],[331,413]], [[345,377,16,22],[448,365,13,24],[474,377,13,22]], [414,361,'fan']],
  ['core', [[353,117],[377,88],[376,55],[393,24],[415,15],[445,18],[465,41],[475,64],[467,85],[483,106],[490,139],[484,164],[453,184],[398,184],[366,170],[345,143]], [[400,109,12,17],[424,106,12,22],[447,106,12,20]], [421,58,'core']]];
const meeting = [415,226,false];
const night = false;
const clamp01 = value => Math.min(1, Math.max(0, value));

function halo(ctx,x,y,r,color,opacity) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,`rgba(${color},${opacity})`);g.addColorStop(1,`rgba(${color},0)`);
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}

// The district around each facility (art space): it loses its colour until the facility is restored.
const zones=new Map(facades.map(([id,shape])=>{const xs=shape.map(p=>p[0]),ys=shape.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),d=Math.max(...ys);return [id,{x:(l+r)/2,y:(t+d)/2,rx:(r-l)*.78,ry:(d-t)*.74}];}));
export const restorationZones=(width,height)=>[...zones].map(([id,z])=>({id,x:z.x*width/850,y:z.y*height/478,rx:z.rx*width/850,ry:z.ry*height/478}));
let scratch;
// Grey copy of the district with a soft edge. While the facility is being restored the colour returns from the centre outward.
function drain(ctx,background,z,amount,sx,sy){
  const w=Math.ceil(z.rx*2*sx),h=Math.ceil(z.ry*2*sy);
  scratch??=document.createElement('canvas');scratch.width=w;scratch.height=h;
  const t=scratch.getContext('2d');
  t.filter='grayscale(1) brightness(.82) contrast(.9)';t.drawImage(background,-(z.x-z.rx)*sx,-(z.y-z.ry)*sy);t.filter='none';
  t.globalCompositeOperation='destination-in';t.translate(w/2,h/2);t.scale(w/2,h/2);
  const mask=t.createRadialGradient(0,0,0,0,0,1),a=amount*1.1;
  for(let i=0;i<=20;i++){const r=i/20,hole=a<=0?1:clamp01((r-(a-.1))/.1),edge=r<.7?1:(1-r)/.3;mask.addColorStop(r,`rgba(0,0,0,${hole*edge})`);}
  t.fillStyle=mask;t.fillRect(-1,-1,2,2);
  ctx.drawImage(scratch,z.x-z.rx,z.y-z.ry,z.rx*2,z.ry*2);
}

// Only a newly recorded clear passed from the activity flow animates. Restored art itself is derived from the save.
export function buildingReveal(reduced, ids=[]) {
  let start;
  return now => {
    start ??= now;
    const eased=clamp01((now-start-120)/1700);
    return id=>!reduced&&ids.includes(id)?1-(1-eased)**3:1;
  };
}
export function paintRestoredBuildings(ctx,{width,height,completed,progress=()=>1,background=null}) {
  // Canvas filters turn the unrestored districts grey; without them the facade is only darkened as before.
  const grey=Boolean(background)&&'filter' in ctx,dim=grey?.38:1;
  const count=facades.reduce((n,[id])=>n+(completed(id)?progress(id):0),0);
  ctx.save();ctx.scale(width/850,height/478);
  if(count<facades.length){ctx.fillStyle=`rgba(14,36,49,${(night ? .19 : .105)*(1-count/facades.length)})`;ctx.fillRect(0,0,850,478);}
  let active=0;
  for(const [id,shape,,[x,y]] of facades){
    const on=completed(id),amount=on?progress(id):0,zone=zones.get(id);
    if(grey&&amount<1)drain(ctx,background,zone,amount,width/850,height/478);
    ctx.save();ctx.beginPath();shape.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();ctx.clip();
    const shade=ctx.createLinearGradient(x,y-64,x,y+70);
    shade.addColorStop(0,`rgba(21,44,56,${(night ? .55 : .49)*(1-amount)*dim})`);
    shade.addColorStop(1,`rgba(27,43,48,${(night ? .73 : .62)*(1-amount)*dim})`);
    ctx.fillStyle=shade;ctx.fillRect(0,0,850,478);
    // A warm glow marks a restored facility (no window boxes or icons are drawn over the art).
    if(amount>0){ctx.globalAlpha=amount;halo(ctx,x,y+14,80,'255,211,114',.3);halo(ctx,x,y+18,36,'255,202,100',.18);}
    ctx.restore();
    if(on&&amount<1){
      const fade=Math.sin(amount*Math.PI),rx=zone.rx*amount*1.1,ry=zone.ry*amount*1.1;
      active=Math.max(active,fade);
      // A golden ripple runs along the edge where the colour returns.
      ctx.save();halo(ctx,zone.x,zone.y,64,'255,220,137',.5*fade);
      ctx.strokeStyle=`rgba(255,214,110,${.85*fade})`;ctx.lineWidth=2.5+5*(1-amount);ctx.beginPath();ctx.ellipse(zone.x,zone.y,rx,ry,0,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle=`rgba(255,248,214,${.7*fade})`;ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(zone.x,zone.y,rx*.86,ry*.86,0,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
  }
  // Light gathers in the common square as records accumulate, even when animation is disabled.
  if(count>0)halo(ctx,meeting[0],meeting[1],count===facades.length?130:Math.max(1,16*count),'255,222,141',.024*count+active*.14);
  ctx.restore();
}
