// 옆으로 달리는 「공기 대시」 규칙(2026-12-22 2차, 12-25 고침). 걷기·점프·떨어짐은 산길 규칙(mountain-rules)을 그대로 쓴다.
// 개념이 곧 조작 규칙이다: 무게 코스는 가시덤불에서 공기가 빠진 공으로는 저울 문이 다 열리지 않고,
// 바람 코스는 바람개비 쪽으로 부채질해야 바람개비가 돌아 다리가 놓인다. 벌점·제한 시간은 없다.
import {groundAt} from './mountain-rules.js';

const base={speed:5.2,jump:8.6,gravity:26,stepUp:.34,edge:1,start:-1.5,fallBelow:-3};
const ground=(id,f0,f1,top,kind='grass')=>({id,f0,f1,x0:-1,x1:1,top,kind});

/** 축구공 무게 코스(12-25: 의뢰 「공기를 빼면」과 같은 방향). 공기가 가득한 공으로 첫 문을 열고, 덤불을 지나며 공기가 샌 공을 둘째 저울에 올린다.
 * 덤불은 한 번에 뛰어넘을 수 없는 길이라 누구나 공기가 빠진 공을 재어 보게 된다. */
export function weightCourse(){
 return {...base,kind:'weight',end:35,
  platforms:[ground('a',-2,4.5,0),ground('plate-1',4.5,7,0,'plate'),ground('gate-1',7,8,3.8,'gate'),ground('b',8,10.5,0),ground('b2',10.5,13,1.2,'stone'),ground('c',15,23.5,1.2),ground('plate-2',23.5,26,1.2,'plate'),ground('gate-2',26,27,5,'gate'),ground('d',27,35,1.2)],
  checkpoints:[{f:0,x:0},{f:9,x:0},{f:15.7,x:0},{f:28,x:0}],
  gates:[{f0:4.5,f1:7,floor:0},{f0:23.5,f1:26,floor:1.2,pump:22.9}],
  thorns:{f0:16.8,f1:22},goal:32,startAir:4,fullAir:4};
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
export function createDash(course){return {air:course.startAir??0,on:null,open:[],weighed:[],leakIn:0,spun:[],done:false};}
export const ballGrams=dash=>BALL_GRAMS+dash.air*GRAMS_PER_AIR;
/** 저울 문 높이: 공이 발판에 있을 때 공이 가벼울수록 덜 내려간다. 공기가 한 칸만 모자라도 뛰어넘을 수 없고, 한 번 다 열린 문은 열려 있다. */
export function gateTop(course,dash,i){
 const {floor}=course.gates[i];if(dash.open[i])return floor;
 return floor+(dash.on===i?1.5+(course.fullAir-dash.air)*.65:3.8);
}
/** 지금 밟고 있는 저울 발판(없으면 -1). */
export const plateAt=(course,runner)=>runner.ground?(course.gates||[]).findIndex(g=>runner.f>=g.f0&&runner.f<=g.f1):-1;
const tryGate=(course,dash)=>{if(dash.on!==null&&dash.air>=course.fullAir)dash.open[dash.on]=true;};
/** 공을 저울 발판에 올린다. 처음 잰 무게는 남겨 두어 두 저울의 숫자를 비교할 수 있다. */
export function weighBall(course,dash,i){dash.on=i;dash.weighed[i]??=ballGrams(dash);tryGate(course,dash);}
/** 발판을 벗어나면 공을 다시 들고 간다(발판 위에서 폴짝 뛰는 동안에는 그대로 둔다). */
export function carryBall(course,dash,runner){const g=course.gates?.[dash.on];if(g&&(runner.f<g.f0||runner.f>g.f1))dash.on=null;}
/** 저울에 올린 공에 펌프로 공기를 한 칸 넣는다. */
export function pumpBall(course,dash){if(dash.on===null||dash.air>=course.fullAir)return false;dash.air++;tryGate(course,dash);return true;}
/** 가시덤불을 밟고 있는 동안 공기가 한 칸씩 샌다(한 칸은 남는다). 방금 샜으면 true. */
export function leakAir(course,dash,runner,dt){
 const {thorns}=course;if(!thorns||dash.air<=1||!runner.ground||runner.f<thorns.f0||runner.f>thorns.f1)return false;
 dash.leakIn-=dt;if(dash.leakIn>0)return false;
 dash.leakIn=.35;dash.air--;return true;
}
// 방향을 계속 누르거나 점프해도 다리가 생기기 전에는 발이 절벽을 넘지 않는다.
// 한 프레임의 최대 이동은 5.2 × 0.05칸이다. 반 칸 앞에서 멈추면 늦은 프레임에도 안전하다.
export function windStep(course,dash,runner,dir){
 return dir>0&&course.pinwheels.some((p,i)=>!dash.spun.includes(i)&&runner.f>=p.bridge.f0-.5)?0:dir;
}
/** 표시와 부채질 모두 같은 거리·방향 판정을 쓴다. */
export function gustTarget(course,dash,runner,facing){
 return course.pinwheels?.findIndex((p,i)=>{
  const ahead=(p.f-runner.f)*facing;
  return !dash.spun.includes(i)&&ahead>0&&ahead<=GUST_RANGE+1e-9;
 })??-1;
}
export function fanGust(course,dash,runner,facing){
 const i=gustTarget(course,dash,runner,facing);
 if(i<0)return [];
 dash.spun.push(i);return [i];
}
/** 코스의 발판을 지금 상태에 맞춘다(저울 문 높이, 놓인 다리). groundAt이 이 목록을 그대로 읽는다. */
export function syncCourse(course,dash){
 course.gates?.forEach((g,i)=>{course.platforms.find(p=>p.id===`gate-${i+1}`).top=gateTop(course,dash,i);});
 course.pinwheels?.forEach((p,i)=>{if(dash.spun.includes(i)&&!course.platforms.some(q=>q.id===p.bridge.id))course.platforms.push({...p.bridge,x0:-1,x1:1,kind:'bridge'});});
}
export const reachedGoal=(course,runner)=>runner.ground&&runner.f>=course.goal&&groundAt(runner.x,runner.f,course)>-Infinity;
/** 화면 자막. 일어난 일까지만 말하고 결론은 말하지 않는다(12-25). end는 녹음이 있다. */
export const DASH_TEXT={
 weight:{place:'공 무게 저울 문',intro:'축구공에서 공기가 빠지면 무게는 어떻게 될까요?\n저울 발판에 공을 올려 문을 열며 가요.',action:'공 올리기',pump:'공기 넣기',
  step:'저울 발판이에요. 공을 올려 봐요.',leak:'앗, 가시에 찔린 공에서 공기가 새요!',light:'저울 문이 덜 열렸어요. 펌프로 공기를 넣어 봐요.',more:'공에 공기를 한 칸 넣었어요.',open:'저울 문이 열렸어요!',
  end:'저울 문을 모두 지났어요! 이제 처음 질문에 답해 봐요.'},
 wind:{place:'바람개비 다리',intro:'부채를 부쳐 바람개비 쪽으로 바람을 보내면 어떻게 될까요?\n바람개비 앞에서 부채질해 다리를 놓아요.',action:'부채질',
  back:'오른쪽을 보고 부채질해요.',far:'바람개비에 조금 더 가까이 가요.',spin:'다리가 놓였어요!',
  ready:'지금 부채질해 봐요!',jump:'턱이 있어요. 오른쪽으로 가면서 점프해요.',cross:'다리를 건너 선풍기까지 가요.',
  end:'다리를 모두 건넜어요! 이제 처음 질문에 답해 봐요.'}
};
