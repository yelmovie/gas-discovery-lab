// 말하는 인물 전신 그림(왼쪽 다문 입 · 오른쪽 벌린 입)을 만든다. 몸은 한 장을 같이 쓰고 입 둘레만 바꿔서, 말할 때 입만 움직인다.
// node scripts/prepare-npc-dialogue.mjs  (sharp 필요. 없으면 SHARP_FROM=<sharp가 있는 프로젝트 폴더>/)
import {createRequire} from 'node:module';
import path from 'node:path';
const sharp=createRequire(process.env.SHARP_FROM||import.meta.url)('sharp');
const root=path.resolve(import.meta.dirname,'..'),bank=path.join(root,'asset-bank/original/npc-fullbody-20261217');
const FRAME=[840,1200],FOOT=1188,FACE_SCALE=.25;
// eyes: 두 그림을 맞출 때 보는 눈·코 자리, mouth: 바꿀 입 자리[가운데 x·y, 반지름 x·y]. 모두 다문 입 그림의 픽셀.
const NPC={
 air:{open:path.join(root,'public/assets/air-portrait.webp'),scale:1.36,eyes:[340,330,320,170],mouth:[474,536,92,60]},
 lumi:{scale:1,eyes:[380,470,430,190],mouth:[589,697,84,58]},
 popo:{scale:1,eyes:[420,420,430,170],mouth:[660,628,92,58]}
};
const load=async file=>{const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data,w:info.width,h:info.height};};
const at=(im,x,y,c)=>{ // 두 점 사이 값을 이어 읽는다
 const x0=Math.floor(x),y0=Math.floor(y);if(x0<0||y0<0||x0+1>=im.w||y0+1>=im.h)return 255;
 const fx=x-x0,fy=y-y0,p=(X,Y)=>im.data[(Y*im.w+X)*4+c];
 return (p(x0,y0)*(1-fx)+p(x0+1,y0)*fx)*(1-fy)+(p(x0,y0+1)*(1-fx)+p(x0+1,y0+1)*fx)*fy;
};
// 벌린 입 그림의 (x/s+tx, y/s+ty)가 다문 입 그림의 (x,y)와 겹치도록 크기와 위치를 찾는다.
function align(base,open,{scale,eyes:[ex,ey,ew,eh]}){
 const cost=(s,tx,ty,step)=>{let sum=0,n=0;for(let y=ey;y<ey+eh;y+=step)for(let x=ex;x<ex+ew;x+=step){for(let c=0;c<3;c++){const d=base.data[(y*base.w+x)*4+c]-at(open,x/s+tx,y/s+ty,c);sum+=d*d;}n+=3;}return sum/n;};
 let best={s:scale,tx:0,ty:0,e:Infinity};
 const search=(range,move,ds,n,step)=>{const o={...best};for(let i=-n;i<=n;i++)for(let a=-range;a<=range;a+=move)for(let b=-range;b<=range;b+=move){const s=o.s+i*ds,e=cost(s,o.tx+a,o.ty+b,step);if(e<best.e)best={s,tx:o.tx+a,ty:o.ty+b,e};}};
 search(60,6,.02,3,12);best.e=Infinity;search(8,2,.01,2,8);best.e=Infinity;search(2,.5,.004,3,6);best.e=Infinity;search(.5,.25,.001,4,4);
 return best;
}
// 흐린 먼지를 지우고 가장 큰 덩어리(인물)만 남긴다.
function keepFigure(im){
 const {data,w,h}=im,seen=new Int32Array(w*h),sizes=[0];
 for(let i=0;i<w*h;i++){if(seen[i]||data[i*4+3]<24)continue;const id=sizes.length,stack=[i];seen[i]=id;let n=0;
  while(stack.length){const k=stack.pop(),x=k%w;n++;for(const j of [x?k-1:-1,x<w-1?k+1:-1,k-w,k+w])if(j>=0&&j<w*h&&!seen[j]&&data[j*4+3]>=24){seen[j]=id;stack.push(j);}}
  sizes.push(n);}
 const main=sizes.indexOf(Math.max(...sizes));let l=w,r=0,t=h,b=0;
 for(let i=0;i<w*h;i++){if(seen[i]!==main){data[i*4+3]=0;continue;}const x=i%w,y=(i-x)/w;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
 return {left:l,top:t,width:r-l+1,height:b-t+1};
}
for(const [name,spec] of Object.entries(NPC)){
 const base=await load(path.join(bank,`${name}-closed.png`)),open=await load(spec.open||path.join(bank,`${name}-open.png`));
 const fit=align(base,open,spec),box=keepFigure(base),talk=Buffer.from(base.data),[mx,my,rx,ry]=spec.mouth;
 for(let y=my-ry;y<=my+ry;y++)for(let x=mx-rx;x<=mx+rx;x++){
  const d=Math.hypot((x-mx)/rx,(y-my)/ry);if(d>=1)continue;
  const k=Math.min(1,(1-d)/FACE_SCALE),i=(y*base.w+x)*4;
  for(let c=0;c<3;c++)talk[i+c]=Math.round(base.data[i+c]*(1-k)+at(open,x/fit.s+fit.tx,y/fit.s+fit.ty,c)*k);
 }
 const size=Math.min((FRAME[0]-16)/box.width,(FOOT-10)/box.height),w=Math.round(box.width*size),h=Math.round(box.height*size);
 const pose=data=>sharp(data,{raw:{width:base.w,height:base.h,channels:4}}).extract(box).resize(w,h).png().toBuffer();
 const left=Math.round((FRAME[0]-w)/2),top=FOOT-h;
 await sharp({create:{width:FRAME[0]*2,height:FRAME[1],channels:4,background:'#0000'}})
  .composite([{input:await pose(base.data),left,top},{input:await pose(talk),left:left+FRAME[0],top}])
  .webp({quality:88,alphaQuality:95}).toFile(path.join(root,`public/assets/npc-dialogue/${name}.webp`));
 console.log(name,'맞춤 오차',fit.e.toFixed(1),'크기',fit.s.toFixed(3),'이동',fit.tx.toFixed(2),fit.ty.toFixed(2),'인물',w+'x'+h);
}
