// 공기 공작소(2026-12-24) 물리 계산. 화면과 떨어져 있어 node 테스트로 확인한다.
// 정답표와 맞춰 보지 않는다. 만든 장치를 그대로 계산해 움직이고, 되고 안 되고는 그 결과가 정한다.
// 좌표는 장면 좌표이고 y는 아래로 커진다. 크기와 속력은 화면에 맞춘 값이고, 방향과 많고 적음의 관계만 실제를 따른다.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const RAD = Math.PI / 180;

// ── 의뢰 1. 공기 로켓: 누르면 공기의 부피가 작아진다 ──
export const ROCKET = {
 wide: { ground: 740, pivot: [640, 622], tube: 170, g: 900, v: 1190, right: 1640, islands: { near: { x: 1050, y: 490, w: 250, h: 130 }, far: { x: 1395, y: 310, w: 260, h: 135 } } },
 tall: { ground: 1010, pivot: [480, 892], tube: 170, g: 900, v: 1240, right: 1160, islands: { near: { x: 800, y: 745, w: 230, h: 120 }, far: { x: 958, y: 450, w: 230, h: 120 } } },
};
export const AIM = [30, 82], STEP = 1 / 14; /* STEP: 손잡이를 한 번 톡 누르는 폭 */
/** 누른 정도(0~1)일 때 통 속 공기가 차지하는 칸. 누르기 전 10칸, 끝까지 누르면 3칸. */
export const airCells = press => 10 - Math.round(7 * clamp(press));
/** 쏘았을 때 로켓 꼬리가 지나는 길. hit은 내려앉은 섬, reason은 그렇게 된 까닭. */
export function fly(geo, { angle, press, hose, nose }) {
 const a = angle * RAD, x0 = geo.pivot[0] + geo.tube * Math.cos(a), y0 = geo.pivot[1] - geo.tube * Math.sin(a), dt = 1 / 60;
 const path = [[x0, y0]];
 if (!hose) return { path, hit: null, reason: 'hose' };
 let v = geo.v * clamp(press), x = x0, y = y0;
 if (!nose) { // 앞이 뚫려 공기가 빠져나간다: 발사관을 따라 폴짝 뛰었다가 제자리
  for (let up = v * .3, s = 0, i = 0; i < 120 && (i === 0 || s > 0); i++) { up -= geo.g * dt; s = Math.max(0, s + up * dt); path.push([x0 + s * Math.cos(a), y0 - s * Math.sin(a)]); }
  return { path, hit: null, reason: 'nose' };
 }
 let vx = v * Math.cos(a), vy = -v * Math.sin(a), bumped = false;
 for (let i = 0; i < 900; i++) {
  vy += geo.g * dt; const nx = x + vx * dt, ny = y + vy * dt;
  for (const [id, s] of Object.entries(geo.islands)) {
   if (vy > 0 && y <= s.y && ny >= s.y) { const cx = x + (nx - x) * (s.y - y) / (ny - y); if (Math.abs(cx - s.x) <= s.w / 2) { path.push([cx, s.y]); return { path, hit: id, reason: id }; } }
   if (!bumped && ny > s.y && ny < s.y + s.h && Math.abs(nx - s.x) < s.w / 2 * (1 - (ny - s.y) / s.h)) { bumped = true; vx *= -.3; vy = Math.max(vy, 0); }
  }
  x += vx * dt; y += vy * dt; path.push([x, Math.min(y, geo.ground)]);
  if (y >= geo.ground) return { path, hit: null, reason: bumped ? 'bump' : 'ground' };
  if (x > geo.right || x < -60) return { path, hit: null, reason: 'out' };
 }
 return { path, hit: null, reason: 'out' };
}

/** 절반 힌트에 쓰는 기울기: 톡톡 누르기(STEP)로 그 섬에 닿는 자리가 가장 많은 쪽. */
export function easyAim(geo, id) {
 let best = [0, 60];
 for (let angle = 34; angle <= AIM[1]; angle += 4) {
  let hits = 0; for (let n = 1; n <= 14; n++) if (fly(geo, { angle, press: n * STEP, hose: true, nose: true }).hit === id) hits++;
  if (hits > best[0]) best = [hits, angle];
 }
 return best[1];
}

/** 못 맞힌 까닭: 그 섬 높이까지 못 올랐으면 low, 내려오다 섬 높이를 지날 때 섬보다 앞이면 short, 뒤면 long. */
export function missOf(geo, path, id) {
 const s = geo.islands[id]; if (path.at(-1)[1] < s.y) return 'long';
 for (let i = path.length - 1; i > 0; i--) if (path[i - 1][1] <= s.y && path[i][1] > s.y) return path[i][0] < s.x ? 'short' : 'long';
 return 'low';
}

// ── 의뢰 2. 온실 창문: 따뜻하면 공기의 부피가 커진다 ──
// touch: 새벽과 밤(8℃)에 밀대 아래 판이 풍선에 막 닿는 길이. need: 한낮에 창문이 들려야 하는 높이. rise: 병 크기마다 한낮에 풍선이 커지는 높이(공기가 많을수록 많이 커진다).
export const VENT = { need: 56, shut: 5, touch: 96, rod: [26, 126], rise: { S: 40, M: 77, L: 115 } };
/** 하루의 온도. t: 0 새벽(8℃) → 0.5 한낮(34℃) → 1 밤(8℃). 같은 온도로 돌아오면 부피도 처음과 같다. */
export const dayTemp = t => 8 + 13 * (1 - Math.cos(2 * Math.PI * clamp(t)));
/** 지금 온도에서 풍선이 커진 높이(rise), 창문이 들린 높이(open), 풍선과 밀대 사이 틈(gap). */
export function ventState({ bottle, balloon, rod }, t) {
 const temp = dayTemp(t), sealed = Boolean(bottle && balloon), rise = sealed ? VENT.rise[bottle] * (temp - 8) / 26 : 0, lift = sealed ? rise + rod - VENT.touch : 0;
 return { temp, sealed, rise, open: Math.max(0, lift), gap: sealed ? Math.max(0, -lift) : 0 };
}
export const ventPasses = (design, when) => when === 'noon' ? ventState(design, .5).open >= VENT.need : ventState(design, 1).sealed && ventState(design, 1).open <= VENT.shut;

// ── 의뢰 3. 풍선 자동차: 공기가 나가는 쪽의 반대쪽으로 밀린다 ── 길이는 도로 칸(0~12)
export const CAR = { ends: [.3, 12.1], station: { x: 2.2, w: 2.3 }, depot: { x: 9.8, w: 2.3 }, push: 13, drag: 2.2, roll: .5, burn: 2.25 };
/** aim: 바람이 나가는 쪽(도). 0 오른쪽, 90 화면 앞쪽, 180 왼쪽. 바퀴는 도로를 따라서만 구르므로 옆으로 나간 바람은 차를 밀지 못한다. */
export function stepCar(car, dt) {
 const blowing = car.air > 0, force = blowing ? -Math.cos(car.aim * RAD) * CAR.push : 0;
 if (blowing) car.air = Math.max(0, car.air - dt / CAR.burn);
 car.v += (force - car.v * CAR.drag) * dt;
 const roll = CAR.roll * dt; car.v = Math.abs(car.v) <= roll && Math.abs(force) < CAR.roll ? 0 : car.v - Math.sign(car.v) * roll;
 car.x += car.v * dt; car.bump = false;
 for (const [i, end] of CAR.ends.entries()) if (i ? car.x > end : car.x < end) { car.x = end; car.bump = Math.abs(car.v) > 1; car.v *= -.3; }
 if (car.air <= 0 && Math.abs(car.v) < .06) { car.v = 0; return false; }
 return true;
}
export function driveCar(x, air, aim) { const car = { x, air: clamp(air), aim, v: 0 }; for (let i = 0; i < 1500 && stepCar(car, 1 / 60); i++); return car.x; }
export const parkedAt = x => Math.abs(x - CAR.depot.x) <= CAR.depot.w / 2 ? 'depot' : Math.abs(x - CAR.station.x) <= CAR.station.w / 2 ? 'station' : null;

// ── 의뢰 4. 연쇄 장치: 공기 구슬이 굴러가며 장치 셋을 차례로 켠다 ──
// site: 장치 자리. y는 구슬이 들어오는 높이, next는 올라가야 할 다음 선반의 높이, dir은 다음 선반이 있는 쪽.
// lines: 구슬이 구르고 부딪히는 선(선반·벽·바닥). track: 2번 자리에서 수레가 달릴 수 있는 길이.
export const CHAIN = {
 wide: {
  start: [118, 470], inlet: { x: 1322, y: 424, w: 60 }, right: 1600, floor: 760, lift: { S: 128, L: 216 },
  lines: [[70, 492, 300, 596], [300, 596, 360, 600], [360, 600, 360, 760], [480, 760, 480, 500], [480, 500, 590, 512], [590, 512, 590, 760], [590, 690, 1010, 690], [1010, 760, 1010, 580],
   [1010, 580, 1110, 592], [1110, 592, 1110, 760], [1230, 760, 1230, 412], [1230, 412, 1430, 428], [1430, 428, 1430, 380], [360, 740, 480, 740], [1110, 740, 1230, 740]],
  sites: [{ x0: 360, x1: 480, y: 600, dir: 1, track: 0, angle: 76 }, { x0: 590, x1: 706, y: 562, dir: 1, track: 304, angle: 66 }, { x0: 1110, x1: 1230, y: 592, dir: 1, track: 0, angle: 84 }],
 },
 tall: {
  start: [66, 822], inlet: { x: 632, y: 688, w: 60 }, right: 1000, floor: 1090, lift: { S: 140, L: 276 },
  lines: [[30, 842, 170, 928], [170, 928, 196, 932], [196, 932, 196, 1090], [316, 1090, 316, 832], [316, 832, 384, 840], [384, 840, 384, 1090], [384, 1016, 770, 1016], [770, 1090, 770, 904],
   [770, 904, 826, 912], [826, 912, 826, 1090], [946, 1090, 946, 520], [826, 672, 540, 694], [540, 694, 540, 640], [826, 672, 826, 700], [196, 1070, 316, 1070], [826, 1070, 946, 1070]],
  sites: [{ x0: 196, x1: 316, y: 932, dir: 1, track: 0, angle: 76 }, { x0: 384, x1: 500, y: 890, dir: 1, track: 270, angle: 66 }, { x0: 826, x1: 946, y: 912, dir: -1, track: 0, angle: 84, step: 240 }],
 },
};
export const BALL = 22, CANNON_V = 1240, CHAIN_G = 1400;
export const MODULES = ['lift', 'cannon', 'cart'];
/** design: {sites:['lift','cannon','cart'] 순서대로 놓은 장치, bottle:'S'|'L', press:0~1, aim:0~180} */
export function createChain(geo, design) {
 return {
  geo, design, t: 0, still: 0, ball: { x: geo.start[0], y: geo.start[1], vx: 0, vy: 0, turn: 0, inside: null }, result: null, at: -1,
  mods: geo.sites.map((site, i) => ({ kind: design.sites[i] || null, site, state: 'idle', time: 0, rise: 0, x: 0, v: 0, gate: 0, air: 1 })),
 };
}
// 장치마다 구슬이 닿는 선을 만든다.
function moduleLines(m) {
 // 받침은 다음 선반 쪽으로 살짝 기운다. 다음 선반이 되돌아가는 쪽(왼쪽)에 있으면 그 높이를 넘은 뒤에야 기울어 구슬이 먼저 굴러 나가지 않는다.
 const { x0, x1, y, dir, step = 0 } = m.site, tilt = dir > 0 ? 7 : 7 - 14 * clamp((m.rise - step) / 12);
 if (m.kind === 'lift') return [[x0 + 2, y - m.rise - tilt, x1 - 2, y - m.rise + tilt]];
 if (m.kind === 'cannon') { const c = (x0 + x1) / 2; return [[x0, y, c - 27, y + 22], [c + 27, y + 22, x1, y]]; }
 if (m.kind === 'cart') { const l = x0 + 6 + m.x, r = x1 - 6 + m.x, open = m.gate; return [[l, y, r, y + 3], [l, y - 46, l, y], ...(open ? [] : [[r, y - 46, r, y]])]; }
 return [];
}
const barrel = m => (m.site.dir > 0 ? m.site.angle : 180 - m.site.angle) * RAD;
function stepModule(sim, m, i, dt) {
 const b = sim.ball, { x0, x1, y } = m.site, c = (x0 + x1) / 2;
 if (m.kind === 'lift') {
  const on = b.x > x0 && b.x < x1 && b.y + BALL > y - m.rise - 16 && b.y < y - m.rise + 10;
  if (m.state === 'idle' && on) { m.time += dt; if (m.time > .25) { m.state = 'heat'; m.time = 0; } }
  else if (m.state === 'heat') { m.time += dt; if (m.time > .5) { m.state = 'work'; m.time = 0; } }
  else if (m.state === 'work') { m.time += dt; const k = clamp(m.time / 1.7), top = sim.geo.lift[sim.design.bottle] || sim.geo.lift.S, next = top * k * k * (3 - 2 * k);
   m.v = (next - m.rise) / dt; m.rise = next; if (k >= 1) { m.state = 'done'; m.v = 0; m.time = 0; } }
 }
 if (m.kind === 'cannon') {
  if ((m.state === 'idle' || m.state === 'done') && !b.inside && Math.abs(b.x - c) < 30 && b.y > y - 4 && b.y < y + 60) {
   if (m.state === 'done') { m.state = 'spent'; } else { m.state = 'heat'; m.time = 0; } b.inside = m; b.vx = b.vy = 0; b.x = c; b.y = y + 20; }
  else if (m.state === 'heat') { m.time += dt; if (m.time > .75) { const a = barrel(m), v = CANNON_V * clamp(sim.design.press); m.state = 'done'; m.time = 0; b.inside = null; b.x = c;
   b.y = y - 12; b.vx = v * Math.cos(a); b.vy = -v * Math.sin(a); m.lock = .12; } }
  if (m.lock > 0) m.lock -= dt;
 }
 if (m.kind === 'cart') {
  const l = x0 + 6 + m.x, r = x1 - 6 + m.x, on = b.x > l && b.x < r && b.y > y - 60 && b.y < y + 6;
  if (m.state === 'idle' && on && Math.abs(b.vy) < 90) { m.time += dt; if (m.time > .35) { m.state = 'work'; m.time = 0; } }
  else if (m.state === 'work') {
   m.time += dt; m.air = clamp(1 - m.time / 1.6); const force = m.air > 0 ? -Math.cos(sim.design.aim * RAD) * 900 : 0;
   m.v += (force - m.v * 1.1) * dt; const next = clamp(m.x + m.v * dt, 0, m.site.track);
   if (m.site.track && next >= m.site.track && m.v > 40) { m.gate = 1; m.state = 'done'; m.x = m.site.track; m.v = 0; }
   else { if (next === m.x) m.v = 0; m.x = next; if (m.air <= 0 && Math.abs(m.v) < 8) m.state = 'spent'; }
  }
 }
}
function collide(b, [ax, ay, bx, by], surfaceVx = 0, surfaceVy = 0) {
 const dx = bx - ax, dy = by - ay, k = clamp(((b.x - ax) * dx + (b.y - ay) * dy) / (dx * dx + dy * dy)), px = ax + dx * k, py = ay + dy * k, nx = b.x - px, ny = b.y - py, d = Math.hypot(nx, ny);
 if (d >= BALL || d === 0) return;
 const ux = nx / d, uy = ny / d, vn = (b.vx - surfaceVx) * ux + (b.vy - surfaceVy) * uy;
 b.x = px + ux * BALL; b.y = py + uy * BALL;
 if (vn < 0) { const bounce = vn < -160 ? 1.22 : 1; b.vx -= vn * ux * bounce; b.vy -= vn * uy * bounce; }
}
/** 한 걸음. 끝나면 sim.result = {ok, site, reason}. site는 구슬이 멈춘 자리(0~2). */
export function stepChain(sim, dt = 1 / 60) {
 if (sim.result) return sim;
 const { geo, ball: b } = sim, n = 3, h = dt / n;
 for (let s = 0; s < n && !sim.result; s++) {
  sim.t += h;
  for (const [i, m] of sim.mods.entries()) stepModule(sim, m, i, h);
  if (b.inside) { sim.still = 0; if (b.inside.state === 'spent') { sim.still = 9; } }
  else {
   b.vy += CHAIN_G * h; b.x += b.vx * h; b.y += b.vy * h; b.turn += b.vx * h / BALL;
   for (const line of geo.lines) collide(b, line);
   for (const m of sim.mods) { if (m.lock > 0) continue; for (const line of moduleLines(m)) collide(b, line, m.kind === 'cart' ? m.v : 0, m.kind === 'lift' ? -m.v : 0); }
   b.vx *= 1 - .22 * h;
   const inlet = geo.inlet, lit = sim.mods.every(m => m.state === 'done');
   if (lit && Math.abs(b.x - inlet.x) < inlet.w / 2 && Math.abs(b.y + BALL - inlet.y) < 26) { sim.result = { ok: true, site: 3, reason: 'core' }; break; }
  }
  for (const [i, site] of geo.sites.entries()) if (b.x > site.x0 && b.x < site.x1 + (site.track || 0) && b.y > site.y - 260) sim.at = Math.max(sim.at, i);
  const busy = sim.mods.some(m => ['heat', 'work'].includes(m.state)) , slow = Math.hypot(b.vx, b.vy) < 16;
  sim.still = busy ? 0 : slow || b.inside ? sim.still + h : 0;
  if (sim.still > .9 || sim.t > 24 || b.x < -40 || b.x > geo.right + 40 || b.y > geo.floor + 200) sim.result = stopReason(sim);
 }
 return sim;
}
// 멈춘 까닭: 구슬이 가장 멀리 간 자리의 장치와 그 상태로 말한다. 다음 장치를 켜지 못하고 지나쳤으면 앞 대포가 너무 센 것이다.
// 가운데(수레 길) 자리의 대포는 어떤 세기로도 다음 선반에 닿지 않으므로 세기가 아니라 자리를 말한다(cannon-gap).
function stopReason(sim) {
 const b = sim.ball; let site = Math.max(0, sim.at), m = sim.mods[site]; const fail = reason => ({ ok: false, site, reason: reason.startsWith('cannon') && sim.mods[site].site.track ? 'cannon-gap' : reason });
 if (m.state === 'idle' && site && sim.mods[site - 1].kind === 'cannon' && m.kind) { site--; return fail('cannon-far'); }
 if (!m.kind) return fail('empty');
 if (m.kind === 'lift') return fail(m.site.track ? 'lift-gap' : 'lift-low');
 if (m.kind === 'cannon') return fail(m.state === 'done' && (b.x - (m.site.x0 + m.site.x1) / 2) * m.site.dir > 90 ? 'cannon-far' : 'cannon-weak');
 const c = Math.cos(sim.design.aim * RAD); return fail(!m.site.track ? 'cart-wall' : c > .35 ? 'cart-back' : 'cart-side');
}
export function runChain(geo, design) { const sim = createChain(geo, design); while (!sim.result) stepChain(sim); return sim.result; }
/** 장치마다 쓴 공기의 성질. 4번에서 이름표로 붙인다. */
export const PROPERTY = { cannon: 'pressure', lift: 'temperature', cart: 'motion' };
