// 옆으로 달리는 「공기 대시」 규칙(2026-12-22 2차). 걷기·점프·떨어짐은 산길 규칙(mountain-rules)을 그대로 쓴다.
// 개념이 곧 조작 규칙이다: 무게 코스는 공기를 모을수록 공이 무거워져 저울 문이 열리고,
// 바람 코스는 바람개비 쪽으로 부채질해야 바람개비가 돌아 다리가 놓인다. 벌점·제한 시간은 없다.
import {groundAt} from './mountain-rules.js';

const base={speed:5.2,jump:8.6,gravity:26,stepUp:.34,edge:1,start:-1.5,fallBelow:-3};
const ground=(id,f0,f1,top,kind='grass')=>({id,f0,f1,x0:-1,x1:1,top,kind});

/** 축구공 무게 코스. 처음 공기 1칸, 펌프 셋을 모으면 4칸. */
export function weightCourse(){
 return {...base,kind:'weight',end:35,
  platforms:[ground('a',-2,9,0),ground('b',9,13,1.2,'stone'),ground('c',15,24,1.2),ground('plate',24,26,1.2,'plate'),ground('gate',26,27,5,'gate'),ground('d',27,35,1.2)],
  checkpoints:[{f:0,x:0},{f:16,x:0},{f:28,x:0}],
  pumps:[{f:4,y:.4},{f:11,y:1.6},{f:19,y:3.2}],
  plate:{f0:24,f1:26},goal:32,startAir:1,fullAir:4};
}
/** 부채 바람 코스. 바람개비 셋이 각각 빈 곳에 다리를 놓는다. */
export function windCourse(){
 return {...base,kind:'wind',end:42,
  platforms:[ground('a',-2,6,0),ground('b',10.6,17,.8),ground('c',21.6,27,.8),ground('c2',27,30,2,'stone'),ground('d',34.6,42,2)],
  checkpoints:[{f:0,x:0},{f:12,x:0},{f:23,x:0},{f:36,x:0}],
  pinwheels:[{f:7.2,y:1.4,bridge:{id:'bridge-1',f0:6,f1:10.6,top:0}},{f:18.2,y:2.2,bridge:{id:'bridge-2',f0:17,f1:21.6,top:.8}},{f:31.2,y:3.4,bridge:{id:'bridge-3',f0:30,f1:34.6,top:2}}],
  goal:39};
}
export const GUST_RANGE=3.6,BALL_GRAMS=430,GRAMS_PER_AIR=.4;
export function createDash(course){return {air:course.startAir??0,taken:[],ballOnPlate:false,spun:[],done:false};}
export const ballGrams=dash=>BALL_GRAMS+dash.air*GRAMS_PER_AIR;
/** 저울 문 높이: 공이 발판에 있을 때 무거울수록 많이 열린다. 공기를 다 모아야 지나갈 수 있다. */
export function gateTop(course,dash){
 const floor=1.2;if(!dash.ballOnPlate)return 5;
 return Math.min(5,floor+Math.max(0,course.fullAir-dash.air)*1.9);
}
/** 펌프에 몸이 닿으면 공기 1칸. 높이 있는 펌프는 뛰어서 닿는다. */
export function touchPumps(course,dash,runner){
 const got=[];
 course.pumps?.forEach((p,i)=>{if(!dash.taken.includes(i)&&Math.abs(runner.f-p.f)<.85&&runner.y<=p.y+.3&&runner.y+1.6>=p.y){dash.taken.push(i);dash.air++;got.push(i);}});
 return got;
}
export const onPlate=(course,runner)=>Boolean(course.plate)&&runner.ground&&runner.f>=course.plate.f0&&runner.f<=course.plate.f1;
/** 부채질: 바라보는 쪽(facing 1 또는 -1) 앞 GUST_RANGE 안의 바람개비만 돈다. 등 뒤로는 바람이 가지 않는다. */
export function fanGust(course,dash,runner,facing){
 const hit=[];
 course.pinwheels?.forEach((p,i)=>{const ahead=(p.f-runner.f)*facing;if(ahead>0&&ahead<=GUST_RANGE&&!dash.spun.includes(i)){dash.spun.push(i);hit.push(i);}});
 return hit;
}
/** 코스의 발판을 지금 상태에 맞춘다(저울 문 높이, 놓인 다리). groundAt이 이 목록을 그대로 읽는다. */
export function syncCourse(course,dash){
 const gate=course.platforms.find(p=>p.id==='gate');if(gate)gate.top=gateTop(course,dash);
 course.pinwheels?.forEach((p,i)=>{if(dash.spun.includes(i)&&!course.platforms.some(q=>q.id===p.bridge.id))course.platforms.push({...p.bridge,x0:-1,x1:1,kind:'bridge'});});
}
export const reachedGoal=(course,runner)=>runner.ground&&runner.f>=course.goal&&groundAt(runner.x,runner.f,course)>-Infinity;
