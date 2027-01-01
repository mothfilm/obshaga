// Тела умерших: валяются в своей хате, живые наряжают, моют и пересаживают. Нигде не считается: ни карман, ни рейтинг.
import * as THREE from 'three';
import { V, Bake, sph, cyl, tor, taper, lathe, rr, reseed } from './kit.js';
import { WHO, IDS } from './who.js';
import { buildGuy, POSES } from './guy.js';
import { MODELS } from './things.js';
import { ROOMS } from './house.js';

const PLAIN = { hat: null, hatText: null, open: 0, bare: 0, ink: 0, skinArt: null, print: null, hood: 0, chain: null, pendant: 0, belly: 0, shorts: 0 };
const dots = (bg, L) => (g) => { g.fillStyle = bg; g.fillRect(0, 0, 128, 128); L.forEach((c, i) => { for (let k = 0; k < 5; k++) { g.fillStyle = c; g.beginPath(); g.arc((i * 43 + k * 53) % 128, (i * 31 + k * 37) % 128, 10, 0, 7); g.fill(); } }); };
const webs = (g) => { g.fillStyle = '#c4202c'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#3a0a10'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.beginPath(); g.moveTo(64, 60); g.lineTo(64 + Math.cos(a) * 100, 60 + Math.sin(a) * 100); g.stroke(); } for (let r = 16; r < 100; r += 15) { g.beginPath(); g.arc(64, 60, r, 0, 7); g.stroke(); } g.fillStyle = '#111'; g.beginPath(); g.ellipse(64, 60, 7, 12, 0, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 4; for (const s of [-1, 1]) for (const y of [-16, -5, 6, 17]) { g.beginPath(); g.moveTo(64, 60 + y / 3); g.lineTo(64 + s * 19, 60 + y); g.lineTo(64 + s * 24, 60 + y * 2); g.stroke(); } };
const wig = (b) => { reseed(12); for (const s of [-1, 1]) for (let i = 0; i < 15; i++) b.add(sph(rr(0.2, 0.32), 9, 7), ['#f0572a', '#ff8a2a', '#e8402a'][i % 3], [s * rr(0.72, 1.12), rr(-0.15, 0.75), rr(-0.55, 0.25)]); };
const santaHat = (b, y = 0) => { b.add(taper([V(0, 0.5 + y, -0.05), V(0.05, 1.1 + y, -0.08), V(0.4, 1.5 + y, -0.05), V(0.85, 1.25 + y, 0.05)], (t) => 0.86 * (1 - t) + 0.08, { seg: 12, rad: 20 }), '#c8202c'); b.add(tor(0.86, 0.15, 9, 28), '#fbf7f0', [0, 0.52 + y, -0.05], 1, [1.45, 0, 0]).add(sph(0.19, 12, 9), '#fbf7f0', [0.9, 1.16 + y, 0.06]); };
const veil = (b) => { b.add(sph(1, 26, 14, 2.75, 3.93, 0, 2.3), '#fdfbff', [0, 0.1, -0.1], [1.1, 1.16, 1.2]); reseed(8); for (let i = 0; i < 9; i++) { const a = -1.3 + (i / 8) * 2.6; b.add(sph(0.13, 9, 7), i % 2 ? '#ff7fa6' : '#ffd0de', [Math.sin(a) * 0.9, 0.86 - Math.abs(a) * 0.16, Math.cos(a) * 0.62]); } };
const straw = (b, y = 0.52) => b.add(lathe([[0.001, 0.62], [0.66, 0.6], [0.76, 0.5], [0.86, 0.02], [0.92, -0.02], [1.5, -0.03], [1.52, 0.02], [0.9, 0.04]], 30), '#e2cfa0', [0, y, -0.05], [1, 1, 1.08], [-0.1, 0, 0]).add(cyl(0.83, 0.87, 0.15, 28, true), '#e0559a', [0, y + 0.13, -0.05], [1.01, 1, 1.09], [-0.1, 0, 0]);
// Наряды: n — кнопка, i — картинка, alt — во что превращается
export const FITS = {
  clown: { n: 'Клоун', i: 'bClown', alt: { ...PLAIN, cut: 'none', glasses: null, shirt: '#f4d23a', sleeve: 1, print: dots('#f4d23a', ['#d8333a', '#2f7fd0', '#38a55a']), pants: '#d8333a', shoe: '#2f7fd0', sock: '#ffffff', topper: (b, { on, nz }) => { wig(b); b.add(sph(0.24, 16, 12), '#e8202c', [0, -0.17, nz + 0.2]); for (const s of [-1, 1]) b.add(sph(1, 12, 9), '#e8202c', on(s * 0.42, -0.34, 0.0).toArray(), [0.13, 0.13, 0.04]); }, torso: (b) => { for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; b.add(sph(0.085, 9, 7), i % 2 ? '#ffffff' : '#2f7fd0', [Math.sin(a) * 0.24, 0.75, Math.cos(a) * 0.2]); } for (const y of [0.18, 0.4, 0.6]) b.add(sph(0.05, 9, 7), '#d8333a', [0, y, 0.29]); } } },
  santa: { n: 'Дед Мороз', i: 'bSanta', alt: { ...PLAIN, cut: 'short', shirt: '#c8202c', sleeve: 1, pants: '#c8202c', shoe: '#1c1c20', beard: 2.2, goat: 0, stache: 1.3, hair: '#efece6', hair2: '#ffffff', brow: '#f4f2ec', topper: (b) => santaHat(b), torso: (b) => { b.add(tor(0.325, 0.045, 8, 24), '#1c1c20', [0, 0.1, 0], [1, 0.8, 1], [1.57, 0, 0]).b('#e8c04a', 0, 0.1, 0.28, 0.13, 0.11, 0.04); for (const y of [0.24, 0.36, 0.48, 0.6]) b.add(sph(0.06, 9, 7), '#fbf7f0', [0, y, 0.255]); } } },
  bride: { n: 'Невеста', i: 'bBride', alt: { ...PLAIN, glasses: null, shirt: '#fdfbff', pants: '#f3e6ea', shoe: '#ffffff', topper: veil, torso: (b) => { b.add(lathe([[0.3, 0.14], [0.36, 0.02], [0.52, -0.14], [0.68, -0.34], [0.66, -0.36], [0.28, 0.1]], 28), '#fdfbff'); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; b.add(sph(0.06, 8, 6), '#ffd7e2', [Math.sin(a) * 0.67, -0.34, Math.cos(a) * 0.67]); } b.add(tor(0.32, 0.03, 7, 24), '#ff9dbb', [0, 0.14, 0], [1, 0.8, 1], [1.57, 0, 0]); } } },
  spider: { n: 'Человек-паук', i: 'bSpider', alt: { ...PLAIN, skin: '#c4202c', cut: 'none', stubble: 0, ear: null, watch: null, neckInk: 0, shirt: '#c4202c', sleeve: 1, print: webs, pants: '#24449c', shoe: '#c4202c', sock: '#c4202c', brace: 0, topper: (b, { on }) => { for (const s of [-1, 1]) b.add(sph(1, 18, 12), '#15151a', on(s * 0.32, 0.1, 0.06).toArray(), [0.27, 0.23, 0.09], [0, s * 0.3, s * 0.35]).add(sph(1, 18, 12), '#f6f8fa', on(s * 0.32, 0.1, 0.11).toArray(), [0.21, 0.17, 0.08], [0, s * 0.3, s * 0.35]); } , glasses: null } },
  beach: { n: 'В отпуск', i: 'bBeach', alt: { ...PLAIN, shirt: '#24a0a8', print: dots('#24a0a8', ['#ffd23a', '#ff7a9a', '#f6fbe8']), pants: '#ff8a3a', shorts: 1, shoe: '#f4f0e4', sock: '#ffffff', glasses: { frame: '#e0559a', lens: '#15181c', op: 0.95 }, topper: (b) => straw(b), torso: (b) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; b.add(sph(0.075, 9, 7), ['#ff5f8f', '#ffd23a', '#ffffff'][i % 3], [Math.sin(a) * 0.25, 0.66 - Math.cos(a) * 0.12, Math.cos(a) * 0.25 + 0.02]); } } } },
};
export const FIT = Object.keys(FITS), SEATS = 4;
// Картинки для кнопок
Object.assign(MODELS, {
  bClown(b) { wig(b); b.add(sph(0.8, 20, 14), '#f7d9c6').add(sph(0.26, 14, 10), '#e8202c', [0, -0.05, 0.82]); for (const s of [-1, 1]) b.add(sph(0.12, 10, 8), '#111', [s * 0.3, 0.25, 0.7]); b.add(tor(0.36, 0.07, 7, 16, Math.PI), '#e8202c', [0, -0.25, 0.66], 1, [0.3, 0, Math.PI]); },
  bSanta(b) { santaHat(b, -0.5); }, bBride(b) { b.add(sph(0.85, 20, 14), '#f7d9c6', [0, 0, 0.1]); veil(b); for (const s of [-1, 1]) b.add(sph(0.1, 10, 8), '#111', [s * 0.3, 0.1, 0.88]); b.add(sph(1, 10, 8), '#e0355a', [0, -0.35, 0.86], [0.18, 0.08, 0.08]); },
  bSpider(b) { b.add(sph(1, 24, 18), '#c4202c', [0, 0, 0], [0.85, 1.05, 0.85]); for (const s of [-1, 1]) b.add(sph(1, 16, 12), '#15151a', [s * 0.33, 0.15, 0.7], [0.29, 0.25, 0.14], [0, s * 0.35, s * 0.4]).add(sph(1, 16, 12), '#f6f8fa', [s * 0.33, 0.15, 0.77], [0.22, 0.18, 0.13], [0, s * 0.35, s * 0.4]); },
  bBeach(b) { straw(b, 0.1); for (const s of [-1, 1]) b.add(cyl(0.3, 0.3, 0.08, 20), '#15181c', [s * 0.36, -0.22, 1.05], 1, [1.57, 0, 0]).add(tor(0.31, 0.05, 7, 20), '#e0559a', [s * 0.36, -0.22, 1.08]); },
  bOwn(b) { b.b('#6a8fd0', 0, 0.3, 0, 0.62, 0.72, 0.2); for (const s of [-1, 1]) b.b('#6a8fd0', s * 0.42, 0.5, 0, 0.36, 0.24, 0.19, [0, 0, -s * 0.55]); b.add(tor(0.14, 0.035, 7, 18), '#3f5f9a', [0, 0.65, 0.05], [1, 0.8, 1]); },
  bWash(b) { b.b('#f7c83a', 0, 0.2, 0, 0.8, 0.34, 0.46).b('#3fa35a', 0, 0.41, 0, 0.8, 0.1, 0.46); reseed(4); for (let i = 0; i < 13; i++) b.add(sph(rr(0.06, 0.15), 10, 8), i % 3 ? '#ffffff' : '#bfe6ff', [rr(-0.45, 0.45), rr(0.42, 0.68), rr(-0.15, 0.25)]); },
  bSeat(b) { b.b('#a8673a', 0, 0.45, 0, 0.6, 0.09, 0.56).b('#a8673a', 0, 0.98, -0.25, 0.6, 0.3, 0.07); for (const x of [-0.25, 0.25]) { b.b('#8a5230', x, 0.22, 0.22, 0.08, 0.44, 0.08).b('#8a5230', x, 0.56, -0.25, 0.08, 1.12, 0.08); } },
});
// Как лежит: 0 — на полу, 1 — сидит, 2 — стоит у стены и машет, 3 — вверх ногами
Object.assign(POSES, {
  body0(p) { p.br = -Math.PI / 2; p.by = 0.33; p.nx = 0.38; p.La = -0.1; p.Ra = 0.1; p.Lz = 0.5; p.Rz = 1.0; p.Lb = p.Rb = -0.1; p.lz = 0.1; p.rz = 0.3; p.ny = -0.95; p.open = 0.45; p.lid = 1; },
  body1(p) { POSES.floor(p, 0); p.tx = -0.1; p.tz = 0.16; p.nx = 0.32; p.ny = 0; p.nz = 0.3; p.La = p.Ra = -0.12; p.Lz = p.Rz = 0.3; p.Lb = p.Rb = -0.1; p.open = 0.35; p.lid = 1; },
  body2(p) { p.ny = 0; p.tz = -0.1; p.nz = -0.3; p.nx = 0.16; p.Ra = -0.1; p.Rz = 1.95; p.Rb = 0; p.La = 0.05; p.lk = 0.15; p.lx = -0.1; p.open = 0.3; p.lid = 0.8; },
  body3(p) { p.ny = 0; p.roll = Math.PI; p.by = 2.5; p.La = p.Ra = 0; p.Lz = p.Rz = 1.15; p.lx = -0.35; p.rx = -0.7; p.lk = 0.8; p.rk = 1.1; p.lz = 0.3; p.rz = 0.35; p.open = 0.3; p.lid = 1; },
});
const place = (h, seat) => {   // в общей хате у каждого своя половина
  const r = ROOMS[WHO[h].room], far = -Math.sign(r.door || 1), two = WHO[h].room === 'duplex', b = h === 'biker';
  if (seat === 0) return two ? [b ? 1.75 : 0.6, b ? 0.7 : 1.1, Math.PI / 2] : [0.95, 1.1, Math.PI / 2];   // корень тела — у ступней, голова на два метра левее
  const x = two ? (b ? 0.55 : -1.5) : r.k === 'gym' ? -1.9 : far * 1.45; return [x, seat === 1 ? 0.75 : 0.1, 0];
};
export function body(h, st) {   // собрать тело; st = {fit, seat, washed}
  const R = ROOMS[WHO[h].room], seat = st.seat % SEATS, alt = { ...FITS[st.fit]?.alt }; if (seat === 0) { if (WHO[h].hat === 'straw') alt.hat = null; if (st.fit === 'beach') alt.topper = null; }   // лёжа поля шляпы торчат сквозь пол
  const u = buildGuy({ ...WHO[h], ...alt }, 300 + IDS.indexOf(h)), g = new THREE.Group(), clean = !!st.clean, [x, z, ry] = place(h, seat); let wob = 0;
  g.add(u.root); R.g.add(g); g.position.set(x, 0.01, z); g.rotation.y = ry; u.S.pose = 'body' + seat; u.S.green = clean ? 0.12 : 0.5; u.S.blink = 99; u.dirt(!clean); for (let i = 0; i < 4; i++) u.step(2);   // мёртвый не дышит: поза ставится один раз
  const top = seat === 0 ? 0.55 : seat === 1 ? 1.2 : 1.9, flies = clean ? [] : [0, 1, 2, 3].map((i) => { const f = new THREE.Group(); R.g.add(f); new Bake().add(sph(0.022, 6, 5), '#111').add(sph(1, 6, 4), '#dfe8ee', [0, 0.02, 0], [0.04, 0.006, 0.02]).mesh(f, undefined, false); return { f, k: i * 1.7 }; });
  g.traverse((o) => (o.userData.corpse = h));
  return { g, at: [seat === 0 ? x - 1 : x, z], poke() { wob = 1; }, tick(dt, t) { wob = Math.max(0, wob - dt * 1.6); u.root.rotation.z = Math.sin(t * 24) * 0.09 * wob; flies.forEach(({ f, k }) => f.position.set(x + Math.sin(t * 3.7 + k) * 0.45, top + Math.sin(t * 6.1 + k) * 0.16, z + 0.25 + Math.cos(t * 3.7 + k) * 0.25)); },
    drop() { R.g.remove(g); flies.forEach(({ f }) => { R.g.remove(f); f.traverse((o) => o.geometry?.dispose()); }); g.traverse((o) => { o.geometry?.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); } };
}
