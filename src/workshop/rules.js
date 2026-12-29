// 공기 공작소(2026-12-24) 물리 계산. 화면과 떨어져 있어 node 테스트로 확인한다.
// 정답표와 맞춰 보지 않는다. 만든 장치를 그대로 계산해 움직이고, 되고 안 되고는 그 결과가 정한다.
// 좌표는 장면 좌표이고 y는 아래로 커진다. 크기와 속력은 화면에 맞춘 값이고, 방향과 많고 적음의 관계만 실제를 따른다.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const RAD = Math.PI / 180;

// ── 의뢰 1. 공기 로켓: 로켓을 통 안으로 당기면 공기의 부피가 작아진다 ──
// pivot: 통이 매달려 도는 축(발사대 꼭대기). 길은 로켓 가운데를 따라간다. hint: 두 섬에 모두 넉넉히 닿는 기울기.
export const ROCKET = {
 wide: { ground: 740, pivot: [400, 440], v: 1150, right: 1680, hint: 45, islands: { near: { aim: 24, x: 930, y: 540, w: 250, h: 130 }, far: { aim: 30, x: 1390, y: 380, w: 260, h: 135 } } },
 tall: { ground: 1010, pivot: [285, 705], v: 940, right: 1180, hint: 60, islands: { near: { aim: 22, x: 660, y: 800, w: 230, h: 120 }, far: { aim: 47, x: 930, y: 480, w: 230, h: 120 } } },
};
/** rest: 축에서 쉬고 있는 로켓 꼬리까지, half: 로켓 길이의 반, cone: 고깔 길이. brake·fall: 낙하산이 앞으로 가는 것을 멈추는 세기와 내려오는 빠르기. */
export const SHOT = { rest: 50, half: 79, cone: 44, g: 800, brake: 3.2, fall: 270 };
export const AIM = [20, 75], STEP = 1 / 35; /* STEP: 맞춤 단추를 한 번 누르는 폭(공기 0.2칸) */
/** 누른 정도(0~1)일 때 통 속 공기가 차지하는 칸. 누르기 전 10칸, 끝까지 누르면 3칸. fine이면 0.1칸까지 센다. */
export const airCells = (press, fine = false) => fine ? Math.round(100 - 70 * clamp(press)) / 10 : 10 - Math.round(7 * clamp(press));
/** 쏘았을 때 로켓 가운데가 지나는 길. top은 낙하산이 펴지는 곳, bump는 부딪힌 곳의 번호, hit은 내려앉은 섬, reason은 그렇게 된 까닭.
 * 당긴 만큼 공기가 하는 일이 늘어 날아가는 거리는 당긴 길이에 비례한다. 꼭대기를 지나면 낙하산이 펴져 거의 곧게 내려온다. */
export function fly(geo, { angle, press, cap, nose }) {
 const a = angle * RAD, { rest, half, cone, g, brake, fall } = SHOT, [px, py] = geo.pivot, dt = 1 / 60, v = geo.v * Math.sqrt(clamp(press)), path = [[px + (rest + half) * Math.cos(a), py - (rest + half) * Math.sin(a)]];
 let [x, y] = path[0], vx = v * Math.cos(a), vy = -v * Math.sin(a), top = 0, bump = 0, struck = null;
 const end = (hit, reason) => ({ path, top: top || path.length - 1, bump, struck, hit, reason });
 if (!cap) return end(null, 'cap');
 if (!nose) { /* 앞이 뚫려 공기가 빠져나간다: 통을 따라 폴짝 뛰었다가 제자리 */
  for (let up = v * .3, s = 0, i = 0; i < 120 && (i === 0 || s > 0); i++) { up -= g * dt; s = Math.max(0, s + up * dt); path.push([x + s * Math.cos(a), y - s * Math.sin(a)]); }
  return end(null, 'nose');
 }
 for (let i = 0; i < 1200; i++) {
  if (top) { vx *= Math.exp(-brake * dt); vy += (fall - vy) * (1 - Math.exp(-3.2 * dt)); } else { vy += g * dt; if (vy > 40) top = path.length; }
  const nx = x + vx * dt, ny = y + vy * dt, way = Math.hypot(vx, vy) || 1, [ux, uy] = top ? [0, -1] : [vx / way, vy / way]; /* 낙하산을 펴면 똑바로 선다 */
  if (!bump) for (const [id, s] of Object.entries(geo.islands)) {
   const wide = s.w / 1.42, off = Math.abs(nx - s.x), over = ny + half - (off <= s.w * .53 ? s.y : s.y + 17); /* 가운데 발판은 풀밭보다 조금 높다 */
   if (top && off <= wide && over >= 0 && over <= 40) { /* 가운데가 섬 위면 내려앉는다. 끝에 걸친 로켓은 길 전체를 조금씩 옮겨 섬 안쪽에 세운다 */
    const move = clamp(nx, s.x - s.w * .6, s.x + s.w * .6) - nx; path.push([nx, ny]); path.forEach((p, n) => { const k = n / (path.length - 1); p[0] += move * k; p[1] -= over * k; }); return end(id, id); }
   if ([half + cone, 0, -half].some(d => { const deep = ny + uy * d - s.y; return deep > 20 && deep < s.h && Math.abs(nx + ux * d - s.x) < wide * (deep < 36 ? 1 : 1 - (deep - 36) / (s.h - 36)) + (top ? 26 : 0); })) {
    struck = id; bump = path.length; top ||= bump; vx = Math.sign(nx - s.x) * 110; vy = Math.max(vy, 0); break; } /* 섬 바깥쪽으로 튕긴다 */
  }
  x += vx * dt; y += vy * dt; path.push([x, Math.min(y, geo.ground - half)]);
  if (y >= geo.ground - half) return end(null, bump ? 'bump' : 'ground');
  if (x > geo.right) return end(null, 'out');
 }
 return end(null, 'out');
}
/** 섬을 눌러 조준하면 화면에 보이는 각도에서 실제 발사와 같은 눈금으로 과녁 중앙을 찾는다. */
export function islandAim(geo, id) {
 const island = geo.islands[id], angle = island.aim;
 let best = null, distance = Infinity;
 for (let step = 3; step <= 35; step++) {
  const press = step / 35, shot = fly(geo, { angle, press, cap: true, nose: true });
  if (shot.hit !== id) continue;
  const error = Math.abs(shot.path.at(-1)[0] - island.x);
  if (error < distance) { best = { angle, press }; distance = error; }
 }
 return best;
}

/** 과녁 한가운데에 가까울수록 별이 많다. dx: 섬 가운데에서 벗어난 만큼(섬 너비가 1). */
export const starsOf = dx => Math.abs(dx) < .12 ? 3 : Math.abs(dx) < .3 ? 2 : 1;

/** 못 맞힌 까닭: 그 섬 높이까지 못 올랐으면 low, 내려오다 섬 높이를 지날 때 섬보다 앞이면 short, 뒤면 long. */
export function missOf(geo, path, id) {
 const s = geo.islands[id], deck = s.y - SHOT.half; if (path.at(-1)[1] < deck) return 'long';
 for (let i = path.length - 1; i > 0; i--) if (path[i - 1][1] <= deck && path[i][1] > deck) return path[i][0] < s.x ? 'short' : 'long';
 return 'low';
}

// 의뢰 2. 비눗막으로 덮은 단단한 병. 얇은 막이 자유롭게 움직여 안팎의 압력이 거의 같고
// 공기가 새지 않는 경우의 근사. 병 자체의 부피는 일정하다. 표면 장력과 증발의 영향은 생략한다.
export const FILM = { room: 20, volume: 250, radius: 1.85 }; // ℃, mL, cm
export const BATHS = {
 warm: { label: '따뜻한 물', water: 35 },
 cold: { label: '찬물', water: 10 }
};
export function filmState(air, volume = FILM.volume) {
 const { room, radius } = FILM;
 const delta = volume * (air - room) / (273.15 + room); // V/T 일정, 절대 온도
 // 입구를 밑면으로 하는 구면 마개. ΔV = πh(3r²+h²)/6, h<0이면 병 안쪽.
 const height = 2 * radius * Math.sinh(Math.asinh(3 * delta / (Math.PI * radius ** 3)) / 3);
 return { volume: volume + delta, height, shape: height > 0 ? 'out' : height < 0 ? 'in' : 'flat' };
}
// 관찰을 끝낸 조건만 한 번씩, 실제로 본 순서대로 복원한다.
export function filmObservations(order) {
 if (!Array.isArray(order)) return [];
 return [...new Set(order.filter(k => typeof k === 'string' && Object.hasOwn(BATHS, k)))].map(bath => {
  const { water } = BATHS[bath];
  return { bath, water, shape: filmState(water).shape };
 });
}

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
  start: [118, 470], inlet: { x: 1322, y: 424, w: 60 }, right: 1600, floor: 760, lift: { low: 128, high: 216 },
  lines: [[70, 492, 300, 596], [300, 596, 360, 600], [360, 600, 360, 760], [480, 760, 480, 500], [480, 500, 590, 512], [590, 512, 590, 760], [590, 690, 1010, 690], [1010, 760, 1010, 580],
   [1010, 580, 1110, 592], [1110, 592, 1110, 760], [1230, 760, 1230, 412], [1230, 412, 1430, 428], [1430, 428, 1430, 380], [360, 740, 480, 740], [1110, 740, 1230, 740]],
  sites: [{ x0: 360, x1: 480, y: 600, dir: 1, track: 0, angle: 76 }, { x0: 590, x1: 706, y: 562, dir: 1, track: 304, angle: 66 }, { x0: 1110, x1: 1230, y: 592, dir: 1, track: 0, angle: 84 }],
 },
 tall: {
  start: [66, 822], inlet: { x: 632, y: 688, w: 60 }, right: 1000, floor: 1090, lift: { low: 140, high: 276 },
  lines: [[30, 842, 170, 928], [170, 928, 196, 932], [196, 932, 196, 1090], [316, 1090, 316, 832], [316, 832, 384, 840], [384, 840, 384, 1090], [384, 1016, 770, 1016], [770, 1090, 770, 904],
   [770, 904, 826, 912], [826, 912, 826, 1090], [946, 1090, 946, 520], [826, 672, 540, 694], [540, 694, 540, 640], [826, 672, 826, 700], [196, 1070, 316, 1070], [826, 1070, 946, 1070]],
  sites: [{ x0: 196, x1: 316, y: 932, dir: 1, track: 0, angle: 76 }, { x0: 384, x1: 500, y: 890, dir: 1, track: 270, angle: 66 }, { x0: 826, x1: 946, y: 912, dir: -1, track: 0, angle: 84, step: 240 }],
 },
};
export const BALL = 22, CANNON_V = 1240, CHAIN_G = 1400;
// 코어 조립 게임. 비눗막은 광센서의 신호만 바꾼다. 두 정지 높이는 모터의 설정값이다.
export function liftSensor(bottle, heat = 1) {
 const air = FILM.room + (BATHS.warm.water - FILM.room) * clamp(heat);
 const { height } = filmState(air, bottle === 'L' ? FILM.volume : 90);
 return { height, level: height >= 1.25 ? 'high' : height >= .5 ? 'low' : 'off' };
}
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
  else if (m.state === 'work') { m.time += dt; const k = clamp(m.time / 1.7), top = sim.geo.lift[liftSensor(sim.design.bottle).level], next = top * k * k * (3 - 2 * k);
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
