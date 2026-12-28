import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/workshop/rules.js';

const range=(from,to,step)=>{const list=[];for(let v=from;v<=to+1e-9;v+=step)list.push(Math.round(v*1000)/1000);return list;};
const LAYOUTS=['wide','tall'];

const shot=(geo,angle,press,more={})=>R.fly(geo,{angle,press,cap:true,nose:true,...more});
test('로켓: 많이 당길수록 공기가 차지하는 칸이 줄고, 같은 기울기에서는 더 멀리 간다',()=>{
 assert.equal(R.airCells(0),10);assert.equal(R.airCells(1),3);assert.equal(R.airCells(.5,true),6.5);
 const cells=range(0,1,.1).map(press=>R.airCells(press));assert.deepEqual(cells,[...cells].sort((a,b)=>b-a));
 for(const layout of LAYOUTS){const open={...R.ROCKET[layout],islands:{},right:1e5},reach=range(.1,1,.1).map(press=>shot(open,60,press).path.at(-1)[0]);
  assert.deepEqual(reach,[...reach].sort((a,b)=>a-b),layout);}
});
test('로켓: 두 섬 모두 여러 기울기에서 넉넉히 닿고, 언제나 위에서 섬에 내려앉는다',()=>{
 for(const layout of LAYOUTS){const geo=R.ROCKET[layout],wide={near:0,far:0};
  for(const angle of range(R.AIM[0],R.AIM[1],5)){const hits={near:0,far:0};
   for(let n=1;n<=35;n++){const r=shot(geo,angle,n*R.STEP);if(!r.hit)continue;hits[r.hit]++;const [[,before],[x,y]]=r.path.slice(-2),s=geo.islands[r.hit],off=Math.abs(x-s.x);
    assert.ok(before<=y+1&&Math.abs(y+R.SHOT.half-s.y-8.5)<8.6&&off<=s.w*.61,'섬 위로 내려앉는다');assert.equal(r.bump,0,'다른 섬에 부딪혀 떨어진 로켓은 닿은 것이 아니다');}
   for(const id of ['near','far'])if(hits[id]>=5)wide[id]++;}
  assert.ok(wide.near>=8&&wide.far>=4,`${layout} 다섯 칸 넘게 닿는 기울기: 가까운 섬 ${wide.near}, 먼 섬 ${wide.far}`);}
});
test('로켓: 섬 위로 내려오면 끝에 걸려도 착지하고, 옆에 부딪힌 로켓은 섬 바깥쪽으로 떨어진다',()=>{
 for(const [view,geo] of Object.entries(R.ROCKET))for(const angle of range(R.AIM[0],R.AIM[1],1))for(let n=3;n<=35;n++){
  const r=shot(geo,angle,n*R.STEP);if(!r.bump)continue;const s=geo.islands[r.struck],off=i=>Math.abs(r.path.at(i)[0]-s.x);
  assert.equal(r.hit,null);assert.ok(off(-1)>=off(r.bump-1),`${view} ${angle}도 ${n}칸: 바깥쪽`);
  if(r.bump>r.top&&r.path[r.bump][1]+R.SHOT.half<s.y+40)assert.ok(off(r.bump-1)>s.w*.68,`${view} ${angle}도 ${n}칸: 섬 위였는데 부딪힘`);}
});
test('로켓: 발사대에 꽂힌 로켓은 어떤 기울기에서도 섬에 닿지 않는다',()=>{
 const {rest,half,cone}=R.SHOT;for(const [view,geo] of Object.entries(R.ROCKET))for(const angle of range(R.AIM[0],R.AIM[1],1)){const a=angle*Math.PI/180,r=rest+half*2+cone,x=geo.pivot[0]+r*Math.cos(a),y=geo.pivot[1]-r*Math.sin(a);
  for(const s of Object.values(geo.islands))assert.ok(x<s.x-s.w/1.42-20||y>s.y+s.h||y<s.y-20,`${view} ${angle}도`);}
});
test('로켓: 힌트가 알려 주는 기울기에서는 당기는 길이만 바꿔도 두 섬에 닿고, 톡 누른 첫 자리는 닿지 않는다',()=>{
 for(const [view,geo] of Object.entries(R.ROCKET)){for(const id of ['near','far']){
   const steps=Array.from({length:35},(_,i)=>i+1).filter(n=>shot(geo,geo.hint,n*R.STEP).hit===id);assert.ok(steps.length>=8,`${view} ${id}: ${steps.length}칸`);}
  assert.equal(shot(geo,45,3*R.STEP).hit,null,view);}
});
test('로켓: 빗나간 까닭을 지난 자국대로 말하고, 과녁 가운데일수록 별이 많다',()=>{
 const far={low:0,short:0,hit:1,long:2}; /* 더 당길수록 못 미침 → 닿음 → 지나침 차례로만 바뀐다 */
 for(const [view,geo] of Object.entries(R.ROCKET))for(const id of ['near','far']){
  const seen=range(3,35,1).map(n=>shot(geo,geo.hint,n*R.STEP)).filter(r=>r.reason!=='bump').map(r=>far[r.hit===id?'hit':R.missOf(geo,r.path,id)]);
  assert.deepEqual(seen,[...seen].sort(),`${view} ${id}`);assert.ok(seen.includes(0)&&seen.includes(1));}
 assert.deepEqual([0,.11,-.2,.4,-.6].map(R.starsOf),[3,3,2,1,1]);
});
test('로켓: 덜 만들면 공기가 새는 까닭대로 실패한다',()=>{
 const geo=R.ROCKET.wide,loose=shot(geo,60,.8,{cap:false});assert.equal(loose.reason,'cap');assert.equal(loose.path.length,1);
 const open=shot(geo,60,.8,{nose:false}),[x,y]=open.path[0];assert.equal(open.reason,'nose');assert.ok(open.path.length>5);assert.ok(Math.hypot(open.path.at(-1)[0]-x,open.path.at(-1)[1]-y)<8,'제자리로 돌아온다');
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
 /* 12-26: 한 칸도 못 가면 관을 돌리라고 한다. 어느 자리에서든 공기 한 칸으로 갈 수 있는 쪽이 하나는 있어야 그 말이 막다른 길이 되지 않는다 */
 for(const x of range(R.CAR.ends[0],R.CAR.ends[1],.1))assert.ok([0,180].some(aim=>Math.abs(R.driveCar(x,.2,aim)-x)>=.5),`${x}에서 움직일 수 있다`);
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

test('로켓: 섬을 누른 순서에 관계없이 가로·세로에서 두 과녁 중앙에 착지한다',()=>{
 for(const [layout,geo] of Object.entries(R.ROCKET)){
  for(const id of ['near','far']){
   const {angle,press}=R.islandAim(geo,id),island=geo.islands[id];
   assert.ok(angle>=R.AIM[0]&&angle<=R.AIM[1]);
   assert.equal(press,Math.round(press*70)/70,'당기기 눈금과 일치한다');
   const result=shot(geo,angle,press);
   const [x,y]=result.path.at(-1);
   assert.equal(result.hit,id,layout+' '+id);
   assert.equal(result.bump,0);
   assert.equal(y+R.SHOT.half,island.y);
   assert.ok(Math.abs(x-island.x)<2);
   assert.equal(R.starsOf((x-island.x)/island.w),3);
   assert.ok(Math.min(...result.path.map(p=>p[1]))>(layout==='wide'?132:160));
   for(const d of [-1,1]){
    assert.equal(shot(geo,angle+d,press).hit,id);
    assert.equal(shot(geo,angle,press+d*R.STEP).hit,id);
   }
  }
 }
});
