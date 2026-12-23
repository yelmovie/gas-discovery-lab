// 공기 공작소 그림(12-24): asset-bank의 GPT 원본을 여백만 잘라 화면 크기로 줄여 public/assets/visuals/ws-*.webp로 만든다.
// 사용: node scripts/workshop-art.cjs [이름 …]   원본은 바꾸지 않는다. sharp는 5magnet의 것을 빌려 쓴다.
const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
const sharp=require(path.join(root,'../5magnet/node_modules/sharp'));
const from=path.join(root,'asset-bank/original/generated-20261224-workshop'),to=path.join(root,'public/assets/visuals');
// 이름: 줄일 너비(px). bg-*는 여백을 자르지 않는다.
const SIZES={'bg-launch':1536,'bg-garden':1536,'bg-road':1536,'bg-core':1536,rocket:150,nose:150,'launch-base':460,'launch-tube':480,island:640,car:640,wheel:180,nozzle:300,depot:640,station:560,part:220,greenhouse:964,'plant-happy':260,'plant-hot':300,'plant-cold':260,orb:140,lamp:240,roof:560};
async function box(file){const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});let x0=1e9,y0=1e9,x1=-1,y1=-1;for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>24){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}return {left:x0,top:y0,width:x1-x0+1,height:y1-y0+1};}
const save=(img,name,quality)=>img.webp({quality,alphaQuality:92}).toFile(path.join(to,`ws-${name}.webp`)).then(info=>console.log(`ws-${name}.webp ${info.width}x${info.height} ${(info.size/1024).toFixed(0)}KB`));
// 로켓: 창문과 띠가 찌그러지지 않게 민무늬 줄만 눌러 키를 줄인다. [시작 줄, 끝 줄, 줄일 높이]
async function rocket(src,width){
 const b=await box(src),plain=[[70,285,80],[425,620,70],[820,1005,70],[1140,1215,50]],cuts=[];let y=b.top;for(const [a,z,h] of plain){cuts.push([y,a,a-y],[a,z,h]);y=z;}cuts.push([y,b.top+b.height,b.top+b.height-y]);
 let top=0;const parts=[];for(const [a,z,h] of cuts){parts.push({input:await sharp(src).extract({left:b.left,top:a,width:b.width,height:z-a}).resize(b.width,h,{fit:'fill'}).png().toBuffer(),left:0,top});top+=h;}
 const whole=await sharp({create:{width:b.width,height:top,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(parts).png().toBuffer();await save(sharp(whole).resize({width}),'rocket',88);
}
// 온실: 분홍 배경을 걷고, 오른쪽 지붕 막대를 떼어 따로 저장한다(여닫이 창). 경첩은 꼭대기 (656,118), 막대 기울기는 3/4이다.
async function greenhouse(src,width){
 const {data,info:{width:W,height:H}}=await sharp(src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let i=0;i<W*H*4;i+=4){const m=Math.min(data[i],data[i+2])-data[i+1];if(m>25){data[i+3]=Math.round(255*Math.max(0,1-(m-25)/110));data[i]=Math.min(data[i],data[i+1]+25);data[i+2]=Math.min(data[i+2],data[i+1]+18);}}
 const L=434,T=54,bar=Buffer.alloc(L*T*4);
 for(let v=0;v<T;v++)for(let u=0;u<L;u++){const x=656+(u+70)*.8-(v-T/2)*.6,y=118+(u+70)*.6+(v-T/2)*.8,x0=x|0,y0=y|0,fx=x-x0,fy=y-y0;for(let c=0;c<4;c++){const at=(a,b)=>data[((y0+b)*W+x0+a)*4+c];bar[(v*L+u)*4+c]=Math.round((at(0,0)*(1-fx)+at(1,0)*fx)*(1-fy)+(at(0,1)*(1-fx)+at(1,1)*fx)*fy);}}
 await save(sharp(bar,{raw:{width:L,height:T,channels:4}}),'roof',90);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=(x-656)*.8+(y-118)*.6,v=-(x-656)*.6+(y-118)*.8;if(u>64&&u<517&&Math.abs(v)<31)data[(y*W+x)*4+3]=0;}
 await save(sharp(data,{raw:{width:W,height:H,channels:4}}).extract({left:173,top:88,width:964,height:1012}).resize({width}),'greenhouse',90);
}
// 엔딩 줄에 쓰는 작은 그림: 이미 있는 병과 풍선을 겹쳐 「풍선 씌운 병」(의뢰 2의 창문 장치)을 만든다.
async function vent(){
 const art=async(name,scale)=>{const file=path.join(to,name),b=await box(file);return sharp(await sharp(file).extract(b).png().toBuffer()).resize({width:Math.round(b.width*scale)}).png().toBuffer({resolveWithObject:true});};
 const bottle=await art('empty-bottle-v1.webp',.62),balloon=await art('thermal-balloon-v1.webp',.52),W=Math.max(bottle.info.width,balloon.info.width),lap=26,H=bottle.info.height+balloon.info.height-lap;
 const whole=await sharp({create:{width:W,height:H,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:bottle.data,left:Math.round((W-bottle.info.width)/2),top:H-bottle.info.height},{input:balloon.data,left:Math.round((W-balloon.info.width)/2),top:0}]).png().toBuffer();
 await save(sharp(whole).resize({height:320}),'vent',88);
}
(async()=>{
 const only=process.argv.slice(2);
 if(!only.length||only.includes('vent'))await vent();
 for(const [name,width] of Object.entries(SIZES)){
  const src=path.join(from,`${name}.png`);if(!fs.existsSync(src)||(only.length&&!only.includes(name)))continue;
  if(name==='rocket'){await rocket(src,width);continue;}if(name==='greenhouse'){await greenhouse(src,width);continue;}
  const bg=name.startsWith('bg-');let img=sharp(src);if(!bg)img=img.extract(await box(src));
  const info=await img.resize({width,withoutEnlargement:true}).webp({quality:bg?80:88,alphaQuality:92}).toFile(path.join(to,`ws-${name}.webp`));
  console.log(`ws-${name}.webp ${info.width}x${info.height} ${(info.size/1024).toFixed(0)}KB`);
 }
})();
