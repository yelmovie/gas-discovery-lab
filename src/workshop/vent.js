// 의뢰 2. 저절로 열리는 온실 창문(2026-12-24): 따뜻해지면 병 속 공기의 부피가 커져 창문을 밀어 올리고, 식으면 작아져 창문이 닫힌다.
import { createStage, mix, ease } from './stage.js';
import { VENT, dayTemp, ventState, ventPasses, clamp } from './rules.js';
import { sound, cue } from '../audio.js';

const RAD = Math.PI / 180, DX = 150, HOUSE = 620, TALL = { S: 84, M: 116, L: 150 }, NAME = { S: '작은 병', M: '중간 병', L: '큰 병' };
const SET = {
 wide: { w: 1440, h: 650, y: 128, ground: 740, cx: 740, bench: 0, arc: [740, 640, 610, 440] },
 tall: { w: 1090, h: 890, y: 190, ground: 1010, cx: 700, bench: -38, arc: [520, 610, 440, 360] },
};
const SLOT = { S: 112, M: 188, L: 284, balloon: 372 };
const SAY = {
 bottle: '병을 하나 골라 온실 받침대에 놓아요.',
 balloon: '풍선으로 병 입구를 막아요.',
 sun: '해를 끌어 한낮과 밤에 창문을 살펴봐요.',
 first: '먼저 병을 받침대에 놓아요.',
 loose: '병 입구가 열려 있어 공기가 빠져나가요.',
 gap: '풍선이 밀대에 닿지 않아 창문이 안 열려요.',
 little: '창문이 조금만 열려서 온실이 더워요.',
 cold: '밤인데 창문이 열려 있어 식물이 추워요.',
 noon: '한낮에 창문이 열려 시원해요!',
 night: '밤에 창문이 닫혀 따뜻해요!',
 changed: '장치를 바꿨으니 낮과 밤을 다시 살펴봐요.',
 auto: '아무도 안 만져도 저절로 열리고 닫혀요!',
};

export function mountVent(host, task, ctx) {
 const saved = ctx.draft?.device === 'vent' ? ctx.draft : {};
 const S = createStage(host, ctx, { device: 'vent', label: '창문 달린 온실과 병, 풍선, 밀대, 하늘의 해가 있는 정원', art: ['bottle', 'neck', 'greenhouse', 'roof', 'plant-happy', 'plant-hot', 'plant-cold'],
  layouts: SET, backdrop: { name: 'bg-garden', ground: .789, at: tall => SET[tall ? 'tall' : 'wide'].ground } });
 const { g, root } = S;
 const st = { bottle: TALL[saved.bottle] ? saved.bottle : null, balloon: Boolean(saved.balloon && TALL[saved.bottle]), rod: clamp(Number(saved.rod) || VENT.rod[0], ...VENT.rod),
  ok: { noon: false, night: false, ...saved.ok }, tries: saved.tries || [], trials: saved.trials || 0, misses: saved.misses || 0, t: 0, when: '', dwell: 0, told: '', stand: TALL.M, hot: 0,
  cold: 0, sunned: false, rodded: false, fails: 0, temp: 8, demo: false, auto: false, again: null };
 const stars = Array.from({ length: 46 }, (_, i) => [((i * 73) % 97) / 97, ((i * 41) % 53) / 53 * .62, 1 + (i % 3)]);

 // ── 자리 ── 땅에서 잰 높이로만 적어 가로·세로 화면이 같은 온실을 쓴다.
 const at = () => SET[S.view.tall ? 'tall' : 'wide'], G = () => at().ground, bx = () => at().cx + DX, mouth = () => G() - 200, hinge = () => ({ x: at().cx, y: G() - 459 });
 const state = (t = st.t) => ventState(st, t), tilt = open => Math.atan2(DX * .75 - open, DX), under = open => { const a = tilt(open); return hinge().y + DX * Math.tan(a) + 17 / Math.cos(a); };
 const plate = () => under(state().open) + st.rod, slot = id => ({ x: SLOT[id] + at().bench, y: G() - 92 - (id === 'balloon' ? 18 : TALL[id] / 2) });
 const sunAt = (t = st.t) => { const [x, y, rx, ry] = at().arc, a = (150 - 120 * t) * RAD; return { x: x + rx * Math.cos(a), y: y - ry * Math.sin(a) }; };

 // ── 안내 ──
 function guide(text) {
  const step = !st.bottle ? 'bottle' : !st.balloon ? 'balloon' : 'sun';
  S.goals([{ label: '한낮에 열려요', done: st.ok.noon }, { label: '밤에 닫혀요', done: st.ok.night }]);
  S.say(step === 'sun' ? '하루 보내기' : '만들기', text || SAY[step], step === 'sun'
   ? ['한낮과 밤에 창문이 각각 어떻게 되었나요?', '밀대를 늘이면 한낮에 창문이 더 열려요. 그러면 밤에는 어떻게 될까요?', st.bottle === 'S' ? '작은 병은 속에 든 공기가 적어 부피가 조금만 커져요. 다른 병과 비교해 봐요.' : '밤에 밀대 아래 판이 풍선에 닿을 듯 말 듯 한 길이를 찾아봐요.']
   : ['병 속 공기가 따뜻해지면 부피가 어떻게 될까요?', '공기가 빠져나가지 않게 하려면 병 입구를 어떻게 해야 할까요?', '병을 받침대에 놓고, 빨간 풍선을 병 입구에 씌워요.']);
 }
 const save = () => { if (!st.demo) ctx.saveDraft({ device: 'vent', bottle: st.bottle, balloon: st.balloon, rod: st.rod, ok: st.ok, tries: st.tries, trials: st.trials, misses: st.misses }); };
 /** 설계가 바뀌면 낮과 밤을 처음부터 다시 본다. 새 병과 풍선은 새벽에 끼운 것으로 하루를 새로 시작한다. */
 function changed(text, dawn) { const had = st.ok.noon || st.ok.night; st.ok = { noon: false, night: false }; st.dwell = 0; st.told = ''; st.again = null; S.forget(); if (dawn && st.t > 0) rise(0, .7); save();
  if (text !== null || had) guide(had && !text ? SAY.changed : text); }

 // ── 만지는 곳 ──
 const free = () => !st.auto && !st.moving;
 for (const id of ['S', 'M', 'L']) st[`part${id}`] = S.part(id, { label: NAME[id], size: () => ({ w: Math.max(64, TALL[id] * .6), h: TALL[id] }), home: () => st.bottle === id ?
  { x: bx(), y: mouth() + TALL[id] / 2 } : slot(id), targets: () => [{ id: 'stand', label: '받침대', x: bx(), y: mouth() + TALL[id] / 2, r: 130 }], off: () => !free() || st.bottle === id,
  onPlace: () => { st.bottle = id; st.balloon = false; sound('connect'); S.snap(bx(), mouth() + 60); changed(undefined, true); } });
 const balloon = S.part('balloon', { label: '풍선', tag: '풍선', size: () => ({ w: 66, h: 66 }), home: () => st.balloon ? { x: bx(), y: mouth() - 14 } : slot('balloon'),
  targets: () => st.bottle ? [{ id: 'mouth', label: '병 입구', x: bx(), y: mouth() - 10, r: 110 }] : [], show: () => !st.balloon, off: () => !free(), onMiss: () => { if (!st.bottle) guide(SAY.first); },
  onPlace: () => { st.balloon = true; sound('connect'); S.snap(bx(), mouth() - 10); changed(undefined, true); } });
 S.slider('rod', { label: '밀대 길이', tag: '밀대', tagAt: 'right', back: true, at: () => ({ x: bx(), y: plate() - 22, w: 120, h: 76 }), range: VENT.rod, step: 10, get: () => st.rod,
  set: v => { st.rod = v; st.rodded = true; if (st.ok.noon || st.ok.night) changed(); st.dwell = 0; }, valueText: () => `${Math.round(st.rod / 2)}센티미터`, less: '짧게', more: '길게',
  fromPoint: p => p.y, off: () => !free(), onEnd: save });
 S.slider('sun', { label: '해. 하루를 보내요', tag: '끌기', tagAt: 'right', at: () => ({ ...sunAt(), w: 104, h: 104 }), range: [0, 1], step: .1, get: () => st.t,
  set: v => { st.t = v; st.sunned = true; }, valueText: () => `${Math.round(dayTemp(st.t))}도`, less: '아침 쪽', more: '밤 쪽', off: () => !free(),
  fromPoint: p => { const [x, y, rx, ry] = at().arc; return p.y > y ? (p.x < x ? 0 : 1) : (150 - Math.atan2((y - p.y) / ry, (p.x - x) / rx) / RAD) / 120; },
   onEnd: how => { const stop = [0, .5, 1].find(v => Math.abs(v - st.t) < .07); if (how === 'drag' && stop !== undefined && stop !== st.t) rise(stop, .25); } });
 /** 해를 t까지 저절로 움직인다. */
 function rise(t, time, done) { const from = st.t; st.stop?.(); st.moving = true; st.stop = S.tween(time, k => { st.t = mix(from, t, k); }, () => { st.moving = false; done?.(); }); }

 // ── 시험 ── 해가 한낮이나 밤에 머무르면 그때의 창문을 본다.
 function judge(when) {
  const key = [when, st.bottle, st.balloon, Math.round(st.rod)].join(); if (st.told === key) return; st.told = key;
  if (!st.bottle) { guide(SAY.bottle); return; } if (!st.balloon) { guide(when === 'noon' ? SAY.loose : SAY.balloon); return; }
  const good = ventPasses(st, when), v = state(), cm = Math.round(st.rod / 2); let row = st.tries.at(-1);
  if (!row || row.bottle !== st.bottle || row.rod !== cm) { row = { n: ++st.trials, bottle: st.bottle, rod: cm }; st.tries = [...st.tries, row].slice(-4); } row[when] = good;
  st.ok[when] = good;
  if (good) { cue('success'); if (when === 'noon') S.party(bx() + 90, under(v.open) - 40, 14); guide(SAY[when]); if (st.ok.noon && st.ok.night) finishDay(); }
  else { st.fails++; guide(when === 'night' ? SAY.cold : v.gap > 0 ? SAY.gap : SAY.little); }
  save();
 }
 function finishDay() { st.auto = true; S.letGo(); S.closeSteps();
  S.after(1.2, () => { guide(SAY.auto); rise(0, .9, () => rise(.5, 2.6, () => S.wait(.8, () => rise(1, 2.6, () => S.wait(.6, () => { st.auto = false; question(); }))))); }); }
 function question() {
  S.ask({ question: '한낮에 풍선이 커진 까닭은?', options: ['따뜻해져 병 속 공기의 부피가 커졌어요', '밖에서 공기가 더 들어왔어요', '병 속 공기가 무거워졌어요'], answer: '따뜻해져 병 속 공기의 부피가 커졌어요', retry: '해를 한낮으로 끌어 병 입구와 풍선을 다시 봐요.',
   hints: ['새벽과 한낮에 달라진 것은 무엇인가요?', '병 입구는 풍선으로 막혀 있어요. 공기가 드나들 수 있을까요?', '막힌 병 속 공기가 따뜻해졌을 때 풍선이 어떻게 되었는지 떠올려요.'],
   onRight: () => { S.finish(); ctx.complete(task.why, { device: 'vent', property: 'temperature', attempts: 1 + st.misses, trials: st.trials,
    design: { bottle: st.bottle, rod: Math.round(st.rod / 2) }, tries: st.tries }); }, onWrong: (open, back) => { if (!back) st.misses++; save(); st.again = open; dawn(); } });
 }
 /** 틀리면 새벽으로 돌아가, 학생이 해를 한낮까지 직접 끌어 본 뒤에 다시 묻는다. */
 function dawn() { st.sunned = false; rise(0, .9); }

 // ── 그리기 ──
 function drawSky() {
  const t = st.t, dawn = clamp(1 - t / .2), dusk = clamp((t - .74) / .14), night = ease(clamp((t - .8) / .17));
  S.veil((c, w, h) => { const glow = Math.max(dawn * .7, dusk * (1 - night));
   if (glow > .01) { const f = c.createLinearGradient(0, 0, 0, h); f.addColorStop(0, `rgba(82,74,150,${.42 * glow})`); f.addColorStop(.7, `rgba(255,150,92,${.5 * glow})`);
   f.addColorStop(1, `rgba(255,170,110,${.2 * glow})`); c.fillStyle = f; c.fillRect(0, 0, w, h); }
   if (night > .01) { c.fillStyle = `rgba(13,22,66,${.7 * night})`; c.fillRect(0, 0, w, h); c.fillStyle = '#fff7d6';
    for (const [x, y, r] of stars) { c.globalAlpha = night * (.55 + .45 * Math.sin(S.clock * 2 + x * 40)); c.beginPath(); c.arc(x * w, y * h, r, 0, 7); c.fill(); } c.globalAlpha = 1; } });
  const p = sunAt(), sun = 1 - night, heat = (dayTemp(t) - 8) / 26;
  if (sun > .02) { g.save(); g.globalAlpha = sun; g.translate(p.x, p.y); const f = g.createRadialGradient(0, 0, 20, 0, 0, 130); f.addColorStop(0, `rgba(255,236,150,${.55 + .35 * heat})`);
   f.addColorStop(1, 'rgba(255,236,150,0)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 130, 0, 7); g.fill();
   g.rotate(S.clock * .25); g.fillStyle = '#ffc93a'; g.strokeStyle = '#d98a12'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(-8, -46);
    g.lineTo(0, -62 - 8 * heat); g.lineTo(8, -46); g.closePath(); g.fill(); g.stroke(); } g.rotate(-S.clock * .25);
   const d = g.createRadialGradient(-12, -14, 4, 0, 0, 44); d.addColorStop(0, '#fff6c2'); d.addColorStop(.55, '#ffd23f'); d.addColorStop(1, '#f59d1c'); g.fillStyle = d; g.beginPath();
   g.arc(0, 0, 41, 0, 7); g.fill(); g.stroke(); g.restore(); }
  if (night > .02) { g.save(); g.globalAlpha = night; g.translate(p.x, p.y); const f = g.createRadialGradient(0, 0, 20, 0, 0, 110); f.addColorStop(0, 'rgba(214,228,255,.55)');
   f.addColorStop(1, 'rgba(214,228,255,0)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 110, 0, 7); g.fill(); const d = g.createRadialGradient(-12, -14, 4, 0, 0, 44);
   d.addColorStop(0, '#ffffff'); d.addColorStop(1, '#c9d6f2'); g.fillStyle = d; g.strokeStyle = '#7f8fc0'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 38, 0, 7); g.fill(); g.stroke();
   g.fillStyle = '#a9b8df88'; for (const [x, y, r] of [[-12, -8, 8], [12, 6, 10], [-4, 17, 6]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.restore(); }
 }
 function drawBottle(id, x, bottom, temp) {
  const h = TALL[id], k = h / 571, w = h * .58, warm = clamp((temp - 8) / 26); g.save();
  g.fillStyle = `rgba(${mix(120, 255, warm)},${mix(196, 164, warm)},${mix(238, 84, warm)},${mix(.3, .46, warm)})`; g.beginPath();
  g.roundRect(x - w * .46, bottom - h * .74, w * .92, h * .7, w * .3); g.fill(); g.restore();
  S.img('bottle', x, bottom, 512 * k, { h: 614 * k, ay: 593 / 614 });
 }
 function drawPlant(x) {
  const y = G() - 40, shiver = st.cold > .5 && !S.calm() ? Math.sin(S.clock * 38) * 1.6 : 0, p = (name, w, h, alpha) => { if (alpha > .02) S.img(name, x + shiver, y + 3, w, { h, ay: 1, alpha }); };
  if (Math.max(st.hot, st.cold) < .98) p('plant-happy', 106, 128, 1); p('plant-hot', 83, 101, st.hot); p('plant-cold', 77, 121, st.cold); g.save();
  if (st.hot > .3) { g.globalAlpha = st.hot; for (const o of [-26, 0, 26]) { const up = (S.clock * 26 + o) % 22, line = [];
   for (let i = 0; i <= 10; i++) line.push([x + o + Math.sin(i * 1.1 + S.clock * 4) * 4, y - 112 - up - i * 3.4]); S.line(line, 7, '#b5481fcc'); S.line(line, 3.5, '#ffe0a3'); } }
  if (st.cold > .3) { g.globalAlpha = st.cold; for (const [ox, oy, r] of [[-34, -120, 11], [30, -132, 14], [4, -150, 9]]) for (let i = 0; i < 3; i++) {
   const a = i * Math.PI / 3 + S.clock * .5, c = Math.cos(a) * r, s = Math.sin(a) * r; S.line([[x + ox - c, y + oy - s], [x + ox + c, y + oy + s]], 3, '#e8f6ff'); } }
  g.restore();
 }
 function drawThermometer(x, top, temp) {
  const h = 118; g.save(); g.fillStyle = '#fffdf5'; g.strokeStyle = '#143f43'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 11, top, 22, h, 11); g.fill(); g.stroke(); g.beginPath();
  g.arc(x, top + h + 6, 17, 0, 7); g.fill(); g.stroke(); const level = (h - 18) * clamp(temp / 40); g.fillStyle = '#e4473b'; g.beginPath(); g.arc(x, top + h + 6, 12, 0, 7); g.fill();
  g.fillRect(x - 5, top + h - level, 10, level); g.restore();
  for (let i = 1; i < 5; i++) S.line([[x + 5, top + h - (h - 18) * i / 4], [x + 11, top + h - (h - 18) * i / 4]], 2, '#143f43');
 }
 function drawHouse(v) {
  const { cx } = at(), gy = G(), top = gy - 478, h = hinge(), a = tilt(v.open), x = bx(), flat = mouth() - 30 - v.rise, fall = plate();
  g.save(); g.beginPath(); g.moveTo(cx, top + 30); g.lineTo(cx + 287, gy - 233); g.lineTo(cx + 287, gy - 20); g.lineTo(cx - 287, gy - 20); g.lineTo(cx - 287, gy - 233); g.closePath();
  g.fillStyle = 'rgba(224,246,255,.26)'; g.fill(); g.clip(); g.fillStyle = 'rgba(255,255,255,.2)'; for (const o of [-210, -150, 60]) { g.beginPath(); g.moveTo(cx + o, gy - 20);
   g.lineTo(cx + o + 200, gy - 480); g.lineTo(cx + o + 230, gy - 480); g.lineTo(cx + o + 30, gy - 20); g.fill(); } g.restore();
  S.shadow(cx, gy, 700, .3);
  S.slice('greenhouse', 0, .427, cx, top, HOUSE, 279); S.slice('greenhouse', .4265, .9095, cx, top + 278, HOUSE, 145); S.slice('greenhouse', .909, 1, cx, top + 422, HOUSE, 58);
  if (!st.ok.noon) { /* 여기까지 열려야 한다는 점선 창문 */ const need = tilt(VENT.need), far = r => [h.x + r * Math.cos(need), h.y + r * Math.sin(need)];
   S.line([far(76), far(340)], 9, '#1c5736aa', { dash: [16, 17] }); S.line([far(76), far(340)], 4.5, '#dff7e6', { dash: [16, 17] }); S.arrow(...far(346), need - Math.PI / 2, 13, { fill: '#7fd6a0', edge: '#1c5736' }); }
  drawPlant(cx - 212); drawPlant(cx - 92); drawThermometer(cx + 24, gy - 214, v.temp);
  S.rod(x, gy - 200 + st.stand + 4, x, gy - 40, 20); S.rod(x - 54, gy - 200 + st.stand + 5, x + 54, gy - 200 + st.stand + 5, 13);
  if (st.bottle && !st[`part${st.bottle}`].drag) { const part = st[`part${st.bottle}`]; drawBottle(st.bottle, part.x, part.y + TALL[st.bottle] / 2, v.temp); }
  if (st.balloon) S.img('neck', x, mouth() + 8, (48 + v.rise * .72) * 1.05, { h: (38 + v.rise) * 1.016, ay: 1 });
  S.rod(x, under(v.open) - 2, x, fall - 8, 15); for (let y = under(v.open) + 16; y < fall - 20; y += 14) S.line([[x - 5, y], [x + 5, y]], 2.5, '#6b4712');
  S.rod(x - 46, fall - 7, x + 46, fall - 7, 14, 'wood'); g.save(); g.fillStyle = '#1d6f6c'; g.strokeStyle = '#0c3f41'; g.lineWidth = 2.5; g.beginPath();
  g.arc(x, under(v.open) + 4, 10, 0, 7); g.fill(); g.stroke(); g.restore();
  S.img('roof', h.x + Math.cos(a) * 42, h.y + Math.sin(a) * 42, 296, { h: 35, ax: 0, rot: a }); S.rod(h.x + Math.cos(a) * 330, h.y + Math.sin(a) * 330, h.x + Math.cos(a) * 354, h.y + Math.sin(a) * 354, 38, 'teal');
  if (v.gap > 3 && st.balloon && v.temp > 25) { S.arrow(x + 62, (flat + fall) / 2 - 1, -Math.PI / 2, 9, { fill: '#ffe28a' }); S.arrow(x + 62, (flat + fall) / 2 + 1, Math.PI / 2, 9, { fill: '#ffe28a' }); }
 }
 function draw() {
  const v = state(); drawSky(); const gy = G(), b = at().bench;
  S.shadow(b + 240, gy, 380); S.rod(b + 96, gy - 84, b + 96, gy + 2, 18, 'wood'); S.rod(b + 386, gy - 84, b + 386, gy + 2, 18, 'wood'); S.rod(b + 62, gy - 84, b + 420, gy - 84, 20, 'wood');
  drawHouse(v);
  for (const id of ['S', 'M', 'L']) { const p = st[`part${id}`]; if (st.bottle !== id || p.drag) drawBottle(id, p.x, p.y + TALL[id] / 2, v.temp); }
  if (!st.balloon) { const up = balloon.drag || balloon.held; S.img('neck', balloon.x, balloon.y, 46, { h: 56, rot: up ? 0 : 1.75 }); }
  const night = ease(clamp((st.t - .8) / .17)); if (night > .01) S.veil((c, w, h) => { c.fillStyle = `rgba(16,26,72,${.24 * night})`; c.fillRect(0, 0, w, h); });
 }
 function update(dt) {
  const v = state(), when = Math.abs(st.t - .5) < .045 ? 'noon' : st.t > .955 ? 'night' : ''; st.stand += ((st.bottle ? TALL[st.bottle] : TALL.M) - st.stand) * Math.min(1, dt * 10);
  const hot = clamp((v.temp - 27) / 5) * (v.open >= VENT.need ? 0 : clamp(1.25 - v.open / VENT.need)), cold = clamp((12 - v.temp) / 3) * (v.open > VENT.shut ? 1 : 0),
   k = Math.min(1, dt * 3.2); st.hot += (hot - st.hot) * k; st.cold += (cold - st.cold) * k;
  if (v.open >= VENT.need && v.temp > 28 && Math.random() < dt * 9) S.wind(bx() + 40 + Math.random() * 60, G() - 270, -.95, { speed: 260, spread: .25, size: .8 });
  if (st.bottle && !st.balloon && v.temp > st.temp && Math.random() < dt * 14) S.wind(bx(), mouth() - 6, -Math.PI / 2, { speed: 150, spread: .3, size: .6 }); st.temp = v.temp; /* 막지 않은 병: 따뜻해지는 동안에만 공기가 빠져나온다 */
  if (when !== st.when) { st.when = when; st.dwell = 0; st.told = ''; } st.dwell += dt;
  if (when && free() && !st.demo && !S.asking && !S.done && st.dwell > .4) {
   if (st.again) { if (when === 'noon' && st.sunned && st.dwell > 1.3) { const open = st.again; st.again = null; open(); } } else if (!(st.ok.noon && st.ok.night)) judge(when); }
  S.mark({ bottle: st.bottle || '', balloon: st.balloon, rod: Math.round(st.rod), t: st.t.toFixed(2), open: Math.round(v.open), noon: st.ok.noon, night: st.ok.night, auto: st.auto, fails: st.fails });
 }
 S.chip('temp', { cls: 'is-quiet', at: () => ({ x: sunAt().x - 96, y: sunAt().y }), text: () => `${Math.round(dayTemp(st.t))}℃` });
 S.chip('bench', { cls: 'is-quiet', at: () => ({ x: at().bench + 200, y: G() - 46 }), text: () => st.bottle ? '' : '병 고르기' });
 S.chip('rod', { cls: 'is-quiet', at: () => ({ x: bx() - 92, y: Math.min(plate() - 30, G() - 262) }), text: () => st.balloon || st.rodded ? `${Math.round(st.rod / 2)}cm` : '' });
 S.gesture(() => {
  if (!free()) return null; if (!st.bottle) return { from: { x: at().bench + 200, y: G() - 130 }, to: { x: bx(), y: mouth() + 60 } }; if (!st.balloon) return { from: slot('balloon'), to: { x: bx(), y: mouth() - 14 } };
  if (!st.sunned || st.again) return { from: sunAt(), to: sunAt(.5) }; if (st.fails && !st.rodded) return { from: { x: bx(), y: plate() - 10 }, to: { x: bx(), y: plate() + 34 } }; return null;
 });

 // ── 자동재생 ── 작은 병으로 손짓만 보여 준다. 어떤 병과 길이가 맞는지는 학생이 찾는다.
 let halt = null; const show = fn => () => { halt?.(); halt = fn(); };
 S.playback({
  steps: () => { S.letGo(); S.closeSteps(); if (st.auto) return [{ label: SAY.auto, wait: 400, run: () => false }]; st.demo = true;
   return [!st.bottle && { label: '병을 받침대에 놓아요.', wait: 1600, run: show(() => st.partS.go('stand')) }, !st.balloon && { label: '풍선으로 병 입구를 막아요.', wait: 1600, run: show(() => balloon.go('mouth')) },
   { label: '해를 끌면 하루가 지나요.', wait: 3400, run: show(() => { rise(.5, 2.4); return null; }) }, { label: '따뜻해지면 병 속 공기의 부피가 커져요.', wait: 2200, run: () => {} },
    { label: '밀대 길이도 바꿀 수 있어요.', wait: 1800, run: show(() => { const from = st.rod, stop = S.tween(1.2, k => { st.rod = from + Math.sin(k * Math.PI) * 24; }); return () => { stop(); st.rod = from; }; }) },
   { label: '이제 직접 창문을 만들어 봐요.', wait: 600, run: () => false }].filter(Boolean); },
  onStop: () => { halt?.(); halt = null; if (S.done) return; /* 시범으로 보낸 하루는 학생의 시험이 아니다. 새벽으로 돌려놓는다 */
   if (st.demo && st.t > 0 || st.again && !S.asking) dawn(); if (st.demo) { st.demo = false; st.dwell = 0; st.told = ''; } save(); if (!st.auto) guide(); },
 });
 guide(); S.start({ update, draw });
 if (st.ok.noon && st.ok.night) S.wait(.8, question);
}
