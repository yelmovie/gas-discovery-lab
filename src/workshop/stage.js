// 공기 공작소(2026-12-24) 공용 무대: 배경과 장치를 한 좌표계로 그려 어떤 화면에서도 땅과 가운데가 맞는다.
// 만지는 곳은 그림 위에 얹은 진짜 버튼이라 끌기·누르기·키보드가 모두 된다.
import { html, choices, shuffle, escapeHTML, announce } from '../ui.js';
import { icon } from '../icons.js';
import { sound } from '../audio.js';
import { narration } from '../game-voices.js';
import { SLIP } from '../touch.js';
import { clamp } from './rules.js';

const pictures = new Map();
const V = '/assets/visuals/';
export const ART = { workshop: `${V}workshop-bg-v1.webp`, hand: `${V}hand-point-v1.webp`, gust: `${V}air-gust-v1.webp`, balloon: '/assets/prop-balloon.webp', chamber: `${V}pressure-chamber-v1.webp`,
 plunger: `${V}pressure-plunger-v1.webp`, neck: `${V}thermal-balloon-v1.webp`, bottle: `${V}empty-bottle-v1.webp`, core: `${V}air-core.webp`, crate: `${V}cargo-crate-v2.webp`,
 lumi: '/assets/lumi-portrait.webp', popo: '/assets/popo-portrait.webp', air: '/assets/air-portrait.webp' };
/** 이름이 ART에 없으면 새 공작소 그림(ws-이름.webp)이다. 못 받은 그림은 비워 두고 놀이는 이어진다. */
function picture(name) {
 if (!pictures.has(name)) { const img = new Image(); img.decoding = 'async'; img.onerror = () => setTimeout(() => pictures.delete(name), 3000); /* 못 받은 그림은 3초 뒤에 다시 받는다 */ img.src = ART[name] || `${V}ws-${name}.webp`; pictures.set(name, img); }
 return pictures.get(name);
}
export const ease = k => k * k * (3 - 2 * k);
export const mix = (a, b, k) => a + (b - a) * k;

const missed = new Set(); // 12-26: 틀린 뒤 지도로 나갔다 와도 장치를 한 번 더 움직여야 물음이 열린다. 페이지가 열려 있는 동안만 기억한다(저장 모양은 그대로)
/** layouts: {wide:{w,h,y}, tall:{w,h,y}} 꼭 보여야 하는 장면 크기(y는 그 위쪽 끝). backdrop: {name, ground: 그림에서 땅의 높이 비율, at: 장면에서 땅의 y}. */
export function createStage(host, ctx, { device, label, art = [], layouts, backdrop }) {
 host.innerHTML = `<div class="ws-root" data-device="${device}"><canvas class="ws-canvas" role="img" aria-label="${escapeHTML(label)}"></canvas><div class="ws-chips" aria-hidden="true"></div><div class="ws-spots"></div><div class="ws-board" role="status"></div><div class="ws-ask"></div><div class="evidence-slot"></div><div class="activity-feedback"></div></div>`;
 const root = host.firstElementChild, canvas = root.querySelector('canvas'), g = canvas.getContext('2d'), spotBox = root.querySelector('.ws-spots'),
  chipBox = root.querySelector('.ws-chips'), board = root.querySelector('.ws-board'), { signal } = ctx;
 const view = { s: 1, ox: 0, oy: 0, w: 1, h: 1, dpr: 1, tall: false }, screen = host.closest('.activity-screen') || root;
 const calm = () => Boolean(document.querySelector('.reduce-motion')) || matchMedia('(prefers-reduced-motion:reduce)').matches;
 const S = { root, g, view, clock: 0, calm, done: false, asking: false, touched: false }; root.ws = S;
 S.forget = () => missed.delete(device); if (!ctx.draft) S.forget(); /* 처음부터 다시 시험하면 앞에서 틀린 것은 잊는다 */
 for (const name of [backdrop.name, ...art, 'hand']) picture(name);

 // ── 자리 맞춤 ── 머리말과 안내줄 사이(host)에 장면을 맞추고, 배경은 화면 끝까지 채운다.
 let paper = null, onLayout = () => {}; const slot = root.querySelector('.ws-ask'), floorAt = () => typeof backdrop.at === 'function' ? backdrop.at(view.tall) : backdrop.at;
 function measure() {
  const r = root.getBoundingClientRect(), safe = host.getBoundingClientRect(); if (!r.width || !safe.height) return;
  const was = view.tall, sx = safe.left - r.left, sy = safe.top - r.top;
  view.w = r.width; view.h = r.height; view.tall = safe.width / safe.height < 1.02;
  const box = layouts[view.tall ? 'tall' : 'wide'];
  const s = Math.min(safe.width / box.w, safe.height / box.h); view.base = { s, ox: sx + (safe.width - box.w * s) / 2, oy: sy + (safe.height - box.h * s) * (box.align ?? .5) - (box.y || 0) * s };
  view.box = box; view.safe = { x: sx, y: sy, w: safe.width, h: safe.height }; fit(0);
  view.dpr = Math.min(devicePixelRatio || 1, 1.5); canvas.width = Math.round(view.w * view.dpr); canvas.height = Math.round(view.h * view.dpr); paper = null;
  root.dataset.layout = view.tall ? 'tall' : 'wide'; root.style.setProperty('--ws-s', view.base.s.toFixed(3));
  for (const [k, v] of Object.entries({ x: sx, y: sy, w: safe.width, h: safe.height })) root.style.setProperty(`--safe-${k}`, `${v.toFixed(1)}px`);
  if (was !== view.tall) { for (const p of parts) Object.assign(p, p.home()); onLayout(); }
 }
 /** 물음·결과 카드가 뜨면 카드 자리를 비우도록 장면이 땅 높이를 지킨 채 물러난다(가로는 왼쪽으로, 세로는 카드 아래로). */
 let back = 0;
 function fit(dt) {
  const { base, box, safe } = view; if (!base) return; const card = (S.asking || S.done) && root.querySelector('.ws-ask:not(:empty),.evidence-slot:not(:empty)'), want = card ? 1 : 0;
  back = dt && !calm() ? back + (want - back) * Math.min(1, dt * 7) : want; if (Math.abs(want - back) < .003) back = want; Object.assign(view, base); if (!back) return;
  const at = floorAt(), floor = base.oy + at * base.s, wide = view.tall ? 0 : 24 + (card || slot).offsetWidth, room = safe.w - wide, high = view.tall ? 14 + (card || slot).offsetHeight : 0;
  const s = Math.min(base.s, room / box.w, (floor - safe.y - high) / (at - (box.y || 0))); view.s = mix(base.s, s, back); view.ox = mix(base.ox, safe.x + (room - box.w * s) / 2, back); view.oy = floor - at * view.s;
 }
 S.onLayout = fn => { onLayout = fn; };
 S.sx = x => view.ox + x * view.s; S.sy = y => view.oy + y * view.s;
 const toWorld = e => { const r = root.getBoundingClientRect(); return { x: (e.clientX - r.left - view.ox) / view.s, y: (e.clientY - r.top - view.oy) / view.s }; };
 const seen = new ResizeObserver(measure); seen.observe(root); seen.observe(host); signal.addEventListener('abort', () => seen.disconnect(), { once: true });

 // ── 그리기 도구 ── 모두 장면 좌표로 쓴다.
 S.img = (name, x, y, w, { h, rot = 0, flip = false, ax = .5, ay = .5, alpha = 1 } = {}) => {
  const p = picture(name); if (!p.complete || !p.naturalWidth) return;
  h ??= w * p.naturalHeight / p.naturalWidth; g.save(); g.globalAlpha *= alpha; g.translate(x, y); if (rot) g.rotate(rot); if (flip) g.scale(-1, 1); g.drawImage(p, -w * ax, -h * ay, w, h); g.restore();
 };
 function drawBackdrop() {
  const p = picture(backdrop.name); if (!p.complete || !p.naturalWidth) { g.fillStyle = '#8fc7e6'; g.fillRect(0, 0, view.w, view.h); return; }
  if (!paper) { /* 화면 크기에 맞춘 배경을 한 번만 만들어 매 장면 그대로 붙인다 */
   paper = document.createElement('canvas'); paper.width = canvas.width; paper.height = canvas.height; const c = paper.getContext('2d'), at = S.sy(floorAt());
   const k = Math.max(view.w / p.naturalWidth, at / (backdrop.ground * p.naturalHeight), (view.h - at) / ((1 - backdrop.ground) * p.naturalHeight)), w = p.naturalWidth * k, h = p.naturalHeight * k;
   c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(p, (view.w - w) / 2, at - backdrop.ground * h, w, h);
  }
  g.drawImage(paper, 0, 0, view.w, view.h);
 }
 S.line = (points, width, color, { dash, cap = 'round', offset = 0 } = {}) => { g.save(); g.lineCap = cap; g.lineJoin = 'round'; g.lineWidth = width; g.strokeStyle = color;
  if (dash) { g.setLineDash(dash); g.lineDashOffset = offset; } g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore(); };
 S.arrow = (x, y, angle, size, { fill = '#fffdf5', edge = '#143f43' } = {}) => { g.save(); g.translate(x, y); g.rotate(angle); g.beginPath(); g.moveTo(size, 0);
  g.lineTo(-size * .55, -size * .8); g.lineTo(-size * .15, 0); g.lineTo(-size * .55, size * .8); g.closePath(); g.lineJoin = 'round'; g.lineWidth = Math.max(2, size * .28);
  g.strokeStyle = edge; g.stroke(); g.fillStyle = fill; g.fill(); g.restore(); };
 S.pill = (x, y, w, h, r, fill, stroke) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.stroke(); } };
 /** 놋쇠 막대(가로·세로·비스듬히). 받침대, 밀대, 관에 쓴다. */
 S.rod = (x0, y0, x1, y1, width, tone = 'brass') => {
  const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0), [d, m, l] = { brass: ['#7d5518', '#c8923a', '#f6dc9b'], cream: ['#a8946a', '#e9d9b4', '#fffaf0'],
   teal: ['#0c3f41', '#1d6f6c', '#69b8ad'], wood: ['#7a4a1e', '#b9793a', '#e2ab6b'] }[tone];
  g.save(); g.translate(x0, y0); g.rotate(a); const f = g.createLinearGradient(0, -width / 2, 0, width / 2); f.addColorStop(0, m); f.addColorStop(.28, l); f.addColorStop(.6, m);
  f.addColorStop(1, d); g.fillStyle = f; g.beginPath(); g.roundRect(0, -width / 2, len, width, Math.min(width / 2, 7)); g.fill(); g.lineWidth = 2; g.strokeStyle = '#3f2f1455'; g.stroke(); g.restore();
 };
 S.shadow = (x, y, w, alpha = .26) => { g.save(); g.translate(x, y); g.scale(1, .16); const f = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); f.addColorStop(0, `rgba(16,46,55,${alpha})`);
  f.addColorStop(1, 'rgba(16,46,55,0)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, w / 2, 0, 7); g.fill(); g.restore(); };

 /** 그림의 가로 띠(y0~y1, 비율)만 그린다. 가운데 막대만 늘이거나 줄일 때 쓴다. */
 S.slice = (name, y0, y1, x, y, w, h) => { const p = picture(name); if (p.complete && p.naturalWidth) g.drawImage(p, 0, y0 * p.naturalHeight, p.naturalWidth, (y1 - y0) * p.naturalHeight, x - w / 2, y, w, h); };

 /** 돌아가는 관. turn: -90 왼쪽, 0 우리 쪽, 90 오른쪽. 이음 구슬이 (x,y)에 오고 관 길이는 reach다. 입구의 자리(x,y)와 옆으로 나가는 정도(out)를 돌려준다. */
 S.nozzle = (x, y, reach, turn) => {
  const o = Math.sin(turn * Math.PI / 180), f = Math.sqrt(Math.max(0, 1 - o * o)), W = reach / .91, H = W * .237, mx = x + o * reach;
  if (Math.abs(o) > .03) { g.save(); g.translate(x, y); g.scale(-o, 1); S.img('nozzle', 0, 0, W, { ax: .91 }); g.restore(); }
  if (f > .12) { /* 우리 쪽을 볼수록 관 입구가 동그랗게 보인다 */
   const disc = (rad, color, edge) => { g.beginPath(); g.ellipse(mx, y, Math.max(1, rad * f), rad, 0, 0, 7); g.fillStyle = color; g.fill(); if (edge) { g.lineWidth = 2; g.strokeStyle = edge; g.stroke(); } };
   if (f > .8) { disc(H * .52, '#1d6f6c', '#0c3f41'); disc(H * .4, '#f1e3c2', '#8a7547'); } disc(H * mix(.14, .27, f), '#d9a441', '#6b4712'); disc(H * mix(.08, .17, f), '#2a1c0a');
  }
  return { x: mx, y, out: o, front: f, h: H };
 };

 /** 장면 전체를 덮는 하늘빛. paint(c, 너비, 높이)는 화면 좌표로 칠한다. */
 S.veil = paint => { g.save(); g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); paint(g, view.w, view.h); g.restore(); };

 // ── 시간 ── 장면 시계로 흐르므로 자동재생 속도와 창 열림을 함께 따른다. 돌려주는 함수를 부르면 멈춘다.
 let moves = [];
 S.tween = (time, fn, done) => { const m = { t: 0, time, fn, done }; moves.push(m); fn(0); return () => { moves = moves.filter(o => o !== m); }; };
 S.wait = (time, done) => S.tween(time, () => {}, done);
 /** least초가 지나고 안내 음성도 끝난 뒤에 잇는다(말하는 중에 다음 말로 끊지 않게, 늦어도 6초 뒤). */
 S.after = (least, done, left = 30) => S.wait(least, () => narration.state.status === 'playing' && left ? S.after(.2, done, left - 1) : done());
 function stepMoves(dt) { for (const m of [...moves]) { if (!moves.includes(m)) continue; m.t = Math.min(1, m.t + dt / m.time); m.fn(ease(m.t)); if (m.t >= 1) { moves = moves.filter(o => o !== m); m.done?.(); } } }

 // ── 바람 ── 나가는 쪽으로 길게 뻗는 줄과 화살촉. 색이 아니라 모양으로 방향을 보인다.
 let bits = [], jolt = 0;
 S.wind = (x, y, angle, { speed = 420, spread = .16, size = 1, life = .55, tip = Math.random() < .3 } = {}) => { if (bits.length > 160) return;
  const a = angle + (Math.random() - .5) * spread * 2, v = speed * (.75 + Math.random() * .5);
  bits.push({ kind: 'wind', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, life, age: 0, size: size * (.7 + Math.random() * .6), tip }); };
 S.puff = (x, y, { size = 26, life = .6, vx = 0, vy = -20, tint = '255,255,255' } = {}) => { if (bits.length < 160) bits.push({ kind: 'puff', x, y, vx, vy, life, age: 0, size, tint }); };
 S.snap = (x, y) => { bits.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: .45, age: 0, size: 60 }); };
 S.party = (x, y, n = 26) => { if (calm()) n = 6; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 260 + Math.random() * 320;
  bits.push({ kind: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.1 + Math.random() * .5, age: 0, size: 7 + Math.random() * 7, spin: Math.random() * 6,
  tint: ['#ffd23f', '#ff7a59', '#3fb6a8', '#fff4d9', '#69a7e8'][i % 5] }); } };
 S.shake = power => { if (!calm()) jolt = power; };
 function stepBits(dt) { jolt = Math.max(0, jolt - dt * 26); for (const b of bits) { b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.kind === 'bit') b.vy += 700 * dt;
  else { b.vx *= 1 - 1.6 * dt; b.vy *= 1 - 1.6 * dt; } } bits = bits.filter(b => b.age < b.life); }
 function drawBits() {
  for (const b of bits) {
   const k = b.age / b.life, fade = 1 - k; g.save();
   if (b.kind === 'wind') { const len = 46 * b.size * (.6 + k), x0 = b.x - Math.cos(b.a) * len, y0 = b.y - Math.sin(b.a) * len; g.globalAlpha = fade * .95;
    S.line([[x0, y0], [b.x, b.y]], 9 * b.size, 'rgba(24,110,140,.42)'); S.line([[x0, y0], [b.x, b.y]], 4.5 * b.size, '#ffffff'); if (b.tip) S.arrow(b.x, b.y, b.a, 13 * b.size, { edge: '#1b6f86' }); }
   else if (b.kind === 'puff') { const r = b.size * (.5 + k); const f = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, r); f.addColorStop(0, `rgba(${b.tint},${.8 * fade})`);
    f.addColorStop(1, `rgba(${b.tint},0)`); g.fillStyle = f; g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.fill(); }
   else if (b.kind === 'ring') { g.globalAlpha = fade; g.lineWidth = 8 * fade + 1; g.strokeStyle = '#ffe28a'; g.beginPath(); g.arc(b.x, b.y, b.size * (.35 + k * .8), 0, 7); g.stroke(); }
   else { g.globalAlpha = Math.min(1, fade * 2); g.translate(b.x, b.y); g.rotate(b.spin + b.age * 7); g.fillStyle = b.tint; g.fillRect(-b.size / 2, -b.size / 3, b.size, b.size * .66); }
   g.restore();
  }
 }

 // ── 만지는 곳 ──
 const spots = new Map(), chips = new Map(); let idle = 0, active = null;
 const blocked = () => S.done || S.asking || document.hidden || Boolean(document.querySelector('dialog[open]'));
 for (const type of ['pointerdown', 'keydown']) root.addEventListener(type, () => { idle = 0; S.touched = true; }, { capture: true, signal });
 root.addEventListener('pointerdown', e => { if (!e.target.closest('.ws-steps,.ws-slider')) S.closeSteps(); }, { capture: true, signal }); /* 다른 곳을 누르면 두 단추를 접는다 */
 /** at(): {x,y,w,h} 가운데와 크기. onDrag(점,이동), onUp(끊기지 않았는지) 손을 뗌, onDrop(점,끊겼는지) 끌다가 놓음, onTap(), onHold(누름), onKey(e)→처리했으면 true. tagAt: 이름표 자리(bottom·top·left·right). */
 S.spot = (id, { label: name, tag = '', tagAt = 'bottom', at, show = () => true, off = () => false, min = 56, cls = '', onDown, onDrag, onUp, onDrop, onTap, onHold, onKey, role }) => {
  const el = html(`<button type="button" class="ws-spot ${cls}" data-spot="${id}"${role ? ` role="${role}"` : ''}>${tag ? `<span class="ws-tag" data-at="${tagAt}">${tag}</span>` : ''}</button>`), spot = { id, el, at, show, off, min, key: '', label: null, name };
  let start = null, moved = false, holding = false;
  const release = e => { if (!start || (e && e.pointerId !== start.id)) return; const was = start, whole = e?.type === 'pointerup'; start = null; if (active === spot) active = null;
   el.classList.remove('is-grabbed'); if (holding) { holding = false; onHold?.(false); } onUp?.(whole); if (moved) onDrop?.(whole ? toWorld(e) : was.last, !whole); };
  el.addEventListener('pointerdown', e => { if (e.button > 0 || start || (active && active !== spot) || blocked() || spot.off()) return;
   start = { id: e.pointerId, cx: e.clientX, cy: e.clientY, p: toWorld(e), last: toWorld(e) }; moved = false; active = spot; el.setPointerCapture(e.pointerId);
   el.classList.add('is-grabbed'); onDown?.(start.p); if (onHold) { holding = true; onHold(true); } }, { signal });
  el.addEventListener('pointermove', e => { if (!start || e.pointerId !== start.id) return; if (!moved && Math.hypot(e.clientX - start.cx, e.clientY - start.cy) <= SLIP) return; moved = true;
   const p = toWorld(e); start.last = p; onDrag?.(p, { x: p.x - start.p.x, y: p.y - start.p.y }); idle = 0; }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, release, { signal });
  el.addEventListener('click', e => { if (e.detail !== 0 && moved) { moved = false; return; } if (blocked() || spot.off()) return; onTap?.(e.detail === 0); }, { signal });
  if (onKey) el.addEventListener('keydown', e => { if (blocked() || spot.off() || e.ctrlKey || e.altKey || e.metaKey) return; if (onKey(e)) e.preventDefault(); }, { signal });
  if (onKey) el.addEventListener('keyup', e => { if (onKey(e)) e.preventDefault(); }, { signal });
  window.addEventListener('blur', () => release(), { signal });
  el.addEventListener('contextmenu', e => e.preventDefault(), { signal });
  spotBox.append(el); spots.set(id, spot); spot.cancel = () => release(); return spot;
 };
 let refocus = false; /* 키보드로 쓰던 버튼이 사라졌다: 다음에 만질 수 있는 곳이 생기면 그리로 초점을 옮긴다 */
 const leaving = el => { if (el === document.activeElement && el.matches(':focus-visible')) refocus = true; };
 S.drop = id => { const spot = spots.get(id); if (!spot) return; spot.cancel(); leaving(spot.el); spot.el.remove(); spots.delete(id); };
 function placeSpots() {
  for (const spot of spots.values()) {
   const on = !S.done && spot.show(), a = on ? spot.at() : null, name = typeof spot.name === 'function' ? spot.name() : spot.name;
   if (name !== spot.label) { spot.label = name; spot.el.setAttribute('aria-label', name); }
   const dead = on && (S.asking || spot.off()); if (spot === active && (dead || !on)) spot.cancel(); if (dead || !on) leaving(spot.el); if (spot.el.disabled !== dead) spot.el.disabled = dead;
   if (spot.el.hidden === on) spot.el.hidden = !on; if (!on) continue;
   const w = Math.max(spot.min, a.w * view.s), h = Math.max(spot.min, a.h * view.s), x = clamp(S.sx(a.x) - w / 2, 2, view.w - w - 2), y = clamp(S.sy(a.y) - h / 2, 2, view.h - h - 2),
    key = `${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)},${h.toFixed(1)}`;
   if (key !== spot.key) {
    spot.key = key; const tagEl = spot.el.firstElementChild; let shift = 0;
    if (tagEl) { spot.tagW ||= tagEl.offsetWidth; const at = tagEl.dataset.at, left = at === 'right' ? x + w - 6 : at === 'left' ? x + 6 - spot.tagW : x + (w - spot.tagW) / 2;
     shift = Math.max(0, 4 - left) + Math.min(0, view.w - 4 - left - spot.tagW); }
    spot.el.style.cssText = `transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px);width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;--shift:${shift.toFixed(1)}px`;
   }
  }
  if (refocus && !S.done) { const now = document.activeElement, next = S.asking ? slot.querySelector('.choice') : spotBox.querySelector('.ws-spot:not([hidden]):not(:disabled)');
   if (now && now !== document.body && !now.disabled && !now.hidden) refocus = false; /* 이미 다른 곳을 쓰고 있다 */ else if (next) { refocus = false; next.focus({ preventScroll: true }); } }
  for (const chip of chips.values()) {
   const text = chip.text(); if (!text) { chip.el.hidden = true; continue; } chip.el.hidden = false;
   if (text !== chip.last) { chip.last = text; chip.el.innerHTML = text; chip.w = 0; } if (!chip.w) { chip.w = chip.el.offsetWidth; chip.h = chip.el.offsetHeight; }
   const a = chip.at(), x = clamp(S.sx(a.x) - chip.w / 2, 4, view.w - chip.w - 4), y = clamp(S.sy(a.y) - chip.h / 2, 4, view.h - chip.h - 4), key = `${x.toFixed(0)},${y.toFixed(0)}`;
   if (key !== chip.key) { chip.key = key; chip.el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; }
  }
 }
 /** 장면 속 짧은 이름표. text()는 이미 안전한 글(고정 문구·숫자)만 돌려준다. */
 S.chip = (id, { at, text, cls = '' }) => { const el = html(`<span class="ws-chip ${cls}" data-chip="${id}"></span>`); chipBox.append(el); chips.set(id, { el, at, text, last: null, key: '' }); };

 /** 끌어 옮기는 부품. 누르면 들고(targets가 빛남), 끼울 곳을 누르면 끼운다. onPlace(곳 이름). */
 S.part = (id, { label: name, tag, tagAt, cls = '', size, home, targets, onPlace, onMiss, show = () => true, off = () => false }) => {
  const part = { id, x: home().x, y: home().y, drag: false, held: false, over: null }; let grab = { x: 0, y: 0 };
  /* 부품이나 손가락 가운데 하나가 자리에 닿으면 끼워진다(이름표를 잡고 끌면 부품이 손가락보다 위에 있다) */
  const near = p => targets().map(t => ({ t, d: Math.min(...[part, p].map(o => Math.hypot(o.x - t.x, o.y - t.y))) })).filter(o => o.d < o.t.r).sort((a, b) => a.d - b.d)[0]?.t || null;
  const put = t => { hold(null); part.drag = false; part.over = null; part.x = t.x; part.y = t.y; onPlace(t.id); };
  part.spot = S.spot(id, { label: () => `${typeof name === 'function' ? name() : name}${part.held ? ', 들고 있어요. 끼울 곳을 골라요' : ''}`, tag, tagAt, show, off, cls: `ws-part ${cls}`,
   at: () => ({ x: part.x, y: part.y, ...size() }),
   onDown: p => { grab = { x: p.x - part.x, y: p.y - part.y }; }, onDrag: p => { if (!part.drag) { part.drag = true; hold(null); sound('tap'); } part.x = p.x - grab.x; part.y = p.y - grab.y; part.over = near(p); },
   onDrop: (p, cut) => { const t = cut ? null : part.over; part.drag = false; part.over = null; if (t) put(t); else if (!cut) onMiss?.(); },
    onTap: key => { sound('tap'); hold(part.held ? null : part);
    if (part.held && !targets().length) { hold(null); onMiss?.(); } else if (key && part.held) spotBox.querySelector('.ws-target')?.focus({ preventScroll: true }); } });
  part.targets = targets; part.put = put; part.home = home; part.step = dt => { if (part.drag) return; const to = home(), k = calm() ? 1 : Math.min(1, dt * 11);
   part.x = mix(part.x, to.x, k); part.y = mix(part.y, to.y - (part.held ? 16 : 0), k); };
  part.go = (to, done) => { const t = targets().find(o => o.id === to), from = { x: part.x, y: part.y }; if (!t) return () => {}; part.drag = true;
   const stop = S.tween(.8, k => { part.x = mix(from.x, t.x, k); part.y = mix(from.y, t.y, k); }, () => { put(t); done?.(); }); return () => { stop(); part.drag = false; }; };
  parts.push(part); return part;
 };
 const parts = []; let carried = null;
 function hold(part) {
  for (const id of [...spots.keys()]) if (id.startsWith('target:')) S.drop(id);
  if (carried) { carried.held = false; carried.spot.el.classList.remove('is-held'); } carried = part; if (!part) return;
  part.held = true; part.spot.el.classList.add('is-held'); for (const t of part.targets()) S.spot(`target:${t.id}`,
   { label: `${t.label}에 끼우기`, cls: 'ws-target is-next-action', at: () => { const now = part.targets().find(o => o.id === t.id) || t;
   return { x: now.x, y: now.y, w: now.r * 1.5, h: now.r * 1.5 }; }, onTap: () => part.put(part.targets().find(o => o.id === t.id) || t) });
 }
 S.letGo = () => hold(null);
 function drawTargets() { for (const part of parts) if (part.drag || part.held) for (const t of part.targets()) { const on = part.over?.id === t.id,
  r = Math.min(t.r * .72, 62) * (1 + Math.sin(S.clock * 5) * .05); g.save(); g.globalAlpha = .95; g.fillStyle = on ? '#ffe28a88' : '#ffffff55'; g.strokeStyle = on ? '#b57a12' : '#fff4d9';
  g.lineWidth = on ? 7 : 5; if (!on) g.setLineDash([14, 10]); g.beginPath(); g.arc(t.x, t.y, r, 0, 7); g.fill(); g.stroke(); g.restore(); } }

 /** 끌어서 맞추는 조절기. 톡 누르면 두 단추(less·more)가 나오고, 방향키로도 움직인다. fromPoint(점)→값, onEnd()는 손을 뗐을 때. stepsAt: 단추 자리(아래가 비지 않았으면 left·right). */
 S.slider = (id, { label: name, tag, tagAt, at, range: [lo, hi], step, get, set, valueText, less, more, fromPoint, onEnd, show, off = () => false, back = false, stepsAt = '' }) => {
  let base = 0, heard = get(); const put = v => { const next = clamp(v, lo, hi), was = get(); if (next !== was) set(next); return next !== was; };
  const nudge = n => { if (put(get() + n * step)) { sound('rotate'); onEnd?.('step'); } heard = get(); };
  const spot = S.spot(id, { label: name, tag, tagAt, at, show, off, cls: 'ws-slider', role: 'slider', onDown: p => { base = get() - fromPoint(p); },
   onDrag: p => { put(fromPoint(p) + base); if (Math.abs(get() - heard) >= step * 2) { heard = get(); sound('rotate'); } }, onDrop: () => onEnd?.('drag'),
   onTap: () => { const next = !panel.open; S.closeSteps(); panel.open = next; sound('tap'); }, onKey: e => { const up = back ? -1 : 1, d = { ArrowUp: up, ArrowDown: -up, ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || e.type === 'keyup') return false; nudge(d); return true; } });
  const steps = html(`<div class="ws-steps" role="group" aria-label="${typeof name === 'function' ? '' : name}" hidden><button type="button" data-step="-1">${less}</button><button type="button" data-step="1">${more}</button></div>`);
  steps.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !blocked() && !off()) nudge(Number(b.dataset.step)); }, { signal }); spotBox.append(steps);
  let told = ''; const tell = () => { const text = valueText(); if (text === told) return; told = text;
   spot.el.setAttribute('aria-valuenow', String(Math.round(get() * 100) / 100)); spot.el.setAttribute('aria-valuetext', text); };
  spot.el.setAttribute('aria-valuemin', String(lo)); spot.el.setAttribute('aria-valuemax', String(hi));
  const panel = { open: false, place: () => { tell(); const on = panel.open && !S.done && !S.asking && (!show || show()) && !off();
   if (steps.hidden === on) { steps.hidden = !on; spot.el.classList.toggle('is-open', on); } if (!on) return; const a = at(), w = steps.offsetWidth, h = steps.offsetHeight,
   below = S.sy(a.y + a.h / 2) + 8, l = S.sx(a.x - a.w / 2) - w - 6, r = S.sx(a.x + a.w / 2) + 6;
   const x = !stepsAt ? S.sx(a.x) - w / 2 : stepsAt === 'left' ? (l > 4 ? l : r) : r + w < view.w - 4 ? r : l, y = stepsAt ? S.sy(a.y) - h * .85 : below + h < view.safe.y + view.safe.h ?
    below : S.sy(a.y - a.h / 2) - h - 8; steps.style.transform = `translate(${clamp(x, 4, view.w - w - 4).toFixed(0)}px,${Math.max(view.safe.y, y).toFixed(0)}px)`; } };
  sliders.push(panel); return spot;
 };
 const sliders = []; S.closeSteps = () => { for (const s of sliders) s.open = false; };

 // ── 손 시범 ── 가만히 있으면 다음에 할 손짓을 그림 손이 보여 준다. {from,to} 끌기, {at} 누르기, {at,hold:true} 꾹 누르기.
 let gesture = () => null; S.gesture = fn => { gesture = fn; idle = 0; };
 function drawHand() {
  if (S.done || active || idle < (S.touched ? 4.5 : .8) || root.classList.contains('is-asking')) return; const h = gesture(); if (!h) return;
  const w = clamp(62 / view.s, 50, 140), t = calm() ? .7 : (S.clock * .5) % 1, k = h.to ? ease(clamp((t - .18) / .56)) : 0, x = h.to ? mix(h.from.x, h.to.x, k) : h.at.x,
   y = h.to ? mix(h.from.y, h.to.y, k) : h.at.y, press = h.to ? (t > .12 && t < .8 ? 1 : 0) : h.hold ? (t > .2 && t < .85 ? 1 : 0) : (t > .4 && t < .6 ? 1 : 0), alpha = calm() ? 1 : clamp(t / .1) * clamp((1 - t) / .14);
  g.save(); g.globalAlpha = alpha;
  if (h.to) { const a = Math.atan2(h.to.y - h.from.y, h.to.x - h.from.x), far = Math.hypot(h.to.x - h.from.x, h.to.y - h.from.y);
   if (far > 60) { S.line([[h.from.x, h.from.y], [h.to.x - Math.cos(a) * 14, h.to.y - Math.sin(a) * 14]], 11, '#143f43aa', { dash: [2, 20] });
   S.line([[h.from.x, h.from.y], [h.to.x - Math.cos(a) * 14, h.to.y - Math.sin(a) * 14]], 6, '#fff4d9', { dash: [2, 20] }); S.arrow(h.to.x, h.to.y, a, 17); } }
  if (press) { g.lineWidth = 5; g.strokeStyle = '#fff4d9'; g.beginPath(); g.arc(x, y, w * .34, 0, 7); g.stroke(); }
  S.img('hand', x, y, w * (press ? .92 : 1), { ax: .7, ay: .02, rot: -.32 }); g.restore();
 }

 // ── 안내·기록·물음 ──
 let said = ''; /* 같은 말을 이어서 하면 힌트만 바꾸고 다시 읽어 주지 않는다 */
 S.say = (step, text, hints) => { if (signal.aborted) return; const same = text === said; said = text; ctx.guide?.(step, same ? null : text, hints); if (!same) announce(text); };
 S.goals = (list, note = '') => { const key = JSON.stringify([list, note]); if (board.dataset.key === key) return; board.dataset.key = key;
  board.innerHTML = `<ul>${list.map(o => `<li class="${o.done ? 'is-done' : ''}">${o.done ? icon('check') : '<i></i>'}<span>${escapeHTML(o.label)}</span></li>`).join('')}</ul>${note ? `<p>${escapeHTML(note)}</p>` : ''}`; };
 /** 본 것 고르기. 틀리면 카드를 접고 onWrong(다시 열기)를 부른다: 학생이 장치를 한 번 더 움직여 본 뒤 다시 고른다. 틀린 채 나갔다 온 것이면 onWrong(다시 열기, true)라서 틀린 횟수는 더하지 않는다. */
 const pickSay = hints => S.say('본 것 고르기', '방금 본 것으로 골라요.', hints); let askHints;
 S.ask = ({ question, options, answer, retry, hints, onRight, onWrong }) => {
  let misses = 0; askHints = hints; const review = back => { missed.add(device); S.say('다시 살펴봐요', retry); onWrong(open, back); };
  const open = () => {
   if (signal.aborted || S.done) return; S.forget(); S.closeSteps(); hold(null); S.asking = true; ctx.question?.('관찰', question); root.classList.add('is-asking'); slot.replaceChildren(html(`<h3>${escapeHTML(question)}</h3>`), choices(shuffle(options), value => {
    if (signal.aborted) return; const keyed = document.activeElement?.matches('.ws-ask :focus-visible'); S.asking = false; ctx.question?.(); root.classList.remove('is-asking'); slot.replaceChildren();
    if (value === answer) { sound('success'); onRight(misses); return; }
    misses++; refocus = keyed; sound('retry'); review();
   }, { group: question })); pickSay(hints); ctx.nextAction?.('.ws-ask .choice-group');
  }; if (missed.has(device)) review(true); else open();
 };
 /** 자동재생은 물음을 대신 풀지 않는다. 물음이 떠 있으면 고르라는 말만 하고 멈춘다. */
 S.playback = ({ steps, onStop }) => ctx.playback({ steps: () => S.asking ? [{ label: '방금 본 것으로 골라요.', wait: 400, run: () => false }] : steps(), onStop: () => { onStop(); if (S.asking) pickSay(askHints); } });
 S.mark = data => { for (const [k, v] of Object.entries(data)) { const text = String(v); if (root.dataset[k] !== text) root.dataset[k] = text; } };
 S.finish = () => { S.done = true; hold(null); S.closeSteps(); root.classList.add('is-done'); };

 // ── 한 장면 ──
 let last = 0, waited = 0; const pending = () => [backdrop.name, ...art].some(name => pictures.get(name)?.complete === false);
 S.start = ({ update, draw }) => {
  measure(); for (const p of parts) Object.assign(p, p.home());
  const frame = now => {
   if (signal.aborted) return; requestAnimationFrame(frame); let dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; if (document.hidden) return;
   if (waited < 2.5) { waited = pending() ? waited + dt : 9; if (waited >= 2.5) root.classList.add('is-ready'); } /* 그림이 하나씩 튀어나오지 않게 모두 받은 뒤 보인다(늦어도 2.5초) */
   if (screen.dataset.playback === 'running') { said = ''; dt *= ctx.getPlaybackSpeed?.() || 1; }
   const still = Boolean(document.querySelector('dialog[open]')); if (!still) { S.clock += dt; idle += dt; for (const p of parts) p.step(dt); stepMoves(dt); update(dt); stepBits(dt); }
   fit(dt); g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); g.clearRect(0, 0, view.w, view.h); drawBackdrop();
   const jx = jolt ? (Math.random() - .5) * jolt : 0, jy = jolt ? (Math.random() - .5) * jolt : 0; g.setTransform(view.dpr * view.s, 0, 0, view.dpr * view.s, view.dpr * (view.ox + jx), view.dpr * (view.oy + jy));
   draw(); drawTargets(); drawBits(); drawHand(); placeSpots(); for (const s of sliders) s.place();
  };
  requestAnimationFrame(now => { last = now; frame(now); });
 };
 return S;
}
