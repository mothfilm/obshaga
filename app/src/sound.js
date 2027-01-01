// fx.json — звуки: {f, k: [случаи], d}, грузятся сразу. Жильцы говорят строчками из phrases.js и бубнят (mumble).
import FX from './fx.json'; import { PHRASES } from './phrases.js';
const LIST = [...FX, ...PHRASES];
let ctx, out, vbus, an, ab, voice = null, loading = 0;
const raw = {}, buf = {}, wait = {}, live = [], recent = {}, pick = (a) => a[Math.floor(Math.random() * a.length)];
async function decode(f) { if (ctx && raw[f] && !buf[f]) { const a = raw[f]; raw[f] = null; try { buf[f] = await ctx.decodeAudioData(a); } catch {} } }
const load = (f, n = 0) => (wait[f] ||= (async () => { for (let i = 0; i < 4; i++) { try { const r = await fetch(`./snd/${f}.mp3`); if (!r.ok) throw 0; raw[f] = await r.arrayBuffer(); return decode(f); } catch { await new Promise((r) => setTimeout(r, 1200)); } } wait[f] = null; })());
export const VOICED = new Set(LIST.filter((s) => s.w).map((s) => s.w));
export function start() { LIST.filter((s) => !s.t && s.k[0] !== 'music').forEach((s) => load(s.f)); }
export function warm(who) { LIST.filter((s) => s.f && s.w === who).forEach((s) => load(s.f)); }
export function unlock() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ctx = new (window.AudioContext || window.webkitAudioContext)(); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -8; comp.ratio.value = 5; comp.attack.value = 0.002; out = ctx.createGain(); out.gain.value = 1.2; out.connect(comp); comp.connect(ctx.destination);
    vbus = ctx.createGain(); vbus.gain.value = 1.5; const eq = ctx.createBiquadFilter(); eq.type = 'peaking'; eq.frequency.value = 2600; eq.Q.value = 0.8; eq.gain.value = 5; const vc = ctx.createDynamicsCompressor(); vc.threshold.value = -22; vc.ratio.value = 4; vc.attack.value = 0.004; vc.release.value = 0.15; const vg = ctx.createGain(); vg.gain.value = 1.35; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.ratio.value = 20; lim.knee.value = 0; lim.attack.value = 0.001;   // голос громче своим каналом, звуки не приглушаем
    vbus.connect(eq); eq.connect(vc); vc.connect(vg); vg.connect(lim); lim.connect(ctx.destination); if (/^(localhost|127\.)/.test(location.hostname)) window.__bus = { ctx, sfx: comp, voice: lim };
    an = ctx.createAnalyser(); an.fftSize = 512; ab = new Float32Array(512); vbus.connect(an); LIST.forEach((s) => s.f && decode(s.f)); load(LIST.find((s) => s.k[0] === 'music')?.f || 'none');
  }
  if (ctx.state !== 'running') ctx.resume();
}
const play = (b, { gain = 1, rate = 1, to = out } = {}) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g); g.connect(to); s.start(); return { s, g }; };
const fade = (n, t = 0.08) => { try { n.g.gain.setTargetAtTime(0, ctx.currentTime, t / 3); n.s.stop(ctx.currentTime + t * 2); } catch {} };
function choose(key, all) { const r = (recent[key] ||= []), fresh = all.filter((s) => !r.includes(s.f || s.t)), s = pick(fresh.length ? fresh : all); if (s) recent[key] = [s.f || s.t, ...r].slice(0, Math.max(1, Math.min(6, all.length - 2))); return s; }
export function fx(k, o = {}) { const s = choose(k, LIST.filter((x) => !x.t && x.k.includes(k))); if (!s) return 0; if (!ctx || !buf[s.f]) { load(s.f); return s.d; } const n = play(buf[s.f], { rate: 0.94 + Math.random() * 0.12, ...o }); live.push(n); n.s.onended = () => { const i = live.indexOf(n); if (i >= 0) live.splice(i, 1); }; while (live.length > 5) fade(live.shift()); return s.d; }
// Бубнёж вместо голоса: слог на каждую гласную, тон свой у каждого
function mumble(s) {
  if (!ctx) return; const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t0 = ctx.currentTime + 0.02, V = [...s.t.toLowerCase()].filter((c) => 'аеёиоуыэюя'.includes(c)), step = (s.d - 0.35) / Math.max(1, V.length), F1 = { а: 750, я: 700, о: 520, ё: 500, е: 480, э: 560, у: 330, ю: 320, и: 300, ы: 340 };
  o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 2.2; g.gain.value = 0; V.forEach((c, i) => { const t = t0 + i * step; o.frequency.setValueAtTime(s.hz * (1 + 0.16 * Math.sin(i * 2.3) - 0.12 * (i / V.length)), t); f.frequency.setTargetAtTime(F1[c] * 1.5, t, 0.02); g.gain.setTargetAtTime(0.55, t, 0.015); g.gain.setTargetAtTime(0.02, t + step * 0.6, 0.02); });
  o.connect(f); f.connect(g); g.connect(vbus); o.start(t0); o.stop(t0 + s.d); voice = { s: o, g }; const n = voice; o.onended = () => { if (voice === n) voice = null; };
}
// Фраза жильца под случай; нет под этот — берём общую «hit»/«poke»
export function say(who, k) { let all = []; if (k instanceof RegExp) { all = LIST.filter((s) => s.w === who && k.test(s.t)); if (!all.length) k = 'hit'; } if (!all.length) for (const q of [k, k === 'prank' ? 'prank' : 'hit', 'poke']) { all = LIST.filter((s) => s.w === who && s.k.includes(q)); if (all.length) break; } if (k === 'go') all = all.filter((s) => s.d < 2.6); const s = choose(who + k, all); if (!s) return null; hush(); if (!s.f) { mumble(s); return s; } const go = () => { if (!ctx || !buf[s.f]) return; const n = (voice = play(buf[s.f], { gain: 1.25, to: vbus })); n.s.onended = () => { if (voice === n) voice = null; }; }; if (buf[s.f]) go(); else { const t0 = performance.now(), end = (loading = t0 + 1500); load(s.f).then(() => { if (loading !== end) return; loading = 0; if (performance.now() - t0 < 1500) go(); }); } return s; }
export const has = (who, k) => LIST.some((s) => s.w === who && s.k.includes(k));
export const pending = () => loading > performance.now();   // голос ещё качается, фраза вот-вот начнётся
export function hush() { loading = 0; if (voice) { fade(voice, 0.06); voice = null; } }
export function level() { if (!voice || !an) return 0; an.getFloatTimeDomainData(ab); let e = 0; for (const v of ab) e += v * v; return Math.min(1, Math.sqrt(e / ab.length) * 4.2); }
let mus = null; export function music(on, sec = 6) { if (mus) { fade(mus, 0.4); mus = null; } if (!on || !ctx) return; const s = LIST.find((x) => x.k[0] === 'music'); if (s && buf[s.f]) { mus = play(buf[s.f], { gain: 0.7 }); const m = mus; setTimeout(() => mus === m && music(false), sec * 1000); } }
