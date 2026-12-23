// 의뢰 1. 공기 로켓(2026-12-24): 누르면 통 속 공기의 부피가 작아지고, 놓으면 다시 커지면서 로켓을 밀어 올린다.
import { createStage, mix } from './stage.js';
import { ROCKET, AIM, STEP, airCells, fly, easyAim, missOf, clamp } from './rules.js';
import { sound, cue } from '../audio.js';

const RAD = Math.PI / 180, HOLD = .25;
const PW = 236, PH = 354, ROD = 190, RW = 92, RH = 197, NW = 54, NH = 60;
const SET = {
 wide: { w: 1600, h: 660, y: 132, pump: 215, hook: [330, 560], cone: 880 },
 tall: { w: 1130, h: 900, y: 160, align: .8, pump: 116, hook: [230, 800], cone: 780 },
};
const SAY = {
 build: '호스와 고깔을 끼워 공기 로켓을 완성해요.',
 shoot: '발사관을 겨누고, 손잡이를 꾹 눌렀다 놓아요.',
 leak: '호스 끝으로 공기가 새서 눌러도 모이지 않아요.',
 nose: '로켓 앞이 뚫려 공기가 빠져나갔어요.',
 bump: '섬 옆에 부딪혔어요. 지난 자국과 비교해 봐요.',
 low: '섬보다 낮게 날았어요. 무엇을 바꿔 볼까요?',
 short: '섬 앞에 내려왔어요. 지난 자국과 비교해 봐요.',
 long: '섬을 지나쳤어요. 지난 자국과 비교해 봐요.',
 near: '루미가 편지를 받았어요! 이제 포포의 섬이에요.',
 far: '포포가 편지를 받았어요! 이제 루미의 섬이에요.',
 both: '편지를 모두 보냈어요!',
};
const KIDS = { near: ['lumi', '루미의 섬'], far: ['popo', '포포의 섬'] };

export function mountRocket(host, task, ctx) {
 const saved = ctx.draft?.device === 'rocket' ? ctx.draft : {};
 const S = createStage(host, ctx, { device: 'rocket', label: '공기 통과 발사대, 하늘섬 두 곳이 있는 공기 로켓 발사장', art: ['chamber', 'plunger', 'launch-base', 'launch-tube', 'rocket', 'nose', 'island', 'lumi',
  'popo'], layouts: SET, backdrop: { name: 'bg-launch', ground: .8155, at: tall => ROCKET[tall ? 'tall' : 'wide'].ground } });
 const { g } = S;
 const st = { hose: Boolean(saved.hose), nose: Boolean(saved.nose), angle: clamp(Number(saved.angle) || 60, ...AIM), reached: { ...saved.reached }, trials: saved.trials || 0,
  misses: saved.misses || 0, press: 0, base: 0, hold: false, held: 0, latched: false, phase: 'ready', t: 0, rest: 1, tilt: Math.PI / 2, leak: 0, leaked: false, shot: null, trails: [], cheer: {},
  aimed: false, demo: false, again: null };

 // ── 자리 ──
 const at = () => SET[S.view.tall ? 'tall' : 'wide'], geo = () => ROCKET[S.view.tall ? 'tall' : 'wide'];
 const glass = () => { const top = geo().ground - PH * .944; return { floor: top + PH * .8, room: PH * .65, top }; };
 const piston = () => { const c = glass(); return c.floor - c.room * (1 - .7 * st.press); }, travel = () => glass().room * .7;
 const socket = () => ({ x: geo().pivot[0] - 176, y: geo().ground - 22 }), hook = () => ({ x: at().hook[0], y: at().hook[1] });
 const muzzle = () => { const { pivot: [x, y], tube } = geo(), a = st.angle * RAD; return { x: x + tube * Math.cos(a), y: y - tube * Math.sin(a), rot: Math.PI / 2 - a }; };
 const along = (m, d) => ({ rot: m.rot, x: m.x + Math.sin(m.rot) * d, y: m.y - Math.cos(m.rot) * d });
 const left = () => ['near', 'far'].filter(id => !st.reached[id]);

 // ── 안내 ──
 function guide(text) {
  const build = !st.hose || !st.nose;
  S.goals(['near', 'far'].map(id => ({ label: KIDS[id][1], done: Boolean(st.reached[id]) })));
  S.say(build ? '만들기' : '쏘기', text || (build ? SAY.build : SAY.shoot), build
   ? ['아직 따로 놓여 있는 부품은 무엇인가요?', '눌린 공기가 새지 않고 로켓까지 가려면 어떻게 이어야 할까요?', '걸려 있는 호스 끝을 발사대에, 빨간 고깔을 로켓 앞에 끼워요.']
   : ['하늘에 남은 지난 자국을 봐요. 섬보다 앞인가요, 뒤인가요?', '많이 누를수록 공기가 로켓을 세게 밀어요. 발사관을 세우면 더 높이 올라가요.', `발사관을 ${easyAim(geo(), left()[0])}도쯤에 두고, 누르는 정도만 바꿔 봐요.`]);
 }
 const save = () => { if (!st.demo) ctx.saveDraft({ device: 'rocket', hose: st.hose, nose: st.nose, angle: st.angle, reached: st.reached, trials: st.trials, misses: st.misses }); };

 // ── 만지는 곳 ──
 const idle = () => st.phase === 'ready';
 const fix = key => () => { st[key] = true; sound('connect'); const p = key === 'hose' ? socket() : along(muzzle(), RH); S.snap(p.x, p.y); save(); guide(); };
 const hose = S.part('hose', { label: '호스 끝', tag: '호스', tagAt: 'right', size: () => ({ w: 90, h: 90 }), home: () => st.hose ? socket() : hook(),
  targets: () => [{ id: 'socket', label: '발사대', ...socket(), r: 110 }], show: () => !st.hose, off: () => !idle(), onPlace: fix('hose') });
 const nose = S.part('nose', { label: '고깔', tag: '고깔', tagAt: 'right', size: () => ({ w: 84, h: 84 }), home: () => st.nose ? along(muzzle(), RH + NH / 2) : { x: at().cone, y: geo().ground - NH / 2 },
  targets: () => [{ id: 'tip', label: '로켓 앞', ...along(muzzle(), RH + NH / 2), r: 120 }], show: () => !st.nose, off: () => !idle(), onPlace: fix('nose') });
 S.slider('aim', { label: '발사관 기울기', tag: '겨누기', tagAt: 'right', stepsAt: 'left', at: () => ({ ...along(muzzle(), RH * .5), w: 120, h: 130 }), range: AIM, step: 2, get: () => st.angle,
  set: v => { st.angle = v; st.aimed = true; }, valueText: () => `${Math.round(st.angle)}도`, less: '눕히기', more: '세우기',
  fromPoint: p => Math.atan2(geo().pivot[1] - p.y, p.x - geo().pivot[0]) / RAD, off: () => !idle(), onEnd: save });
 /** 막힌 통이면 공기가 눌려 부피가 작아지고, 호스가 열려 있으면 누르는 만큼 새어 나간다. */
 function push(value) { const next = clamp(value), more = next - st.press, cells = airCells(st.press);
  if (more > 0 && !st.hose) { st.leak = Math.min(1, st.leak + more * 7); st.leaked = true; } st.press = next; if (airCells(next) !== cells) sound(st.hose ? 'pump' : 'air'); }
 const slow = () => st.held > HOLD && st.press > .07; /* 끌지 않고 꾹 누른 것. 아주 조금 내려갔으면 톡 누른 것으로 본다 */
 const step = n => { st.latched = st.hose; push(st.press + n * STEP); if (!st.hose) spill(); };
 S.spot('pump', { label: () => `손잡이 누르기. 지금 공기의 부피 ${airCells(st.press)}칸`, tag: '누르기', tagAt: 'right', at: () => ({ x: at().pump, y: piston() - ROD, w: 124, h: 76 }), off: () => !idle(),
  /* 꾹 누르고만 있어도 손잡이가 천천히 내려가고(update), 놓으면 쏜다. 끌면 그 자리부터 손을 따라간다 */
  onDown: () => { st.base = st.press; st.hold = true; st.held = 0; }, onUp: whole => { st.hold = false; if (!whole || !slow()) return; if (st.hose) fire(); else spill(); },
  onDrag: (p, d) => { if (st.held > HOLD) st.base = st.press - d.y / travel(); st.held = -1; st.latched = false; push(st.base + d.y / travel()); },
  onDrop: (p, cut) => { if (!st.hose) spill(); else if (!cut && st.press > .07) fire(); }, onTap: key => { if (key || !slow()) step(1); }, onKey: e => { const n = { ArrowDown: 1, ArrowUp: -1 }[e.key];
   if (!n || e.type === 'keyup') return false; step(n); return true; } });
 S.spot('fire', { label: '눌린 공기로 쏘기', tag: '쏘기', tagAt: 'right', cls: 'ws-go', at: () => ({ x: geo().pivot[0], y: geo().pivot[1], w: 92, h: 92 }), show: () => st.latched && st.press > .05 &&
  idle(), onTap: () => fire() });
 function spill() { if (st.leaked) { st.leaked = false; guide(SAY.leak); } }

 // ── 쏘기 ──
 function fire() {
  if (!idle() || !st.hose) return;
  const press = st.press, m = along(muzzle(), -8);
  st.shot = { ...fly(geo(), { angle: st.angle, press, hose: true, nose: st.nose }), press, cells: airCells(press), angle: Math.round(st.angle), nose: st.nose, demo: st.demo, i: 0, x: m.x,
   y: m.y, rot: m.rot, chute: 0, falling: false };
  st.latched = false; st.phase = 'blow'; st.t = 0; if (!st.demo) st.trials++; cue('air'); S.shake(6);
 }
 function flyOn(dt) {
  const s = st.shot, end = s.path.length - 1, i = Math.min(end, Math.floor(s.i)), [x, y] = s.path[i], [nx, ny] = s.path[Math.min(end, i + 1)], fall = (ny - y) * 60, k = clamp(s.i - i);
  s.falling ||= s.nose && fall > 40; if (s.falling) s.chute = Math.min(1, s.chute + dt * 3);
  s.x = mix(x, nx, k); s.y = mix(y, ny, k);
  if (s.nose) { const want = s.falling ? Math.sin(S.clock * 2.6) * .1 : Math.atan2(nx - x, y - ny); s.rot += (want - s.rot) * Math.min(1, dt * (s.falling ? 4.5 : 16)); }
  else { const p = along(s, RH); S.wind(p.x, p.y, s.rot - Math.PI / 2, { speed: 520, spread: .2 }); }
  if (s.nose && s.i < 14) S.puff(s.x, s.y, { size: 34, vx: (Math.random() - .5) * 90, vy: 60 });
  s.i += dt * 60 * (s.falling && fall > 430 ? mix(1, 430 / fall, s.chute) : 1); /* 낙하산이 펴지면 천천히 내려온다 */
  if (s.i >= end) landed();
 }
 function landed() {
  const s = st.shot, [x, y] = s.path.at(-1); st.phase = 'land'; st.t = 0; st.rest = s.hit ? 1.5 : 1; s.x = x; s.y = y; s.rot = s.nose ? 0 : s.rot;
  if (s.reason !== 'out') { S.puff(x, y, { size: 44, vy: -10 }); cue('measure'); }
  if (s.nose) { const top = s.path.reduce((a, b) => b[1] < a[1] ? b : a); st.trails = [{ path: s.path.filter((p, i) => i % 3 === 0), cells: s.cells, top }, ...st.trails].slice(0, 2); }
  if (s.demo) return;
  if (s.hit && !st.reached[s.hit]) {
   st.reached[s.hit] = { cells: s.cells, angle: s.angle, trial: st.trials, dx: (x - geo().islands[s.hit].x) / geo().islands[s.hit].w }; st.cheer[s.hit] = S.clock; cue('success');
   S.party(x, y - 120); guide(left().length ? SAY[s.hit] : SAY.both);
  } else if (!s.hit && left().length) { const goal = left().sort((a, b) => Math.abs(geo().islands[a].x - x) - Math.abs(geo().islands[b].x - x))[0];
   guide(SAY[s.reason === 'nose' || s.reason === 'bump' ? s.reason : missOf(geo(), s.path, goal)]); } else if (left().length) guide();
  save();
 }
 function ready() {
  const own = !st.shot?.demo; st.phase = 'ready'; st.shot = null; st.press = 0;
  if (st.again && own) { const open = st.again; st.again = null; open(); } else if (!left().length && !S.asking && !st.demo) { st.phase = 'wait'; S.after(.2, () => { st.phase = 'ready'; question(); }); }
 }
 function question() {
  S.ask({ question: '로켓을 밀어 올린 것은?', options: ['눌렸다가 다시 커진 공기', '통 속에 새로 생긴 공기', '로켓 속에서 타는 불'], answer: '눌렸다가 다시 커진 공기', retry: '손잡이를 다시 눌러 통 속 공기를 살펴봐요.',
   hints: ['손잡이를 누를 때와 놓을 때, 통 속 공기의 부피는 어떻게 달랐나요?', '통과 호스가 막혀 있어 공기가 새로 들어올 곳은 없었어요.', '눌려서 부피가 작아졌던 공기가 놓는 순간 어떻게 되었을까요?'],
   onRight: misses => { S.finish(); ctx.complete(task.why, { device: 'rocket', property: 'pressure', attempts: 1 + st.misses, trials: st.trials,
    shots: ['near', 'far'].map(id => ({ island: id, cells: st.reached[id].cells, angle: st.reached[id].angle, trial: st.reached[id].trial })) }); }, onWrong: open => { st.misses++; save(); st.again = open; } });
 }

 // ── 그리기 ──
 const hoseEnd = () => { const w = st.hose ? 0 : st.leak; return { x: hose.x + Math.sin(S.clock * 34) * 12 * w, y: hose.y + Math.cos(S.clock * 27) * 7 * w, a: st.tilt + Math.sin(S.clock * 25) * .5 * w }; };
 function drawHose() {
  const p0 = [at().pump + PW * .3, geo().ground - 24], e = hoseEnd(), c = Math.cos(e.a), s = Math.sin(e.a), b = [e.x - 34 * c, e.y - 34 * s], up = st.hose ? 52 : 0;
  const p1 = st.hose ? [p0[0] + 50, p0[1] - up] : [p0[0] + 110, p0[1] + 4], p2 = [b[0] - (st.hose ? 50 : 100) * c, b[1] - 100 * s - up], line = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; line.push([0, 1].map(j => u ** 3 * p0[j] + 3 * u * u * t * p1[j] + 3 * u * t * t * p2[j] + t ** 3 * b[j])); }
  S.line(line, 27, '#0c3f41'); S.line(line, 20, '#1f7a74'); S.line(line.map(([x, y]) => [x - 3, y - 4]), 5, '#8fd0c4');
  if (st.phase === 'blow') S.line(line, 9, '#ffffff', { dash: [20, 24], offset: -S.clock * 900 });
  S.rod(b[0], b[1], e.x, e.y, 24);
 }
 function drawPump() {
  const x = at().pump, c = glass(), y = piston(), squeeze = st.hose ? st.press : 0, W = 134, H = 201;
  S.shadow(x, geo().ground, 250); S.rod(x + 54, hook().y - 42, hook().x + 16, hook().y - 42, 11); S.rod(hook().x, hook().y - 42, hook().x, hook().y - 22, 9);
  g.save(); g.beginPath(); g.rect(x - 57, y, 114, c.floor - y); g.ellipse(x, c.floor, 57, 13, 0, 0, 7);
  g.fillStyle = `rgba(${mix(120, 34, squeeze)},${mix(203, 140, squeeze)},${mix(238, 205, squeeze)},${mix(.36, .82, squeeze)})`; g.fill(); g.restore();
  S.img('chamber', x, geo().ground - PH * .944 + PH / 2, PW, { h: PH });
  for (let i = 1; i <= 10; i++) { const ty = c.floor - c.room * i / 10; S.line([[x - 55, ty], [x - 55 + (i % 5 ? 13 : 22), ty]], 3, '#143f43'); }
  S.slice('plunger', .76, .97, x, y - H * .195, W, H * .21); S.slice('plunger', .2, .77, x, y - ROD + H * .09, W, ROD - H * .27); S.slice('plunger', .03, .205, x, y - ROD - H * .08, W, H * .175);
  const bx = x - 82; S.line([[bx, y + 12], [bx, c.floor - 4]], 9, '#143f43'); S.line([[bx, y + 12], [bx, c.floor - 4]], 4, '#fff4d9');
  S.arrow(bx, y + 6, -Math.PI / 2, 12, { fill: '#fff4d9' }); S.arrow(bx, c.floor + 2, Math.PI / 2, 12, { fill: '#fff4d9' });
 }
 function drawRocket(m, cone) { S.img('rocket', m.x, m.y, RW, { h: RH, ay: 1, rot: m.rot }); if (cone) { const p = along(m, RH - 5); S.img('nose', p.x, p.y, NW, { h: NH, ay: 1, rot: m.rot }); } }
 function drawChute(m, open) {
  if (open < .05) return; const top = along(m, RH + NH - 6), r = 84 * open, h = 104 * open; g.save(); g.translate(top.x, top.y); g.rotate(m.rot);
  for (const k of [-1, -.34, .34, 1]) S.line([[0, 0], [r * k, -h]], 2.5, '#fff4d9');
  for (let i = 0; i < 6; i++) { const a = Math.PI + Math.PI * i / 6; g.beginPath(); g.moveTo(0, -h - r * .82); g.quadraticCurveTo(Math.cos(a) * r * .95, -h - r * .7, Math.cos(a) * r, -h);
   g.quadraticCurveTo(Math.cos(a + .26) * r * .97, -h - 12, Math.cos(a + Math.PI / 6) * r, -h); g.quadraticCurveTo(Math.cos(a + Math.PI / 6) * r * .95, -h - r * .7, 0, -h - r * .82);
   g.fillStyle = i % 2 ? '#fffaf0' : '#f2694f'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#7a2f22'; g.stroke(); }
  g.restore();
 }
 function drawLetter(x, y, s) { g.save(); g.translate(x, y); g.rotate(-.12); g.fillStyle = '#fffdf5'; g.strokeStyle = '#8a5a12'; g.lineWidth = 2.5; g.beginPath();
  g.roundRect(-s / 2, -s * .34, s, s * .68, 4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-s / 2, -s * .32); g.lineTo(0, s * .06); g.lineTo(s / 2, -s * .32); g.stroke();
  g.fillStyle = '#e4543f'; g.beginPath(); g.arc(0, s * .06, s * .11, 0, 7); g.fill(); g.restore(); }
 function drawIsland(id) {
  const s = geo().islands[id], w = s.w / .71, h = w * .45, joy = S.clock - (st.cheer[id] ?? -99), hop = joy < 1.8 && !S.calm() ? Math.abs(Math.sin(joy * 6.5)) * 22 : 0, kx = s.x + w * .4,
   ky = s.y + h * .12, got = st.reached[id];
  S.img('island', s.x, s.y - h * .21, w, { h, ay: 0 }); S.shadow(kx, ky, 80); S.img(KIDS[id][0], kx, ky + 3 - hop, 88, { ay: 1 });
  if (got) { const x = s.x + clamp(got.dx, -.4, .12) * s.w, k = clamp(joy / .8); if (!(st.shot?.hit === id)) drawRocket({ x, y: s.y, rot: 0 }, true);
   drawLetter(mix(x, kx - 34, k), mix(s.y - 120, ky - 52 - hop, k) - Math.sin(k * Math.PI) * 60, 40); }
 }
 function draw() {
  drawIsland('far'); drawIsland('near');
  st.trails.forEach((t, i) => { g.globalAlpha = i ? .5 : 1; S.line(t.path, 10, '#143f4388', { dash: [1, 21] }); S.line(t.path, 6, i ? '#d6ecf5' : '#ffffff', { dash: [1, 21] }); g.globalAlpha = 1; });
  const { pivot: [px, py], ground } = geo(), m = muzzle(), flying = st.phase === 'fly' || st.phase === 'land'; S.shadow(px, ground, 400);
  if (!flying) drawRocket(along(m, -8), st.nose);
  S.img('launch-tube', px, py, 240, { ax: .29, rot: -st.angle * RAD }); S.img('launch-base', px, ground, 337, { ax: .539, ay: 1 });
  drawPump(); drawHose();
  if (!st.nose) { const near = nose.over || nose.held && nose.y < geo().ground - 90; S.shadow(at().cone, ground, 90, nose.drag ? .1 : .26);
   S.img('nose', nose.x, nose.y, NW * 1.1, { h: NH * 1.1, rot: near ? m.rot : 0 }); }
  if (flying && st.shot.reason !== 'out' || st.phase === 'fly') { drawChute(st.shot, st.shot.chute); drawRocket(st.shot, st.shot.nose); }
 }
 function update(dt) {
  st.t += dt; st.leak = Math.max(0, st.leak - dt * 1.7); st.tilt += ((st.hose || hose.drag ? 0 : Math.PI / 2) - st.tilt) * Math.min(1, dt * 9);
  if (st.leak > .06 && !st.hose) { const e = hoseEnd(); S.wind(e.x, e.y, e.a, { speed: 480, spread: .28 }); }
  if (st.hold && st.held >= 0 && idle()) { st.held += dt; if (st.held > HOLD) push(st.press + dt * .5); }
  if (!st.hold && !st.latched && !st.demo && (idle() || st.phase === 'land')) st.press = Math.max(0, st.press - dt * 1.6);
  if (st.phase === 'blow' && st.t > .18) { st.phase = 'fly'; st.t = 0; }
  if (st.phase === 'fly') flyOn(dt); else if (st.phase === 'land' && st.t > st.rest) ready();
  S.mark({ phase: st.phase, hose: st.hose, nose: st.nose, angle: Math.round(st.angle), cells: airCells(st.press), trials: st.trials, done: 2 - left().length, last: st.shot?.reason || root.dataset.last || '' });
 }
 const { root } = S;
 S.chip('cells', { at: () => ({ x: at().pump, y: (piston() + glass().floor) / 2 + 4 }), text: () => idle() ? `부피 <b>${airCells(st.press)}</b>칸` : '' });
 S.chip('angle', { cls: 'is-quiet', at: () => ({ x: geo().pivot[0], y: geo().ground - 28 }), text: () => idle() ? `${Math.round(st.angle)}도` : '' });
 for (const i of [0, 1]) S.chip(`trail${i}`, { cls: i ? 'is-old' : 'is-trail', at: () => ({ x: st.trails[i].top[0], y: st.trails[i].top[1] - 34 }), text: () => st.trails[i] ? `부피 ${st.trails[i].cells}칸` : '' });
 S.onLayout(() => { st.trails = []; if (st.phase === 'land') ready(); else if (st.phase === 'blow' || st.phase === 'fly') { st.phase = 'ready'; st.shot = null; } });
 S.gesture(() => {
  if (!idle()) return null; if (!st.hose) return { from: hook(), to: socket() }; if (!st.nose) return { from: { x: at().cone, y: geo().ground - 40 }, to: along(muzzle(), RH + 30) };
  if (!st.aimed && !st.trials) { const p = along(muzzle(), RH * .5), { pivot: [x, y] } = geo(), r = Math.hypot(p.x - x, p.y - y), a = (st.angle - 16) * RAD;
   return { from: p, to: { x: x + r * Math.cos(a), y: y - r * Math.sin(a) } }; }
  const y = piston() - ROD; return { from: { x: at().pump, y }, to: { x: at().pump, y: y + travel() * .6 } };
 });

 // ── 자동재생 ── 부품을 끼우고 한 번 쏘는 손짓만 보여 준다. 섬을 맞히는 일은 학생 몫이라 일부러 빗나가게 쏜다.
 let halt = null; const show = fn => () => { halt?.(); halt = fn(); };
 S.playback({
  steps: () => {
   S.letGo(); S.closeSteps(); if (!idle()) return [{ label: SAY.shoot, wait: 400, run: () => false }]; st.demo = true; st.latched = false;
   const [angle, press] = [[74, .8], [70, .3], [80, .5]].find(([a, p]) => !fly(geo(), { angle: a, press: p, hose: true, nose: true }).hit), from = st.angle;
   return [!st.hose && { label: '호스 끝을 발사대에 끼워요.', wait: 1500, run: show(() => hose.go('socket')) }, !st.nose && { label: '고깔로 로켓 앞을 막아요.', wait: 1500, run: show(() => nose.go('tip')) },
    { label: '발사관을 끌어 겨눠요.', wait: 1500, run: show(() => S.tween(1.1, k => { st.angle = mix(from, angle, k); })) }, { label: '손잡이를 누르면 공기의 부피가 작아져요.', wait: 1800, run: show(() => S.tween(1.3, k => push(press * k))) },
    { label: '놓으면 공기가 다시 커지며 로켓을 밀어요.', wait: 4600, run: () => { halt?.(); halt = null; fire(); } }, { label: '이제 직접 섬에 보내 봐요.', wait: 600, run: () => false }].filter(Boolean);
  },
  onStop: () => { halt?.(); halt = null; if (S.done) return; st.demo = false; save(); guide(); },
 });
 guide(); S.start({ update, draw });
 if (!left().length) S.wait(.8, question);
}
