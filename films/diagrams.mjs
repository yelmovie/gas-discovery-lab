// 프로그램으로 그리는 두 실험 영상. SVG 한 프레임을 웹 미리보기와 배포용 영상이 함께 쓴다.
import { FILM, BATHS, filmState, liftSensor } from '../src/workshop/rules.js';
import { CONCEPT_CLIPS, CONCEPT_SECONDS, CUE_SECONDS } from '../src/concept-clips.js';

export const diagramFilm = id => ({ id, diagram:true, tags:[0,1,2].map(beat=>({beat})) });
function draw({id,cues,beat,room,warm,cold,hotRise,coldRise,sensorRise}, t) {
 const k=Math.min(2,Math.floor(t/beat));
 const ease=(start,duration)=>{const x=Math.min(1,Math.max(0,(t-start)/duration));return x*x*(3-2*x);};
 const ink='#123f42', teal='#146663', amber='#a74222', blue='#135c9d', paper='#fffcf2';
 const box=(x,y,w,h,color,edge='none',radius=12,width=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${color}" stroke="${edge}" stroke-width="${width}"/>`;
 const circle=(x,y,r,color,edge='none',width=3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${edge}" stroke-width="${width}"/>`;
 const line=(x,y,X,Y,color=ink,w=5,dash='none')=>`<path d="M${x} ${y}L${X} ${Y}" fill="none" stroke="${color}" stroke-width="${w}" stroke-dasharray="${dash}" stroke-linecap="round"/>`;
 const label=(x,y,text,size=32,color=ink)=>`<text text-anchor="middle" x="${x}" y="${y}" font-size="${size}" fill="${color}" font-family="Apple SD Gothic Neo, NanumSquare Neo, Noto Sans CJK KR, sans-serif" font-weight="bold">${text}</text>`;
 const chip=(x,y,w,text,color=teal)=>box(x-w/2,y-32,w,55,color,'none',27)+label(x,y+6,text,28,'#fff');
 const ball=(x,y)=>circle(x,y,23,'url(#ball)',blue,3)+circle(x-8,y-9,5,'#fff');
 const film=(x,y,r,ratio)=>{
  const h=ratio*r,R=Math.abs(h)<.1?0:(r*r+h*h)/2/Math.abs(h);
  const d=`M${x-r} ${y}`+(R?`A${R} ${R} 0 0 ${h>0?1:0} ${x+r} ${y}`:`H${x+r}`);
  return `<path d="${d}" fill="#b9f4fc" fill-opacity=".4" stroke="#183958" stroke-width="10"/><path d="${d}" fill="none" stroke="url(#shimmer)" stroke-width="6"/>`+
   (Math.abs(h)>14?circle(x-r*.38,y-h*.67,Math.min(9,r/9),'#fff'):'');
 };
 function bottle(x,y,ratio,water) {
  return `<g transform="translate(${x} ${y})">
  <path d="M-60 0V65C-60 100-94 86-94 152V295Q-94 315-74 315H74Q94 315 94 295V152C94 86 60 100 60 65V0Z" fill="url(#glass)" stroke="#396978" stroke-width="5"/>
  ${box(-66,-4,132,16,'url(#glass)',ink,7)}${line(-77,140,-77,260,'#ffffff',8)}
  ${water?box(-170,145,340,178,'#8bdae7a0','#437586',17,5)+line(-170,145,170,145,'#146781',7)+line(-155,166,155,166,'#fff',4):''}
  ${film(0,0,54,ratio)}${label(0,220,'공기',30)}</g>`;
 }
 function experiment() {
  const ratio=hotRise*ease(4.25,1.75)+(coldRise-hotRise)*ease(8.2,2.2);
  const title=['처음 공기 '+room+'℃','따뜻한 물 '+warm+'℃','찬물 '+cold+'℃'][k],color=[teal,amber,blue][k];
  return chip(321,130,268,title,color)+bottle(321,213,ratio,k>0)+line(406,212,725,296,teal,4,'9 12')+
   circle(914,338,207,paper,color,6)+circle(914,338,195,'url(#lens)')+
   `<g clip-path="url(#lensClip)">${box(770,337,288,221,'url(#glass)',ink,4,5)}${box(764,334,300,22,'url(#glass)',ink,7)}
    ${film(914,340,134,ratio)}${Math.abs(ratio)>.08?line(786,340,1042,340,ink,3,'9 10'):''}</g>`+
   chip(916,527,260,['평평한 비눗막','바깥쪽으로','병 안쪽으로'][k],color);
 }
 function machines() {
  // 피스톤과 수레, 센서로 작동하는 모터의 세 동작을 나누어 보여 준다.
  const press=88*(ease(.4,1.2)-ease(2,.38)),flight=Math.min(1,Math.max(0,(t-2.08)/1.48)),cart=ease(4.55,2.5);
  const heat=ease(8.15,1),rise=113*ease(9.28,1.65),x=573+135*cart,top=310-rise;
  return [242,640,1038].map((x,i)=>box(x-181,133,362,420,paper,i===k?teal:'#dfd5b9',22,i===k?6:3)
   +chip(x,508,316,['공기 대포','바람 수레','센서 → 모터'][i],i===k?teal:'#536d70')).join('')+
   box(182,241,120,196,'url(#glass)',ink,9,5)+box(189,251+press,106,177-press,'#7bc9ee','none',3)+
   line(242,174+press,242,250+press,'#bd8732',15)+line(203,175+press,281,175+press,amber,18)+line(189,249+press,295,249+press,teal,12)+
   line(303,400,342,400,ink,36)+line(342,400,342,308,ink,36)+line(303,400,342,400,'#d9aa5f',25)+line(342,400,342,310,'#d9aa5f',25)+
   ball(342,281-4*90*flight*(1-flight))+
   box(x-92,359,184,28,'#e5af5a',ink,9,4)+circle(x-57,408,26,ink)+circle(x+57,408,26,ink)+circle(x-57,408,12,paper)+circle(x+57,408,12,paper)+
   circle(x,342-(1-cart)*74,20+74*(1-cart),'url(#red)',amber,4)+line(x,351,x-83,351,teal,16)+
   (cart>0&&cart<1?[0,1,2].map(i=>line(x-102,332+18*i,x-105-(i===1?64:42),332+18*i,blue,7)).join(''):'')+
   line(917,426,917,188,teal,12)+line(1159,426,1159,188,teal,12)+
   box(954,398,168,51,heat>0?'#67bcce':'#e0eef0',ink)+box(982,377,112,67,'url(#glass)',ink)+box(997,370,82,12,'url(#glass)',ink,5)+film(1038,371,36,sensorRise*heat)+
   circle(1112,355,11,heat>.6?'#64d06e':'#ded5be',ink)+line(1125,355,1159,355,teal,5)+
   box(900,top,276,19,'#d9a452',ink,6,4)+ball(1038,top-24)+label(1038,429,heat>0?'따뜻한 물':'물',22);
 }
 const temp=id==='temperature';
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
 <defs>
 <linearGradient id="glass"><stop stop-color="#8ac1c8"/><stop offset=".12" stop-color="#fff"/><stop offset=".24" stop-color="#bce3e5"/><stop offset=".8" stop-color="#ecffff"/><stop offset="1" stop-color="#6da8b6"/></linearGradient>
 <linearGradient id="lens" x2="0" y2="1"><stop stop-color="#134152"/><stop offset="1" stop-color="#61c2cc"/></linearGradient>
 <linearGradient id="shimmer"><stop stop-color="#65f7df"/><stop offset=".25" stop-color="#fff"/><stop offset=".43" stop-color="#f69de9"/><stop offset=".7" stop-color="#fff178"/><stop offset="1" stop-color="#52e4f4"/></linearGradient>
 <radialGradient id="ball" cx=".32" cy=".24" r=".76"><stop stop-color="#efffff"/><stop offset=".55" stop-color="#72d8f1"/><stop offset="1" stop-color="#1c7eba"/></radialGradient>
 <radialGradient id="red" cx=".3" cy=".2" r=".8"><stop stop-color="#ffded0"/><stop offset=".34" stop-color="#ff6356"/><stop offset="1" stop-color="#bb2834"/></radialGradient>
 <clipPath id="lensClip"><circle cx="914" cy="338" r="195"/></clipPath>
 <pattern id="grid" patternUnits="userSpaceOnUse" width="40" height="40"><path d="M40 0H0V40" stroke="#e7dcc7" fill="none"/></pattern></defs>
 ${box(0,0,1280,720,'#f9f3e5','none',0)}${box(0,0,1280,720,'url(#grid)','none',0)}
 ${label(640,76,temp?'온도가 달라지면 비눗막은 어떻게 될까요?':k===2?'비눗막이 부풀면 센서가 감지하고 모터가 판을 올려요.':'공기의 성질을 장치에 어떻게 이용할까요?',k===2&&!temp?39:44)}
 ${temp?experiment():machines()}${box(46,580,1188,114,ink,'none',23)}
 ${label(640,650,cues[k],cues[k].length>32?32:39,'#fffdf6')}</svg>`;
}
function params(id) {
 return {id,cues:CONCEPT_CLIPS[id][1],beat:CUE_SECONDS,room:FILM.room,warm:BATHS.warm.water,cold:BATHS.cold.water,
  hotRise:filmState(BATHS.warm.water).height/FILM.radius,coldRise:filmState(BATHS.cold.water).height/FILM.radius,
  sensorRise:liftSensor('L').height/FILM.radius};
}
export const diagramFrame=(id,t)=>draw(params(id),t);
export function diagramPage(id){
 return `<!doctype html><html lang="ko"><meta charset="utf-8"><title>${CONCEPT_CLIPS[id][0]}</title>
<style>body{margin:0;background:#f9f3e5}svg{width:100vw;height:100vh}</style>
<main data-duration="${CONCEPT_SECONDS}"></main><script>
const render=${draw.toString()}, spec=${JSON.stringify(params(id))};
let start;function frame(ms){start??=ms;document.querySelector('main').innerHTML=render(spec,((ms-start)/1000)%${CONCEPT_SECONDS});requestAnimationFrame(frame)}
requestAnimationFrame(frame);</script></html>`;
}
