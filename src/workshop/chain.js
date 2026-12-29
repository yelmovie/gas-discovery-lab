// 의뢰 4. 중앙 코어의 복구 장치(2026-12-24): 앞 의뢰에서 쓴 세 성질의 장치를 이어 구슬을 코어까지 보내고, 장치마다 이용한 성질을 붙인다.
// 구슬은 rules.js의 계산대로 구른다. 멈춘 자리만 알려 주고, 무엇을 바꿀지는 학생이 정한다.
import { createStage, mix, ease } from './stage.js';
import { CHAIN, MODULES, PROPERTY, BALL, createChain, stepChain, airCells, clamp, liftSensor } from './rules.js';
import { shuffle } from '../ui.js';
import { sound, cue } from '../audio.js';

const RAD = Math.PI / 180, DEEP = 18, HIGH = 130;
// tops: 돌 받침의 윗선(rules.js의 선과 같다), base: 자리마다 바닥, core: 가운데·바닥·너비, way: 코어로 들어가는 길.
const SET = {
 wide: { w: 1530, h: 652, y: 148, ground: 760, rail: 178, tray: 334, hang: [330, 1080], slots: [430, 705, 980], pin: [150, 404], base: [740, 690, 740], shelf: [1230, 412, 1430, 428],
  core: [1385, 760, 290], way: [[1293, 395], [1322, 404], [1322, 470], [1344, 500], [1384, 522], [1384, 600]], cardY: 262, card: [206, 76],
  tops: [[[26, 472], [70, 492], [300, 596], [360, 600]], [[480, 500], [590, 512]], [[1010, 580], [1110, 592]], [[1230, 412], [1258, 414]]] },
 tall: { w: 990, h: 930, y: 190, align: .6, ground: 1090, rail: 218, tray: 374, hang: [40, 950], slots: [180, 495, 810], pin: [100, 762], base: [1070, 1016, 1070],
  shelf: [826, 672, 632, 687], core: [470, 700, 300], way: [[661, 663], [620, 666], [570, 667], [520, 667]], cardY: 306, card: [224, 86],
  tops: [[[-60, 788], [30, 842], [170, 928], [196, 932]], [[316, 832], [384, 840]], [[770, 904], [826, 912]], [[946, 520], [974, 520]]] },
};
const NAME = { lift: '센서 승강기', cannon: '공기 대포', cart: '바람 수레' }, PLACE = ['첫째 자리', '둘째 자리', '셋째 자리'];
const CARD = { temperature: ['따뜻하면', '부피가 커져요'], pressure: ['누르면', '부피가 작아져요'], motion: ['공기가 나가면', '반대로 밀려요'] };
const SAY = {
 place: '장치 셋을 빈자리에 하나씩 놓아요.',
 test: '장치를 맞추고, 빗장을 뽑아 시험해요.',
 run: '구슬이 어디까지 가는지 살펴봐요.',
 empty: '빈자리에서 멈췄어요. 여기에 장치를 놓아요.',
 'lift-low': '위쪽 센서가 켜지지 않았어요. 병의 크기를 바꿔 봐요.',
 'lift-gap': '올라갔지만 다음 선반이 멀어요. 자리를 바꿔 봐요.',
 'cannon-weak': '구슬이 선반까지 못 날았어요. 세기를 바꿔 봐요.',
 'cannon-far': '구슬이 선반을 지나쳤어요. 세기를 바꿔 봐요.',
 'cannon-gap': '대포로 가기엔 너무 멀어요. 자리를 바꿔 봐요.',
 'cart-back': '수레가 뒤로 밀렸어요. 관의 방향을 살펴봐요.',
 'cart-side': '공기가 우리 쪽으로 나와 수레가 못 갔어요.',
 'cart-wall': '벽에 막혀 수레가 못 가요. 자리를 바꿔 봐요.',
 core: '구슬이 코어에 닿았어요! 코어가 다시 돌아요.',
 card: '장치마다 이용한 공기의 성질을 붙여요.',
 wrong: '장치가 움직이는 모습을 보고 다시 골라요.',
 more: '딱 맞아요! 남은 이름표도 붙여요.',
};
const TIP = { 'lift-low': '온도를 똑같이 높이면 큰 병에서 비눗막이 더 높이 부풀어요.', 'cannon-weak': '많이 누를수록 공기가 구슬을 세게 밀어요.', 'cannon-far': '덜 누르면 구슬이 더 낮고 가깝게 날아요.', 'cart-back': '수레는 공기가 나가는 쪽의 반대쪽으로 가요.',
 'cart-side': '수레는 공기가 나가는 쪽의 반대쪽으로 가요.' };

export function mountChain(host, task, ctx) {
 const saved = ctx.draft?.device === 'core' ? ctx.draft : {};
 const S = createStage(host, ctx, { device: 'core', label: '구슬이 굴러가는 길과 장치를 놓을 세 자리, 중앙 공기 코어가 있는 기계실', art: ['core', 'orb', 'wheel', 'nozzle'], layouts: SET,
  backdrop: { name: 'bg-core', ground: .874, at: tall => SET[tall ? 'tall' : 'wide'].ground } });
 const { g, root } = S, spots = [0, 1, 2], where = saved.at || {};
 const st = { at: Object.fromEntries(MODULES.map(id => [id, spots.includes(where[id]) ? where[id] : null])), big: saved.bottle === 'L' ? 1 : 0, press: clamp(Number(saved.press ?? .3) || 0),
  turn: clamp(Number(saved.turn) || 0, -90, 90), trials: saved.trials || 0, misses: saved.misses || 0, lit: Boolean(saved.lit),
  labels: (saved.labels || []).filter(id => MODULES.includes(id)).slice(0, 2) /* 셋째를 붙이고 바로 나갔으면 하나만 다시 붙여 끝낸다 */, phase: 'ready', sim: null, t: 0, acc: 0, n: 0, pin: 0, trail: [], fail: null, seen: [], rise: 0, slide: 0, kick: 0,
  gate: 0, way: 0, power: saved.lit ? 1 : 0, spin: 0, oops: { id: null, t: -9 }, demo: false };
 const cards = shuffle(Object.keys(CARD)), face = getComputedStyle(root).fontFamily;

 // ── 자리 ──
 const at = () => SET[S.view.tall ? 'tall' : 'wide'], geo = () => CHAIN[S.view.tall ? 'tall' : 'wide'], site = i => geo().sites[i], mid = i => (site(i).x0 + site(i).x1) / 2;
 const who = i => MODULES.find(id => st.at[id] === i) || null, ready = () => st.phase === 'ready', bottle = () => st.big > .5 ? 'L' : 'S';
 const seat = id => st.at[id] === null ? { x: at().slots[MODULES.indexOf(id)], y: at().tray - HIGH + DEEP } : { x: mid(st.at[id]), y: site(st.at[id]).y + DEEP };
 const deep = id => st.at[id] === null || parts[id].drag ? HIGH : at().base[st.at[id]] - site(st.at[id]).y;
 const knob = () => ({ x: at().pin[0], y: at().pin[1] - st.pin * 70 });

 // ── 안내 ──
 const goals = () => S.goals([{ label: '구슬을 코어까지', done: st.lit }, { label: '성질 이름표 붙이기', done: st.labels.length === 3 }]);
 function guide(text) {
  const free = MODULES.some(id => st.at[id] === null), why = st.fail?.reason; goals();
  if (st.lit) { ctx.question?.('연결', '각 장치에 알맞은 성질 이름표를 붙여요.'); S.say('성질 찾기', text || SAY.card, ['장치 속 공기가 어떻게 되고 있나요?', '따뜻한 물에 담근 병과 누르는 통, 공기가 나오는 관을 찾아봐요.', '승강기는 비눗막의 변화를 감지해요. 대포는 공기를 누르고, 수레는 공기를 내보내요.']); return; }
  S.say(free ? '장치 놓기' : '시험하기', text || (free ? SAY.place : SAY.test), ['구슬이 멈춘 곳의 장치와 길을 살펴봐요.', '위로 올려야 하는 자리와 옆으로 멀리 가야 하는 자리를 찾아봐요.', TIP[why] || '수레는 길게 뚫린 가운데 자리에서 달릴 수 있어요.']);
 }
 const save = () => { if (!st.demo) ctx.saveDraft({ device: 'core', at: st.at, bottle: bottle(), press: st.press, turn: st.turn, trials: st.trials, misses: st.misses, lit: st.lit, labels: st.labels }); };

 // ── 만지는 곳 ──
 function place(id, i) { const other = who(i); if (other) st.at[other] = st.at[id]; st.at[id] = i; st.fail = null; sound('connect'); S.snap(mid(i), site(i).y + 40); save(); guide(id === 'lift' ? '비눗막이 부풀면 센서가 알아채고 모터가 판을 올려요.' : undefined); }
 const parts = {};
 for (const id of MODULES) parts[id] = S.part(id, { label: () => `${NAME[id]}${st.at[id] === null ? '' : `, ${PLACE[st.at[id]]}`}`, home: () => seat(id),
  /* 걸려 있을 때는 장치와 이름을 다 집을 수 있고(글은 작은 화면에서도 줄지 않는다), 놓은 뒤에는 윗부분만 집는다. 아래는 병·관을 만지는 자리다 */
  size: () => { if (st.at[id] !== null && !parts[id].drag) return { w: 116, h: 88, y: parts[id].y - 30 };
   const name = Math.max(22, 18 / S.view.s); return { w: Math.max(142, 112 / S.view.s), h: 194 + name, y: parts[id].y + 51 + name / 2 }; },
  targets: () => spots.filter(i => st.at[id] !== i).map(i => ({ id: i, label: PLACE[i], x: mid(i), y: site(i).y + 46, r: 112 })), show: () => !st.lit, off: () => !ready(), onPlace: i => place(id, i) });
 const tuned = () => { st.fail = null; save(); },
  tune = (id, spec) => S.slider(id, { tagAt: 'bottom', off: () => !ready(), show: () => !st.lit && st.at[spec.of] !== null && !parts[spec.of].drag, onEnd: () => { if (!st.demo) tuned(); }, ...spec });
 const low = (id, dx = 0) => ({ x: seat(id).x + dx, y: seat(id).y - DEEP + deep(id) - 40 });
 tune('bottle', { of: 'lift', label: '승강기의 병', tag: '병', at: () => ({ ...low('lift'), y: low('lift').y - 26, w: 74, h: 76 }), range: [0, 1], step: 1, get: () => st.big,
  set: v => { st.big = v; }, valueText: () => st.big > .5 ? '큰 병' : '작은 병', less: '작은 병', more: '큰 병', fromPoint: p => -p.y / 70 });
 tune('press', { of: 'cannon', label: '대포 누르기', tag: '누르기', back: true, at: () => ({ x: low('cannon').x, y: low('cannon').y + 6, w: 100, h: 72 }), range: [0, 1], step: .1,
  get: () => st.press, set: v => { st.press = v; }, valueText: () => `부피 ${airCells(st.press)}칸`, less: '덜 누르기', more: '더 누르기', fromPoint: p => p.y / 120 });
 tune('turn', { of: 'cart', label: '수레의 관', tag: '관', at: () => ({ ...low('cart'), y: low('cart').y - 14, w: 104, h: 62 }), range: [-90, 90], step: 45, get: () => st.turn,
  set: v => { st.turn = v; }, valueText: () => st.turn < -20 ? '왼쪽을 향해요' : st.turn > 20 ? '오른쪽을 향해요' : '우리 쪽을 향해요', less: '왼쪽', more: '오른쪽', fromPoint: p => p.x / 55 * 90,
  onEnd: () => { st.turn = Math.round(st.turn / 45) * 45; if (!st.demo) tuned(); } });
 const pin = S.spot('start', { label: '빗장 뽑기. 구슬을 굴려요', tag: '빗장', tagAt: 'right', at: () => ({ ...knob(), w: 74, h: 74 }), show: () => !st.lit, off: () => !ready(),
  onDrag: (p, d) => { st.pin = clamp(-d.y / 70); if (st.pin > .7) start(); }, onDrop: () => {}, onTap: () => start() });

 // ── 굴리기 ──
 function start() {
  if (!ready()) return; S.closeSteps(); S.letGo(); st.phase = 'run'; pin.cancel();
  st.sim = createChain(geo(), { sites: spots.map(who), bottle: bottle(), press: st.press, aim: 90 - st.turn });
  Object.assign(st, { t: 0, acc: 0, n: 0, trail: [], fail: null, seen: [], rise: 0, slide: 0, kick: 0, gate: 0 }); st.shown = st.demo;
  if (!st.demo) { st.trials++; guide(SAY.run); } sound('connect');
 }
 function roll(dt) {
  st.pin = Math.min(1, st.pin + dt * 5); if (st.pin < 1) return; const { sim } = st, b = sim.ball; st.acc += dt;
  for (; st.acc >= 1 / 60 && !sim.result; st.acc -= 1 / 60) {
   const vx = b.vx, vy = b.vy; stepChain(sim, 1 / 60); if (st.n++ % 4 === 0) st.trail.push([b.x, b.y]); if (Math.hypot(b.vx - vx, b.vy - vy) > 260 && !b.inside) sound('tap');
   sim.mods.forEach((m, i) => { if (st.seen[i] === m.state) return; const was = st.seen[i]; st.seen[i] = m.state; if (m.kind === 'lift' && m.state === 'work') {
     cue('pump');
     if (!st.demo) S.say('승강기', '센서가 신호를 보내면 모터가 판을 올려요.');
    }
    if (m.kind === 'cannon' && was === 'heat' && m.state === 'done') { cue('air'); S.shake(5); const a = m.site.dir > 0 ? m.site.angle : 180 - m.site.angle;
    for (let n = 0; n < 12; n++) S.wind(b.x, b.y, -a * RAD, { speed: 520, spread: .3 }); } if (m.kind === 'cart' && m.state === 'work') cue('air'); });
  }
  for (const m of sim.mods) {
   if (m.kind === 'lift') st.rise = m.rise; if (m.kind === 'cannon' && m.state !== 'idle' && m.state !== 'heat') st.kick = Math.min(1, st.kick + dt * 9);
   if (m.kind === 'cart') { st.slide = m.x; st.gate = Math.min(1, st.gate + (m.gate ? dt * 6 : 0));
    if (m.state === 'work' && m.air > 0) jet(m.site.x0 + 60 + m.x, m.site.y + at().base[sim.mods.indexOf(m)] - m.site.y - 54); }
  }
  if (sim.result) ended(sim.result);
 }
 function jet(x, y) { const o = Math.sin(st.turn * RAD); if (Math.abs(o) > .2) S.wind(x + o * 50, y, o > 0 ? 0 : Math.PI, { speed: 420, spread: .16, size: .75 });
  else S.puff(x, y, { size: 30 + Math.random() * 24, vx: (Math.random() - .5) * 200, vy: (Math.random() - .5) * 160, life: .45 }); }
 function ended(result) {
  if (result.ok) { st.phase = 'enter'; S.tween(1.3, k => { st.way = k; }, () => { st.sim = null; if (st.shown) { rest(); return; } st.lit = true; save(); cue('success');
   const [x, y, w] = at().core; S.party(x, y - w * .6, 34); guide(SAY.core); S.tween(1.6, k => { st.power = k; }); S.after(2.2, () => { st.phase = 'card'; guide(); }); }); return; }
  st.phase = 'stop'; if (!st.shown) { st.fail = result; sound('retry'); guide(SAY[result.reason]); save(); } S.wait(1.4, rest);
 }
 function rest() { st.sim = null; st.phase = 'ready'; st.way = 0; if (st.shown && !st.demo) guide(); st.shown = false; }

 // ── 성질 이름표 ── 코어가 돌면 세 장치가 천천히 되풀이해 움직인다. 그 모습을 보고 붙인다.
 const signs = {}, ownerOf = kind => MODULES.find(id => PROPERTY[id] === kind), stuck = kind => st.labels.includes(ownerOf(kind)), choosing = () => st.phase === 'card',
  watching = () => S.clock - st.oops.t < 2.4; /* 틀리면 그 장치가 움직이는 모습을 보는 동안 이름표는 쉰다 */
 for (const kind of cards) signs[kind] = S.part(`card-${kind}`, { label: `이름표: ${CARD[kind].join(' ')}`, tag: CARD[kind].join('<br>'), tagAt: 'fill', cls: 'ws-card',
  size: () => ({ w: Math.max(at().card[0], 108 / S.view.s), h: at().card[1] }) /* 작은 화면에서도 글이 카드 안에 들어가게 */, home: () => ({ x: at().slots[cards.indexOf(kind)], y: at().cardY }), show: () => choosing() && !stuck(kind), off: () => !choosing() || watching(),
  targets: () => spots.filter(i => !st.labels.includes(who(i))).map(i => ({ id: i, label: `${PLACE[i]}의 ${NAME[who(i)]}`, x: mid(i), y: site(i).y + 46, r: 118 })), onPlace: i => stick(kind, who(i)) });
 /** 걸린 이름표는 줄로 매달고, 붙인 이름표는 장치 위에 꽂은 팻말로 남긴다. */
 function drawSigns() {
  const [w, h] = at().card; for (const kind of cards) if (choosing() && !stuck(kind) && !signs[kind].drag) for (const d of [24 - w / 2, w / 2 - 24]) S.line([[signs[kind].x + d, at().rail],
   [signs[kind].x + d, signs[kind].y - h / 2]], 3, '#5b4a2a');
  for (const id of st.labels) { const i = st.at[id], x = mid(i), y = site(i).y - 104; S.rod(x, y, x, site(i).y - (id === 'cart' ? 0 : 8), 7);
   S.pill(x - 86, y - 36, 172, 72, 14, '#fffdf5', '#b57a12'); g.fillStyle = '#143f43'; g.font = `700 25px ${face}`; g.textAlign = 'center'; g.textBaseline = 'middle';
   CARD[PROPERTY[id]].forEach((text, n) => g.fillText(text, x, y - 15 + n * 31, 160)); }
 }
 function stick(kind, id) {
  if (PROPERTY[id] !== kind) { st.misses++; st.oops = { id, t: S.clock }; sound('retry'); guide(SAY.wrong); save(); return; }
  st.labels = [...st.labels, id]; sound('connect'); S.snap(mid(st.at[id]), site(st.at[id]).y - 60); save(); if (st.labels.length < 3) { guide(SAY.more); return; }
  st.phase = 'end'; goals(); cue('success'); const order = spots.map(who);
  S.wait(1.1, () => { S.finish(); ctx.complete(task.why, { device: 'core', property: 'all', attempts: 1 + st.misses, trials: st.trials,
   design: { sensor: true, source: order[0] === 'cannon' ? 'pump' : 'sensor', sites: order, bottle: bottle(), cells: airCells(st.press) } }); });
 }
 /** 이름표를 붙이는 동안 장치마다 되풀이하는 움직임(0→1→0). */
 const loop = id => { if (!st.lit || st.labels.includes(id)) return 0; const t = (S.clock * .3 + MODULES.indexOf(id) * .33) % 1; return t < .45 ? ease(t / .45) : t < .6 ? 1 : ease((1 - t) / .4); };

 // ── 그리기 ──
 function block(top) {
  const floor = at().ground, x0 = top[0][0], x1 = top.at(-1)[0], y0 = Math.min(...top.map(p => p[1])), f = g.createLinearGradient(0, y0, 0, floor); f.addColorStop(0, '#fdf4de'); f.addColorStop(1, '#d6c092');
  g.beginPath(); top.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineTo(x1, floor); g.lineTo(x0, floor); g.closePath(); g.fillStyle = f; g.fill(); g.lineWidth = 3;
  g.strokeStyle = '#5b4a2a'; g.stroke();
  g.fillStyle = '#1d6f6c'; g.fillRect(x0 + 2, floor - 24, x1 - x0 - 4, 13); g.fillStyle = '#ffffff44'; g.fillRect(x0 + 2, floor - 24, x1 - x0 - 4, 4);
  for (let i = 1; i < top.length; i++) S.rod(top[i - 1][0], top[i - 1][1] + 6, top[i][0], top[i][1] + 6, 12);
 }
 function pit(i) {
  const s = site(i), x1 = s.x1 + (s.track || 0), base = at().base[i]; g.fillStyle = '#123f45d9'; g.fillRect(s.x0, s.y - 6, x1 - s.x0, at().ground - s.y + 6); g.fillStyle = '#ffffff14';
  for (let x = s.x0 + 14; x < x1 - 8; x += 26) g.fillRect(x, s.y - 6, 3, base - s.y + 6); S.rod(s.x0, base + 6, x1, base + 6, 12, 'teal');
  if (who(i) && !parts[who(i)].drag) return; const w = s.x1 - s.x0 - 14, h = base - s.y - 6; g.save(); g.setLineDash([13, 11]); g.lineDashOffset = -S.clock * 14; g.lineWidth = 4;
  g.strokeStyle = '#ffe28a'; g.beginPath(); g.roundRect(s.x0 + 7, s.y, w, h, 14); g.stroke(); g.restore(); const c = mid(i), y = s.y + h / 2;
  S.line([[c - 15, y], [c + 15, y]], 6, '#ffe28a'); S.line([[c, y - 15], [c, y + 15]], 6, '#ffe28a');
 }
 // 두 개의 광센서가 비눗막 높이를 읽고, 모터가 레일을 따라 판을 올린다.
 function drawLift(c, y, base, rise, warm, tilt) {
  const bottom = base-17, lip = bottom-62, top = y-rise+6;
  const {height,level} = liftSensor(bottle(),warm), r=15, h=height*8;
  for (const side of [-1,1]) {
   const x=c+side*47;
   S.rod(x,base-9,x,top+tilt*side,12,'teal');
   S.rod(x,base-12,x,base-52,17);
  }
  S.rod(c-57,top-tilt,c+57,top+tilt,12,'wood');
  S.pill(c-34,bottom-32,68,34,6,'#8fe6f4','#286775');
  const body = mix(36,51,st.big);
  S.pill(c-body/2,bottom-body,body,body,9,'#edffffdb','#265e69');
  S.pill(c-r,lip,r*2,62-body+3,4,'#deffff','#265e69');
  S.pill(c-34,bottom-25,68,28,6,'#1ba9d883','#286775');
  if(warm>.01) S.line([[c-25,bottom-18],[c+25,bottom-18]],5,'#ff9356');
  g.beginPath();g.moveTo(c-r,lip);g.quadraticCurveTo(c,lip-2*h,c+r,lip);
  g.strokeStyle='#833579';g.lineWidth=4;g.stroke();
  for (const [at,id] of [[.5,'low'],[1.25,'high']]) {
   const on=level===id || (level==='high'&&id==='low');
   S.pill(c+27,lip-at*8-3,10,6,3,on?'#b6ff73':'#7b9391','#143f43');
  }
  S.pill(c-35,base-14,70,17,6,'#174947','#082e33');
  g.fillStyle='#fff8de';g.font='bold 14px '+face;g.textAlign='center';g.textBaseline='middle';g.fillText('모터',c,base-6);
 }
 /** 대포: 손잡이를 누른 만큼 통 속 공기의 부피가 줄고, 구슬이 들어오면 공기가 다시 커지며 밀어 올린다. */
 function drawCannon(c, y, base, press, kick, angle) {
  const a = angle * RAD, ux = Math.cos(a), uy = -Math.sin(a), mx = c, my = y - 10, len = base - y - 66, bx = mx - ux * len, by = my - uy * len, floor = base - 5, room = 60,
   held = press * (1 - kick), cells = mix(10, 3, held), top = floor - room * cells / 10;
  g.fillStyle = 'rgba(232,248,255,.5)'; g.beginPath(); g.roundRect(c - 40, floor - room - 4, 80, room + 6, 9); g.fill();
  g.fillStyle = `rgba(${mix(120, 34, held)},${mix(203, 140, held)},${mix(238, 205, held)},${mix(.55, .95, held)})`; g.fillRect(c - 36, top, 72, floor - top);
  S.rod(bx, by, mx, my, 54, 'cream'); for (const k of [.2, .62]) S.rod(bx + (mx - bx) * k, by + (my - by) * k, bx + (mx - bx) * (k + .13), by + (my - by) * (k + .13), 56, 'teal');
  S.rod(mx - ux * 11, my - uy * 11, mx, my, 62); S.rod(c - 58, y + 4, c - 30, y + 20, 9); S.rod(c + 30, y + 20, c + 58, y + 4, 9);
  S.rod(c - 38, top - 4, c + 38, top - 4, 9, 'teal'); g.lineWidth = 3.5; g.strokeStyle = '#143f43'; g.beginPath(); g.roundRect(c - 40, floor - room - 4, 80, room + 6, 9); g.stroke();
  for (let i = 1; i < 10; i++) S.line([[c - 38, floor - room * i / 10], [c - (i % 5 ? 31 : 25), floor - room * i / 10]], 2, '#143f43');
  S.rod(c + 34, top - 4, c + 50, top - 4, 8); g.fillStyle = '#f2694f'; g.strokeStyle = '#7d2f1c'; g.lineWidth = 3; g.beginPath(); g.arc(c + 50, top - 4, 11, 0, 7); g.fill(); g.stroke();
 }
 /** 수레: 판 아래 풍선의 공기가 관으로 나가면 반대쪽으로 구른다. */
 function drawCart(c, y, base, turn, air, gate, rolled) {
  const l = c - 54, r = c + 54, w = base - 17, j = base - 54; for (const x of [l + 16, r - 16]) S.rod(x, y + 8, x, w, 10, 'teal'); S.rod(l + 6, base - 32, r - 6, base - 32, 8);
  const size = 24 + 24 * Math.sqrt(clamp(air)); S.img('neck', c, j - 5, size, { h: Math.min(size * 1.15, j - y - 16), ay: 1 }); S.nozzle(c, j, 50, turn);
  for (const x of [l + 16, r - 16]) S.img('wheel', x, w, 34, { rot: rolled / 17 });
  S.rod(l - 2, y + 5, r + 2, y + 8, 11, 'wood'); S.rod(l, y - 46, l, y + 4, 8, 'teal');
  if (gate > 0) { const a = -Math.PI / 2 + gate * 1.75; S.rod(r, y + 4, r + Math.cos(a) * 48, y + 4 + Math.sin(a) * 48, 8); } else S.rod(r, y - 46, r, y + 4, 8);
 }
 function drawDevice(id) {
  const part = parts[id], c = part.x, y = part.y - DEEP, base = y + deep(id), i = st.at[id], k = loop(id), m = st.sim?.mods[i], s = i === null ? null : site(i);
  if (id === 'lift') drawLift(c, y, base, st.rise + k * 74, m && m.state !== 'idle' ? (m.state === 'heat' ? m.time * 2 : 1) : st.rise > 1 ? 1 : k,
   s?.dir < 0 ? 7 - 14 * clamp((st.rise - (s.step || 0)) / 12) : i === null ? 0 : 7);
  if (id === 'cannon') drawCannon(c, y, base, st.lit ? (st.labels.includes(id) ? st.press : k) : st.press, st.kick, s ? (s.dir > 0 ? s.angle : 180 - s.angle) : 76);
  if (id === 'cart') { const go = st.lit && s?.track ? k * 150 * Math.sign(-Math.sin(st.turn * RAD) || 1) : 0;
   drawCart(c + st.slide + Math.max(0, go), y, base, st.turn, m ? m.air : 1 - k * .85, st.gate, st.slide + go); }
 }
 function ring(x, y) { g.save(); g.setLineDash([16, 12]); g.lineDashOffset = -S.clock * 40; g.lineWidth = 7; g.strokeStyle = '#7d2f1c'; g.beginPath();
  g.arc(x, y, 88 + Math.sin(S.clock * 6) * 4, 0, 7); g.stroke(); g.lineWidth = 3.5; g.strokeStyle = '#ffd23f'; g.stroke(); g.restore(); }
 function drawCore() {
  const [x, y, w] = at().core, h = w * 643 / 900, hx = x - w / 2 + w * .545, hy = y - h + h * .378, r = w * .167;
  if (S.view.tall) { for (const k of [-.3, .3]) brace(x + w * k, y + 17); S.rod(x - w * .44, y + 8, x + w * .5, y + 8, 18, 'wood'); } else S.shadow(x, y, w * 1.1);
  if (st.power > .01) { const f = g.createRadialGradient(hx, hy, r * .4, hx, hy, w * .75); f.addColorStop(0, `rgba(190,248,255,${.9 * st.power})`); f.addColorStop(1, 'rgba(120,225,255,0)');
   g.fillStyle = f; g.beginPath(); g.arc(hx, hy, w * .75, 0, 7); g.fill(); }
  S.img('core', x, y, w, { h, ay: 1 }); if (st.spin) { g.save(); g.beginPath(); g.arc(hx, hy, r, 0, 7); g.clip(); g.translate(hx, hy); g.rotate(st.spin); S.img('core', 0, 0, w, { h, ax: .545, ay: .378 }); g.restore(); }
 }
 /** 벽 선반을 받치는 나무 받침. */
 function brace(x, y) { g.fillStyle = '#b9793a'; g.strokeStyle = '#5b3a16'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 26, y); g.lineTo(x + 26, y); g.lineTo(x, y + 42); g.closePath(); g.fill(); g.stroke(); }
 /** 코어로 들어가는 길: 가로 화면은 유리관으로 떨어지고, 세로 화면은 선반 끝의 관으로 굴러 들어간다. */
 function drawWay() {
  const [x0, y0, x1, y1] = at().shelf;
  if (S.view.tall) { S.rod(at().core[0] + 40, 667, 640, 667, 62, 'teal'); S.rod(632, 667, 648, 667, 72); for (const x of [690, 782]) brace(x, 698 - (x - 632) * .077); }
  else { const tube = [[1322, 432], [1322, 470], [1332, 492], [1374, 514], [1384, 534], [1384, 562]]; S.line(tube, 60, '#1b6f8688', { cap: 'butt' });
   S.line(tube, 51, 'rgba(222,245,252,.42)', { cap: 'butt' }); S.line(tube.map(([x, y]) => [x - 15, y - 3]), 6, '#ffffffbb'); S.rod(1354, 558, 1414, 558, 16); }
  S.rod(x0, y0 + 9, x1, y1 + 9, 18, 'cream'); S.rod(x0, y0 + 6, x1, y1 + 6, 11); if (!S.view.tall) { S.rod(1294, 426, 1350, 430, 15, 'teal'); S.rod(1432, 380, 1432, 440, 10, 'teal'); }
 }
 function drawBall() {
  let x, y, turn; if (st.phase === 'enter') { const way = at().way, t = st.way * (way.length - 1), i = Math.min(way.length - 2, t | 0), k = t - i; x = mix(way[i][0], way[i + 1][0], k);
   y = mix(way[i][1], way[i + 1][1], k); turn = t * 3; }
  else if (st.sim) ({ x, y, turn } = st.sim.ball); else if (!st.lit) { [x, y] = geo().start; turn = 0; } else return;
  S.img('orb', x, y, BALL * 2 + 3, { h: BALL * 2 + 3, rot: turn });
 }
 function drawTrail() { if (st.phase === 'enter' || st.lit) return; for (const [i, [x, y]] of st.trail.entries()) { g.globalAlpha = st.phase === 'run' ? .5 : .85; g.fillStyle = '#143f43';
  g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = i % 2 ? '#ffffff' : '#bfe9f5'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
 function draw() {
  const a = at(); if (st.phase === 'enter') drawBall(); drawCore(); if (!S.done) { S.rod(a.hang[0], a.rail, a.hang[1], a.rail, 13); for (const x of a.hang) S.rod(x - 9, a.rail, x + 9, a.rail, 30, 'teal'); }
  if (!st.lit) { for (const [i, x] of a.slots.entries()) { if (st.at[MODULES[i]] !== null && st.phase !== 'ready') continue;
   for (const d of [-56, 56]) S.line([[x + d, a.rail], [x + d, a.tray + 4]], 3, '#5b4a2a'); S.rod(x - 64, a.tray + 6, x + 64, a.tray + 6, 11, 'wood'); } }
  for (const i of spots) pit(i); drawTrail(); for (const id of ['lift', 'cart']) if (!parts[id].drag) drawDevice(id); if (st.phase !== 'enter') drawBall(); if (!parts.cannon.drag) drawDevice('cannon');
  for (const top of a.tops) block(top); drawWay(); drawSigns(); if (st.oops.id && watching()) { const i = st.at[st.oops.id]; ring(mid(i), (site(i).y + a.base[i]) / 2); }
  if (!st.lit) { const k = knob(), [px, py] = [k.x, k.y + 122]; S.rod(k.x, k.y + 10, px, py, 13, 'teal'); g.fillStyle = '#f2694f'; g.strokeStyle = '#7d2f1c'; g.lineWidth = 3.5;
   g.beginPath(); g.arc(k.x, k.y, 19, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffffff88'; g.beginPath(); g.arc(k.x - 6, k.y - 6, 5, 0, 7); g.fill(); }
  for (const id of MODULES) if (parts[id].drag) drawDevice(id);
  if (st.fail && st.phase !== 'run' && st.fail.site < 3) { const i = st.fail.site; ring(mid(i), (site(i).y + a.base[i]) / 2);
   S.arrow(mid(i), site(i).y - 74 - Math.abs(Math.sin(S.clock * 3)) * 12, Math.PI / 2, 21, { fill: '#ffd23f', edge: '#7d2f1c' }); }
 }
 function update(dt) {
  st.t += dt; if (st.phase === 'run') roll(dt); else if (!pin.el.classList.contains('is-grabbed')) st.pin = Math.max(0, st.pin - dt * 3);
  if (!st.sim) { const k = Math.min(1, dt * 5); st.rise -= st.rise * k; st.slide -= st.slide * k; st.gate = Math.max(0, st.gate - dt * 4); st.kick = Math.max(0, st.kick - dt * 2);
   if (st.rise < .3) st.rise = 0; if (st.slide < .3) st.slide = 0; }
  st.spin += st.power * dt * (S.calm() ? 1 : 7);
  if (st.lit && !st.labels.includes('cart') && st.phase === 'card') { const t = (S.clock * .3 + .66) % 1, s = site(st.at.cart);
   if (t < .4 && Math.random() < dt * 40) jet(mid(st.at.cart) + (s.track ? loop('cart') * 150 : 0), at().base[st.at.cart] - 54); }
  S.mark({ phase: st.phase, order: spots.map(i => who(i) || '-').join('>'), bottle: bottle(), cells: airCells(st.press), turn: Math.round(st.turn), trials: st.trials,
   reason: st.fail?.reason || '', lit: st.lit, labels: st.labels.length, ball: st.sim ? `${st.sim.ball.x.toFixed(0)},${st.sim.ball.y.toFixed(0)}` : '' });
 }
 for (const id of MODULES) S.chip(`name-${id}`, { cls: 'is-quiet', at: () => ({ x: at().slots[MODULES.indexOf(id)], y: at().tray + 34 }), text: () => st.at[id] === null && !parts[id].drag ? NAME[id] : '' });
 S.chip('cells', { at: () => ({ x: seat('cannon').x, y: seat('cannon').y - DEEP - 32 }), text: () => ready() && st.at.cannon !== null && !parts.cannon.drag ? `부피 <b>${airCells(st.press)}</b>칸` : '' });
 S.onLayout(() => { st.trail = []; if (st.phase === 'run' || st.phase === 'stop') { st.sim = null; st.phase = 'ready'; } });
 /* 손 시범은 집는 법과 만질 곳만 보인다. 어느 자리가 맞는지, 어느 쪽으로 바꿀지는 말하지 않는다. */
 S.gesture(() => {
  const lift = (p, y) => ({ from: p, to: { x: p.x, y: p.y + y } }); if (choosing()) { const p = signs[cards.find(k => !stuck(k))]; return st.misses || st.labels.length || !p ? null : lift({ x: p.x, y: p.y }, 130); }
  if (!ready()) return null; const free = ['cannon', 'lift', 'cart'].find(id => st.at[id] === null); if (free) return lift(seat(free), 130);
  const why = st.fail?.reason || '', id = why.split('-')[0]; if (!why) return { from: knob(), to: { x: knob().x, y: knob().y - 84 } };
  if (/gap|wall/.test(why)) return lift(seat(id), -110); const p = low(id, id === 'cannon' ? 50 : 0); return { at: { x: p.x, y: p.y - (id === 'cart' ? 14 : 20) } };
 });

 // ── 자동재생 ── 빈자리를 앞에서부터 채우고 한 번 굴려 보인다. 되는 차례와 세기는 학생이 찾는다.
 let halt = null; const show = fn => () => { halt?.(); halt = fn(); };
 S.playback({
  steps: () => {
   S.letGo(); S.closeSteps(); if (!ready()) return [{ label: st.lit ? SAY.card : SAY.run, wait: 400, run: () => false }]; st.demo = true;
   const left = ['cannon', 'lift', 'cart'].filter(id => st.at[id] === null);
   return [...left.map(id => ({ label: `${NAME[id]}를 빈자리에 놓아요.`, wait: 1500, run: show(() => parts[id].go(spots.find(i => !who(i)))) })),
    { label: '장치마다 세기와 방향을 바꿀 수 있어요.', wait: 1900, run: show(() => { const from = st.press, stop = S.tween(1.4, k => { st.press = clamp(from + Math.sin(k * Math.PI) * .4); }); return () => { stop(); st.press = from; }; }) },
    { label: '빗장을 뽑으면 구슬이 굴러가요.', wait: 5200, run: show(() => { start(); return null; }) }, { label: '이제 직접 자리와 세기를 바꿔 봐요.', wait: 600, run: () => false }];
  },
  onStop: () => { halt?.(); halt = null; if (S.done) return; st.demo = false; if (ready()) { save(); guide(); } },
 });
 if (st.lit) st.phase = 'card'; guide(); S.start({ update, draw });
}
