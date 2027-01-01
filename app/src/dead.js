// Всё про смерть: поминальный столик в засранной хате, полупрозрачный дух, пустырь в конце игры.
import * as THREE from 'three';
import { TITLE } from './cast.js';
import { V, Bake, sph, cyl, box, tor, plate, canvasTex, rr, reseed } from './kit.js';
import { WHO, IDS } from './who.js';
import { thing } from './things.js';
import { buildGuy } from './guy.js';
import { buildRoof } from './roof.js';

export function ghostify(u) {   // все детали тела — полупрозрачные и голубоватые; тени нет
  const M = new Map(); u.root.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = false; if (!M.has(o.material)) { const m = o.material.clone(); m.transparent = true; m.opacity = 0.42; m.color?.set('#bfe4ff'); if (m.emissive) { m.emissive.set('#5a9ccc'); m.emissiveIntensity = 0.35; } M.set(o.material, m); } o.material = M.get(o.material); });
}
export function photo(h, R, live) {   // портрет, снятый с самой модели: чёрно-белый с лентой или (live) цветной
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, 0.8, 0.1, 50), g = buildGuy(WHO[h], 200 + IDS.indexOf(h)), w = 240, H = 300, rt = new THREE.WebGLRenderTarget(w, H, { samples: 4 }), px = new Uint8Array(w * H * 4); s.background = new THREE.Color(live || '#9a9a9a'); s.add(new THREE.HemisphereLight('#fff', '#998', 2.4)); const l = new THREE.DirectionalLight('#fff', 1.8); l.position.set(-2, 3, 5); s.add(l, g.root); g.step(0.3); s.updateMatrixWorld(true);
  const p = g.head.getWorldPosition(V(0, 0, 0)); c.position.set(p.x, p.y + 0.05, p.z + 4.6); c.lookAt(p.x, p.y, p.z); const old = R.getRenderTarget(); R.setRenderTarget(rt); R.render(s, c); R.readRenderTargetPixels(rt, 0, 0, w, H, px); R.setRenderTarget(old); rt.dispose(); g.root.traverse((o) => o.geometry?.dispose());
  return canvasTex(w, H, (x) => { const im = x.createImageData(w, H); for (let i = 0; i < w * H; i++) { const y = H - 1 - Math.floor(i / w), j = (y * w + (i % w)) * 4, v = 255 * Math.pow((px[j] * 0.35 + px[j + 1] * 0.5 + px[j + 2] * 0.15) / 255, 0.5); im.data.set([v, v, v * 0.97, 255], i * 4); if (live) for (let c = 0; c < 3; c++) im.data[i * 4 + c] = 255 * Math.pow(px[j + c] / 255, 0.45); } x.putImageData(im, 0, 0); if (live) return; x.fillStyle = '#0b0b0d'; x.beginPath(); x.moveTo(w, H * 0.68); x.lineTo(w, H * 0.86); x.lineTo(w * 0.42, H); x.lineTo(w * 0.17, H); x.fill(); });
}
export function tomb(room, dx, h, R, tidy) {   // tidy — в хате ещё живёт сосед: столик есть, срача нет
  const g = new THREE.Group(), b = new Bake(); g.position.set(dx, 0, 0.45); room.g.add(g); b.b('#4a3022', 0, 0.55, 0, 0.98, 0.06, 0.5); for (const x of [-0.42, 0.42]) for (const z of [-0.18, 0.18]) b.b('#3a2519', x, 0.27, z, 0.06, 0.54, 0.06); b.b('#f4efe6', 0, 0.585, 0.02, 0.8, 0.01, 0.46);
  b.b('#17171a', 0, 1.06, -0.13, 0.76, 0.92, 0.05).add(cyl(0.045, 0.035, 0.11, 12), '#dfeef2', [0.33, 0.645, 0.13]).b('#4a2a18', 0.33, 0.712, 0.13, 0.13, 0.025, 0.12).add(cyl(0.03, 0.03, 0.15, 10), '#f6efdc', [-0.36, 0.665, 0.13]);   // рамка, рюмка с хлебом, свечка
  for (const x of [-0.1, 0.06]) b.add(cyl(0.008, 0.008, 0.3, 5), '#3f7a3a', [x, 0.61, 0.16], 1, [0, 0, 1.45]).add(sph(0.045, 8, 6), '#c8202c', [x - 0.16, 0.63, 0.16]); b.mesh(g);
  const fire = new THREE.Mesh(sph(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffc23a' })); fire.position.set(-0.36, 0.765, 0.13); fire.scale.y = 1.9; g.add(fire); const im = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.8), new THREE.MeshStandardMaterial({ map: photo(h, R), roughness: 0.6 })); im.position.set(0, 1.06, -0.1); g.add(im);
  plate(g, 1.36, 0.42, [0, 1.78, -0.08], (c, w, H) => { c.fillStyle = '#131316'; c.beginPath(); c.roundRect(2, 2, w - 4, H - 4, 10); c.fill(); c.strokeStyle = '#c9a24a'; c.lineWidth = 3; c.stroke(); c.textAlign = 'center'; c.fillStyle = '#f0dca8'; c.font = '900 27px Arial'; c.fillText(WHO[h].n.toUpperCase(), w / 2, 31, w - 16); c.font = '700 21px Arial'; c.fillText('умер 5 лет назад', w / 2, 57, w - 16); }, { lit: true, px: 160 });
  // хата заброшена и вся в говне: кучи, потёки на стене и на полу, мухи
  reseed(300 + IDS.indexOf(h)); const two = WHO[h].room === 'duplex', span = two ? 0.95 : 1.9, S = new Bake(), piles = tidy ? [] : two ? [[-0.62, 0.35, 1.2], [0.6, 0.5, 1.5], [0.05, 0.75, 1.0]] : [[-1.75, 0.2, 1.9], [-1.15, 0.65, 1.3], [-0.65, 0.35, 0.9], [0.72, 0.5, 1.2], [1.25, 0.1, 2.1], [1.8, 0.6, 1.4], [0.15, 0.8, 0.8]];
  for (const [x, z, k] of piles) { const q = thing('poop', g, k); q.position.set(x, 0, z); q.rotation.y = rr(-0.6, 0.6); } const br = () => ['#6b3f1c', '#7a4a22', '#5a3416'][Math.floor(rr(0, 2.99))];
  for (let i = 0; i < (tidy ? 0 : two ? 9 : 20); i++) S.add(cyl(1, 1, 0.012, 14), br(), [rr(-span, span), 0.014, rr(-0.5, 0.75)], [rr(0.07, 0.24), 1, rr(0.05, 0.13)]);
  for (let i = 0; i < (tidy ? 0 : two ? 5 : 12); i++) { const x = rr(-span, span), y = rr(0.9, 2.6), k = rr(0.06, 0.17), c = br(); S.add(sph(1, 12, 9), c, [x, y, -1.92], [k, k * 0.85, 0.03]); for (let n = 0; n < 2; n++) { const q = rr(0.12, 0.45), X = x + rr(-0.6, 0.6) * k; S.add(sph(1, 8, 7), c, [X, y - q / 2, -1.92], [0.022, q / 2 + 0.03, 0.02]); } } S.mesh(g);
  const flies = Array.from({ length: tidy ? 0 : two ? 5 : 11 }, (_, i) => { const f = new THREE.Group(); g.add(f); new Bake().add(sph(0.022, 6, 5), '#111').add(sph(1, 6, 4), '#dfe8ee', [0, 0.02, 0], [0.04, 0.006, 0.02]).mesh(f); return { f, p: piles[i % piles.length], k: i * 1.7 }; });
  g.tick = (dt, t) => flies.forEach(({ f, p, k }) => f.position.set(p[0] + Math.sin(t * 3.7 + k) * 0.32, 0.55 + p[2] * 0.2 + Math.sin(t * 6.1 + k) * 0.14, p[1] + Math.cos(t * 3.7 + k) * 0.22));
  g.traverse((o) => (o.userData.tomb = h)); g.tidy = !!tidy; return g;
}
// Умерли все: дома нет, пустырь, камень и Кузьмич со своими лошадьми
export function theEnd(scene, keep) {
  for (const o of [...scene.children]) if (!o.isLight && !keep.includes(o)) scene.remove(o); reseed(9); const b = new Bake(); b.b('#6fae4f', 0, -0.2, -6, 60, 0.4, 17).b('#7a5236', 0, -5.2, 2.3, 60, 9.6, 0.3); for (let i = 0; i < 70; i++) b.add(sph(1, 6, 5), i % 3 ? '#5c9a40' : '#7fbe58', [rr(-9, 9), 0.02, rr(-6, 2.2)], [rr(0.05, 0.12), rr(0.05, 0.16), 0.05]);
  b.add(box(), '#8d8f96', [0, 0.95, 1.2], [2.1, 1.9, 0.3]).add(cyl(1.05, 1.05, 0.3, 28), '#8d8f96', [0, 1.9, 1.2], 1, [Math.PI / 2, 0, 0]).b('#74767d', 0, 0.09, 1.25, 2.6, 0.18, 0.7).add(tor(0.34, 0.09, 8, 22), '#3f7a3a', [-1.36, 0.42, 1.6], 1, [-0.3, 0, 0]).add(sph(0.06, 8, 6), '#c8202c', [-1.36, 0.76, 1.6]); b.mesh(scene);
  plate(scene, 1.9, 2.1, [0, 1.62, 1.365], (c, w, H) => { c.textAlign = 'center'; c.fillStyle = '#2c2d33'; c.font = '900 34px Arial'; c.fillText('ТУТ БЫЛА ИГРА', w / 2, 58); c.fillText(TITLE.toUpperCase(), w / 2, 94); c.font = '700 20px Arial'; IDS.map((h) => WHO[h].n).forEach((n, i) => c.fillText(n, w * (i === 10 ? 0.5 : i % 2 ? 0.72 : 0.28), 128 + Math.floor(i / 2) * 22)); c.font = '700 17px Arial'; c.fillText('умерли за ненадобностью', w / 2, 262, w - 14); });
  const herd = buildRoof(scene, -1.6, true); return (dt, t) => herd(dt, t, true);
}
