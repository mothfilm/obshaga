// Страдать хуйнёй: чем заняться, когда пакости кончились, и что делать вдвоём, когда оба в игре.
// Ничего не пишем в базу: карман, рейтинг, срач и «Кто кого» не трогаем. Всё идёт по живой связи; махач и приглашения решает судья (court.js), он же на сервере.
import * as THREE from 'three';
import { V, sph, cyl, tor, taper, clamp, mix, plate, canvasTex } from './kit.js';
import { WHO, IDS } from './who.js'; import { POSES } from './guy.js'; import { ROOMS } from './house.js'; import { MODELS, PHOTO, thing } from './things.js'; import { acc } from './scenes.js';

Object.assign(MODELS, {
  bagi(b) { b.add(cyl(0.012, 0.012, 0.3, 5), '#8d9096', [0, 1.0, 0]).add(cyl(0.21, 0.21, 0.85, 20), '#c0302f', [0, 0.45, 0]).add(cyl(0.216, 0.216, 0.09, 20), '#1a1b1f', [0, 0.7, 0]).add(sph(1, 14, 10), '#f0bfa2', [0, 0.45, 0.19], [0.13, 0.16, 0.05]); for (const s of [-1, 1]) b.add(sph(0.025, 8, 6), '#111', [s * 0.05, 0.49, 0.235]); b.b('#7a2a22', 0, 0.38, 0.235, 0.08, 0.02, 0.01); },
  boot(b) { b.add(sph(1, 16, 12), '#5b3b25', [0.1, 0.1, 0], [0.27, 0.11, 0.12]).add(cyl(0.11, 0.12, 0.34, 16), '#5b3b25', [-0.09, 0.27, 0]).b('#2b1d14', 0.07, 0.02, 0, 0.5, 0.05, 0.24).add(tor(0.11, 0.025, 6, 18), '#7a5236', [-0.09, 0.44, 0], 1, [1.57, 0, 0]); for (let i = 0; i < 3; i++) b.b('#e9d9b0', 0.02 + i * 0.05, 0.24 - i * 0.03, 0.09, 0.09, 0.015, 0.02, [0, 0, -0.5]); for (const [x, y, r] of [[0.46, 0.3, 0.6], [0.5, 0.17, 0], [0.45, 0.04, -0.6]]) b.b('#ffd23a', x, y, 0, 0.12, 0.03, 0.03, [0, 0, r]); },
  grandpai(b) { b.add(sph(0.2, 18, 14), '#e6b08c', [0, 0.3, 0]).add(sph(1, 18, 10, 0, 6.2832, 0, Math.PI / 2), '#1f2126', [0, 0.36, -0.01], [0.215, 0.17, 0.215]).b('#1f2126', 0, 0.37, 0.22, 0.26, 0.03, 0.16); for (const s of [-1, 1]) b.add(sph(0.026, 8, 6), '#1c1614', [s * 0.07, 0.31, 0.185]); b.b('#7a3a30', 0, 0.2, 0.185, 0.1, 0.022, 0.02).add(cyl(0.05, 0.04, 0.16, 12), '#cfe8f2', [0.3, 0.13, 0.08]).add(cyl(0.013, 0.013, 0.1, 6), '#cfe8f2', [0.3, 0.02, 0.08]); },
  face(b) { b.b('#a8232c', 0, 0.3, 0, 0.5, 0.6, 0.06).b('#fff3d6', 0, 0.3, 0.035, 0.42, 0.52, 0.01).add(sph(1, 14, 10), '#5b3a24', [0, 0.33, 0.045], [0.11, 0.13, 0.02]).add(sph(1, 14, 10), '#5b3a24', [0, 0.1, 0.045], [0.18, 0.08, 0.02]); },
});
Object.assign(POSES, {
  guard(p, t) { p.La = p.Ra = -0.85; p.Lb = p.Rb = -2.0; p.Lz = p.Rz = 0.12; p.by = Math.abs(Math.sin(t * 5.5)) * 0.045; p.lx = -0.22; p.rx = 0.2; p.lk = p.rk = 0.25; p.tx = 0.1; p.tz = Math.sin(t * 2.7) * 0.05; p.lid = 0.3; p.fast = 22; },
  punch(p) { p.Ra = -1.6; p.Rb = -0.04; p.Rz = 0; p.La = -0.8; p.Lb = -2.1; p.ty = 0.65; p.tx = 0.22; p.lx = -0.5; p.rx = 0.45; p.lk = 0.3; p.open = 0.35; p.lid = 0.25; p.fast = 42; },
  punchlow(p) { p.Ra = -0.95; p.Rb = -0.15; p.Rz = 0; p.La = -0.8; p.Lb = -2.1; p.ty = 0.6; p.tx = 0.5; p.hy = 0.68; p.lx = -0.9; p.lk = 0.95; p.rx = 0.2; p.rk = 0.5; p.open = 0.35; p.fast = 42; },
  kickp(p) { p.rx = -1.65; p.rk = 0.1; p.lx = 0.12; p.tx = -0.32; p.La = -0.3; p.Ra = 0.4; p.Lz = p.Rz = 0.75; p.open = 0.5; p.fast = 42; },
  headhit(p) { p.tx = 0.62; p.nx = 0.75; p.La = p.Ra = 0.55; p.Lz = p.Rz = 0.4; p.lx = -0.5; p.rx = 0.4; p.lk = 0.4; p.fast = 42; },
  hurt(p, t) { p.tx = -0.4; p.nx = -0.45; p.La = -0.5; p.Ra = -0.3; p.Lz = p.Rz = 0.95; p.lx = -0.35; p.rx = 0.25; p.open = 0.85; p.lid = 0.05; p.tz = Math.sin(t * 22) * 0.06; p.fast = 34; },
  gutted(p, t) { p.tx = 0.72; p.nx = 0.1; p.La = p.Ra = -0.75; p.Lb = p.Rb = -1.5; p.Lz = p.Rz = -0.18; p.hy = 0.72; p.lx = p.rx = -0.55; p.lk = p.rk = 0.75; p.open = 0.8; p.lid = 0.05; p.by = Math.abs(Math.sin(t * 12)) * 0.03; p.fast = 30; },
  nuts(p, t) { p.tx = 0.6; p.nx = -0.25; p.La = p.Ra = -0.62; p.Lb = p.Rb = -0.35; p.Lz = p.Rz = -0.2; p.hy = 0.62; p.lx = p.rx = -0.75; p.lk = p.rk = 1.25; p.lz = p.rz = -0.12; p.open = 0.95; p.lid = 0; p.by = Math.max(0, Math.sin(t * 14)) * 0.06; p.fast = 32; },
  block(p) { p.La = p.Ra = -1.3; p.Lb = p.Rb = -2.25; p.Lz = p.Rz = -0.08; p.tx = 0.18; p.lid = 0.9; p.lx = -0.25; p.rx = 0.25; p.lk = 0.3; p.fast = 34; },
  blocklow(p) { p.La = p.Ra = -0.6; p.Lb = p.Rb = -0.7; p.Lz = p.Rz = -0.2; p.tx = 0.3; p.hy = 0.74; p.lx = p.rx = -0.4; p.lk = p.rk = 0.6; p.lid = 0.8; p.fast = 34; },
  chin(p) { p.Ra = -1.35; p.Rb = -0.55; p.open = 0.2; p.lid = 0.4; p.fast = 18; },
  gulp1(p) { p.Ra = -1.55; p.Rb = -2.05; p.nx = -0.42; p.tx = -0.12; p.open = 0.3; p.lid = 0.9; p.fast = 18; },
  fartp(p, t) { p.tx = 0.62; p.nx = -0.5; p.hy = 0.7; p.lx = p.rx = -0.62; p.lk = p.rk = 0.8; p.lz = p.rz = 0.16; p.La = p.Ra = -0.75; p.Lb = p.Rb = -0.5; p.lid = 0.85; p.by = Math.sin(t * 40) * 0.012; p.fast = 30; },
  rider(p, t) { p.lx = p.rx = -0.7; p.lk = p.rk = 0.9; p.lz = p.rz = 0.62; p.Ra = -2.7 + Math.sin(t * 14) * 0.35; p.Rz = 0.3; p.La = -1.0; p.Lb = -0.6; p.tx = 0.1 + Math.sin(t * 12) * 0.1; p.open = 0.8; p.lid = 0.1; p.fast = 26; },
});

const BLOW = [['punch', 'В ТАБЛО!', 'hurt', 1.72, 'hit'], ['punchlow', 'В ПЕЧЕНЬ!', 'gutted', 1.1, 'gut'], ['kickp', 'ПО ЯЙЦАМ!', 'nuts', 0.85, 'hit']], WHERE = [['mask', 'В табло', 'Башку'], ['drill', 'В печень', 'Печень'], ['balls', 'По яйцам', 'Яйца']];
const TOAST = ['ЗА ЛОШАДЕЙ!', 'ЗА ОСЛОВ!', 'ЗА ТЕХ, КТО НА РАБОТЕ!', 'ЕЩЁ ПО ОДНОЙ!', 'ПО КОНЯМ!', 'Я УМЕЮ ЛЕТАТЬ!'], HITS = ['ХУЯК!', 'НА!', 'ПОЛУЧАЙ!', 'ЕЩЁ!', 'БАМ!'];
const N = (h) => WHO[h].n;
export const FUN_ICONS = ['bagi', 'boot', 'grandpai', 'glove', 'shots', 'fart', 'lips', 'gym', 'mask', 'guts', 'balls', 'beer', 'face'];

export default function makeFun(X) {
  const { state, guys, roof, snd, say, word, cap, toast, puff, view, wait, put, hold, stroll, openRoom, ui, lock, busy, net, buzz, can, $, pick, share, catchUp, alarm, MINE, isDead, empty, online } = X, faces = {};
  let D = null, chain = Promise.resolve(), called = null, bag = null, shots = 0, opening = 0; const run = (f) => (chain = chain.then(f).catch((e) => console.warn(e))), send = (o) => net.send?.(o), tell = (k, o = {}) => { const m = { k, who: state.hero, to: null, v: 0, n: 0, room: state.view, ...o }; send({ t: 'fun', k, to: m.to, v: m.v, n: m.n }); return m; };
  const here = (h) => !!h && guys[h].at.room === state.view && guys[h].root.visible && !isDead(h), near = (h) => h !== state.hero && here(h), live = (h) => { const o = online()[h]; return !!o && !o.ghost; }, idleNow = () => !busy() && $('hi').hidden;
  // Поза на секунду, не отбирая человека у остальной игры
  function flick(u, pose, ms, ry) { const s = u.spot; if (!s || u.busy) return; const q = [...s]; q[3] = pose; if (ry !== undefined) q[4] = ry; u.spot = q; wait(ms).then(() => { if (u.spot === q) u.spot = s; }); }
  const at = (u, y, c, n, s, v, dx = 0) => { const p = u.root.position; puff(p.x + dx, p.y + y, p.z + 0.3, c, n, s, v); }, boom = (v, l = 0.35) => { view.sh = v; view.sht = l; }, sober = (u) => { clearTimeout(u.sob); u.sob = setTimeout(() => (u.S.drunk = 0), 60000); };
  // Общая сценка: люди заняты, кнопки спрятаны, в конце все по местам
  const wall = (x0, L, reach = 1.5) => { const k = state.view; if (!k) return []; const r = ROOMS[k], e = r.w / 2 - 0.5; let n = 0; return IDS.filter((h) => here(h) && !L.includes(guys[h]) && !guys[h].busy && Math.abs(guys[h].at.x - x0) < reach).map((h) => { const u = guys[h], was = u.spot, side = u.at.x < x0 || (k === 'gym' && x0 > 1) ? -1 : 1, x = k === 'gym' ? x0 + side * (2.4 + n * 0.7) : side * (e - n * 0.35); n++; u.walk = false; u.path = []; put(u, k, x, -0.45); u.lift = u.liftN = 0; hold(u, null); u.spot = [k, x, -0.45, 'idle', -side * 0.5, 0, null]; return () => { if (!was || state.view !== k || u.busy || u.spot?.[0] !== k) return; if (h === state.hero || !live(h)) stroll(u, was); }; }); };
  async function scene(L, f, mid = null) {
    if (busy()) return; lock(true); const was = L.map((u) => u.spot); L.forEach((u) => { u.busy = true; u.walk = u.leaving = false; u.path = []; u.then = null; u.lift = 0; u.hide = 0; hold(u, null); }); ui(); snd.warm(L[0].h); L[1] && snd.warm(L[1].h); const back = mid === null ? [] : wall(mid, L);
    try { await f(...L); } catch (e) { console.warn(e); }
    L.forEach((u, i) => { u.busy = false; u.lift = 0; for (const b of Object.values(u.forms || { a: u })) b.body.scale.set(1, 1, 1); hold(u, null); Object.assign(u.S, { wet: 0, soot: 0, sad: u.fk === 'weak' ? u.S.sad : 0 }); u.stay = true; u.spot = [u.at.room, u.at.x, u.at.z, 'idle', 0, 0]; if (u.h !== state.hero && !live(u.h) && was[i]?.[0] === u.at.room) stroll(u, was[i]); }); back.forEach((q) => q()); cap(''); lock(false); ui(); alarm(); catchUp();
  }
  const face2 = (A, B, gap, z = 0.5) => { const r = ROOMS[A.at.room], w = r.w / 2 - 0.5, side = A.at.x <= B.at.x ? -1 : 1, bx = clamp(B.at.x, -w + (side < 0 ? gap : 0), w - (side > 0 ? gap : 0)); put(B, r.k, bx, z); B.liftN = 0; B.S.pose = 'idle'; B.ryT = side * 1.2; return { x: bx + side * gap, side, z }; };
  async function come(A, to, sp = 0.6) { const d = Math.abs(A.at.x - to.x); A.path = [{ room: A.at.room, x: to.x, z: to.z }]; A.speed = Math.max(2.4, d / sp); await wait(Math.min(1400, (d / A.speed) * 1000 + 120)); A.path = []; A.at.x = to.x; A.at.z = to.z; A.ryT = -to.side * 1.2; }

  // Движение покадрово: f(k от 0 до 1)
  const glide = (sec, f) => new Promise((done) => { let t = 0; f(0); const s = { t: 0, ev: [], len: sec, second: true, crowd: [{ step(dt) { t = Math.min(sec, t + dt); f(t / sec); } }], end() { f(1); X.setSc(null); done(); } }; X.setSc(s); });
  // ─── вдвоём, без спроса ───
  const PAIR = {
    kick: (A, B) => scene([A, B], async () => { cap(`${N(A.h)} дал ${WHO[B.h].dat} пендель`); const q = face2(A, B, 0.95); B.ryT = -q.side * 1.2; await come(A, q); A.S.pose = 'guard'; await wait(200); A.S.pose = 'kickp'; snd.fx('swing'); await wait(170); snd.fx('hit'); word('ПЕНДЕЛЬ!'); boom(0.12); at(B, 0.95, '#ffe06a', 16, 0.05, 1.8); B.S.pose = 'panic'; B.lift = 0.55; const w = ROOMS[B.at.room].w / 2 - 0.45; B.path = []; const x1 = clamp(B.at.x - q.side * 1.15, -w, w), x0 = B.at.x; for (let i = 1; i <= 10; i++) { B.at.x = mix(x0, x1, i / 10); await wait(26); } B.lift = 0; A.S.pose = 'laugh'; await wait(180); B.S.pose = 'angry'; B.ryT = q.side * 1.2; say(B.h, 'hit'); await wait(1900); }),
  };
  // ─── попердеть: сразу, никого не останавливая ───
  function fart(m) { const u = guys[m.who]; if (!here(m.who) || u.busy) return; const big = m.v >= 88; flick(u, 'fartp', big ? 1100 : 650); snd.fx(big ? 'mega' : 'fart', { rate: 0.8 + (m.v % 50) / 100 }); const back = () => at(u, 0.75, '#9fd06a', big ? 40 : 14, big ? 0.17 : 0.1, big ? 2 : 0.9, -0.1); back(); if (big) { word('ПИЗДАНУЛ!'); boom(0.16, 0.6); setTimeout(back, 250); }
    const L = IDS.filter((h) => h !== m.who && here(h) && !guys[h].busy); for (const h of L) { const g = guys[h].S; setTimeout(() => (g.green = 0.9), 350); setTimeout(() => (g.green = 0), big ? 3200 : 1500); if (big) flick(guys[h], 'sick', 2200); } if (L.length && (big || m.v % 3 === 0)) setTimeout(() => here(L[0]) && say(pick(L), 'poop'), 800); }

  // ─── груша ───
  const pear = ROOMS.gym.bag, mug = new THREE.Group(), PX = 2.36, PZ = -0.12, ph = { S: { talk: 0 }, root: { visible: true }, head: new THREE.Object3D() }; mug.position.set(0, -1.02, 0); pear.add(mug); ph.head.position.set(0, 0.15, 0.1); mug.add(ph.head); const shown = {};
  const photoOf = (h) => (faces[h] ||= PHOTO.f(h)), img = (h) => (X.IC['f_' + h] ||= photoOf(h).image.toDataURL());
  function hang(h) { for (const k in shown) shown[k].visible = k === h; if (!h || shown[h]) return; const g = (shown[h] = new THREE.Group()), t = photoOf(h), pl = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.65), new THREE.MeshBasicMaterial({ map: t })); pl.position.set(0, 0, 0.275); const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.57, 0.7), new THREE.MeshBasicMaterial({ color: '#ffe9b8' })); fr.position.set(0, 0, 0.268); g.add(fr, pl); plate(g, 0.8, 0.17, [0, -0.44, 0.28], (c, w, H) => { c.fillStyle = '#ffe04a'; c.beginPath(); c.roundRect(2, 2, w - 4, H - 4, 8); c.fill(); c.fillStyle = '#23130c'; c.textAlign = 'center'; c.font = '900 25px Arial'; c.fillText(N(h).toUpperCase(), w / 2, H / 2 + 9, w - 12); }, { lit: true, px: 190 }); mug.add(g); }
  const DIR = 1.25; function stance(u) { u.stay = true; u.walk = false; u.path = []; put(u, 'gym', PX, PZ); u.spot = ['gym', PX, PZ, 'guard', DIR, 0]; hold(u, null); }
  function blow(m) {
    if (state.view !== 'gym' || !m.to || pear.userData.torn) return; hang(m.to); snd.warm(m.to); const u = guys[m.who]; if (u.busy) return; if (m.who !== state.hero) { if (Math.abs(u.at.x - PX) > 0.05 || u.spot?.[3] !== 'guard') stance(u); clearTimeout(u.bagT); u.bagT = setTimeout(() => { u.spot = ['gym', u.at.x, u.at.z, 'idle', 0, 0]; }, 5000); }
    const k = m.v % 3, P = ['punch', 'kickp', 'headhit'][k]; flick(u, P, 260, DIR); snd.fx('swing'); u.S.mad = 1; clearTimeout(u.madT); u.madT = setTimeout(() => (u.S.mad = 0), 1500);
    wait(90).then(() => { if (state.view !== 'gym') return; pear.userData.v = (pear.userData.v || 0) + [3.0, 4.2, 2.6][k]; snd.fx('hit', { rate: [1.05, 0.82, 0.95][k] }); buzz('light'); const p = pear.getWorldPosition(V(0, 0, 0)); puff(p.x - 0.2, p.y - 1.05, 0.25, '#ffe06a', 9, 0.05, 1.7); if (m.n % 5 === 0) word(HITS[(m.n / 5) % HITS.length | 0]);
      if (m.n && m.n % 20 === 0) { pear.userData.torn = 1; word('ПОРВАЛ!'); snd.fx('crash'); boom(0.2, 0.6); for (let i = 0; i < 3; i++) puff(p.x, p.y - 1 - i * 0.2, 0.2, '#d9b36a', 26, 0.07, 2.2); pear.visible = false; wait(1700).then(() => { pear.visible = true; pear.userData.torn = 0; pear.userData.w = 0.5; snd.fx('clank'); }); }
      if (m.n % 4 === 1) say(m.to, 'hit', { n: 'Груша ' + X.gent(m.to), u: ph }); });
  }

  // ─── крыша: Кузьмич наливает ───
  async function drink(m) {
    const A = guys[m.who], n = clamp(m.n, 1, 6); if (state.view !== 'roof') return;
    await scene([A], async () => {
      const host = { pose: 'chin', drunk: (n - 1) / 7 }; roof.set({ host }); cap(`${N(m.who)} бухает с Кузьмичом. Рюмка ${n}`); if (A.at.room !== 'roof') put(A, 'roof', 2.6, 0.8); await come(A, { x: 0.32, z: 0.8, side: 1 }, 0.7); hold(A, 'beer'); A.S.pose = 'chin'; A.S.drunk = (n - 1) / 6; word(TOAST[n - 1]); snd.fx('clink'); at(A, 1.35, '#cfe8f2', 8, 0.04, 1.2, -0.45); await wait(750); A.S.pose = host.pose = 'gulp1'; snd.fx('gulp'); await wait(850); A.S.drunk = n / 6; host.drunk = n / 7; host.pose = 'idle'; A.S.pose = 'idle'; sober(A);
      if (n === 3 || n === 4) { snd.fx('burp'); word('БЭ-Э-Э!'); at(A, 1.7, '#cfe06a', 10, 0.08, 1.1); await wait(500); }
      if (n < 5) { say(m.who, 'idle'); A.S.pose = 'round'; await wait(1900); }
      if (n === 5) { hold(A, null); host.pose = 'laugh'; cap(`${N(m.who)} катается на осле Кузьмича`); snd.fx('rooster'); A.S.pose = 'rider'; word('И-ГО-ГО!'); let q0 = 0; await glide(4.2, (p) => { const k = p * 2.999, q = Math.floor(k), f = k - q, dir = q % 2 ? -1 : 1, x = dir > 0 ? mix(-2.7, 2.7, f) : mix(2.7, -2.7, f); roof.set({ ride: { i: 2, x, dir } }); A.at.x = x - dir * 0.05; A.at.z = 0.55; A.ryT = dir * 1.4; A.lift = A.liftN = 0.12; if (q !== q0) { q0 = q; if (q === 1) { word('ТПРУ!'); snd.fx('goat'); } } }); roof.set({ ride: null }); A.lift = 0; A.S.pose = 'dead'; snd.fx('plop'); word('СЛЕЗАЙ!'); await wait(900); A.S.pose = 'laugh'; say(m.who, 'prank'); await wait(1700); }
      if (n === 6) {   // разбегается по крыше в сторону двора и летит туда; камера за ним
        const R0 = ROOMS.roof, Y0 = ROOMS.yard, X1 = -4.5, XL = Y0.x - 0.4 - R0.x, down = Y0.y - R0.y, me = m.who === state.hero, eye = (x, y) => { view.tx = R0.x + x; view.ty = y; view.x += (view.tx - view.x) * 0.25; view.y += (y - view.y) * 0.25; }, ty = view.ty, ty2 = Y0.y + (ty - R0.y);
        hold(A, null); host.pose = 'laugh'; cap(`${N(m.who)} решил полетать`); await come(A, { x: 2.3, z: 1.4, side: 1 }, 0.8); A.ryT = -1.4; A.S.pose = 'squats'; await wait(650); word('Я ПОЛЕТЕЛ!'); snd.fx('whistle');
        A.S.pose = 'run'; await glide(1.5, (k) => { A.at.x = mix(2.3, X1, k * (0.4 + 0.6 * k)); A.at.z = 1.4; A.ryT = -1.45; eye(Math.min(0, A.at.x), ty); });
        A.S.pose = 'panic'; snd.fx('swing'); await glide(1.35, (k) => { A.at.x = mix(X1, XL, k); A.at.z = mix(1.4, 0.55, k); A.ryT = 0.2; A.lift = A.liftN = Math.sin(Math.min(1, k * 2) * Math.PI) * 0.9 * (1 - k) + down * k * k; eye(A.at.x, mix(ty, ty2, k * k)); });
        put(A, 'yard', XL + R0.x - Y0.x, 0.55); A.lift = A.liftN = 0; A.S.drunk = 0; A.S.pose = 'dead'; A.ryT = 0.5; if (me) openRoom('yard', true); snd.fx('crash'); word('ШМЯК!'); cap(`${N(m.who)} упал с крыши. Протрезвел`); boom(0.28, 0.7); if (me) buzz('heavy'); at(A, 0.3, '#b8996a', 40, 0.12, 2.4); await wait(1100); say(m.who, 'boom'); await wait(2000); A.S.pose = 'floor'; await wait(700); if (!me) X.refocus();
      }
    });
  }

  // ─── махач ───
  let black = {}; const paint = () => { for (const h of IDS) { const v = !!black?.[h]; for (const f of [guys[h], ...Object.values(guys[h].forms || {})]) { f.extra.eye.visible = v; f.wear.visible = !v; } } };
  // Пакости кончились — вкладка «Хуйня» открывается сама; появились — сама и закрывается. Выбрал вкладку руками — не трогаем
  const turn = () => { if (empty()) { if (!state.fun) state.fun = state.auto = true; } else if (state.auto) state.fun = state.auto = false; };
  const stuck = () => !!D?.me && state.view === 'yard', FX = 0.92;
  function place(d) { wall(0, [guys[d.a], guys[d.b]], 1.9); [[d.a, -FX, 1], [d.b, FX, -1]].forEach(([h, x, s]) => { const u = guys[h]; u.busy = true; u.walk = u.leaving = false; u.stay = true; hold(u, null); put(u, 'yard', x, 0.5); u.lift = u.liftN = 0; u.S.drunk = 0; u.S.pose = 'guard'; u.ryT = s * 1.2; u.spot = ['yard', x, 0.5, 'idle', 0, 0]; }); }
  function release(why) { if (!D) return; const d = D.d; D = null; paint(); for (const h of [d.a, d.b]) { const u = guys[h]; u.busy = false; u.S.mad = 0; u.key = null; if (state.view !== 'yard') u.stay = false; } if (why) toast(why, 4000); ui(); alarm(); catchUp(); }
  async function enter() { for (let i = 0; !idleNow() && i < 300; i++) await wait(100); if (!D) return; if (state.view !== 'yard') openRoom('yard', true); place(D.d); share(); cap(`${N(D.d.a)} против ${acc(D.d.b)}`); word('ПОГНАЛИ!'); snd.fx('whistle'); snd.warm(D.d.a); snd.warm(D.d.b); buzz('heavy'); ui(); await wait(1300); cap(''); }
  function onDuel(m) {
    const d = m.d; if (m.ev === 'go') { D = { d, me: can() && [d.a, d.b].includes(state.hero), hit: null, guard: null, sent: d.ready.includes(state.hero), at: Date.now() }; $('call').hidden = true; called = null; if (D.me) run(enter); else { if (state.view === 'yard') run(enter); else if (!m.again) toast(`${N(d.a)} и ${N(d.b)} пошли пиздиться во двор`, 4000); } return; }
    if (!D) D = { d, me: false, at: Date.now() }; D.at = Date.now(); if (m.ev === 'pick') { D.d = d; return ui(); }
    run(async () => { if (!D) return; if (state.view !== 'yard') { release(m.end ? result(m) : ''); return; } for (let i = 0; busy() && i < 100; i++) await wait(100); lock(true); ui(); place(d); if (m.ev === 'flee') { const u = guys[m.who], w = guys[m.win]; word('СЪЕБАЛСЯ!'); cap(result(m)); snd.fx('whistle'); u.path = [{ room: 'yard', x: 3.1, z: 0.4 }]; u.speed = 5; w.S.pose = 'laugh'; say(m.win, 'prank'); await wait(2200); } else await round(m); cap(''); lock(false); if (m.end) { share(); release(); } else if (D) { Object.assign(D, { d, hit: null, guard: null, sent: false, at: Date.now() }); ui(); } });
  }
  const result = (m) => (m.ev === 'flee' ? `${N(m.who)} съебался. Зассал` : m.win ? `${N(m.win)} отпиздил ${acc(m.win === m.d.a ? m.d.b : m.d.a)} ${Math.max(m.d.sa, m.d.sb)}:${Math.min(m.d.sa, m.d.sb)}` : `${N(m.d.a)} и ${N(m.d.b)} отпиздили друг друга. Ничья`);
  async function round({ d, h, end, win }) {
    const go = async (u, v, [hit, ], [, guard], ok) => {
      if (hit < 0) { u.S.pose = 'sleep'; u.S.pose = 'headhit'; word('ЗАСНУЛ!'); snd.fx('snore'); await wait(900); u.S.pose = 'guard'; return; }
      const [pose, w, pain, y, fx] = BLOW[hit], s = u.at.x < v.at.x ? 1 : -1; u.S.mad = 1; u.S.pose = 'throwx'; v.S.pose = 'guard'; await wait(260); if (!ok) v.S.pose = guard ? 'blocklow' : 'block'; u.at.x += s * 0.5; u.S.pose = pose; snd.fx('swing'); await wait(130);
      if (ok) { snd.fx(fx === 'gut' ? 'hit' : fx, { rate: hit === 2 ? 1.25 : 0.9 }); v.S.pose = pain; v.at.x += s * 0.14; at(v, y, '#ffe06a', 24, 0.06, 2.2, -s * 0.15); boom(0.2, 0.4); word(w); buzz('heavy'); } else { snd.fx('clank'); at(v, y, '#cfd8e2', 10, 0.05, 1.4, -s * 0.3); word('ЗАКРЫЛСЯ!'); buzz('light'); }
      await wait(320); if (ok && Math.random() < 0.6) say(v.h, 'hit'); await wait(750); u.at.x -= s * 0.5; if (ok) v.at.x -= s * 0.14; u.S.pose = v.S.pose = 'guard'; await wait(260);
    };
    const A = guys[d.a], B = guys[d.b]; cap(`Раунд ${h.r}`); await wait(350); await go(A, B, h.a, h.b, h.ha); await go(B, A, h.b, h.a, h.hb); cap(`${N(d.a)} ${d.sa} : ${d.sb} ${N(d.b)}`); if (!end) return void (await wait(500));
    await wait(700); const lose = win ? [win === d.a ? B : A] : [A, B], W = win && guys[win]; for (const u of lose) { u.S.pose = 'dead'; u.S.mad = 0; u.extra.eye.visible = true; u.wear.visible = false; at(u, 0.4, '#b8996a', 26, 0.1, 2); } snd.fx('crash'); boom(0.25, 0.6); word(win ? 'НОКАУТ!' : 'ОБА ЛЕЖАТ!'); cap(result({ d, win })); await wait(900); if (W) { W.S.pose = 'flex'; snd.fx('crowd'); at(W, 1.9, '#ffe06a', 26, 0.06, 2); await wait(400); say(win, 'prank'); } else say(d.a, 'hit'); await wait(3000); lose.forEach((u) => (u.S.pose = 'floor')); await wait(500);
  }
  function choose(k, i) { if (!D?.me || D.sent || busy()) return; D[k] = i; buzz('light'); if (D.hit !== null && D.guard !== null) { D.sent = true; D.at = Date.now(); send({ t: 'hit', hit: D.hit, guard: D.guard }); } ui(); }
  // Рядом живой игрок — сразу отдельная плашка, что можно сделать именно с ним
  const same = (h) => { const o = online()[h]; return !!o && !o.ghost && o.room === state.view && !isDead(h); }, pal = () => (!state.view || !can() || state.mode || state.showing || stuck() || state.over ? null : same(state.vic) ? state.vic : IDS.find((h) => h !== state.hero && same(h)) || null);
  function strip() { const e = $('duo'), h = pal(); e.hidden = !h; if (!h) return null; e.classList.toggle('busy', busy()); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = `<b>${N(h)} сейчас в игре</b>` + [['fight', 'glove', 'Попиздиться'], ['fart', 'fart', 'Попердеть'], ['kick', 'boot', 'Пендель']].map(([k, i, n]) => `<button data-f="${k}:${h}"><img alt="" src="${X.IC[i]}">${n}</button>`).join(''); buzz('light'); } return h; }
  const sleepy = () => D?.sent && Date.now() - D.at > 16000;

  // ─── приглашения ───
  const CALL = { fight: ['зовёт попиздиться во двор', 'Пошли выйдем', 'Не, я ссу'] }; let asked = 0;
  function ask(k, to) { if (!live(to)) return toast(`${N(to)} не в игре. Кто играет, видно сверху`, 3500); if (D) return toast('Во дворе уже пиздятся. Подожди', 3500); if (Date.now() - asked < 2500) return; asked = Date.now(); send({ t: 'ask', k, to }); toast(`Позвал ${acc(to)} попиздиться. Ждём, не зассыт ли`, 4000); }
  function ring() { const e = $('call'), c = called; if (c && (!live(c.who) || Date.now() - c.at > 110000 || D)) called = null; e.hidden = !called || busy() || !$('hi').hidden || state.showing; if (!called) return; $('callT').textContent = `${N(called.who)} ${CALL[called.k][0]}`; $('callY').textContent = CALL[called.k][1]; $('callN').textContent = CALL[called.k][2]; }
  $('duo').onclick = (e) => { const b = e.target.closest('button'); if (b && !busy()) press(b.dataset.f); };
  $('callY').onclick = () => { if (!called) return; send({ t: 'yes', k: called.k, who: called.who }); called = null; ring(); }; $('callN').onclick = () => { if (!called) return; send({ t: 'nope', who: called.who }); called = null; ring(); };
  const NO = { gone: (n) => `${n} уже вышел из игры`, busy: () => 'Во дворе уже пиздятся. Подожди', late: (n) => `Поздно: ${n} уже не ждёт`, nope: (n) => `${n} зассал` };
  setInterval(() => { ring(); if (!D) return; if (Date.now() - D.at > 160000) return release('Не срослось. Разошлись'); if (D.me && D.sent && sleepy() && !$('items').querySelector('[data-f=wake]')) ui(); }, 1000);

  const PLAY = { fart, bag: blow, roof: (m) => run(() => drink(m)) };
  function show(m) { if (state.view !== m.room) return; if (PLAY[m.k]) return PLAY[m.k](m); if (PAIR[m.k] && m.to && here(m.to) && here(m.who) && !busy()) PAIR[m.k](guys[m.who], guys[m.to]); }

  // ─── кнопки ───
  const B = (f, i, n, c = '') => `<button data-f="${f}" class="${c}"><img alt="" src="${X.IC[i] || i}">${n}</button>`;
  function grid() {
    const k = state.view, me = state.hero; if (k === 'gym' && state.mode === 'face') return IDS.filter((h) => h !== me).map((h) => B('face:' + h, img(h), N(h), bag?.to === h ? 'set' : ''));
    if (state.mode === 'bag') return [B('hit:0', 'glove', 'Рукой'), B('hit:1', 'boot', 'С ноги'), B('hit:2', 'mask', 'Башкой'), B('faces', 'face', 'Другую рожу')];
    if (k === 'roof') return [B('shot', 'shots', shots % 6 ? 'Ещё рюмку' : 'Рюмку с Кузьмичом')];
    return k ? [] : [B('bag', 'bagi', 'Пиздить грушу'), B('goroof', 'grandpai', 'Бухать с Кузьмичом')];
  }
  function panel() {   // true — нарисовали своё
    if (state.auto && !empty()) state.fun = state.auto = false; const k = state.view, it = $('items'), tray = $('tray'), f = $('fun'); if (!strip()) $('duo').dataset.h = ''; if (!can() || state.showing) { f.hidden = true; return false; }
    const duel = stuck(), out = k === 'roof' || k === 'yard', dead = state.vic && isDead(state.vic), on = duel || state.mode || out || (state.fun && !k), P = $('pocket'), solo_ = duel || state.mode; f.hidden = busy() || (!!k && !solo_); f.textContent = duel ? 'Съебаться' : state.mode ? 'Хватит пиздить' : 'Хуйня'; f.classList.toggle('on', on && !solo_); P.classList.toggle('on', !on); tray.classList.toggle('funny', !!on && !duel); it.classList.toggle('duel', duel); if (state.pocket) { P.hidden = busy() || !!dead || out || !!state.mode; P.textContent = `Пакости: ${state.pocket.n}`; } if (!on) return false;
    tray.classList.remove('slim'); it.classList.remove('spent', 'six', 'eight'); $('more').hidden = true; if (solo_) { $('vic').hidden = true; $('home').hidden = true; } let html;
    if (duel) { const foe = D.d.a === state.hero ? D.d.b : D.d.a, r = D.d.ready.includes(foe), my = D.d.a === state.hero ? D.d.sa : D.d.sb, his = D.d.a === state.hero ? D.d.sb : D.d.sa; $('hint').textContent = busy() ? 'Пиздимся…' : D.sent ? (sleepy() ? `${N(foe)} завис` : `Ждём, пока ${N(foe)} решится`) : `Счёт ${my}:${his}. Выбери, куда бить и что закрыть${r ? `. ${N(foe)} уже выбрал` : ''}`; const row = (t, key, j) => `<b>${t}</b>` + WHERE.map((w, i) => B(`${key}:${i}`, ['mask', 'guts', 'balls'][i], w[j], D[key] === i ? 'set' : '')).join(''); html = D.sent && sleepy() ? B('wake', 'glove', 'Ёбнуть спящего', 'own') : row('Куда бить', 'hit', 1) + row('Что закрыть', 'guard', 2); }
    else { const E = empty(); $('hint').textContent = busy() ? 'Погнали…' : state.mode === 'face' ? 'Чью рожу вешаем на грушу?' : state.mode === 'bag' ? `Пизди ${acc(bag.to)}, он не узнает. Ударов: ${bag.n}` : k === 'yard' ? 'Двор. Сюда выходят пиздиться' : k === 'roof' ? (shots % 6 ? `Выпито: ${shots % 6}. На шестой Кузьмич не отвечает` : 'Кузьмич не против компании') : (E ? 'Пакости кончились. ' : '') + 'Просто так, не пакость'; html = grid().join(''); }
    if (it.dataset.k !== html) { it.dataset.k = html; it.innerHTML = html; } return true;
  }
  function press(f) {
    if (!can()) return; const [k, x] = f.split(':'), v = WHO[x] && k !== 'face' ? x : state.vic, i = +x; if (D?.me && state.view === 'yard') { if (k === 'wake') { send({ t: 'wake' }); D.at = Date.now(); return ui(); } return k === 'hit' || k === 'guard' ? choose(k, i) : undefined; } if (busy()) return; buzz('light');
    if (k === 'fart') { if (Date.now() - opening < 450) return; opening = Date.now(); return show(tell('fart', { v: Math.floor(Math.random() * 100) })); }
    if (k === 'goroof') { shots = 0; return openRoom('roof'); }
    if (k === 'shot') { shots = (shots % 6) + 1; return show(tell('roof', { n: shots })); }
    if (k === 'bag' || k === 'faces') { if (state.view !== 'gym') openRoom('gym'); state.mode = 'face'; X.focus(2.6); const u = MINE(); stance(u); wall(PX, [u], 3); share(); return ui(); }
    if (k === 'face') { bag = { to: x, n: 0 }; hang(x); snd.warm(x); state.mode = 'bag'; X.focus(2.6); return ui(); }
    if (k === 'hit' && state.mode === 'bag') { if (Date.now() - opening < 210 || pear.userData.torn) return; opening = Date.now(); bag.n++; blow(tell('bag', { to: bag.to, v: i, n: bag.n })); $('hint').textContent = `Пизди ${acc(bag.to)}, он не узнает. Ударов: ${bag.n}`; return; }
    if (!v || isDead(v)) return; if (k === 'fight') return ask(k, v); if (PAIR[k]) { if (!near(v)) return toast(`${N(v)} не здесь`); return show(tell(k, { to: v })); }
  }
  function leaveBag() { if (!state.mode) return; state.mode = null; const u = MINE(); if (u && !u.busy && u.at.room === 'gym') { u.spot = ['gym', u.at.x, 0.5, 'idle', 0, 0]; stroll(u, ['gym', 1.4, 0.6, 'idle', 0, 0]); share(); } }
  $('fun').onclick = () => { if (busy()) return; buzz('light'); if (stuck()) { send({ t: 'flee' }); return; } if (state.mode) { leaveBag(); state.fun = true; return ui(); } state.fun = true; state.auto = false; ui(); };
  $('pocket').onclick = () => { if (busy()) return; if (state.fun && !state.view) { buzz('light'); state.fun = state.auto = false; return ui(); } X.getMore(); };
  return { turn, panel, press, stuck, ring, leaveBag, get duel() { return D; }, get called() { return called; }, show, onDuel,
    best(L) { return L.find(same); },
    room(k) { if (k !== 'gym') state.mode = null; roof.set({ host: k === 'roof' ? { pose: 'idle', drunk: 0 } : null, ride: null }); if (k !== 'roof') shots = 0; turn(); if (k === 'yard' && D && !D.me) run(async () => { if (D && state.view === 'yard') { place(D.d); ui(); } }); else if (k !== 'yard' && D && !D.me) for (const h of [D.d.a, D.d.b]) guys[h].busy = false; },
    eyes(e) { black = e; if (!D) paint(); },
    on(m) { if (m.t === 'fun') { if (m.m.who !== state.hero) show(m.m); return true; } if (m.t === 'duel') { onDuel(m); return true; } if (m.t === 'ask') { called = { who: m.who, k: m.k, at: Date.now() }; if (can()) { buzz('heavy'); snd.fx('whistle'); } ring(); return true; } if (m.t === 'no') { toast(NO[m.why]?.(N(m.who), m.k) || 'Не вышло', 4000); return true; } if (m.t === 'open') { if (D?.me) { const t = D.at; setTimeout(() => D && D.at === t && release('Пока связи не было, всё закончилось'), 4000); } return true; } return false; } };
}
