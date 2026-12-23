import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/workshop/rules.js';

const range=(from,to,step)=>{const list=[];for(let v=from;v<=to+1e-9;v+=step)list.push(Math.round(v*1000)/1000);return list;};
const LAYOUTS=['wide','tall'];

test('로켓: 많이 누를수록 공기가 차지하는 칸이 줄고, 같은 각도에서는 더 멀리 간다',()=>{
 assert.equal(R.airCells(0),10);assert.equal(R.airCells(1),3);
 const cells=range(0,1,.1).map(R.airCells);assert.deepEqual(cells,[...cells].sort((a,b)=>b-a));
 for(const layout of LAYOUTS){const open={...R.ROCKET[layout],islands:{},right:1e5},reach=range(.1,1,.1).map(press=>R.fly(open,{angle:60,press,hose:true,nose:true}).path.at(-1)[0]);
  assert.deepEqual(reach,[...reach].sort((a,b)=>a-b),layout);}
});
test('로켓: 두 섬 모두 각도와 누른 정도를 여러 가지로 맞춰 닿을 수 있다',()=>{
 for(const layout of LAYOUTS){const geo=R.ROCKET[layout],angles={near:new Set(),far:new Set()};
  for(const angle of range(R.AIM[0],R.AIM[1],4))for(const press of range(.1,1,.05)){const r=R.fly(geo,{angle,press,hose:true,nose:true});if(r.hit){angles[r.hit].add(angle);
   const [[,before],[x,y]]=r.path.slice(-2),island=geo.islands[r.hit];assert.ok(before<=y&&y===island.y&&Math.abs(x-island.x)<=island.w/2,'섬 위로 내려앉는다');}}
  assert.ok(angles.near.size>=5&&angles.far.size>=5,`${layout} 가까운 섬 ${angles.near.size}, 먼 섬 ${angles.far.size}`);}
});
test('로켓: 힌트가 알려 주는 기울기에서는 톡톡 누르기로도 그 섬에 닿는다',()=>{
 for(const [view,geo] of Object.entries(R.ROCKET))for(const id of ['near','far']){
  const angle=R.easyAim(geo,id),taps=Array.from({length:14},(_,i)=>i+1).filter(n=>R.fly(geo,{angle,press:n*R.STEP,hose:true,nose:true}).hit===id);
  assert.ok(taps.length>=2,`${view} ${id}: ${angle}도에서 ${taps}번`);
 }
});
test('로켓: 덜 만들면 공기가 새는 까닭대로 실패한다',()=>{
 const geo=R.ROCKET.wide,shot={angle:60,press:.8};
 const loose=R.fly(geo,{...shot,hose:false,nose:true});assert.equal(loose.reason,'hose');assert.equal(loose.path.length,1);
 const open=R.fly(geo,{...shot,hose:true,nose:false}),[x,y]=open.path[0];assert.equal(open.reason,'nose');assert.ok(Math.hypot(open.path.at(-1)[0]-x,open.path.at(-1)[1]-y)<8,'제자리로 돌아온다');
});

test('온실 창문: 따뜻할수록 부피가 커지고, 막지 않은 병은 창문을 밀지 못한다',()=>{
 assert.ok(R.dayTemp(.5)>R.dayTemp(0));assert.ok(Math.abs(R.dayTemp(0)-R.dayTemp(1))<1e-9,'하루가 지나면 처음 온도로 돌아온다');
 for(const bottle of ['S','M','L']){const design={bottle,balloon:true,rod:120};assert.ok(R.ventState(design,.5).rise>R.ventState(design,.25).rise&&R.ventState(design,.25).rise>R.ventState(design,1).rise);assert.ok(Math.abs(R.ventState(design,0).rise-R.ventState(design,1).rise)<1e-9,'식으면 처음 부피로 돌아온다');}
 assert.ok(R.ventState({bottle:'L',balloon:true,rod:120},.5).rise>R.ventState({bottle:'M',balloon:true,rod:120},.5).rise,'공기가 많은 병이 더 많이 커진다');
 for(const t of [0,.5,1])assert.equal(R.ventState({bottle:'L',balloon:false,rod:R.VENT.rod[1]},t).open,0);
});
test('온실 창문: 한낮과 밤을 함께 맞추는 설계는 여러 가지이고, 작은 병으로는 안 된다',()=>{
 const good=bottle=>range(R.VENT.rod[0],R.VENT.rod[1],3).filter(rod=>['noon','night'].every(when=>R.ventPasses({bottle,balloon:true,rod},when)));
 assert.equal(good('S').length,0);assert.ok(good('M').length>=5);assert.ok(good('L').length>good('M').length);
 assert.ok(!R.ventPasses({bottle:'L',balloon:true,rod:R.VENT.rod[1]},'night'),'너무 길면 밤에 안 닫힌다');assert.ok(!R.ventPasses({bottle:'M',balloon:true,rod:R.VENT.rod[0]},'noon'),'너무 짧으면 한낮에 덜 열린다');
 assert.ok(!R.ventPasses({bottle:null,balloon:false,rod:100},'night'),'아무것도 안 만든 창문은 통과가 아니다');
});

test('자동차: 바람이 나가는 쪽의 반대쪽으로 가고, 옆으로 나간 바람은 차를 못 민다',()=>{
 assert.ok(R.driveCar(6,.5,180)>7);assert.ok(R.driveCar(6,.5,0)<5);assert.ok(Math.abs(R.driveCar(6,.5,90)-6)<.05);
 const gone=range(.1,.8,.1).map(air=>R.driveCar(1,air,180));assert.deepEqual(gone,[...gone].sort((a,b)=>a-b),'공기가 많을수록 더 멀리');
});
test('자동차: 창고까지 가고 승강장으로 돌아올 수 있으며, 도로 끝을 벗어나지 않는다',()=>{
 const {station,depot}=R.CAR,out=range(.05,1,.05).filter(air=>R.parkedAt(R.driveCar(station.x,air,180))==='depot'),back=range(.05,1,.05).filter(air=>R.parkedAt(R.driveCar(depot.x,air,0))==='station');
 assert.ok(out.length>=3&&back.length>=3,`${out.length}/${back.length}`);
 for(const aim of range(0,180,15))for(const from of [station.x,6,depot.x]){const x=R.driveCar(from,1,aim);assert.ok(x>=R.CAR.ends[0]&&x<=R.CAR.ends[1]);}
 assert.equal(R.parkedAt(R.driveCar(R.driveCar(station.x,.4,180),.2,180)),'depot','모자라면 이어서 갈 수 있다');
 assert.equal(R.parkedAt(R.driveCar(station.x,1,180)),null,'끝까지 불면 창고를 지나친다');assert.equal(R.parkedAt(R.driveCar(depot.x,1,0)),null,'끝까지 불면 승강장도 지나친다');
 assert.equal(R.parkedAt(R.driveCar(station.x,.6,180)),'depot');assert.equal(R.parkedAt(R.driveCar(depot.x,.6,0)),'station','한 칸씩 누르기만 해도 맞출 수 있다');
});

const ORDERS=[['lift','cart','cannon'],['cannon','cart','lift'],['lift','cannon','cart'],['cart','lift','cannon'],['cart','cannon','lift'],['cannon','lift','cart']];
test('연쇄 장치: 통하는 차례가 둘이고, 어느 화면 배치에서도 같다',()=>{
 for(const layout of LAYOUTS){const works=ORDERS.filter(sites=>['S','L'].some(bottle=>range(.3,1,.05).some(press=>R.runChain(R.CHAIN[layout],{sites,bottle,press,aim:180}).ok)));
  assert.deepEqual(works,[['lift','cart','cannon'],['cannon','cart','lift']],layout);
  for(const sites of works)assert.ok(range(.3,1,.05).filter(press=>R.runChain(R.CHAIN[layout],{sites,bottle:'L',press,aim:180}).ok).length>=5,`${layout} ${sites} 누르는 정도의 폭`);}
});
test('연쇄 장치: 실패하면 고칠 자리와 까닭을 말한다',()=>{
 for(const layout of LAYOUTS){const run=design=>R.runChain(R.CHAIN[layout],{sites:['lift','cart','cannon'],bottle:'L',press:.8,aim:180,...design});
  assert.equal(run({}).ok,true,layout);
  assert.deepEqual(run({aim:0}),{ok:false,site:1,reason:'cart-back'});
  assert.deepEqual(run({aim:90}),{ok:false,site:1,reason:'cart-side'});
  assert.deepEqual(run({press:.3}),{ok:false,site:2,reason:'cannon-weak'});
  assert.deepEqual(run({sites:['lift',null,'cannon']}),{ok:false,site:1,reason:'empty'});
  assert.deepEqual(run({sites:['cart','lift','cannon']}),{ok:false,site:0,reason:'cart-wall'});
  assert.deepEqual(run({sites:['cannon','cart','lift'],press:.6,bottle:'S'}),{ok:false,site:2,reason:'lift-low'});
  assert.deepEqual(run({sites:['cannon','cart','lift'],press:1}),{ok:false,site:0,reason:'cannon-far'});
  for(const press of range(0,1,.05))assert.ok(['cannon-gap','cart-wall'].includes(run({sites:['lift','cannon','cart'],press}).reason),`${layout} ${press} 어떤 세기로도 안 되는 자리에서는 세기 탓을 하지 않는다`);}
});
test('연쇄 장치: 세 장치가 모두 움직인 뒤에만 코어에 닿은 것으로 본다',()=>{
 for(const layout of LAYOUTS)for(const sites of ORDERS)for(const press of range(.3,1,.1)){const sim=R.createChain(R.CHAIN[layout],{sites,bottle:'L',press,aim:180});while(!sim.result)R.stepChain(sim);
  if(sim.result.ok)assert.ok(sim.mods.every(m=>m.state==='done'));}
 assert.deepEqual(Object.keys(R.PROPERTY).sort(),[...R.MODULES].sort());
});
