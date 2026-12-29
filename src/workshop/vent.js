// 공기 공작소 의뢰 2. 같은 병을 두 수조로 옮겨 입구의 비눗막을 관찰한다.
import { createStage, mix, ease } from './stage.js';
import { FILM, BATHS, filmState, filmObservations, clamp } from './rules.js';
import { sound } from '../audio.js';

const SET = {
 wide: { w: 1300, h: 660, floor: 596, offset: 405, tank: 370 },
 tall: { w: 900, h: 930, floor: 844, offset: 280, tank: 300 },
};
const keys = Object.keys(BATHS);
const condition = id => BATHS[id].label + ' ' + BATHS[id].water + '℃';
const reading = air => ({ flat: '처음에는 평평해요', out: '바깥으로 부풀었어요', in: '안으로 들어갔어요' })[filmState(air).shape];
const hues = { warm: '#ad4120', cold: '#1164a1' };
const explanation = '따뜻해져 병 속 공기의 부피가 커졌어요';
const temperature = id => BATHS[id]?.water ?? FILM.room;
const travel = .95, change = 1.65;

export function mountFilm(host, task, ctx) {
 const S = createStage(host, ctx, { device: 'film', label: '가운데 공기가 든 병 한 개, 왼쪽 따뜻한 물, 오른쪽 찬물. 병 입구는 물 밖에 놓여요.',
  layouts: SET, backdrop: { name: 'workshop', ground: .85, at: tall => SET[tall ? 'tall' : 'wide'].floor } });
 const layout = () => SET[S.view.tall ? 'tall' : 'wide'];
 const xAt = id => layout().w / 2 + (id === 'warm' ? -1 : id === 'cold' ? 1 : 0) * layout().offset;
 // 예전 창문 활동의 설계나 시범 데이터로 관찰을 건너뛰지 않는다.
 const draft = ctx.draft?.device === 'film' ? ctx.draft : {};
 const order = filmObservations(draft.order).map(o => o.bath);
 let sealed = draft.sealed === true || order.length > 0;
 let misses = Number.isInteger(draft.misses) && draft.misses > 0 ? draft.misses : 0;
 let current = order.includes(draft.current) ? draft.current : order.at(-1);
 let review = Boolean(draft.review && order.length === 2);
 let air = temperature(current), moving = null, busy = false, reopen = null, demo = null;
 const save = () => ctx.saveDraft({ device: 'film', sealed, order: [...order], current, review, misses });
 const available = id => sealed && !busy && !demo && !S.asking && !S.done && current !== id;
 const other = () => keys.find(id => id !== current);
 const target = id => '[data-spot="' + id + '"]';
 const board = () => S.goals(keys.map(id => ({ label: BATHS[id].label + ' 관찰', done: order.includes(id) })));
 function guide() {
  if (demo || S.asking || S.done || busy) return;
  board();
  const intro = !sealed, next = current && BATHS[other()].label;
  const prompt = intro ? '병 입구에 비눗막을 씌워요.' : !current ? '물을 골라 병을 담가 보세요.' :
   next + '에' + (review ? ' 다시 담가 비눗막을 살펴봐요.' : ' 옮기면 비눗막은 어떻게 될까요?');
  ctx.question(intro ? '준비' : review ? '다시 관찰' : '실험', prompt);
  ctx.nextAction(intro ? target('soap') : keys.filter(available).map(target));
  S.say(intro ? '준비' : '비교', intro ? '병 안에는 공기가 들어 있어요.' :
   !current ? '처음 공기는 20℃예요. 물을 눌러 보세요.' : '점선은 처음 비눗막이 있던 자리예요.',
   intro ? ['가운데 병을 눌러요.', '비눗물로 입구를 덮으면 공기가 드나들지 않아요.'] :
    ['수조를 누르면 병을 옮겨요.', '물은 병 안으로 들어가지 않아요.', '처음에 평평했던 막과 지금의 모양을 비교해요.']);
 }
 function ask() {
  S.ask({
   question: '따뜻한 물에서 비눗막은 왜 부풀었을까요?',
   options: [explanation, '바깥 공기가 병 안으로 더 들어왔어요', '따뜻해져 병 속 공기의 부피가 작아졌어요'],
   answer: explanation, retry: '처음 비눗막의 위치와 비교해요.',
   hints: ['병 입구는 비눗막으로 덮여 있어요.', '공기가 새로 들어올 수 있을까요?', '비눗막이 바깥으로 부풀면 공기가 차지하는 공간은 어떻게 될까요?'],
   onRight: () => {
    S.finish();
    ctx.complete(task.why, { device: 'film', property: 'temperature', attempts: misses + 1, firstTry: misses === 0,
     initial: FILM.room, observations: filmObservations(order) });
   },
   onWrong: (open, back) => {
    if (!back) misses++;
    review = true; reopen = open; save(); guide();
   },
  });
 }

 // 병을 들어 수조 위로 옮긴 뒤 내린다. 잠기기 전에는 막 모양이 바뀌지 않는다.
 // 물 온도는 고정하고 열평형에 다가가는 시간만 단축한다. 실제 소요 시간이나 실측값은 표시하지 않는다.
 function immerse(to, practice = false) {
  if (!practice && !available(to)) return;
  const from = current, before = temperature(from);
  busy = true; moving = { from, to, progress: 0 };
  ctx.nextAction([]);
  ctx.question(practice ? '시범' : '관찰', '병 입구의 비눗막이 어떻게 변하나요?');
  if (!practice) { sound('tap'); S.say('관찰', '시간이 지나는 모습을 빠르게 보여 줘요.'); }
  const stopMove = S.tween(S.calm() ? .12 : travel, k => { moving.progress = k; }, () => {
   moving = null; current = to;
   const stopHeat = S.tween(change, k => { air = mix(before, temperature(to), k); }, () => {
    air = temperature(to);
    if (practice) return;
    if (!order.includes(to)) order.push(to);
    review = false; S.forget(); save(); board();
    S.say('관찰 결과', BATHS[to].label + '에서 비눗막이 ' + reading(air) + '.');
    if (order.length < 2) { busy = false; guide(); return; }
    S.wait(1.15, () => {
     busy = false; const open = reopen || ask; reopen = null; open();
    });
   });
   if (practice) demo.cancel = stopHeat;
  });
  if (practice) demo.cancel = stopMove;
 }
 function seal() {
  if (sealed || demo) return;
  sound('tap'); sealed = true; save(); guide();
 }
 const buttonY = () => layout().floor - (S.view.tall ? 477 : 132);
 S.spot('soap', { label: '병 입구에 비눗막 씌우기', min: 56, tag: '비눗막 씌우기', tagAt: 'fill', cls: 'ws-card film-seal',
  at: () => ({ x: xAt(), y: buttonY(), w: Math.max(232, 146 / S.view.s), h: 68 }), show: () => !sealed && !demo,
  onTap: seal });
 // 병의 입구를 직접 눌러도 같은 준비를 한다.
 S.spot('mouth', { label: '병 입구를 비눗막으로 덮기', at: () => ({ x: xAt(), y: layout().floor - 282, w: 160, h: 112 }),
  show: () => !sealed && !demo, onTap: seal });
 for (const id of keys) {
  S.spot(id, { label: condition(id) + '에 병 담그기', cls: 'film-bath',
   at: () => ({ x: xAt(id), y: layout().floor - 98, w: layout().tank, h: 216 }),
   show: () => available(id), onTap: () => immerse(id) });
  S.chip(id, { cls: 'film-label film-' + id, at: () => ({ x: xAt(id), y: layout().floor - 70 }),
   text: () => S.asking || S.done ? '' : condition(id) });
 }
 const lensY = () => layout().floor - (S.view.tall ? 535 : 335);
 S.chip('lens', { cls: 'film-label', at: () => ({ x: xAt(), y: lensY() + 176 }),
  text: () => !current || moving || S.asking || S.done ? '' : busy ? '병 입구 확대' : reading(air) });
 S.chip('start', { cls: 'film-label', at: () => ({ x: xAt(), y: layout().floor - (S.view.tall && !sealed ? 608 : 372) }),
  text: () => current || moving || S.asking || S.done ? '' : sealed ? '처음에는 평평해요' : '병 속 공기 20℃' });
 S.gesture(() => busy || demo ? null : { at: { x: !sealed ? xAt() : xAt(other()), y: !sealed ? buttonY() + 10 : layout().floor - 78 } });

 // 시범 도중 멈춰도 학생이 직접 담근 병과 관찰 순서를 그대로 복원한다.
 S.playback({
  steps: () => {
   if (busy) return [{ label: '비눗막의 변화를 지켜봐요.', wait: 400, run: () => false }];
   demo = { current, sealed };
   const id = other();
   return [{ label: '병 입구를 비눗막으로 덮어요.', wait: 1250, run: () => { sealed = true; ctx.question('시범', '비눗막으로 병 입구를 막아요.'); } },
    { label: '수조를 누르면 병을 옮겨요.', wait: 3700, run: () => immerse(id, true) },
    { label: '이제 직접 비교해 보세요.', wait: 500, run: () => false }];
  },
  onStop: () => {
   if (!demo) return;
   demo.cancel?.(); sealed = demo.sealed; current = demo.current; air = temperature(current);
   demo = moving = null; busy = false; guide();
  },
 });

 const draw = createDrawing(S, layout, xAt, lensY);
 function update() {
  S.mark({ sealed, bath: current || 'room', shape: sealed ? filmState(air).shape : 'open',
   phase: demo ? 'demo' : busy ? 'observing' : S.asking ? 'question' : review ? 'review' : 'ready', done: order.length });
 }
 guide(); S.start({ update, draw: () => draw({ current, moving, air, sealed }) });
 if (order.length === 2 && !review) {
  busy = true; S.wait(.45, () => { busy = false; ask(); });
 }
}

// 유리병의 입구 반지름은 실제 모형과 확대 그림에서 같다. 수조 유리는 병 앞뒤로 나눠 그린다.
function createDrawing(S, layout, xAt, lensY) {
 const { g } = S, scale = 26, radius = FILM.radius * scale;
 const paint = (fill, stroke, width = 2) => {
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = width; g.strokeStyle = stroke; g.stroke(); }
 };
 function gradient(x, y, dx, dy, stops) {
  const fill = g.createLinearGradient(x, y, x + dx, y + dy);
  stops.forEach(([at, color]) => fill.addColorStop(at, color)); return fill;
 }
 function oval(x, y, rx, ry, fill, stroke, width) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); paint(fill, stroke, width);
 }
 function glass(r) {
  return gradient(-r, 0, r * 2, 0, [[0,'#285966e6'],[.04,'#b2edefdb'],[.1,'#fcffffe8'],[.14,'#92d6e593'],
   [.37,'#e3ffffae'],[.64,'#effffcbc'],[.84,'#ffffff96'],[.94,'#63abb3b5'],[1,'#1e5462ee']]);
 }
 function tank(id, depth, front) {
  const r = layout().tank / 2, y = -129 - depth * 34;
  g.save(); g.translate(xAt(id), layout().floor);
  if (!front) {
   S.shadow(0, 5, r * 2.6);
   S.pill(-r, -195, 2*r, 195, 24, glass(r), '#386679');
   oval(0,-193,r,16,'#edfdfca1','#3b7883',4);
   oval(0,-193,r-7,11,'#82a7b43d','#fff',3);
   S.pill(7-r,y,2*r-14,-y-5,16,gradient(0,y,0,-y,[[0,'#8aeafbba'],[.6,'#35b7d6ba'],[1,'#136b9ebf']]));
   oval(0,y,r-7,14,'#adf8ff','#4a939d',2);
   oval(0,y,r-14,10,'#68d2ed','#f5ffff',2);
  } else {
   g.beginPath(); g.moveTo(6-r, y); g.bezierCurveTo(-r*.63,y+18,r*.63,y+18,r-6,y);
   g.lineTo(r-6,-24); g.quadraticCurveTo(r-6,-6,r-24,-6); g.lineTo(24-r,-6); g.quadraticCurveTo(6-r,-6,6-r,-24); g.closePath();
   paint(gradient(0,y,0,-y,[[0,'#9ff4ffe6'],[.09,'#5ac7df8c'],[.5,'#2690b254'],[1,'#21759fb3']]),'#247184a1');
   g.beginPath(); g.moveTo(6-r,y); g.bezierCurveTo(-r*.63,y+18,r*.63,y+18,r-6,y); paint(null,'#e8ffff',3);
   g.beginPath(); g.ellipse(0,-193,r,16,0,0,Math.PI); paint(null,'#40737b',8);paint(null,'#e4ffff',4);
   S.line([[16-r,-167],[16-r,-32]],7,'#ffffffaa'); S.line([[r-15,-166],[r-15,-40]],4,'#f2ffffb8');
   S.line([[31-r,-9],[r-31,-9]],4,'#ddfcffbf');
   for (let i=0;i<5;i++) S.line([[r-26,-40-i*24],[r-38-(i%2?0:9),-40-i*24]],3,'#226071');
   // 수온은 용해된 물질이나 물 색깔 대신 온도계와 이름표로 표시한다.
   const x = 44-r, level = -50-BATHS[id].water*4.4;
   S.pill(x-10,-231,20,191,10,'#fff9ee','#294d55');
   oval(x,-43,15,15,'#fff9ee','#294d55',3);
   S.line([[x,-44],[x,level]],8,'#de513d'); oval(x,-43,10,10,'#de513d');
   for(let i=0;i<5;i++) S.line([[x+4,-50-i*44],[x+9,-50-i*44]],2,'#294d55');
  }
  g.restore();
 }
 // 막은 원호다. 점선은 병 입구의 처음 높이, 무지갯빛 실선은 현재 막의 위치다.
 function mouth(air, sealed, closeup) {
  const r = radius, h = filmState(air).height * scale;
  S.pill(-r-8,-3,2*r+16,16,5,glass(r+8),'#30636c');
  oval(0,0,r+8,7,'#f6ffff','#28555f',2.5);
  oval(0,0,r,4.5,sealed?'#a1ece9':'#163e49','#488597');
  if (!sealed) return;
  const sheen = gradient(-r,0,2*r,0,[[0,'#62ede3'],[.25,'#ddf9ff'],[.44,'#ffacec'],[.68,'#fff68a'],[.94,'#5af6eb'],[1,'#69bfe8']]);
  g.beginPath();g.moveTo(-r,0);
  if (Math.abs(h)<.2) g.lineTo(r,0);
  else {
   const cy = (r*r-h*h)/(2*h), start = Math.atan2(-cy,-r), end = Math.atan2(-cy,r);
   g.arc(0,cy,Math.hypot(cy,r),start,end,h<0);
  }
  paint(gradient(0,-h,0,h || 1,[[0,'#ffffff52'],[1,'#78ecf286']]));
  paint(null,'#17345a',closeup?5:7); paint(null,sheen,closeup?3:4);
  if (Math.abs(h)>9) {
   g.save();g.translate(-r*.42,-h*.66);g.rotate(h>0?-.59:.59);
   oval(0,0,7,3,'#ffffff');oval(12,-1,2,2,'#ffffff');g.restore();
   if (closeup) S.line([[-r,0],[r,0]],1.8,'#154a55',{dash:[4,4]});
  }
 }
 function bottle(x, base, air, sealed) {
  g.save(); g.translate(x,base-292);
  g.beginPath();g.moveTo(-54,5);g.lineTo(-54,70);g.bezierCurveTo(-54,94,-83,94,-83,134);
  g.lineTo(-83,264);g.quadraticCurveTo(-83,292,-58,292);g.lineTo(58,292);g.quadraticCurveTo(83,292,83,264);
  g.lineTo(83,134);g.bezierCurveTo(83,94,54,94,54,70);g.lineTo(54,5);g.closePath();
  paint(glass(83),'#326270',4);
  oval(0,272,75,12,'#b6dfdc70','#456e77ac',3);
  oval(0,275,70,10,null,'#f6fffa',3);
  S.line([[-43,17],[-43,67]],5,'#ffffffca'); S.line([[43,22],[43,61]],4,'#fff9');
  S.line([[-52,103],[-67,124],[-68,172]],10,'#ffffffdd');
  S.line([[66,140],[66,248]],6,'#fffc'); S.line([[-68,188],[-68,247]],7,'#fff9');
  mouth(air,sealed,false); g.restore();
 }
 function lens(x, y, r, air, edge) {
  g.save();g.translate(x,y);g.scale(r/150,r/150);
  oval(0,6,153,153,'#11383a44');
  oval(0,0,150,150,'#fff6dc',edge,6);
  oval(0,0,140,140,gradient(0,-140,0,280,[[0,'#21566a'],[1,'#92e4eb']]),'#cdad6a',3);
  g.clip(); g.scale(2.02,2.02);
  S.pill(-53,0,106,100,5,glass(53),'#26545b');
  mouth(air,true,true); g.restore();
 }
 // 두 기록을 똑같이 확대한다. 병이 두 개로 보이지 않게 관찰한 입구만 나란히 놓는다.
 const recordAt = id => {
  const w = layout().w, x = w*(id === 'warm' ? .265 : .735), r = w*.187;
  return {x, y:layout().floor - r - 40/Math.max(S.view.s,.18),r};
 };
 for(const id of keys) S.chip('record-'+id, {
  cls:'film-label film-'+id,
  at:()=>{const {x,y,r}=recordAt(id);return {x,y:y+r+22/S.view.s};},
  text:()=> (S.asking || S.done) && S.view.s>.18 ? condition(id) : ''
 });
 return ({current,moving,air,sealed}) => {
  const { w, floor } = layout();
  if (S.asking || S.done) {
   if(S.view.s>.18) for (const id of keys) {
    const {x,y,r}=recordAt(id);lens(x,y,r,temperature(id),hues[id]);
   }
   return;
  }
  const k=moving?.progress||0, lift=moving?Math.min(1,k*4,(1-k)*4):0;
  const x=moving?mix(xAt(moving.from),xAt(moving.to),ease(clamp((k-.25)*2))):xAt(current);
  const base=floor-12*(moving && !moving.from ? Math.min(1,k*4) : moving || current ? 1 : 0)-lift*207;
  const depth=id=>moving?(moving.from===id&&k<.25 || moving.to===id&&k>.75?1-lift:0):current===id?1:0;
  for (const id of keys) tank(id,depth(id),false);
  if(!current) S.shadow(x,floor+2,240, .3*(1-lift));
  bottle(x,base,air,sealed);
  for (const id of keys) tank(id,depth(id),true);
  if(current && !moving) {
   const path=[[x+(x<w/2?1:-1)*60,base-312],[w/2,lensY()]];
   S.line(path,6,'#fffce9');S.line(path,3,'#19555e',{dash:[8,8]});
   lens(w/2,lensY(),144,air,'#164f52');
  }
 };
}
