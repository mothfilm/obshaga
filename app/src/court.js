// Судья: приглашения (махач) и сам махач. Один и тот же код на сервере и в пробном режиме.
// Кусок между метками копирует в worker/src/index.js команда: node tests/court.mjs --copy. Правишь тут — копируй туда.
// st — память: {d — идущий махач, asks — кто кого зовёт, eyes — у кого фингал}. rooms — кто онлайн: {hero: {room, ghost}}. out(сообщение, кому) — кому = null значит всем.
// <судья>
const ASKS = new Set(['fight']), STALE = 150000, ASK = 120000, NAP = 15000, LAST = 5, moscow = (ms) => Math.floor((ms / 1000 + 10800) / 86400);
const duelView = (d) => ({ id: d.id, a: d.a, b: d.b, r: d.r, sa: d.sa, sb: d.sb, ready: Object.keys(d.p) });
function court(st, me, q, now, rooms, out) {
  const on = (h) => !!rooms[h] && !rooms[h].ghost, no = (who, why) => out({ t: 'no', who, why }, me); st.asks ||= {}; st.eyes ||= {};
  if (st.d && (now - st.d.at > STALE || (!on(st.d.a) && !on(st.d.b)))) st.d = null;
  for (const h in st.eyes) if (st.eyes[h].day !== moscow(now)) delete st.eyes[h];
  const d = st.d, mine = d && (d.a === me || d.b === me), foe = mine && (d.a === me ? d.b : d.a);
  if (q.t === 'ask') { if (!ASKS.has(q.k) || q.to === me || !on(q.to)) return no(q.to, 'gone'); if (q.k === 'fight' && d) return no(q.to, 'busy'); st.asks[me] = { k: q.k, to: q.to, at: now }; return out({ t: 'ask', k: q.k, who: me }, q.to); }
  if (q.t === 'nope') { const a = st.asks[q.who]; if (a?.to === me) { delete st.asks[q.who]; out({ t: 'no', who: me, why: 'nope', k: a.k }, q.who); } return; }
  if (q.t === 'yes') {
    const a = st.asks[q.who]; if (!a || a.to !== me || a.k !== q.k || now - a.at > ASK || !on(q.who)) return no(q.who, 'late'); if (a.k === 'fight' && d) return no(q.who, 'busy'); delete st.asks[q.who];
    st.d = { id: now, a: q.who, b: me, r: 1, sa: 0, sb: 0, p: {}, at: now }; return out({ t: 'duel', ev: 'go', d: duelView(st.d) }, null);
  }
  if (!mine) return;
  const finish = (win, ev, x) => { const lose = win === d.a ? [d.b] : win === d.b ? [d.a] : [d.a, d.b]; if (ev === 'round') for (const h of lose) st.eyes[h] = { day: moscow(now), by: win || (h === d.a ? d.b : d.a) }; st.d = null; out({ t: 'duel', ev, d: duelView(d), end: true, win, ...x }, null); };
  if (q.t === 'flee') return finish(foe, 'flee', { who: me });
  if (q.t === 'hit' && [0, 1, 2].includes(q.hit) && [0, 1, 2].includes(q.guard) && !d.p[me]) { d.p[me] = [q.hit, q.guard, now]; d.at = now; }
  else if (q.t === 'wake' && d.p[me] && !d.p[foe] && now - d.p[me][2] >= NAP) d.p[foe] = [-1, -1, now];   // уснул: не бьёт и не закрывается
  else return;
  const A = d.p[d.a], B = d.p[d.b]; if (!A || !B) return out({ t: 'duel', ev: 'pick', d: duelView(d) }, null);
  const ha = A[0] >= 0 && A[0] !== B[1], hb = B[0] >= 0 && B[0] !== A[1], h = { a: A.slice(0, 2), b: B.slice(0, 2), ha, hb, r: d.r }; d.sa += +ha; d.sb += +hb; d.p = {}; d.r++; d.at = now;
  if (h.r >= 3 && (d.sa !== d.sb || h.r >= LAST)) return finish(d.sa === d.sb ? null : d.sa > d.sb ? d.a : d.b, 'round', { h });   // три раза, а поровну — ещё до пяти
  out({ t: 'duel', ev: 'round', d: duelView(d), h }, null);
}
// </судья>
export { court, duelView };
