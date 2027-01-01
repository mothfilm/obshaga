// Связь с сервером дома. В Телеграме — настоящий сервер, в обычном браузере — понарошку (всё лежит в памяти браузера), чтобы можно было посмотреть за любого.
import { IDS } from './who.js'; import { TRAPS } from './scenes.js'; import { court } from './court.js';
const URL_ = new URL('house', location.href.split(/[?#]/)[0]).href;   // сервер и страница живут на одном адресе
const tg = window.Telegram?.WebApp, q = new URLSearchParams(location.search); export const inTg = !!tg?.initData && !q.has('me'), myId = tg?.initDataUnsafe?.user?.id;
const KINDS = ['weak', 'p1', 'p2', 'p3', 'p5', 'poop', 'borsch', 'g1', 'g4', 'cake', 'sig'];   // чем пакостят соседи понарошку; что на кнопках — deck.js
const now = () => Math.floor(Date.now() / 1000), pick = (a) => a[Math.floor(Math.random() * a.length)];
async function real(o) { const r = await fetch(API, { method: 'POST', body: JSON.stringify({ initData: tg.initData, ...o }), signal: AbortSignal.timeout(9000) }), j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return j; }
const API = import.meta.env.VITE_API || URL_;

// ─── понарошку ───
const KEY = 'house2'; let db = null; const me = () => (IDS.includes(q.get('me')) ? q.get('me') : 'trainer');
function open() {
  const again = !!db; try { db = JSON.parse(localStorage.getItem(KEY)) || db; } catch {} if (q.has('fresh') && !again) db = null;   // память общая: в соседнем окне можно играть за другого
  if (!db) { db = { n: 0, p: [] }; const add = (who, whom, kind, ago, seen = 0, clean = 0) => db.p.push({ id: ++db.n, who, whom, kind, ts: now() - ago, seen, clean });
    for (let i = 0; i < 26; i++) { const a = pick(IDS); let b = pick(IDS); if (a === b) b = IDS[(IDS.indexOf(a) + 1) % IDS.length]; if (b !== me()) add(a, b, pick(KINDS), 40000 - i * 1200, 1, Math.random() < 0.6 ? 1 : 0); }
    const foes = IDS.filter((x) => x !== me()); add(foes[0], me(), 'weak', 5200); add(foes[2], me(), 'boom', 3100); add(foes[4], me(), 'paint', 900); const c = me() === 'critic' ? 'miner' : 'critic', o = IDS.filter((x) => x !== c && x !== me()); ['cake', 'poop', 'poop', 'rat', 'weak', 'poop', 'cake', 'bucket', 'boom'].forEach((k, i) => add(o[i % 6], c, k, 800 - i * 9)); db.t = [['paper', o[0]], ['paper', o[1]], ['film', o[2]], ['glue', o[3]], ['rat', o[4]], ['bomb', o[5]]].map(([kind, who]) => ({ kind, who, j: 0 })); db.j = []; if (q.has('empty')) db.p = [], db.t = []; save(); }
  return db;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
let last = 0; const chan = !inTg && 'BroadcastChannel' in window ? new BroadcastChannel('house') : null;
async function fake(o) {
  const guest = q.has('guest'), d = open(), h = guest ? null : me(), t = now(), gone = q.has('ghost') ? [h] : (q.get('dead') || '').split(',').filter((x) => IDS.includes(x)), dead = Object.fromEntries((q.has('over') ? IDS : gone).map((x) => [x, t - 90000])), r = { hero: h, now: t, guest, dead, ghost: !!dead[h], over: q.has('over') };
  if (guest || dead[h]) o = {}; if (o.act && dead[o.act.whom]) { o = {}; r.act = 'dead'; }
  for (const id of o.clean || []) { const k = d.p.find((p) => p.id === id)?.kind; d.p.forEach((p) => p.whom === h && p.kind === k && p.id <= id && (p.clean = 1)); }
  if (o.seen) d.p.forEach((p) => p.whom === h && p.id <= o.seen && (p.seen = 1));
  const K = (d.k ||= {}), free = q.has('free'), gift = {}, day0 = Math.floor((t + 10800) / 86400), eve = (day0 + 1) * 86400 - 10800; let kp = null;   // карман: правила те же, что на сервере (refill)
  if (h && !dead[h]) { kp = K[h] ||= { n: 0, day: 0, visit: 0, visits: 0, tidy: 0 }; if (kp.day < day0) { gift.day = Math.max(0, 5 - kp.n); Object.assign(kp, { n: Math.max(kp.n, 5), day: day0, visit: t, visits: 0 }); } else if (o.enter && kp.visit <= t - 7200 && kp.visits < 5 && kp.n < 10) { kp.n++; kp.visits++; kp.visit = t; gift.visit = 1; } if (free) kp.n = Math.max(kp.n, 5); }   // free: карман сам добирается до пяти, чтобы было куда складывать добычу
  const sup = () => !free && d.p.some((p) => p.who === h && p.kind === 'sig' && p.nice && Math.floor((p.ts + 10800) / 86400) === day0);
  if (o.act) { if (o.act.kind === 'sig' && sup()) r.act = 'super'; else if (!kp.n) r.act = 'empty'; else { kp.n--; d.p.push({ id: ++d.n, who: h, whom: o.act.whom, kind: o.act.kind, ts: t, seen: 0, clean: 0, nice: 1 }); r.act = 'ok'; chan?.postMessage({ t: 'act', m: d.p.at(-1) }); } }
  else if (q.has('live') && t - last > 45) { last = t; const a = pick(IDS.filter((x) => x !== h)); d.p.push({ id: ++d.n, who: a, whom: Math.random() < 0.4 ? h : pick(IDS.filter((x) => x !== a)), kind: pick(KINDS), ts: t, seen: 0, clean: 0 }); }
  r.super = sup(); if (o.wash) d.j.forEach((x) => x.hero === h && (x.clean = 1)); if ((o.wash || o.clean?.length) && kp && kp.tidy < day0 && kp.n < 10 && !d.p.some((p) => p.whom === h && !p.clean) && !d.j.some((x) => x.hero === h && !x.clean)) { kp.n++; kp.tidy = day0; gift.tidy = 1; }
  if (o.trap) { if (d.t.some((x) => !x.j && x.who === h && x.kind === o.trap.kind)) r.trap = 'wait'; else if (!kp.n) r.trap = 'empty'; else { kp.n--; d.t.push({ who: h, kind: o.trap.kind, j: 0 }); r.trap = 'ok'; } }
  // добыча понарошку: мешки лежат сразу, с free появляются снова и ограничений «раз в день» нет
  const G = (d.g ||= { n: 2, open: [{ id: 1, kind: 'sack', room: 'drinker' }, { id: 2, kind: 'stash', whom: h === 'officer' ? 'miner' : 'officer', room: h === 'officer' ? 'miner' : 'officer' }], log: [], dirt: [] }), lim = (k) => !free && G.log.some((x) => x.who === h && x.kind === k); let hit = null;
  if (kp && o.loot) { const b = G.open.find((x) => x.id === o.loot); if (!b) hit = { r: 'late' }; else if (kp.n >= 10) hit = { r: 'full' }; else if (b.kind === 'stash' && lim('stash')) hit = { r: 'limit' }; else { const n = Math.min(10 - kp.n, b.kind === 'sack' ? 3 : 4); kp.n += n; G.open = G.open.filter((x) => x !== b); G.log.unshift({ ...b, who: h, n, ts: t }); hit = { r: 'ok', id: b.id, kind: b.kind, n }; if (free) G.next = t + 15; } }
  const party = q.has('party'), sunk = party && h === 'critic'; if (kp && party && !d.ny?.[h]) { (d.ny ||= {})[h] = 1; kp.n += 5; gift.ny = 5; }   // party — будто 31 декабря: подгон и очко без говна
  if (kp && o.grope && party) { if (lim('wc') && !sunk) hit = { r: 'limit' }; else { const n = sunk ? 0 : 3; kp.n += n; if (sunk) G.log = G.log.filter((x) => x.kind !== 'wc' || x.who !== h); G.log.unshift({ id: ++G.n, kind: 'wc', room: 'wc', whom: null, who: h, n, ts: t }); if (sunk) G.dirt.push(h); hit = { r: 'ok', kind: 'wc', n, ...(sunk && { deeper: true }) }; } }
  else if (kp && o.grope) { if (kp.n >= 10) hit = { r: 'full' }; else if (lim('wc')) hit = { r: 'limit' }; else { const n = Math.random() < 0.4 ? 0 : Math.min(10 - kp.n, 1 + Math.floor(Math.random() * 3)); kp.n += n; G.log.unshift({ id: ++G.n, kind: 'wc', room: 'wc', whom: null, who: h, n, ts: t }); if (!n) G.dirt.push(h); hit = { r: 'ok', kind: 'wc', n }; } }
  if (o.wash) G.dirt = G.dirt.filter((x) => x !== h); if (o.told) G.told = 1; if (G.next && t > G.next) { G.next = 0; for (const k of ['sack', 'stash']) if (!G.open.some((x) => x.kind === k)) { const whom = pick(IDS.filter((x) => x !== h && !dead[x])), room = { geek: 'duplex', biker: 'duplex', trainer: 'gym' }[whom] || whom; G.open.push(k === 'sack' ? { id: ++G.n, kind: k, room } : { id: ++G.n, kind: k, whom, room }); } }
  if (hit?.r === 'ok') { const m = G.log[0]; setTimeout(() => chan?.postMessage({ t: 'loot', m }), 50); }
  if (o.news) d.news = o.news; r.news = q.has('news') ? d.news || 0 : 99;   // окно «Чё нового» в пробном режиме — только с &news=1
  const thief = h === 'critic' ? 'surfer' : 'critic'; r.loot = { open: G.open.filter((b) => !dead[b.whom] && b.whom !== h), log: G.log, robbed: q.has('robbed') && !G.told && kp ? [{ id: 900, kind: 'stash', whom: h, room: { geek: 'duplex', biker: 'duplex', trainer: 'gym' }[h] || h, who: thief, n: 4, ts: t - 3000 }] : [], raid: lim('stash'), grope: lim('wc') && !sunk, party, again: sunk && G.log.some((x) => x.who === h && x.kind === 'wc'), got: hit }; r.groped = [...new Set(G.dirt)];
  const B = (d.b ||= {}); if (o.body) { const { whom, do: a, fit, seat } = o.body; if (!dead[whom]) r.body = 'no'; else { B[whom] = { fit: null, seat: 0, washed: 0, ...B[whom], ...(a === 'fit' ? { fit } : a === 'seat' ? { seat } : { washed: t }), who: h, did: a, ts: t }; r.body = 'ok'; setTimeout(() => chan?.postMessage({ t: 'news' }), 50); } }
  r.bodies = Object.fromEntries(Object.entries(B).filter(([x]) => dead[x]));
  const cnt = {}; d.p.forEach((p) => (cnt[p.whom] = (cnt[p.whom] || 0) + 1)); const ld = Object.entries(cnt).sort((a, b) => b[1] - a[1]), cock = ld[0]?.[1] >= 5 && ld[0][1] > (ld[1]?.[1] || 0) && !dead[ld[0][0]] ? ld[0][0] : null, day = Math.floor(t / 86400);
  if (cock && d.t.some((x) => !x.j) && !d.j.some((x) => x.hero === cock && x.day === day && !q.has('free'))) { const id = Date.now(); d.j.push({ id, hero: cock, ts: t, day }); d.t.forEach((x) => x.j || (x.j = id)); }
  const J = d.j.at(-1); Object.assign(r, { cock, wc: { n: d.t.filter((x) => !x.j).length, mine: d.t.filter((x) => !x.j && x.who === h).map((x) => x.kind) }, jail: J ? { id: J.id, hero: J.hero, ts: J.ts, traps: d.t.filter((x) => x.j === J.id) } : null, dirty: [...new Set([...d.j.filter((x) => !x.clean).map((x) => x.hero), ...G.dirt])] });
  if (kp) r.pocket = { n: kp.n, gift, next: kp.visits < 5 ? Math.min(kp.visit + 7200, eve) : eve, day: kp.visits >= 5 || kp.visit + 7200 >= eve, tidy: kp.tidy < day0 };
  save(); const marks = {}; d.p.forEach((p) => p.clean || (marks[p.whom + p.kind] = { ...p, n: (marks[p.whom + p.kind]?.n || 0) + 1 })); const made = {}, got = {}; d.p.forEach((p) => { made[p.who] = (made[p.who] || 0) + (p.kind === 'sig' && p.nice ? 3 : 1); got[p.whom] = (got[p.whom] || 0) + (p.kind === 'sig' && p.nice ? 3 : 1); });
  const boss = Object.entries(made).filter(([x]) => !dead[x] && !d.p.some((p) => p.whom === x && !p.clean)).sort((a, b) => b[1] - a[1])[0]?.[0] || null, room = { geek: 'duplex', biker: 'duplex', trainer: 'gym' }[h] || h;
  return { ...r, boss, almost: {}, ghosts: gone[0] && gone[0] !== h ? [{ hero: gone[0], room, ts: t - 4000 }] : [], live: {}, marks: Object.values(marks).filter((m) => !dead[m.whom]), fresh: d.p.filter((p) => p.whom === h && !p.seen).slice(-12), feed: d.p.slice(-40).reverse(), week: { made, got }, prev: { boss: { h: 'drinker', n: 21 }, cock: { h: 'critic', n: 34 } } };
}
export const call = (o = {}) => (inTg ? real(o) : fake(o));

// ─── живая связь: кто где стоит и что сделал прямо сейчас ───
export function live(on) {   // on({t: 'who', here, eyes}) / act / news / fun / ask / no / duel; возвращает go(где стою) и send(поржать, позвать, ударить)
  let pos = { room: null, x: 0, z: 0 };
  if (!inTg) {               // в пробном режиме — между окнами браузера
    const h = q.has('guest') ? null : me(), here = {}, seen = {}, tell = () => h && chan?.postMessage({ t: 'pos', h, ghost: q.has('ghost'), ...pos }), show = () => { let e = {}; try { e = JSON.parse(localStorage.getItem('house-court'))?.eyes || {}; } catch {} on({ t: 'who', here: { ...here }, eyes: Object.fromEntries(Object.entries(e).map(([k, x]) => [k, x.by])) }); };
    if (chan) chan.onmessage = ({ data: m }) => { if (m.t === 'pos') { if (!here[m.h]) setTimeout(tell, 50); here[m.h] = { room: m.room, x: m.x, z: m.z, ghost: m.ghost }; seen[m.h] = Date.now(); show(); } else if (m.t === 'bye') { delete here[m.h]; show(); } else if (!m.to_ || m.to_ === h) on(m); };
    addEventListener('pagehide', () => chan?.postMessage({ t: 'bye', h })); setInterval(tell, 4000); setInterval(() => { for (const k in here) if (Date.now() - seen[k] > 90000) { delete here[k]; show(); } }, 5000); tell();
    if (q.has('people')) { const P = ['critic', 'cook', 'surfer'].filter((x) => x !== h && !q.has('dead')).slice(0, 2), step = () => { P.forEach((x) => { here[x] = { room: pick([null, 'drinker', 'driver', 'wc', 'officer', { trainer: 'gym', geek: 'duplex', biker: 'duplex' }[h] || h]), x: pick([-1, -0.4, 0.4]), z: 0.6 }; seen[x] = Date.now(); }); show(); }; setTimeout(step, 700); setInterval(step, 14000); }   // показ: будто двое тоже играют
    // судья понарошку: память общая на все окна, живых соседей изображает people=1 (сами соглашаются и бьют наугад)
    const CK = 'house-court', all = (m, to) => { const M = { ...m, to_: to }; chan?.postMessage(M); if (!to || to === h) setTimeout(() => on(M), 0); }, bot = (x) => q.has('people') && x !== h && here[x], judge = (who, o) => {
      let st = {}; try { st = JSON.parse(localStorage.getItem(CK)) || {}; } catch {} const out = [], rooms = { ...here, [h]: { room: pos.room } }; court(st, who, o, Date.now(), rooms, (m, to) => out.push([m, to])); try { localStorage.setItem(CK, JSON.stringify(st)); } catch {}
      out.forEach(([m, to]) => all(m, to)); show(); const r3 = () => Math.floor(Math.random() * 3);
      for (const [m, to] of out) { if (m.t === 'ask' && bot(to)) setTimeout(() => judge(to, { t: 'yes', k: m.k, who: m.who }), 1500); const f = m.t === 'duel' && !m.end && m.ev !== 'flee' && [m.d.a, m.d.b].find(bot); if (f && !m.d.ready.includes(f)) setTimeout(() => judge(f, { t: 'hit', hit: r3(), guard: r3() }), m.ev === 'pick' ? 900 : 7000); } };
    if (q.has('fresh')) try { localStorage.removeItem(CK); } catch {}
    return { go(room, x = 0, z = 0) { pos = { room, x, z }; tell(); }, ok: () => !!chan, send(o) { if (!h || q.has('ghost')) return; if (o.t === 'fun') all({ t: 'fun', m: { k: o.k, who: h, to: o.to || null, v: o.v || 0, n: o.n || 0, room: pos.room } }, null); else judge(h, o); } };
  }
  let ws = null, up = false, wait = 1000, timer, st;
  const open = () => { clearTimeout(timer); if (document.hidden || ws) return; const w = (ws = new WebSocket(API.replace(/^http/, 'ws').replace(/house$/, 'live'))); w.onopen = () => w.send(JSON.stringify({ t: 'hi', v: 2, initData: tg.initData, ...pos })); w.onmessage = (e) => { up = true; wait = 1000; try { on(JSON.parse(e.data)); } catch (x) { console.warn(x); } }; w.onclose = w.onerror = () => { if (ws !== w) return; ws = null; up = false; on({ t: 'who', here: {} }); timer = setTimeout(open, (wait = Math.min(30000, wait * 2))); }; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { const w = ws; ws = null; up = false; w?.close(); } else open(); }); open();
  return { go(room, x = 0, z = 0) { pos = { room, x: +x.toFixed(2), z: +z.toFixed(2) }; clearTimeout(st); st = setTimeout(() => ws?.readyState === 1 && ws.send(JSON.stringify({ t: 'go', ...pos })), 90); }, ok: () => up, send(o) { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); } };
}
