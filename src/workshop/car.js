// 의뢰 3. 풍선 자동차(2026-12-24): 관으로 나가는 공기의 반대쪽으로 차가 밀린다. 창고에 갔다가 돌아오려면 관을 반대로 돌려야 한다.
import { createStage, mix } from './stage.js';
import { CAR, stepCar, driveCar, parkedAt, clamp } from './rules.js';
import { sound, cue } from '../audio.js';

const RAD = Math.PI / 180, PUFFS = 5;
// o: 도로 0칸의 자리, cell: 한 칸 너비, L: 차 길이, kids: 루미(승강장)와 포포(창고)가 선 자리.
const SET = {
 wide: { w: 1640, h: 490, y: 318, ground: 740, o: 165, cell: 107.5, L: 320, station: 330, depot: 400, kids: [622, 1478], kid: 96 },
 tall: { w: 1130, h: 560, y: 520, align: .55, ground: 1010, o: 130, cell: 70, L: 300, station: 290, depot: 340, kids: [474, 1040], kid: 88 },
};
const SAY = {
 blow: '풍선을 꾹 눌러 공기를 불어 넣어요.',
 turn: '관을 돌려 공기가 나갈 쪽을 정해요.',
 pull: '마개를 뽑아 자동차를 움직여요.',
 run: '공기와 자동차가 가는 쪽을 살펴봐요.',
 empty: '풍선에 공기가 없어요. 먼저 불어요.',
 front: '공기가 우리 쪽으로 나와 바퀴가 구르지 않았어요.',
 end: '도로 끝에 막혔어요. 공기가 나간 쪽을 살펴봐요.',
 away: '공기가 나간 쪽과 자동차가 간 쪽을 비교해 봐요.',
 short: { depot: '창고 앞에 멈췄어요. 이어서 더 가 봐요.', station: '승강장 앞에 멈췄어요. 이어서 더 가 봐요.' },
 long: { depot: '창고를 지나쳤어요. 어떻게 돌아올까요?', station: '승강장을 지나쳤어요. 어떻게 돌아올까요?' },
 loaded: '부품을 실었어요! 이제 승강장으로 돌아가요.',
 home: '부품을 승강장까지 날랐어요!',
};

export function mountCar(host, task, ctx) {
 const saved = ctx.draft?.device === 'car' ? ctx.draft : {};
 const S = createStage(host, ctx, { device: 'car', label: '승강장과 창고를 잇는 도로 위의 풍선 자동차', art: ['neck', 'car', 'wheel', 'nozzle', 'depot', 'station', 'part', 'lumi', 'popo'], layouts: SET,
  backdrop: { name: 'bg-road', ground: .754, at: tall => SET[tall ? 'tall' : 'wide'].ground } });
 const { g, root } = S;
 const st = { car: { x: clamp(Number(saved.x) || CAR.station.x, ...CAR.ends), v: 0, air: clamp(Number(saved.air) || 0), aim: 90 }, turn: clamp(Number(saved.turn) || 0, -90, 90),
  loaded: Boolean(saved.loaded), home: Boolean(saved.home), runs: saved.runs || [], trials: saved.trials || 0, misses: saved.misses || 0, phase: 'ready', blowing: false, held: 0, from: 0,
  turned: Boolean(saved.turned), pull: { x: 0, y: 0 }, acc: 0, run: null, last: null, part: saved.loaded ? 1 : 0, given: saved.home ? 1 : 0, cheer: {}, demo: false, again: null };
 const petals = Array.from({ length: 20 }, (_, i) => ({ c: .3 + ((i * 61) % 97) / 97 * 11.8, y: 0, vx: 0, vy: 0, r: i * 1.7, tint: ['#f2694f', '#ffc93a', '#f59ab5'][i % 3] }));

 // ── 자리 ──
 const at = () => SET[S.view.tall ? 'tall' : 'wide'], G = () => at().ground, X = c => at().o + at().cell * c, L = () => at().L;
 const out = () => Math.sin(st.turn * RAD) /* 공기가 나가는 쪽: -1 왼쪽, 0 우리 쪽, 1 오른쪽 */, reach = () => L() * .38;
 const joint = () => ({ x: X(st.car.x) - L() * .3535, y: G() - L() * .53 }), mouth = () => ({ x: joint().x + out() * reach(), y: joint().y }),
  edge = () => (24 - S.view.ox) / S.view.s /* 화면 왼쪽 끝에서 24px. 도로 왼쪽 끝에서 관이 왼쪽을 향하면 관 끝이 화면 밖이라, 고리와 손은 여기까지만 간다 */,
  ring = () => ({ x: Math.max(mouth().x, edge()) + st.pull.x, y: mouth().y + L() * .2 + st.pull.y });
 const click = () => { st.turn = Math.round(st.turn / 45) * 45; }; /* 관은 다섯 방향 가운데 가까운 쪽에 걸린다 */
 const puffs = () => Math.round(st.car.air * PUFFS), size = () => L() * (.12 + .47 * Math.sqrt(st.car.air)), goal = () => st.loaded ? 'station' : 'depot';
 const tray = () => ({ x: X(st.car.x) + L() * .1125, y: G() - L() * .215 }), hook = () => ({ x: X(CAR.depot.x) + at().depot * .28, y: G() - at().depot * .37 });
 const ready = () => st.phase === 'ready';
 const goes = () => Math.abs(driveCar(st.car.x, 1 / PUFFS, 90 - st.turn) - st.car.x) >= .5; /* 관이 향한 쪽으로 자동차가 한 칸이라도 가는가: 우리 쪽을 향하거나 도로 끝에 막히면 못 간다 */

 // ── 안내 ──
 function guide(text) {
  S.goals([{ label: '창고에서 부품 싣기', done: st.loaded }, { label: '승강장으로 돌아오기', done: st.home }]);
  const step = !puffs() ? 'blow' : !st.turned ? 'turn' : 'pull';
  S.say(step === 'pull' ? '움직이기' : '준비하기', text || SAY[step], ['지난번에 공기는 어느 쪽으로 나갔고, 자동차는 어느 쪽으로 갔나요?', '공기를 많이 불면 더 멀리 가요. 도로의 칸을 세어 봐요.',
   `${st.loaded ? '승강장은' : '창고는'} ${st.car.x > CAR[goal()].x ? '왼쪽' : '오른쪽'}에 있어요. 공기가 그 반대쪽으로 나가게 관을 돌려요.`]);
 }
 const save = () => { if (!st.demo) ctx.saveDraft({ device: 'car', x: st.car.x, air: st.car.air, turn: st.turn, turned: st.turned, loaded: st.loaded, home: st.home, runs: st.runs,
  trials: st.trials, misses: st.misses }); };

 // ── 만지는 곳 ──
 function blow(value) { const was = puffs(), before = st.car.air; st.car.air = clamp(value); if (puffs() !== was) { sound('pump'); if (!was || !puffs()) guide(); } return st.car.air !== before; }
 /* 짧게 누르든 길게 누르든 한 번에 적어도 한 칸은 들어간다 */
 const puff = () => { if (ready()) blow(Math.max(st.car.air, (Math.round(st.from * PUFFS) + 1) / PUFFS)); save(); };
 S.spot('balloon', { label: () => `풍선 불기. 지금 공기 ${puffs()}칸`, tag: '꾹 눌러 불기', tagAt: 'top', at: () => { /* 관을 만지는 자리와 겹치지 않게 관 위에서 시작한다 */ const h = Math.max(size() * 1.15, L() * .2);
  return { x: joint().x, y: joint().y - L() * .085 - h / 2, w: Math.max(size(), L() * .32), h }; }, off: () => !ready(),
  onHold: on => { st.blowing = on; if (on) { st.held = 0; st.from = st.car.air; } else puff(); },
  onTap: key => { if (key) { st.from = st.car.air; puff(); } }, onKey: e => { const n = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!n || e.type === 'keyup') return false;
   blow((puffs() + n) / PUFFS); save(); return true; } });
 S.slider('nozzle', { label: '공기가 나가는 관', tag: '돌리기', tagAt: 'right', stepsAt: 'right', at: () => ({ x: joint().x, y: joint().y, w: reach() * 2 + 30, h: L() * .16 }), range: [-90, 90],
  step: 45, get: () => st.turn, set: v => { st.turn = v; }, valueText: () => out() < -.3 ? '왼쪽을 향해요' : out() > .3 ? '오른쪽을 향해요' : '우리 쪽을 향해요',
  less: '왼쪽', more: '오른쪽', fromPoint: p => p.x / reach() * 90 * clamp(reach() * 2 * S.view.s / (S.sx(joint().x) - 8), 1, 9), /* 도로 왼쪽 끝은 손가락이 갈 자리가 좁다: 관 가운데를 잡고 화면 끝까지만 끌어도 반대쪽까지 돌게 한다 */ off: () => !ready(), onEnd: () => { click(); if (!st.turned && goes()) { st.turned = true; guide(); } save(); } });
 const cork = S.spot('cork', { label: '마개 뽑기', tag: '마개', tagAt: 'right', /* 아래로 당기는 손이 이름표 뒤로 숨지 않게 옆에 둔다 */ at: () => ({ ...ring(), w: 60, h: 60 }), off: () => !ready(),
  onDrag: (p, d) => { st.pull = d; if (Math.hypot(d.x, d.y) > 46) pop(); }, onDrop: () => { st.pull = { x: 0, y: 0 }; }, onTap: () => pop() });

 // ── 달리기 ──
 function pop() {
  if (!ready()) return; cork.cancel(); st.pull = { x: 0, y: 0 }; S.closeSteps();
  if (!puffs()) { sound('retry'); guide(SAY.empty); return; }
  st.phase = 'run'; st.acc = 0; st.car.v = 0; st.car.aim = 90 - st.turn; st.run = { from: st.car.x, air: puffs(), out: out(), demo: st.demo, t: 0 }; st.last = null;
  if (!st.demo) { st.trials++; guide(SAY.run); } cue('air'); S.shake(4);
 }
 function drive(dt) {
  const c = st.car, m = mouth(), o = out(), side = Math.abs(o); st.run.t += dt; st.acc += dt;
  if (c.air > 0) {
   if (side > .2) for (let i = 0; i < 2; i++) S.wind(m.x, m.y + (Math.random() - .5) * 10, o > 0 ? 0 : Math.PI, { speed: 640 * side, spread: .12, size: L() / 320 });
   if (side < .75) S.puff(m.x, m.y, { size: 34 + Math.random() * 40, vx: (Math.random() - .5) * 260, vy: (Math.random() - .5) * 220, life: .5 });
   for (const p of petals) { const dx = X(p.c) - m.x; if (dx * o > 0 && Math.abs(dx) < 440) { const k = (1 - Math.abs(dx) / 440) * side; p.vx += Math.sign(o) * k * 34 * dt; p.vy -= k * 1500 * Math.random() * dt; } }
  }
  for (; st.acc >= 1 / 60; st.acc -= 1 / 60) { const going = stepCar(c, 1 / 60); if (c.bump) { cue('tap'); S.shake(7); S.puff(X(c.x) + (c.x > 6 ? .5 : -.5) * L(), G() - 40, { size: 40 });
   } if (!going) { stopped(); return; } }
 }
 function stopped() {
  const r = st.run, moved = st.car.x - r.from, cells = Math.round(Math.abs(moved)), where = parkedAt(st.car.x), side = r.out < -.3 ? 'left' : r.out > .3 ? 'right' : 'front',
   stuck = side !== 'front' && CAR.ends.some(end => Math.abs(end - st.car.x) < .3) ? SAY.end : SAY.front;
  st.phase = 'ready'; st.run = null; st.car.air = 0; st.last = { from: r.from, to: st.car.x, out: r.out, cells };
  if (r.demo) { if (!st.demo) { save(); guide(); } return; }
  st.runs = [...st.runs, { n: st.trials, air: r.air, out: side, moved: Math.round(moved) }].slice(-6); const want = goal();
  if (!st.home && where === want) { if (want === 'depot') load(); else arrive(); return; }
  if (!cells) st.turned = false; /* 그대로 또 뽑으면 또 못 간다: 풍선을 분 다음 말풍선과 손이 관을 가리킨다(12-26) */
  if (st.again) { if (cells) { const open = st.again; st.again = null; st.phase = 'wait'; S.wait(.9, () => { st.phase = 'ready'; open(); }); } else guide(stuck); save(); return; }
  const to = CAR[want].x, ahead = Math.sign(to - r.from), now = Math.sign(to - st.car.x);
  guide(side === 'front' || !cells ? stuck : Math.sign(moved) !== ahead ? SAY.away : now === ahead ? SAY.short[want] : SAY.long[want]); save();
 }
 function load() { st.phase = 'wait'; st.loaded = true; save(); cue('connect');
  S.tween(1.4, k => { st.part = k; }, () => { st.phase = 'ready'; st.cheer.popo = S.clock; cue('success'); S.party(tray().x, tray().y - 60, 16); guide(SAY.loaded); }); }
 function arrive() { st.phase = 'wait'; st.home = true; save();
  S.tween(1, k => { st.given = k; }, () => { st.cheer.lumi = S.clock; cue('success'); S.party(at().kids[0], G() - 170); guide(SAY.home); S.after(1.6, question); }); }
 function question() {
  st.phase = 'ready';
  S.ask({ question: '자동차는 어느 쪽으로 움직였나요?', options: ['공기가 나가는 쪽의 반대쪽', '공기가 나가는 쪽과 같은 쪽', '공기와 상관없이 늘 오른쪽'], answer: '공기가 나가는 쪽의 반대쪽', retry: '자동차를 한 번 더 움직여 두 방향을 비교해요.',
   hints: ['도로 아래에 남은 두 화살표를 봐요.', '흰 화살표는 공기가 나간 쪽, 주황 화살표는 자동차가 간 쪽이에요.', '두 화살표가 같은 쪽인지, 서로 다른 쪽인지 비교해요.'],
   onRight: () => { S.finish(); ctx.complete(task.why, { device: 'car', property: 'motion', attempts: 1 + st.misses, trials: st.trials, runs: st.runs }); }, onWrong: (open, back) => { if (!back) st.misses++; save(); st.again = open; } });
 }

 // ── 그리기 ──
 function drawRoad() {
  const y = G(), want = st.home ? null : goal();
  for (let c = 0; c <= 12; c++) S.line([[X(c), y + 5], [X(c), y + 17]], 4, '#8a6a34');
  for (const id of ['station', 'depot']) { const z = CAR[id], a = X(z.x - z.w / 2), b = X(z.x + z.w / 2); S.line([[a, y + 4], [b, y + 4]], 13, '#143f43');
   S.line([[a, y + 4], [b, y + 4]], 8, id === want ? '#ffd23f' : '#69b8ad'); if (id === want) S.line([[a + 8, y + 4], [b - 8, y + 4]], 8, '#b5481f', { dash: [10, 16], offset: -S.clock * 20 }); }
  for (const s of [-1, 1]) { const x = X(CAR.ends[s < 0 ? 0 : 1]) + s * (L() / 2 + 12); S.rod(x + s * 12, y - 62, x + s * 12, y + 2, 16, 'wood'); S.rod(x + s * 12, y - 36, x - s * 4, y - 36, 20, 'teal'); }
 }
 function drawPlaces() {
  const y = G(), a = at(), sx = X(CAR.station.x), dx = X(CAR.depot.x), hop = id => { const t = S.clock - (st.cheer[id] ?? -99); return t < 1.8 && !S.calm() ? Math.abs(Math.sin(t * 6.5)) * 22 : 0; };
  S.shadow(sx, y, a.station * 1.05); S.img('station', sx, y + 2, a.station, { ay: 1 }); S.shadow(dx, y, a.depot * 1.05); S.img('depot', dx, y + 2, a.depot, { ay: 1 });
  for (const [i, id] of ['lumi', 'popo'].entries()) { S.shadow(a.kids[i], y, 84); S.img(id, a.kids[i], y + 3 - hop(id), a.kid, { ay: 1 }); }
  if (!st.home && ready() && !S.asking) { const [x, top] = st.loaded ? [sx, y - a.station * .69] : [dx - a.depot * .12, y - a.depot * .5];
   S.arrow(x, top - 20 - Math.abs(Math.sin(S.clock * 2.6)) * 12, Math.PI / 2, 20, { fill: '#ffd23f', edge: '#7d3a10' }); }
 }
 /** 부품: 창고 기중기에 매달려 있다가 짐칸에 실리고, 승강장에서 루미에게 건네진다. */
 function drawPart() {
  const h = hook(), t = tray(), s = L() * .2; let x = t.x, y = t.y;
  if (st.part < 1) { const k = st.part; x = mix(h.x, t.x, clamp(k * 1.8)); y = mix(h.y + s, t.y, clamp(k * 1.8 - .8)); S.line([[h.x, h.y - 8], [x, y - s]], 4, '#3b2a12'); }
  else if (st.given > 0) { x = mix(t.x, at().kids[0] + at().kid * .78, st.given); y = mix(t.y, G(), st.given) - Math.sin(st.given * Math.PI) * 90; }
  S.img('part', x, y, s, { ay: 1 });
 }
 function drawCar() {
  const x = X(st.car.x), l = L(), y = G(), r = l * .083, w = y - r, j = joint(), roll = st.car.x * at().cell / r, wheels = [-.3695, .261];
  S.shadow(x, y, l * 1.15, .34); S.rod(j.x, w - l * .225, j.x, j.y, l * .04);
  for (const k of wheels) { g.fillStyle = '#0c3134'; g.beginPath(); g.arc(x + l * k, w, l * .092, Math.PI, 0); g.fill(); }
  S.img('car', x, w + l * .002, l, { ay: 1 }); for (const k of wheels) S.img('wheel', x + l * k, w, r * 2, { rot: roll });
 }
 function drawBalloon() { const j = joint(), w = size(), h = w * 1.176, limp = 1 - clamp(st.car.air * 6), sway = st.phase === 'run' && st.car.air > 0 ? Math.sin(S.clock * 40) * .03 :
  Math.sin(S.clock * 1.6) * .02; S.img('neck', j.x, j.y - L() * .022, w, { h, ay: 1, rot: sway + limp * .9 }); }
 function drawNozzle() {
  const j = joint(), m = S.nozzle(j.x, j.y, reach(), st.turn), { out: o, front: f, h: H } = m, tip = H * .15;
  const loose = st.phase === 'run', blowing = st.blowing && ready(), dir = Math.sign(o) || 1, q = ring();
  if (blowing) return; const end = loose ? { x: m.x + dir * L() * .06 * Math.abs(o), y: m.y + L() * .15 + Math.sin(S.clock * 30) * 4 } : q, a = loose ? end : { x: m.x + o * H * .12, y: m.y };
  g.save(); g.lineCap = 'round'; for (const [w, c] of [[6, '#3b2a12'], [3, '#f0c668']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(m.x, m.y + (loose ? tip : 0));
   g.quadraticCurveTo(m.x - 10, (m.y + end.y) / 2, end.x, end.y - (loose ? 0 : 15)); g.stroke(); }
  if (!loose) { g.lineWidth = 9; g.strokeStyle = '#6b4712'; g.beginPath(); g.arc(q.x, q.y, 15, 0, 7); g.stroke(); g.lineWidth = 5; g.strokeStyle = '#ffd871'; g.stroke(); }
  g.translate(a.x, a.y); const cw = H * mix(.3, .34, f), ch = H * .36; g.fillStyle = '#d2925a'; g.strokeStyle = '#6b3d16'; g.lineWidth = 2.5; g.beginPath();
  g.roundRect(-cw / 2, -ch / 2, cw, ch, f > .8 ? ch / 2 : 4); g.fill(); g.stroke(); g.restore();
 }
 /** 지난번 움직임: 공기가 나간 쪽(흰 화살표)과 자동차가 간 길(주황 화살표)을 도로 아래에 남긴다. 물음이 열려 장면이 줄어도 화살표와 이름표 거리는 0.6배 아래로 줄지 않는다(이름표 글자는 그대로라 같이 줄면 겹치고 화살표를 덮는다. 12-26). */
 const keep = () => Math.max(1, .6 / S.view.s), under = () => Math.min(G() + 38 + 17 * keep() + 16 / S.view.s, (S.view.safe.y + S.view.safe.h - 4 - S.view.oy) / S.view.s); /* 이름표 자리: 화살표 머리 바로 아래. 휴대폰처럼 낮은 화면에서는 아래 말풍선에 닿지 않게 올린다 */
 function drawTrace() {
  const l = st.last; if (!l) return; const k = keep(), y = 38 / k, b = (X(l.to) - X(l.from)) / k, d = Math.sign(b), o = Math.sign(l.out); g.save(); g.translate(X(l.from), G()); g.scale(k, k);
  if (l.cells) { S.line([[0, y], [b - d * 12, y]], 13, '#7d3a10'); S.line([[0, y], [b - d * 12, y]], 7, '#ffb35c'); S.arrow(b, y, d > 0 ? 0 : Math.PI, 17, { fill: '#ffb35c', edge: '#7d3a10' }); }
  if (Math.abs(l.out) > .3) { const e = o * 78; S.line([[o * 12, y], [e, y]], 11, '#1b6f86', { dash: [14, 14], offset: -S.clock * 40 });
   S.line([[o * 12, y], [e, y]], 6, '#ffffff', { dash: [14, 14], offset: -S.clock * 40 }); S.arrow(e + o * 8, y, o > 0 ? 0 : Math.PI, 15, { edge: '#1b6f86' }); }
  g.fillStyle = '#143f43'; g.beginPath(); g.arc(0, y, 9, 0, 7); g.fill(); g.restore();
 }
 function draw() {
  drawPlaces(); drawRoad(); if (st.part < 1) { drawCar(); drawPart(); } else { if (st.given <= 0) drawCar(); drawPart(); if (st.given > 0) drawCar(); } drawBalloon(); drawNozzle(); drawTrace();
  for (const p of petals) { g.save(); g.translate(X(p.c), G() - 5 + p.y); g.rotate(p.r); g.fillStyle = p.tint; g.strokeStyle = '#7a2f2266'; g.lineWidth = 1.5; g.beginPath();
   g.ellipse(0, 0, 10, 5.5, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
 }
 function update(dt) {
  if (st.blowing && ready()) { st.held += dt; if (st.held > .3 && blow(st.car.air + dt / 2.4)) { const m = mouth(), o = out();
   if (Math.random() < dt * 22) S.wind(m.x + (Math.abs(o) > .3 ? Math.sign(o) * 70 : 0), m.y + (Math.abs(o) > .3 ? 0 : 60), Math.abs(o) > .3 ? (o > 0 ? Math.PI : 0) : -Math.PI / 2,
   { speed: 170, spread: .1, size: .6, life: .35 }); } }
  if (st.phase === 'run') drive(dt);
  for (const p of petals) { p.vy += 520 * dt; p.y += p.vy * dt; if (p.y >= 0) { p.y = 0; p.vy = 0; } p.vx *= 1 - (p.y < 0 ? .9 : 4.5) * dt; p.c = clamp(p.c + p.vx * dt, -.6, 12.9); p.r += p.vx * dt * 4; }
  S.mark({ phase: st.phase, x: st.car.x.toFixed(2), air: puffs(), turn: Math.round(st.turn), loaded: st.loaded, home: st.home, trials: st.trials });
 }
 S.chip('air', { at: () => ({ x: joint().x, y: joint().y - size() * .68 }), text: () => ready() && puffs() ? `공기 <b>${puffs()}</b>칸` : '' });
 S.chip('went', { cls: 'is-trail', at: () => ({ x: X(st.last.from) - Math.sign(st.last.out) * Math.max(Math.abs(X(st.last.to) - X(st.last.from)) / 2, 90 * keep()), y: under() }), text: () => st.last ? `자동차 ${st.last.cells}칸` : '' });
 S.chip('blew', { cls: 'is-quiet', at: () => ({ x: X(st.last.from) + Math.sign(st.last.out) * 62 * keep(), y: under() }), text: () => st.last && Math.abs(st.last.out) > .3 ? '공기' : '' });
 S.gesture(() => {
  if (!ready()) return null; const j = joint(), m = mouth(), q = ring(),
   a = Math.sign(out()) || (st.car.x < 1 ? 1 : -1), /* 관을 돌리는 손이 나오는 쪽: 관이 향한 쪽에서 나와 반대쪽으로 간다. 관이 우리 쪽을 향했으면 왼쪽에서, 왼쪽 끝에 막혔으면 오른쪽에서 나온다 */
   tip = s => ({ x: Math.max(j.x + s * reach(), edge()), y: j.y });
  if (!puffs()) return { at: { x: j.x, y: j.y - Math.max(L() * .18, 36 / S.view.s) }, hold: true }; /* 관을 만지는 자리(관 위로 28px까지)를 비켜 풍선을 가리킨다 */
  if (!st.turned) return { from: tip(a), to: tip(-a) };
  return st.trials > 1 && !st.again ? null : { from: q, to: { x: Math.max(q.x + (m.x < j.x ? -50 : 50) * Math.abs(out()), edge()), y: q.y + 70 } };
 });

 // ── 자동재생 ── 짧게 한 번 움직여 손짓과 두 방향만 보여 준다. 창고까지 가는 방향과 세기는 학생이 정한다.
 let halt = null; const show = fn => () => { halt?.(); halt = fn(); };
 S.playback({
  steps: () => {
   S.letGo(); S.closeSteps(); if (!ready()) return [{ label: SAY.pull, wait: 400, run: () => false }]; st.demo = true;
   const from = st.turn, [turn, air] = [[90, .2], [-90, .2], [90, .4], [-90, .4]].find(([t, a]) => { const to = driveCar(st.car.x, a, 90 - t); return Math.abs(to - st.car.x) > 1 && parkedAt(to) !== goal(); }) || [90, .2];
   return [{ label: '풍선을 꾹 누르면 공기가 들어가요.', wait: 1500, run: show(() => { const a = st.car.air; return S.tween(1.1, k => blow(mix(a, air, k))); }) },
    { label: '관을 돌려 공기가 나갈 쪽을 정해요.', wait: 1700, run: show(() => S.tween(1.3, k => { st.turn = mix(from, turn, k); })) },
    { label: '마개를 뽑으면 공기가 나가요.', wait: 3200, run: show(() => { pop(); return null; }) }, { label: '이제 직접 창고까지 가 봐요.', wait: 600, run: () => false }];
  },
  onStop: () => { halt?.(); halt = null; if (S.done) return; st.demo = false; if (ready()) { click(); save(); guide(); } },
 });
 guide(); S.start({ update, draw });
 if (st.home) { st.phase = 'wait'; S.wait(.8, question); }
}
