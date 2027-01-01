// Какие пакости сегодня на кнопках. Дважды в день в случайный час весь набор новый, у всех одинаковый.
// Всё считается от времени, без сервера: одинаковый код — одинаковый набор на всех телефонах. Того, что было в прошлый раз, сразу не повторяем; дольше всех не виденные идут вперёд.
import { OWN } from './own.js'; import { COMMON } from './more.js';
const DAY = 86400, START = 20817;                  // 30.12.2026 по Москве: с этого дня считаем, не менять
const rnd = (...a) => { let h = 2166136261; for (const c of a.join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const msk = (t) => Math.floor((t + 10800) / DAY), at = (d, i) => d * DAY - 10800 + Math.floor((i ? 14 + rnd(d, 'день') * 8 : 5 + rnd(d, 'утро') * 7) * 3600);   // смена утром между 5 и 12, днём между 14 и 22 по Москве
export const period = (t) => { const d = msk(t); return Math.max(0, (d - START) * 2 + (t >= at(d, 0)) + (t >= at(d, 1))); };
export const nextAt = (t) => { const d = msk(t); return [at(d, 0), at(d, 1), at(d + 1, 0)].find((x) => x > t); };
const OLD = new Set(['poop', 'borsch', 'rat', 'boom', 'cake']), cache = {};
export const POOL = (h) => (h === '*' ? ['poop', 'borsch', 'rat', 'boom', 'cake', ...Object.keys(COMMON)] : OWN[h].map((_, i) => 'p' + (i + 1)));
function pickSet(h, n, p) {
  const c = (cache[h] ||= { all: POOL(h), used: {}, sets: [] }), base = h === '*' ? 5 : OWN[h].filter((o) => !o.do).length;
  while (c.sets.length <= p) { const q = c.sets.length, prev = c.sets[q - 1] || [], score = (k) => (c.used[k] === undefined ? ((h === '*' ? OLD.has(k) : +k.slice(1) <= base) ? 2 : 9) : q - c.used[k]) + rnd(h, k, q) * 2.5; const L = c.all.filter((k) => !prev.includes(k) || c.all.length < n * 2).sort((a, b) => score(b) - score(a)).slice(0, n); L.forEach((k) => (c.used[k] = q)); c.sets.push(L); }
  return c.sets[p];
}
const show = typeof location !== 'undefined' && /^(localhost|127\.)/.test(location.hostname) ? new URLSearchParams(location.search).get('set') : null;   // только в пробном режиме: set=old — прежние постоянные кнопки для старых проверок, set=new — все новые разом для показа
export const deck = (whom, t) => { if (show === 'old') return ['weak', 'p1', 'p2', 'p3', 'poop', 'borsch', 'rat', 'boom', 'cake', 'sig']; if (show === 'new') return [...OWN[whom].flatMap((o, i) => (o.do ? ['p' + (i + 1)] : [])), ...Object.keys(COMMON), 'sig']; const p = period(t), i = (a, b) => rnd(a, p) - rnd(b, p); return ['weak', ...[...pickSet(whom, 3, p)].sort(i), ...[...pickSet('*', 5, p)].sort(i), 'sig']; };
