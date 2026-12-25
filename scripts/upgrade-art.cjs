// 12-25 고도화 그림: asset-bank의 GPT 원본에서 물건을 하나씩 잘라 화면 크기로 줄인다(배송소 시험대, 새는 틈 찾기, 공기 대시).
// 사용: node scripts/upgrade-art.cjs [이름 …]   원본은 바꾸지 않는다. sharp는 5magnet의 것을 빌려 쓴다.
const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
const sharp=require(path.join(root,'../5magnet/node_modules/sharp'));
const from=path.join(root,'asset-bank/original/generated-20261225'),to=path.join(root,'public/assets');
// [원본, [왼쪽, 위, 너비, 높이], 줄일 높이, 나갈 파일, 더 할 일]. 깃털은 깃대를 아래로 쥐고 끝을 이음매에 대므로 위아래를 뒤집고(flip), 깃발은 옆 덤불이 걸친 모서리를 비운다(clear). 상태가 바뀌는 그림(봉지·로봇·물병)은 같은 크기로 잘라 겹쳐도 어긋나지 않는다.
const CUTS=[
 ['pouch',[54,217,424,550],480,'visuals/test-pouch-fresh-v1'],['pouch',[556,217,424,550],480,'visuals/test-pouch-brown-v1'],['pouch',[1057,217,424,550],480,'visuals/test-pouch-flat-v1'],
 ['robot',[62,163,424,690],560,'visuals/test-robot-rest-v1'],['robot',[557,163,424,690],560,'visuals/test-robot-green-v1'],['robot',[1050,163,424,690],560,'visuals/test-robot-amber-v1'],
 ['bottle',[118,90,340,836],640,'visuals/test-bottle-full-v2'],['bottle',[597,90,340,836],640,'visuals/test-bottle-dent-v2'],['bottle',[1079,90,340,836],640,'visuals/test-bottle-flat-v2'],
 ['candle',[57,377,336,343],260,'visuals/test-candle-v1'],['candle',[500,332,192,365],280,'visuals/test-flame-v1'],['candle',[808,258,157,503],360,'visuals/test-smoke-v1'],['candle',[1057,341,450,379],320,'visuals/test-jug-v1'],
 ['tools',[70,328,378,385],320,'visuals/test-clock-v1'],['tools',[581,346,75,337],260,'visuals/test-clock-hand-v1'],['tools',[826,321,163,396],360,'visuals/leak-feather-v1',{flip:true}],['tools',[1103,344,355,363],220,'visuals/leak-plug-v1'],
 ['dash',[74,555,349,354],180,'run-stage/dash-ball'],['dash',[619,104,322,806],420,'run-stage/dash-flag',{clear:(x,y)=>x>300&&y>300}],['dash',[926,552,542,360],240,'run-stage/dash-bush'],['gate',[310,42,403,1451],640,'run-stage/dash-gate'],
 ['leakball',null,480,'visuals/example-soccer-leak-v1'],
 // 산길의 바람개비에서 날개만(막대 자리는 비운다). 달리기에서 날개만 돌린다.
 ['../../../public/assets/run-stage/pinwheel.webp',[0,0,232,222],222,'run-stage/dash-blades',{clear:(x,y)=>x>=100&&y>215.6-(x-107)*.46}],
];
/** 옅은 빛 번짐(알파 32 아래)은 걷는다. 밝은 바탕에서 얼룩처럼 보인다. */
async function cut(src,box,clear=()=>false){if(!box)return sharp(src);const [left,top,width,height]=box;const {data,info}=await sharp(src).ensureAlpha().extract({left,top,width,height}).raw().toBuffer({resolveWithObject:true});for(let i=3;i<data.length;i+=4){const n=(i-3)/4;if(data[i]<32||clear(n%info.width,Math.floor(n/info.width)))data[i]=0;}return sharp(data,{raw:{width:info.width,height:info.height,channels:4}});}
(async()=>{
 const only=process.argv.slice(2);
 if(!only.length||only.includes('bench')){const info=await sharp(path.join(from,'bench.png')).resize({width:1100}).webp({quality:80}).toFile(path.join(to,'visuals/test-bench-v1.webp'));console.log(`visuals/test-bench-v1.webp ${info.width}x${info.height} ${(info.size/1024).toFixed(0)}KB`);}
 for(const [name,box,height,out,{flip=false,clear}={}] of CUTS){const src=path.join(from,name.includes('.')?name:`${name}.png`);if(!fs.existsSync(src)||(only.length&&!only.includes(name)))continue;
  const info=await (await cut(src,box,clear)).flip(flip).resize({height,withoutEnlargement:true}).webp({quality:88,alphaQuality:92}).toFile(path.join(to,`${out}.webp`));console.log(`${out}.webp ${info.width}x${info.height} ${(info.size/1024).toFixed(0)}KB`);}
})();
