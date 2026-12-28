// 의뢰 1. 공기 로켓(2026-12-24 당겨 쏘기): 로켓을 통 안으로 당기면 공기가 눌려 부피가 작아지고, 놓으면 다시 커지면서 로켓을 밀어 낸다.
// 겨누기와 세기를 손짓 하나로 맞춘다. 당기는 쪽의 반대쪽으로, 많이 당길수록 멀리 날아간다.
import { createStage, ease, mix } from './stage.js';
import { ROCKET, SHOT, AIM, STEP, airCells, fly, islandAim, starsOf, missOf, clamp } from './rules.js';
import { html } from '../ui.js';
import { sound, cue } from '../audio.js';

const RAD = Math.PI / 180, LEAST = 3 * STEP, BLOW = .2; /* LEAST보다 덜 당기고 놓으면 쏘지 않는다 */
const GW = 200, GH = 300, IN = 49, LEN = 250, PULL = LEN * .7, NECK = 30, SEAT = SHOT.rest - NECK, RW = 74, RH = SHOT.half * 2, NW = 44, NH = 49, ARC = 266;
const SET = {
 wide: { w: 1600, h: 660, y: 132, cap: 610, cone: 800 },
 tall: { w: 1130, h: 900, y: 160, align: .8, cap: 480, cone: 710 },
};
const SAY = {
 build: '마개와 고깔을 끼워 공기 로켓을 완성해요.',
 shoot: '편지를 보낼 섬을 누르고 쏘기를 눌러요.',
 leak: '통 끝으로 공기가 새어 나가 눌리지 않아요.',
 nose: '로켓 앞이 뚫려 공기가 빠져나갔어요.',
 bump: '섬에 부딪혔어요. 지난 자국과 비교해 봐요.',
 low: '섬까지 못 올라갔어요. 무엇을 바꿔 볼까요?',
 short: '섬 앞에 내려왔어요. 지난 자국과 비교해 봐요.',
 long: '섬을 지나쳤어요. 지난 자국과 비교해 봐요.',
 near: '루미가 편지를 받았어요! 이제 포포의 섬이에요.',
 far: '포포가 편지를 받았어요! 이제 루미의 섬이에요.',
 both: '편지를 모두 보냈어요!',
};
const KIDS = { near: ['lumi', '루미의 섬'], far: ['popo', '포포의 섬'] };

export function mountRocket(host, task, ctx) {
 const saved = ctx.draft?.device === 'rocket' ? ctx.draft : {};
 const S = createStage(host, ctx, { device: 'rocket', label: '투명한 통에 꽂힌 공기 로켓과 하늘섬 두 곳이 있는 발사장', art: ['chamber', 'plunger', 'sling-stand', 'rocket', 'nose', 'island', 'lumi', 'popo'],
  layouts: SET, backdrop: { name: 'bg-launch', ground: .8155, at: tall => ROCKET[tall ? 'tall' : 'wide'].ground } });
 const { g, root } = S;
 /* angle·press는 쏠 때 쓰는 값, look·deep은 화면에서 부드럽게 따라가는 값. 저장할 때 마개는 옛 이름(hose) 그대로 둔다 */
 const st = { cap: Boolean(saved.hose), nose: Boolean(saved.nose), angle: clamp(Math.round(Number(saved.angle) || 45), ...AIM), reached: { ...saved.reached }, trials: saved.trials || 0, misses: saved.misses || 0,
  press: 0, deep: 0, look: 0, drag: false, latched: false, base: { x: 0, y: 0 }, phase: 'ready', t: 0, rest: 1, fresh: 1, tick: 0, leak: 0, leaked: false, shot: null, last: null, trails: [],
  side: { near: 1, far: 1 }, cheer: {}, jolt: {}, demo: false, again: null };
 st.look = st.angle;

 // ── 자리 ── along: 로켓이 나가는 쪽으로 d만큼, beside: 통 위쪽 옆으로 d만큼.
 const at = () => SET[S.view.tall ? 'tall' : 'wide'], geo = () => ROCKET[S.view.tall ? 'tall' : 'wide'], idle = () => st.phase === 'ready', flying = () => st.phase === 'fly' || st.phase === 'land';
 const pivot = () => ({ x: geo().pivot[0], y: geo().pivot[1], rot: Math.PI / 2 - st.look * RAD });
 const along = (m, d) => ({ rot: m.rot, x: m.x + Math.sin(m.rot) * d, y: m.y - Math.cos(m.rot) * d }), beside = (m, d) => ({ rot: m.rot, x: m.x - Math.cos(m.rot) * d, y: m.y - Math.sin(m.rot) * d });
 const depth = () => st.phase === 'blow' ? st.from * (1 - clamp(st.t / BLOW) ** 2) : flying() ? 0 : st.deep, tail = () => SHOT.rest - depth() * PULL;
 const shiver = () => st.drag && st.cap && !S.calm() ? Math.sin(S.clock * 70) * Math.max(0, st.deep - .3) * 5 : 0; /* 많이 눌린 공기가 밀어내려고 로켓이 떨린다 */
 const seated = () => beside(along(pivot(), tail() + SHOT.half), shiver()), seat = () => along(pivot(), NECK - LEN - 16), tip = () => along(seated(), SHOT.half + NH / 2 - 5);
 const left = () => ['near', 'far'].filter(id => !st.reached[id]), stars = id => st.reached[id] ? starsOf(st.reached[id].dx || 0) : 0;

 // ── 안내 ──
 function guide(text) {
  const build = !st.cap || !st.nose;
  const next = left().length === 1 ? KIDS[left()[0]][1] : '보낼 섬';
  S.goals(['near', 'far'].map(id => ({ label: KIDS[id][1] + (stars(id) ? ` ${'★'.repeat(stars(id))}${'☆'.repeat(3 - stars(id))}` : ''), done: Boolean(st.reached[id]) })));
  S.say(build ? '만들기' : '쏘기', text || (build ? SAY.build : st.latched ? '점선이 닿는 곳을 보고 쏘기를 눌러요.' : SAY.shoot), build
   ? ['아직 따로 놓여 있는 부품은 무엇인가요?', '눌린 공기가 새지 않게 하려면 어디를 막아야 할까요?', '마개를 통 끝에, 빨간 고깔을 로켓 앞에 끼워요.']
   : [`${next}을 누르면 로켓이 과녁을 향해요.`, '점선 끝의 화살표가 로켓이 내릴 곳이에요.', '같은 각도에서 더 당기면 공기가 더 눌려 로켓이 멀리 날아가요.']);
 }
 const save = () => { if (!st.demo) ctx.saveDraft({ device: 'rocket', hose: st.cap, nose: st.nose, angle: st.angle, reached: st.reached, trials: st.trials, misses: st.misses }); };

 // ── 만들기 ──
 const fix = key => () => { st[key] = true; sound('connect'); const p = key === 'cap' ? seat() : tip(); S.snap(p.x, p.y); save(); guide(); };
 const cap = S.part('cap', { label: '통 마개', tag: '마개', tagAt: 'right', size: () => ({ w: 130, h: 70 }), home: () => st.cap ? seat() : { x: at().cap, y: geo().ground - 26 },
  targets: () => [{ id: 'end', label: '통 끝', ...seat(), r: 110 }], show: () => !st.cap, off: () => !idle(), onPlace: fix('cap') });
 const nose = S.part('nose', { label: '고깔', tag: '고깔', tagAt: 'right', size: () => ({ w: 84, h: 84 }), home: () => st.nose ? tip() : { x: Math.max(at().cone, at().cap + 117 + 70 / S.view.s), y: geo().ground - NH / 2 }, /* 작은 화면에서 마개 이름표가 고깔을 덮지 않게 */
  targets: () => [{ id: 'tip', label: '로켓 앞', ...tip(), r: 110 }], show: () => !st.nose, off: () => !idle(), onPlace: fix('nose') });

 // ── 당겨서 겨누기 ──
 /** 마개로 막은 통이면 공기가 눌려 부피가 작아지고, 통 끝이 뚫려 있으면 당기는 만큼 새어 나간다. */
 function squeeze(value) {
  const cells = airCells(st.press), next = Math.round(clamp(value) * 70) / 70, more = next - st.press; st.press = next;
  if (more > 0 && !st.cap) { st.leak = Math.min(1, st.leak + more * 7); st.leaked = true; } if (airCells(next) !== cells) sound(st.cap ? 'pump' : 'air');
 }
 /** 로켓을 (x, y)만큼 끌어당긴다. 로켓은 당긴 쪽의 반대쪽을 본다. 길게 당길수록 손이 조금 흔들려도 기울기가 덜 바뀐다. */
 function pull(x, y) {
  preset = null;
  if (Math.hypot(x, y) > 24) st.angle = clamp(Math.round(Math.atan2(y, -x) / RAD), ...AIM);
  const a = st.angle * RAD; squeeze((y * Math.sin(a) - x * Math.cos(a)) / PULL);
 }
 function spill() { if (st.leaked) { st.leaked = false; guide(SAY.leak); } }
 /** 끌지 않고 눌렀을 때: 지난번(처음이면 아주 조금) 당긴 자리에 걸어 두고 맞춤 단추를 보인다. */
 function latch() {
  if (st.cap && st.nose && left().length === 1) { aimAt(left()[0]); return; }
  st.latched = st.cap; squeeze(st.last?.press || LEAST); if (!st.cap) spill(); else guide();
 }
 function nudge(kind, n) {
  if (!st.latched) { latch(); if (!st.cap) return; }
  if (preset) { preset = null; guide(); }
  if (S.clock - st.tick > .12) { st.tick = S.clock; sound('rotate'); }
  if (kind === 'aim') st.angle = clamp(st.angle + n, ...AIM); else squeeze(Math.max(LEAST, st.press + n * STEP));
 }
 const grip = S.spot('rocket', { label: () => `로켓 당기기. 기울기 ${st.angle}도, 공기의 부피 ${airCells(st.press, true)}칸`, tag: '당기기', tagAt: 'right', at: () => ({ ...along(pivot(), 70), w: 240, h: 240 }), off: () => !idle(),
  onDown: () => { const a = st.angle * RAD, d = st.latched ? st.press * PULL : 0; st.base = { x: -d * Math.cos(a), y: d * Math.sin(a) }; },
  onDrag: (p, d) => { st.drag = true; st.latched = false; pull(st.base.x + d.x, st.base.y + d.y); },
  onDrop: (p, cut) => { st.drag = false; if (cut) return; if (st.cap) fire(); else spill(); },
  onTap: key => { if (!st.latched) latch(); else if (key) fire(); },
  onKey: e => { const n = { ArrowUp: ['aim', 1], ArrowDown: ['aim', -1], ArrowLeft: ['pull', 1], ArrowRight: ['pull', -1] }[e.key]; if (!n || e.type === 'keyup') return false; nudge(...n); return true; } });
 // 섬·과녁·친구 중 어디를 눌러도 조준만 한다. 직접 당기거나 단추를 누르면 자유 조준으로 돌아간다.
 let preset = null, preview = null;
 const aiming = () => (st.drag || st.latched) && idle() && st.cap && st.nose && st.press >= LEAST;
 function aimAt(id) {
  if (!idle() || !st.cap || !st.nose || st.drag || S.asking || S.done || st.demo) return;
  const plan = islandAim(geo(), id);
  if (!plan) return;
  preset = id; st.latched = true;
  st.look = st.angle = plan.angle; squeeze(plan.press); st.deep = st.press;
  sound('rotate'); guide(`${KIDS[id][1]}을 겨눴어요. 쏘기를 눌러요.`);
 }
 for (const id of ['near','far']) {
  const s = () => geo().islands[id];
  S.spot('aim-' + id, { label: KIDS[id][1] + ' 조준', tag: KIDS[id][1], cls: 'ws-island',
   at: () => ({ x: s().x, y: s().y - 25, w: s().w * 1.48, h: 182 }),
   show: () => st.cap && st.nose && idle() && !st.demo && !S.asking,
   off: () => st.drag, onTap: () => aimAt(id) });
 }
 // 점선과 발사가 같은 계산 결과를 사용한다. 조준값이 그대로인 동안에는 다시 계산하지 않는다.
 function flight() {
  if (!preview || preview.geo !== geo() || preview.angle !== st.angle || preview.press !== st.press || preview.nose !== st.nose) {
   const input = {angle: st.angle, press: st.press, cap: true, nose: st.nose};
   preview = {geo: geo(), ...input, route: fly(geo(), input)};
  }
  return preview.route;
 }
 const pad = html(`<div class="ws-steps ws-aim" role="group" aria-label="맞춤 단추" hidden><button type="button" data-kind="aim" data-step="-1">눕히기</button><button type="button" data-kind="aim" data-step="1">세우기</button><button type="button" class="ws-fire">쏘기</button><button type="button" data-kind="pull" data-step="-1">덜 당기기</button><button type="button" data-kind="pull" data-step="1">더 당기기</button></div>`);
 let held = null; const turn = b => nudge(b.dataset.kind, Number(b.dataset.step)); /* 꾹 누르고 있으면 이어서 움직인다 */
 pad.onpointerdown = e => { const b = e.target.closest('[data-kind]'); held = b && { b, wait: .4, ran: false }; };
 pad.onpointerup = pad.onpointercancel = pad.onpointerleave = () => { if (held) held.wait = Infinity; };
 pad.onclick = e => { const b = e.target.closest('button'), ran = e.detail && held?.ran; held = null; if (!b || ran || !idle() || S.asking || S.done) return;
  if (b.dataset.kind) turn(b); else { if (!e.detail) grip.el.focus({ preventScroll: true }); fire(); } }; /* 키보드로 쏘면 초점을 로켓에 돌려준다 */
 root.querySelector('.ws-spots').append(pad);
 function placePad() {
  const on = st.latched && idle() && !S.asking && !S.done; if (pad.hidden === on) pad.hidden = !on; if (!on) { held = null; return; }
  const { view } = S, w = pad.offsetWidth, h = pad.offsetHeight, x = clamp(S.sx(geo().pivot[0] + 130), 4, view.w - w - 4), y = Math.min(S.sy(geo().ground) - h * .4, view.safe.y + view.safe.h - h - 4); pad.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
 }

 // ── 쏘기 ──
 function fire() {
  if (!idle() || !st.cap || st.press < LEAST) return;
  const { angle, press } = st, s = flight(), isle = geo().islands[s.hit || s.struck], [x, y] = s.path[0];
  preset = null; st.look = angle; st.deep = press;
  st.shot = { ...s, angle, cells: airCells(press, true), nose: st.nose, demo: st.demo, i: 0, x, y, rot: Math.PI / 2 - angle * RAD, chute: 0, banged: false, dx: isle ? (s.path[s.hit ? s.path.length - 1 : s.bump][0] - isle.x) / isle.w : 0 };
  if (!st.demo) { st.trials++; st.last = { angle, press }; } st.from = press; st.latched = st.drag = false; st.phase = 'blow'; st.t = 0; cue('air');
 }
 /** 눌렸던 공기가 커지며 로켓을 통 밖으로 밀어 냈다. */
 function leave() {
  const m = along(pivot(), SHOT.rest), a = -st.look * RAD; st.phase = 'fly'; st.t = 0; st.press = st.deep = 0; S.snap(m.x, m.y); S.shake(5 + st.from * 8);
  for (let i = 0; i < 12; i++) S.wind(m.x, m.y, a, { speed: 340 + st.from * 420, spread: .3 }); for (let i = 0; i < 5; i++) S.puff(m.x, m.y, { size: 30 + 12 * i, vx: Math.cos(a) * 60 * i, vy: Math.sin(a) * 60 * i, life: .8 });
 }
 function flyOn(dt) {
  const s = st.shot, end = s.path.length - 1; s.i = Math.min(end, s.i + dt * 60); const i = Math.min(end - 1, Math.floor(s.i)), [x, y] = s.path[i], [nx, ny] = s.path[i + 1], k = s.i - i, open = s.nose && s.i >= s.top;
  s.x = mix(x, nx, k); s.y = mix(y, ny, k); if (open) s.chute = Math.min(1, s.chute + dt * 4);
  if (s.nose) s.rot += ((open ? Math.sin(S.clock * 2.6) * .09 : Math.atan2(nx - x, y - ny)) - s.rot) * Math.min(1, dt * (open ? 5 : 18)); else { const p = along(s, SHOT.half); S.wind(p.x, p.y, s.rot - Math.PI / 2, { speed: 520, spread: .2 }); }
  if (s.nose && !open) { const p = along(s, -SHOT.half); S.puff(p.x, p.y, { size: 24, life: .5, vx: (Math.random() - .5) * 50, vy: 30 }); }
  if (s.bump && !s.banged && s.i >= s.bump) { s.banged = true; const p = along(s, SHOT.half); st.jolt[s.struck] = S.clock; S.shake(9); S.snap(p.x, p.y); S.party(p.x, p.y, 8); cue('measure'); }
  if (s.i >= end) landed();
 }
 function landed() {
  const s = st.shot, id = s.hit, was = st.reached[id]; st.phase = 'land'; st.t = 0; st.rest = id ? 1.6 : .9; if (s.nose) s.rot = 0;
  if (s.reason !== 'out') { for (const v of [-1, 0, 1]) S.puff(s.x + v * 26, s.y + SHOT.half, { size: 34, vx: v * 90, vy: -14 }); cue('measure'); }
  if (s.nose) st.trails = [{ path: s.path.filter((p, i) => i % 3 === 0), cells: s.cells, top: s.path.reduce((a, b) => b[1] < a[1] ? b : a) }, ...st.trails].slice(0, 2);
  if (s.demo) return;
  if (id) { /* 이미 닿은 섬에 더 잘 내려앉으면 별을 바꿔 준다 */
   const best = !was || starsOf(s.dx) > starsOf(was.dx || 0); if (best) st.reached[id] = { cells: s.cells, angle: s.angle, trial: st.trials, dx: s.dx };
   if (best) { st.cheer[id] = S.clock; cue('success'); S.party(s.x, s.y - 60, 14 + 8 * starsOf(s.dx)); }
   if (!was && left().length) { st.last = null; st.trails = []; }
   guide(!was ? (left().length ? SAY[id] : SAY.both) : '');
  } else if (left().length) { const goal = left().sort((a, b) => Math.abs(geo().islands[a].x - s.x) - Math.abs(geo().islands[b].x - s.x))[0]; guide(SAY[s.reason === 'nose' || s.bump ? s.reason : missOf(geo(), s.path, goal)]); }
  save();
 }
 function ready() {
  const own = !st.shot?.demo; st.phase = 'ready'; st.shot = null; st.press = st.deep = 0; st.fresh = 0;
  if (st.again && own) { const open = st.again; st.again = null; open(); } else if (!left().length && !S.asking && !st.demo) { st.phase = 'wait'; S.after(.2, () => { st.phase = 'ready'; question(); }); }
 }
 function question() {
  S.ask({ question: '로켓을 밀어 올린 것은?', options: ['눌렸다가 다시 커진 공기', '통 속에 새로 생긴 공기', '로켓 속에서 타는 불'], answer: '눌렸다가 다시 커진 공기', retry: '로켓을 다시 당겨 통 속 공기를 살펴봐요.',
   hints: ['로켓을 당길 때와 놓을 때, 통 속 공기의 부피는 어떻게 달랐나요?', '통 끝이 막혀 있어 공기가 새로 들어올 곳은 없었어요.', '눌려서 부피가 작아졌던 공기가 놓는 순간 어떻게 되었을까요?'],
   onRight: misses => { S.finish(); ctx.complete(task.why, { device: 'rocket', property: 'pressure', attempts: 1 + st.misses, trials: st.trials,
    shots: ['near', 'far'].map(id => ({ island: id, cells: st.reached[id].cells, angle: st.reached[id].angle, trial: st.reached[id].trial })) }); }, onWrong: (open, back) => { if (!back) st.misses++; save(); st.again = open; } });
 }

 // ── 그리기 ──
 const local = (m, fn) => { g.save(); g.translate(m.x, m.y); g.rotate(m.rot); fn(); g.restore(); }; /* 위쪽(-y)이 로켓이 나가는 쪽 */
 const drawCap = m => local(m, () => S.slice('chamber', .755, .95, 0, -GH * .0975, GW, GH * .195));
 /** 투명한 통. 로켓 뒤에 유리·공기·밀판을, 로켓 앞에 옅은 유리와 테를 그려 로켓이 통 속에 든 것처럼 보인다. */
 function drawBarrel(front) {
  const D = NECK - tail() + SEAT, squeezed = st.cap ? depth() : 0;
  local(along(pivot(), NECK), () => {
   const glass = () => S.slice('chamber', .16, .755, 0, GH * .0715, GW, LEN - GH * .1165);
   if (front) {
    g.globalAlpha = .34; glass(); g.globalAlpha = 1; for (const y of [0, 34]) S.slice('chamber', .0885, .135, 0, y, GW, GH * .0465); /* 둘째 테가 받침 원판에 통을 잡아 준다 */
    for (let i = 1; i <= 9; i++) { const y = LEN - LEN * i / 10; S.line([[-IN, y], [-IN + (i % 5 ? 14 : 24), y]], 3, '#143f43'); }
    if (!st.cap) { g.beginPath(); g.ellipse(0, LEN - 12, IN, 9, 0, 0, 7); g.lineWidth = 7; g.strokeStyle = '#1d6f6c'; g.stroke(); }
    if (st.last && idle()) { const y = st.last.press * PULL; S.line([[-IN + 2, y], [IN - 2, y]], 8, '#143f43aa', { cap: 'butt' }); S.line([[-IN + 2, y], [IN - 2, y]], 4, '#ffd23f', { cap: 'butt' }); } return;
   }
   glass(); g.beginPath(); g.rect(-IN, D, IN * 2, LEN - D); g.ellipse(0, LEN, IN, 11, 0, 0, Math.PI);
   g.fillStyle = `rgba(${mix(120, 34, squeezed)},${mix(203, 140, squeezed)},${mix(238, 205, squeezed)},${mix(.4, .88, squeezed)})`; g.fill();
   S.slice('chamber', .05, .0885, 0, -GH * .0385, GW, GH * .0385); S.slice('plunger', .76, .97, 0, D - 30, 104, 33);
   if (st.cap) { const x = -IN - 20, a = D + 6, b = LEN - 2; S.line([[x, a + 8], [x, b - 8]], 9, '#143f43'); S.line([[x, a + 8], [x, b - 8]], 4, '#fff4d9'); S.arrow(x, a + 4, -Math.PI / 2, 12, { fill: '#fff4d9' }); S.arrow(x, b - 4, Math.PI / 2, 12, { fill: '#fff4d9' }); }
  });
 }
 function drawRocket(m, cone, k = 1) { S.img('rocket', m.x, m.y, RW * k, { h: RH * k, rot: m.rot }); if (cone) { const p = along(m, (SHOT.half - 5) * k); S.img('nose', p.x, p.y, NW * k, { h: NH * k, ay: 1, rot: m.rot }); } }
 /** 로켓 중심이 지나는 점선과 발이 닿는 지점을 구분해 보여 준다. */
 function drawAim() {
  const m = pivot(), dot = a => [m.x + Math.cos(a * RAD), m.y - Math.sin(a * RAD)], rim = (a, r) => [m.x + (dot(a)[0] - m.x) * r, m.y + (dot(a)[1] - m.y) * r], arc = []; for (let a = AIM[0]; a <= AIM[1]; a += 5) arc.push(rim(a, ARC));
  S.line(arc, 7, '#143f4399'); S.line(arc, 3, '#fff4d9'); for (let a = AIM[0]; a <= AIM[1]; a += 5) { const mark = [rim(a, ARC), rim(a, ARC + (a % 15 ? 10 : 18))]; S.line(mark, 7, '#143f4399'); S.line(mark, 3, '#fff4d9'); }
  if (st.last) { const [x, y] = rim(st.last.angle, ARC + 26); S.arrow(x, y, Math.PI - st.last.angle * RAD, 13, { fill: '#ffd23f' }); }
  { const [x, y] = rim(st.look, ARC); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fillStyle = '#f2694f'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fffdf5'; g.stroke(); }
  if (!aiming()) return;
  const { path, hit, bump } = flight();
  const end = bump || path.length - 1, [x,y] = path[end], from = tail() + RH + NH + 10;
  const dots = path.slice(0,end+1).filter(([x,y]) => Math.hypot(x-m.x,y-m.y) > from);
  const ink = hit ? '#005d54' : '#8a371a', light = hit ? '#fffdf5' : '#ffd69e';
  if (dots.length > 1) {
   S.line(dots, 11, ink, {dash:[1,19]}); S.line(dots, 6, light, {dash:[1,19]});
  }
  const landing = y + (bump ? 0 : SHOT.half);
  if (!bump) S.line([[x,y],[x,landing-22]], 4, ink, {dash:[5,8]});
  S.arrow(x,landing-18,Math.PI/2,17,{fill: hit ? '#ffe073' : '#ff9170',edge:ink});
  if (hit) {
   g.beginPath(); g.ellipse(x, landing+4, 32, 10, 0, 0, 2*Math.PI);
   g.strokeStyle=ink; g.lineWidth=5; g.stroke();
  }
 }
 function drawChute(m, open) {
  if (open < .05) return; const top = along(m, SHOT.half + NH - 8), r = 76 * open, h = 94 * open; g.save(); g.translate(top.x, top.y); g.rotate(m.rot);
  for (const k of [-1, -.34, .34, 1]) S.line([[0, 0], [r * k, -h]], 2.5, '#fff4d9');
  for (let i = 0; i < 6; i++) { const a = Math.PI + Math.PI * i / 6; g.beginPath(); g.moveTo(0, -h - r * .82); g.quadraticCurveTo(Math.cos(a) * r * .95, -h - r * .7, Math.cos(a) * r, -h);
   g.quadraticCurveTo(Math.cos(a + .26) * r * .97, -h - 12, Math.cos(a + Math.PI / 6) * r, -h); g.quadraticCurveTo(Math.cos(a + Math.PI / 6) * r * .95, -h - r * .7, 0, -h - r * .82);
   g.fillStyle = i % 2 ? '#fffaf0' : '#f2694f'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#7a2f22'; g.stroke(); }
  g.restore();
 }
 function drawLetter(x, y, s) { g.save(); g.translate(x, y); g.rotate(-.12); g.fillStyle = '#fffdf5'; g.strokeStyle = '#8a5a12'; g.lineWidth = 2.5; g.beginPath();
  g.roundRect(-s / 2, -s * .34, s, s * .68, 4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-s / 2, -s * .32); g.lineTo(0, s * .06); g.lineTo(s / 2, -s * .32); g.stroke();
  g.fillStyle = '#e4543f'; g.beginPath(); g.arc(0, s * .06, s * .11, 0, 7); g.fill(); g.restore(); }
 function drawStar(x, y, r, on) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * .46 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#143f43'; g.stroke(); g.fillStyle = on ? '#ffd23f' : '#fffdf5'; g.fill(); }
 function drawIsland(id) {
  const s = geo().islands[id], w = s.w / .71, h = w * .45, got = st.reached[id], joy = S.clock - (st.cheer[id] ?? -99), hit = S.clock - (st.jolt[id] ?? -99), still = S.calm();
  const call = got ? 9 : (S.clock + (id === 'far' ? 2 : 0)) % 4; /* 편지를 기다리는 섬에서는 가끔 폴짝 뛰어 부른다 */
  const sway = hit < 1 && !still ? Math.sin(hit * 26) * 9 * (1 - hit) : 0, hop = still ? 0 : joy < 1.8 ? Math.abs(Math.sin(joy * 6.5)) * 22 : hit < .5 ? Math.sin(hit / .5 * Math.PI) * 30 : call < .7 ? Math.abs(Math.sin(call / .35 * Math.PI)) * 14 : 0;
  const kx = s.x + sway + w * (st.side[id] > 0 ? .4 : .36) * st.side[id], ky = s.y + h * .12, landed = got && st.shot?.hit !== id;
  S.img('island', s.x + sway, s.y - h * .21, w, { h, ay: 0 });
  for (const [r, color] of [[.3, '#f2694f'], [.21, '#fffdf5'], [.12, '#f2694f'], [.035, '#ffd23f']]) { g.beginPath(); g.ellipse(s.x + sway, s.y + 5, s.w * r, 3 + r * 26, 0, 0, 7); g.fillStyle = color; g.fill(); if (r === .3) { g.lineWidth = 2.5; g.strokeStyle = '#143f43'; g.stroke(); } }
  S.shadow(kx, ky, 80); S.img(KIDS[id][0], kx, ky + 3 - hop, 88, { ay: 1, rot: (aside(id) - st.side[id]) * .12 });
  if (!got) return; const x = s.x + (got.dx || 0) * s.w, k = clamp(joy / .8), deck = Math.abs(got.dx || 0) <= .53 ? s.y : s.y + 17;
  if (landed) drawRocket({ x, y: deck - SHOT.half, rot: 0 }, true); drawLetter(mix(x, kx - 34, k), mix(s.y - 120, ky - 52 - hop, k) - Math.sin(k * Math.PI) * 60, 40);
 }
 /** 내려앉은 자리가 과녁 가운데에 가까운 만큼 별이 하나씩 켜진다. */
 function drawStars() {
  for (const id of ['near', 'far']) { const joy = S.clock - (st.cheer[id] ?? -99), s = geo().islands[id]; if (joy > 2.6) continue; const x = s.x + st.reached[id].dx * s.w;
   for (let i = 0; i < 3; i++) { const t = clamp((joy - .3 - i * .2) / .25); if (t) drawStar(x + (i - 1) * 66, s.y - (i === 1 ? RH + NH + 26 : RH - 6), 25 * ease(t) * (1 + .35 * Math.sin(t * Math.PI)), i < stars(id)); } }
 }
 /** 로켓이 사람 쪽으로 내려오면 사람이 반대쪽으로 비켜선다. 먼저 내려앉은 로켓이 있으면 그 자리를 피해 그대로 있는다. */
 const aside = id => { const s = st.shot; return (s && s.i > s.top && (s.hit === id || s.struck === id && !st.reached[id]) ? s.dx : st.reached[id]?.dx || 0) > .12 ? -1 : 1; };
 const drawShot = () => { const s = st.shot; drawChute(s, s.chute); drawRocket(s, s.nose); };
 function draw() {
  const s = st.shot, seen = s && flying() && !(st.phase === 'land' && s.reason === 'out');
  if (!aiming() && idle() && !S.asking && !S.done) st.trails.forEach((t, i) => { g.globalAlpha = i ? .5 : 1; S.line(t.path, 10, '#143f4388', { dash: [1, 21] }); S.line(t.path, 6, i ? '#d6ecf5' : '#ffffff', { dash: [1, 21] }); g.globalAlpha = 1; });
  if (seen && s.banged) drawShot(); drawIsland('far'); drawIsland('near'); /* 부딪힌 로켓은 섬 뒤로 떨어진다 */
  const { x, y } = pivot(), { ground } = geo(), H = (ground - y) / .908; S.shadow(x, ground, 320); S.img('sling-stand', x, y, H * .667, { h: H, ax: .505, ay: .0867 });
  if (idle() && !S.asking && !S.done) drawAim(); drawBarrel(false); if (!flying()) drawRocket(seated(), st.nose, ease(st.fresh)); drawBarrel(true); if (st.cap) drawCap(seat());
  for (const [part, on, target, width] of [[cap, st.cap, seat, 150], [nose, st.nose, tip, 80]]) if (!on) {
   const close = part.over || part.held && part.y < ground - 90, m = { x: part.x, y: part.y, rot: close ? target().rot : 0 }; S.shadow(part.home().x, ground, width, part.drag ? .1 : .26);
   if (part === cap) drawCap(m); else S.img('nose', m.x, m.y, NW * 1.1, { h: NH * 1.1, rot: m.rot }); }
  if (seen && !s.banged) drawShot(); drawStars(); if (!seen) return;
  const edge = (S.view.safe.y - S.view.oy) / S.view.s; if (s.y + SHOT.half < edge) S.arrow(s.x, edge + 34, -Math.PI / 2, 20, { fill: '#ffd23f' }); /* 화면 위로 나가면 어디쯤인지 알려 준다 */
 }
 function update(dt) {
  st.t += dt; st.leak = Math.max(0, st.leak - dt * 1.7); st.fresh = Math.min(1, st.fresh + dt * 4); if (held && (held.wait -= dt) <= 0) { held.wait = .07; held.ran = true; turn(held.b); }
  if (!st.drag && !st.latched && !st.demo && idle()) st.press = Math.max(0, st.press - dt * 4);
  const k = aiming() ? 1 : Math.min(1, dt * 24); st.look += (st.angle - st.look) * k; st.deep += (st.press - st.deep) * k; for (const id of ['near', 'far']) st.side[id] += (aside(id) - st.side[id]) * (S.calm() ? 1 : Math.min(1, dt * 6));
  if (st.leak > .06 && !st.cap) { const e = along(pivot(), NECK - LEN); S.wind(e.x, e.y, Math.PI - st.look * RAD, { speed: 480, spread: .28 }); }
  if (st.phase === 'blow' && st.t >= BLOW) leave(); else if (st.phase === 'fly') flyOn(dt); else if (st.phase === 'land') { st.shot.chute = Math.max(0, st.shot.chute - dt * 4); if (st.t > st.rest) ready(); }
  const destination = aiming() ? flight().hit || 'miss' : '';
  grip.el.classList.toggle('is-open', aiming());
  placePad(); S.mark({ destination, phase: st.phase, cap: st.cap, nose: st.nose, angle: st.angle, pull: Math.round(st.press / STEP * 10) / 10, cells: airCells(st.press, true), trials: st.trials, done: 2 - left().length, last: st.shot?.reason || root.dataset.last || '' });
 }
 S.chip('cells', { at: () => beside(along(pivot(), NECK - LEN * .55), 128), text: () => st.cap && !flying() ? `부피 <b>${(10 - 7 * depth()).toFixed(1).replace('.0', '')}</b>칸` : '' });
 S.chip('angle', { cls: 'is-quiet', at: () => { const m = pivot(), a = Math.min(st.look + 11, AIM[1] + 9) * RAD, r = ARC + 56; return { x: m.x + Math.cos(a) * r, y: m.y - Math.sin(a) * r }; }, text: () => idle() ? `${st.angle}도` : '' });
 for (const i of [0, 1]) S.chip(`trail${i}`, { cls: i ? 'is-old' : 'is-trail', at: () => ({ x: st.trails[i].top[0], y: Math.max(st.trails[i].top[1] + (i ? 36 : -34), (S.view.safe.y + 20 - S.view.oy) / S.view.s) }), text: () => !aiming() && idle() && !S.asking && !S.done && st.trails[i] ? `${st.trails[i].cells}칸` : '' });
 S.onLayout(() => { if (preset && st.latched) aimAt(preset); st.trails = []; st.last = null; if (st.phase === 'land') ready(); else if (st.phase === 'blow' || st.phase === 'fly') { st.phase = 'ready'; st.shot = null; st.press = st.deep = 0; } if (left().length) guide(); /* 자국이 지워졌으니 힌트도 처음 말로 */ });
 S.gesture(() => {
  if (!idle()) return null; if (!st.cap) return { from: cap.home(), to: seat() }; if (!st.nose) return { from: nose.home(), to: tip() }; if (st.latched) return null;
  const from = along(pivot(), SHOT.rest + SHOT.half); return { from, to: along(from, -PULL * .7) };
 });

 // ── 자동재생 ── 부품을 끼우고 한 번 쏘는 손짓만 보여 준다. 섬을 맞히는 일은 학생 몫이라 일부러 빗나가게 쏜다.
 let halt = null, own = null; const show = fn => () => { halt?.(); halt = fn(); };
 S.playback({
  steps: () => {
   S.letGo(); if (!idle()) return [{ label: SAY.shoot, wait: 400, run: () => false }]; st.demo = true; preset = null; st.latched = false;
   const angle = geo().hint, press = [.56, .6, .54, .1].find(p => fly(geo(), { angle, press: p, cap: true, nose: true }).reason === 'ground'), from = own = st.angle;
   return [!st.cap && { label: '마개로 통 끝을 막아요.', wait: 1500, run: show(() => cap.go('end')) }, !st.nose && { label: '고깔로 로켓 앞을 막아요.', wait: 1500, run: show(() => nose.go('tip')) },
    { label: '로켓을 당기면 공기의 부피가 작아져요.', wait: 2200, run: show(() => S.tween(1.6, k => { st.angle = Math.round(mix(from, angle, k)); squeeze(press * k); })) },
    { label: '놓으면 공기가 다시 커지며 로켓을 밀어요.', wait: 4200, run: () => { halt?.(); halt = null; fire(); } }, { label: '이제 직접 섬에 보내 봐요.', wait: 600, run: () => false }].filter(Boolean);
  },
  onStop: () => { halt?.(); halt = null; if (S.done) return; st.angle = own ?? st.angle; own = null; st.demo = false; save(); guide(); }, /* 학생이 맞춰 둔 기울기로 되돌린다 */
 });
 guide(); S.start({ update, draw });
 if (!left().length) S.wait(.8, question);
}
