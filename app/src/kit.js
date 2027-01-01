// Лепка: всё красится цветом вершин и склеивается в одну деталь (Bake), чтобы десять человек и дом не тормозили на телефоне.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h);
let seed = 11; export const reseed = (n) => (seed = n), rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), rr = (a, b) => a + (b - a) * rnd();
export const g2 = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const VC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
export const box = (w = 1, h = 1, d = 1) => new THREE.BoxGeometry(w, h, d), sph = (r = 1, a = 18, b = 12, ...k) => new THREE.SphereGeometry(r, a, b, ...k), cyl = (a = 1, b = a, h = 1, n = 16, o = false) => new THREE.CylinderGeometry(a, b, h, n, 1, o), tor = (r, t, a = 8, b = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);
export function taper(points, radiusAt, { seg = 8, rad = 6, c0, c1, flat = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points), geo = new THREE.TubeGeometry(curve, seg, 1, rad, false), p = geo.attributes.position, col = c0 ? new Float32Array(p.count * 3) : null, c = new THREE.Color();
  for (let i = 0; i <= seg; i++) { const t = i / seg, ctr = curve.getPointAt(t), r = radiusAt(t); if (col) c.copy(c0).lerp(c1 || c0, t);
    for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; p.setXYZ(k, ctr.x + (p.getX(k) - ctr.x) * r, ctr.y + (p.getY(k) - ctr.y) * r * flat, ctr.z + (p.getZ(k) - ctr.z) * r); if (col) col.set([c.r, c.g, c.b], k * 3); } }
  if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); return geo;
}
export const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler();
export class Bake {
  constructor() { this.l = []; }
  add(geo, color, pos = [0, 0, 0], scale = 1, rot = [0, 0, 0]) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); const n = g.attributes.position.count;
    if (color != null) { const c = C(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale; g.applyMatrix4(M.compose(V(...pos), Q.setFromEuler(EU.set(...rot)), V(...s))); this.l.push(g); return this;
  }
  b(color, x, y, z, w, h, d, rot) { return this.add(box(), color, [x, y, z], [w, h, d], rot); }      // коробка: центр и размеры
  mesh(parent, m = VC, shadow = true) { if (!this.l.length) return new THREE.Group(); const o = new THREE.Mesh(mergeGeometries(this.l), m); o.castShadow = shadow; o.receiveShadow = true; parent?.add(o); this.l = []; return o; }
}
export function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function plate(parent, w, h, pos, draw, { px = 128, rot = [0, 0, 0], lit = false } = {}) { const t = canvasTex(Math.round(w * px), Math.round(h * px), draw), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? new THREE.MeshBasicMaterial({ map: t, transparent: true }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9 })); o.position.set(...pos); o.rotation.set(...rot); o.receiveShadow = !lit; parent.add(o); return o; }
