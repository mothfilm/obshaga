// Добыча: мешок под диваном у того, кого давно нет, и мешок, который скинул Кузьмич. Правила и числа — на сервере (index.js, «Добыча»).
import * as THREE from 'three';
import { V, plate, sph } from './kit.js';
import { ROOMS } from './house.js';
import { WHO } from './who.js';
import { acc } from './scenes.js';
import { thing } from './things.js';
export const lootRoom = (b) => b.room || WHO[b.whom]?.room;
// Нычка — у стены подальше от двери, мешок Кузьмича — ближе к середине
const SPOT = { gym: { stash: [-2.3, 0.85], sack: [0.7, 1.0] }, wc: { sack: [-0.75, 0.95] }, duplex: { stash: [-1.65, 0.85], sack: [1.25, 1.05] } };
export const lootAt = (b) => { const k = lootRoom(b), side = -Math.sign(ROOMS[k].door || 1), p = SPOT[k]?.[b.kind] || (b.kind === 'stash' ? [side * 1.62, 0.8] : [-side * 0.95, 1.05]); return b.whom === 'biker' ? [p[0] + 1.75, 1.0] : p; };
const HIT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
export function makeBag(b, top, fall) {   // fall — летит с крыши
  const k = lootRoom(b), r = ROOMS[k], [x, z] = lootAt(b), g = new THREE.Group(), s = thing('sack', g, b.kind === 'sack' ? 1.5 : 1.35); r.g.add(g);
  const sign = plate(g, 1.0, 0.34, [0, 1.12, 0.1], (c, w, h) => { c.fillStyle = b.kind === 'sack' ? '#f0b429' : '#ffe04a'; c.beginPath(); c.roundRect(3, 3, w - 6, h - 6, 16); c.fill(); c.strokeStyle = '#2a1a14'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#2a1a14'; c.textAlign = 'center'; c.font = '900 34px Arial'; c.fillText(b.kind === 'sack' ? 'МЕШОК' : 'СХРОН', w / 2, h / 2 + 12); }, { lit: true, px: 160 });
  const hit = new THREE.Mesh(sph(0.62, 8, 6), HIT); hit.position.y = 0.55; g.add(hit); g.traverse((o) => (o.userData.bag = b.id)); let t = fall ? 0 : 9; const y0 = top + 3.4 - r.y;
  const q = { b, g, room: k, at: [x, z], drop: () => g.removeFromParent(), tick(dt, T, all) {
    if (t < 1.75) { t += dt; const a = Math.min(1, t / 1.35), c = Math.min(1, Math.max(0, (t - 1.35) / 0.4)); g.position.set(x, Math.max(0, y0 * (1 - a * a)) + Math.sin(c * Math.PI) * 0.3, 2.3 + (z - 2.3) * c); s.rotation.z = (1 - a) * 5; sign.visible = false; return; }
    const h = Math.abs(Math.sin(T * 2.6)); g.position.set(x, 0, z); s.rotation.z = Math.sin(T * 5.2) * 0.07; sign.visible = true; sign.scale.setScalar(all ? 1.5 : 1); { const lim = r.w / 2 - (all ? 0.85 : 0.6); sign.position.x = Math.max(-lim, Math.min(lim, x)) - x; } sign.position.y = (all ? 1.35 : 1.12) + h * 0.12; } };
  q.tick(0, 0, true); return q;
}
const N = (h) => WHO[h].n, many = (n) => `${n} ${n === 1 ? 'пакость' : n < 5 ? 'пакости' : 'пакостей'}`;
export const lootText = (m) => (m.kind === 'stash' ? `${N(m.who)} обнёс ${acc(m.whom)}: спиздил ${many(m.n)}` : m.kind === 'sack' ? `${N(m.who)} забрал мешок Кузьмича: +${m.n}` : m.n ? `${N(m.who)} пошарил в очке и вытащил ${many(m.n)}` : `${N(m.who)} пошарил в очке и обосрался`);
export { many };
