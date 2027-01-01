// Сервер общего дома. POST /house — всё состояние и действия (функция house), GET /live — живая связь (класс House).
// Подпись Telegram проверяется открытым ключом (Ed25519): токен бота серверу не нужен и нигде не хранится.
// Кто есть кто — config.json в корне репозитория: номер бота и «номер Телеграма → жилец».
import CFG from '../../config.json';
import LIST from '../kinds.json';   // какие пакости есть: личных у каждого и общие. Пишет node tests/decks.mjs --write, при выкладке обновляется сам
const BOT = CFG.botId;
const TG_KEY = 'e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d';   // открытый ключ самого Telegram, один на всех ботов
const MAX_AGE = 48 * 3600;

const hex = (s) => Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const int = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0);

export async function verify(initData, now, key = TG_KEY) {
  const p = new URLSearchParams(initData), sig = p.get('signature');
  if (!sig || new Set(p.keys()).size !== [...p].length || [...p].some(([k, v]) => /[\r\n]/.test(k + v))) return null;   // повторы и переносы строк: ими склеивали дату с соседней строкой, и вход становился вечным
  p.delete('hash'); p.delete('signature');
  const text = `${BOT}:WebAppData\n` + [...p].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  try {
    const k = await crypto.subtle.importKey('raw', hex(key), { name: 'Ed25519' }, false, ['verify']);
    if (!(await crypto.subtle.verify('Ed25519', k, b64(sig), new TextEncoder().encode(text)))) return null;
    const age = now - Number(p.get('auth_date')); if (!(age >= -300 && age <= MAX_AGE)) return null;   // именно так: с NaN и датой из будущего тоже не пускаем
    const user = JSON.parse(p.get('user'));
    return Number.isSafeInteger(user.id) ? { user, chat: p.get('chat_instance') } : null;
  } catch { return null; }
}

// Общий дом. Кто есть кто — по номеру Телеграма, наружу уходят только клички.
// {room — где стою, act: {whom, kind, nonce} — подляна, clean: [id] — убрал у себя, seen: id — досмотрел до этой, trap: {kind, nonce} — ловушка на дальняк, wash: true — отмылся, enter: true — именно зашёл, а не открытая страница спрашивает, loot: id — забрать мешок, grope: true — пошарить в очке, told: id — видел, кто меня обнёс, news: номер — прочитал окно «Чё нового», body: {whom, do: 'fit' | 'wash' | 'seat', fit, seat} — поиграться с телом умершего} -> {hero, now, live, marks, fresh, feed, week, prev, boss, cock, almost, dead, bodies, ghosts, pocket}
// Никому ничего не пишем и не напоминаем. Не заходил семь дней — умер насовсем (tenants.dead): ничего не может, и ему ничего нельзя, заходит духом (ghost). Чужой — зритель (guest). Умерли все, кто заселялся, — over. Воскрешения нет: только руками в базе: UPDATE tenants SET dead = NULL, last = unixepoch() WHERE hero = ….
const TENANTS = CFG.players;
const HEROES = new Set(['surfer', 'glutton', 'critic', 'drinker', 'cook', 'miner', 'officer', 'geek', 'biker', 'driver', 'trainer']), KINDS = new Set(['weak', 'poop', 'bucket', 'rat', 'borsch', 'boom', 'paint', 'music', 'cake', 'sig']), KIND = (k, whom) => typeof k === 'string' && (KINDS.has(k) || LIST.common.includes(k) || (/^p[1-9]\d?$/.test(k) && +k.slice(1) <= LIST.pers[whom])), ROOMS = new Set(['surfer', 'miner', 'glutton', 'cook', 'drinker', 'officer', 'duplex', 'critic', 'driver', 'wc', 'gym']), TRAPS = new Set(['lock', 'paper', 'film', 'glue', 'rat', 'bomb']), FITS = new Set(['clown', 'santa', 'bride', 'spider', 'beach']), JAIL_FROM = 5;
export const weekStart = (t) => { const d = 86400, m = t + 3 * 3600; return Math.floor((m - 4 * d) / (7 * d)) * 7 * d + 4 * d - 3 * 3600; };   // понедельник 00:00 по Москве
// Супер-удар: коронный номер раз в день (по Москве), в рейтинге идёт за три обоим: и сделавшему, и огрёбшему. Сделанные до SUPER считаются по-старому, за одну
const SUPER = 0; const WORTH = `CASE WHEN kind = 'sig' AND ts >= ${SUPER} THEN 3 ELSE 1 END`;
const DAY = 86400, LIFE = 7 * DAY, WAIT = 15 * 60, KEEP = 3600, changed = (w) => w.meta?.changes ?? w.changes;
const bury = (db, now) => db.prepare('UPDATE tenants SET dead = last + ?1 WHERE dead IS NULL AND last <= ?2 - ?1').bind(LIFE, now).run();
// Статус недели не скачет: вышел вперёд один — 15 минут «почти», потом получил и держишь не меньше часа. Ничья оставляет прежнего.
async function crown(kind, lead, now, W, dead, db) {
  const c = (await db.prepare('SELECT * FROM crowns WHERE kind = ?').bind(kind).first()) || { hero: null, since: 0, cand: null, cand_since: 0 }, was = JSON.stringify([c.hero, c.since, c.cand, c.cand_since]), free = !c.hero || now - c.since >= KEEP;
  if (c.hero && (dead[c.hero] || (c.since < W && free))) { c.hero = null; c.since = 0; }
  const up = lead && lead !== c.hero ? lead : null; if (up !== c.cand) { c.cand = up; c.cand_since = up ? now : 0; }
  if (c.cand && now - c.cand_since >= WAIT && (!c.hero || now - c.since >= KEEP)) { c.hero = c.cand; c.since = now; c.cand = null; c.cand_since = 0; }
  if (JSON.stringify([c.hero, c.since, c.cand, c.cand_since]) !== was) await db.prepare('INSERT INTO crowns (kind, hero, since, cand, cand_since) VALUES (?,?,?,?,?) ON CONFLICT (kind) DO UPDATE SET hero = excluded.hero, since = excluded.since, cand = excluded.cand, cand_since = excluded.cand_since').bind(kind, c.hero, c.since, c.cand, c.cand_since).run();
  return { hero: c.hero, almost: c.cand ? { h: c.cand, at: Math.max(c.cand_since + WAIT, c.hero ? c.since + KEEP : 0) } : null };
}
// Карман пакостей: один на всех соседей, подляна и ловушка стоят по одной. Новый день (по Москве) — добираем до DAILY;
// зашёл ещё раз не раньше чем через GAP — +1, до VISITS раз в день; убрал весь срач — +1 раз в день; больше FULL не лезет.
const DAILY = 5, FULL = 10, VISITS = 5, GAP = 2 * 3600; const msk = (t) => Math.floor((t + 3 * 3600) / DAY);
async function refill(q, hero, now, db) {
  const day = msk(now), gift = {}, was = (await db.prepare('SELECT n, day FROM pockets WHERE hero = ?').bind(hero).first()) || { n: 0, day: 0 };
  if (was.day < day) { if (changed(await db.prepare('INSERT INTO pockets (hero, n, day, visit) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (hero) DO UPDATE SET n = max(n, ?2), day = ?3, visit = ?4, visits = 0 WHERE day < ?3').bind(hero, DAILY, day, now).run())) gift.day = Math.max(0, DAILY - was.n); }
  else if (q.enter === true && changed(await db.prepare('UPDATE pockets SET n = n + 1, visits = visits + 1, visit = ?2 WHERE hero = ?1 AND visit <= ?2 - ?3 AND visits < ?4 AND n < ?5').bind(hero, now, GAP, VISITS, FULL).run())) gift.visit = 1;
  return gift;
}
const take = async (db, hero) => changed(await db.prepare('UPDATE pockets SET n = n - 1 WHERE hero = ? AND n > 0').bind(hero).run()), giveBack = (db, hero) => db.prepare('UPDATE pockets SET n = n + 1 WHERE hero = ?').bind(hero).run();
// Добыча. Нычка: кого нет больше суток, у того под диваном +STASH за каждый день, до FULL; ни разу не заходил — считаем от LAUNCH.
// Мешок из-под дивана торчит раз-два в день в случайный час у кого-то из них, кто первый — забирает половину, не больше одной хаты в день на вора. Остаток хозяину, когда вернётся.
// Мешок Кузьмича — раз в день в случайную хату, +SACK первому. Очко на дальняке — раз в день каждому: 1–3 или обосрался. Час и хату заранее не показываем: в них и смысл.
const STASH = 3, SACK = 3, LAUNCH = CFG.launch, HOME = (h) => ({ geek: 'duplex', biker: 'duplex', trainer: 'gym' })[h] || h, any = (a) => a[Math.floor(Math.random() * a.length)], dawn = (now) => msk(now) * DAY - 3 * 3600;
// Новогодний подгон, разовый: +gift каждому один раз (накануне, в сам день и до конца дня till), сверх FULL; day — 31 декабря 2027 по Москве: в очке всем верные +3, а жилец critic только обсирается, зато сколько угодно раз. Следующий праздник — новые числа.
// Дни — номера msk(). Кончились — код молчит сам, выключать нечего. Кому подарили — строка loot kind = 'gift' (at и who пустые, поэтому в мешки и в «Кто кого» не попадает).
const NY = { gift: 5, day: 21183, till: 21184 }, onTop = (db, hero, k) => db.prepare('UPDATE pockets SET n = n + ?2 WHERE hero = ?1').bind(hero, k).run();
const stashOf = (since, row, now) => { const b = row && row.ts >= since ? row : { n: 0, ts: since }, d = Math.max(0, Math.floor((now - b.ts) / DAY)); return { n: Math.min(FULL, b.n + STASH * d), ts: b.ts + d * DAY }; };
const addTo = async (db, hero, k) => { const a = (await db.prepare('SELECT n FROM pockets WHERE hero = ?').bind(hero).first())?.n || 0; await db.prepare('UPDATE pockets SET n = max(n, min(?2, n + ?3)) WHERE hero = ?1').bind(hero, FULL, k).run(); return Math.max(0, Math.min(k, FULL - a)); };
const openBags = async (db, now, dead) => (await db.prepare("SELECT id, kind, room, whom FROM loot WHERE who IS NULL AND kind <> 'wc' AND at <= ?1 AND at > ?1 - ?2 ORDER BY id").bind(now, DAY).all()).results.filter((b) => !dead[b.whom]);
async function drops(hero, last, dead, now, db) {
  const day = msk(now); let fell = false;
  if (!(await db.prepare("SELECT 1 AS x FROM loot WHERE kind = 'sack' AND day = ?").bind(day).first())) for (const [kind, slot] of [['stash', '1'], ['stash', '2'], ['sack', '1']]) await db.prepare('INSERT INTO loot (kind, day, slot, at) VALUES (?,?,?,?) ON CONFLICT (kind, day, slot) DO NOTHING').bind(kind, day, slot, slot === '2' && Math.random() < 0.5 ? null : dawn(now) + 9 * 3600 + Math.floor(Math.random() * 13 * 3600)).run();
  const bags = await openBags(db, now, dead);
  for (const b of bags.filter((x) => !x.room)) {
    let whom = null, room;
    if (b.kind === 'sack') room = any([...ROOMS].filter((r) => ![...HEROES].some((h) => HOME(h) === r && dead[h])));
    else { const rows = Object.fromEntries((await db.prepare('SELECT hero, n, ts FROM stashes').all()).results.map((r) => [r.hero, r])), ok = [...HEROES].filter((h) => h !== hero && !dead[h] && now - (last[h] ?? LAUNCH) >= DAY && stashOf(last[h] ?? LAUNCH, rows[h], now).n > 1 && !bags.some((x) => x.whom === h)); whom = any(ok); if (!whom) continue; room = HOME(whom); }
    if (changed(await db.prepare('UPDATE loot SET room = ?, whom = ? WHERE id = ? AND room IS NULL').bind(room, whom, b.id).run())) { Object.assign(b, { room, whom }); fell = true; }
  }
  return fell;
}
async function grab(id, hero, last, dead, now, db) {   // мешок — тому, чей запрос первым записал who
  const b = (await openBags(db, now, dead)).find((x) => x.id === id && x.room), full = FULL - ((await db.prepare('SELECT n FROM pockets WHERE hero = ?').bind(hero).first())?.n || 0);
  if (!b) { const mine = await db.prepare('SELECT id, kind, n FROM loot WHERE id = ? AND who = ? AND n > 0').bind(id, hero).first(); return mine ? { r: 'ok', ...mine } : { r: 'late' }; }
  if (full <= 0) return { r: 'full' }; let n = Math.min(SACK, full), left = null;
  if (b.kind === 'stash') { left = stashOf(last[b.whom] ?? LAUNCH, await db.prepare('SELECT n, ts FROM stashes WHERE hero = ?').bind(b.whom).first(), now); n = Math.min(Math.ceil(left.n / 2), full); if (n < 1 || b.whom === hero) return { r: 'late' }; }
  if (!changed(await db.prepare(`UPDATE loot SET who = ?1, n = ?2, ts = ?3 WHERE id = ?4 AND who IS NULL AND (kind = 'sack' OR NOT EXISTS (SELECT 1 FROM loot WHERE kind = 'stash' AND who = ?1 AND whom <> ?1 AND ts >= ?5))`).bind(hero, n, now, id, dawn(now)).run())) return { r: (await db.prepare('SELECT who FROM loot WHERE id = ?').bind(id).first())?.who ? 'late' : 'limit' };
  if (left) await db.prepare('INSERT INTO stashes (hero, n, ts) VALUES (?,?,?) ON CONFLICT (hero) DO UPDATE SET n = excluded.n, ts = excluded.ts').bind(b.whom, left.n - n, left.ts).run();
  await addTo(db, hero, n); return { r: 'ok', id, kind: b.kind, n };
}
async function house(q, who, now, db) {
  const hero = TENANTS[who.user.id] || null, room = ROOMS.has(q.room) ? q.room : null; await bury(db, now);
  const all = (await db.prepare('SELECT hero, last, room, dead FROM tenants').all()).results, dead = Object.fromEntries(all.filter((t) => t.dead).map((t) => [t.hero, t.dead])), last = Object.fromEntries(all.map((t) => [t.hero, t.last])), res = { hero, now, dead };
  if (all.length && all.every((t) => t.dead)) return { ...res, over: true };
  if (!hero) res.guest = true;
  else if (dead[hero]) { res.ghost = true; if (room) await db.prepare('INSERT INTO ghosts (hero, room, ts) VALUES (?,?,?) ON CONFLICT (hero, room) DO UPDATE SET ts = excluded.ts').bind(hero, room, now).run(); }
  if (res.guest || res.ghost) q = {};                    // дух и зритель только смотрят
  else await db.prepare('INSERT INTO tenants (hero, last, room) VALUES (?,?,?) ON CONFLICT (hero) DO UPDATE SET last = excluded.last, room = coalesce(excluded.room, room)').bind(hero, now, room).run();
  const gift = res.guest || res.ghost ? {} : await refill(q, hero, now, db); let wiped = 0, loot = null;
  if (!res.guest && !res.ghost && now - (last[hero] ?? LAUNCH) >= DAY) {   // вернулся: мешок из-под дивана убираем, нычку — в карман. back — от какого захода уже отдали, чтобы два запроса разом не дали дважды
    await db.prepare("UPDATE loot SET who = whom, n = 0, ts = ?2 WHERE kind = 'stash' AND whom = ?1 AND who IS NULL").bind(hero, now).run(); const old = last[hero] ?? 0, s = stashOf(last[hero] ?? LAUNCH, await db.prepare('SELECT n, ts FROM stashes WHERE hero = ?').bind(hero).first(), now);
    if (changed(await db.prepare('INSERT INTO stashes (hero, n, ts, back) VALUES (?1, 0, ?2, ?3) ON CONFLICT (hero) DO UPDATE SET n = 0, ts = ?2, back = ?3 WHERE back IS NOT ?3').bind(hero, now, old).run()) && s.n) gift.stash = await addTo(db, hero, s.n);
  }
  if (!res.guest && !res.ghost && msk(now) >= NY.day - 1 && msk(now) <= NY.till && changed(await db.prepare("INSERT INTO loot (kind, day, slot, whom, n, ts) VALUES ('gift', ?1, ?2, ?2, ?3, ?4) ON CONFLICT (kind, day, slot) DO NOTHING").bind(NY.day, hero, NY.gift, now).run())) { await onTop(db, hero, NY.gift); gift.ny = NY.gift; }
  last[hero] = res.guest ? undefined : now; const fell = await drops(hero, last, dead, now, db);
  if (int(q.news) && hero && !res.ghost) await db.prepare('INSERT INTO news (hero, v) VALUES (?,?) ON CONFLICT (hero) DO UPDATE SET v = max(v, excluded.v)').bind(hero, Math.min(q.news, 1000)).run();   // окно «Чё нового» — один раз каждому, на любом телефоне
  res.news = (await db.prepare('SELECT v FROM news WHERE hero = ?').bind(hero).first())?.v || 0;
  if (int(q.told)) await db.prepare("UPDATE loot SET told = 1 WHERE kind = 'stash' AND whom = ? AND id <= ?").bind(hero, q.told).run();
  if (int(q.loot)) loot = await grab(q.loot, hero, last, dead, now, db);
  const party = msk(now) === NY.day, sunk = party && hero === 'critic';
  if (q.grope === true && party) {
    const w = await db.prepare(`INSERT INTO loot (kind, day, slot, at, room, who, n, ts, clean) VALUES ('wc', ?1, ?2, ?3, 'wc', ?2, ?4, ?3, ?5) ON CONFLICT (kind, day, slot) DO ${sunk ? 'UPDATE SET ts = excluded.ts, clean = 0' : 'NOTHING'}`).bind(NY.day, hero, now, sunk ? 0 : SACK, sunk ? 0 : 1).run();
    if (!changed(w)) loot = { r: 'limit' }; else { if (!sunk) await onTop(db, hero, SACK); loot = { r: 'ok', kind: 'wc', n: sunk ? 0 : SACK, ...(sunk && { deeper: true }) }; }
  } else if (q.grope === true) {
    const full = FULL - (await db.prepare('SELECT n FROM pockets WHERE hero = ?').bind(hero).first()).n, n = Math.random() < 0.4 ? 0 : Math.min(full, 1 + Math.floor(Math.random() * 3));
    if (full <= 0) loot = { r: 'full' }; else if (!changed(await db.prepare("INSERT INTO loot (kind, day, slot, at, room, who, n, ts, clean) VALUES ('wc', ?1, ?2, ?3, 'wc', ?2, ?4, ?3, ?5) ON CONFLICT (kind, day, slot) DO NOTHING").bind(msk(now), hero, now, n, n ? 1 : 0).run())) loot = { r: 'limit' }; else { if (n) await addTo(db, hero, n); loot = { r: 'ok', kind: 'wc', n }; }
  }
  if (loot?.r === 'ok') res.fire = { t: 'loot', m: await db.prepare(`SELECT id, kind, who, whom, room, n, ts FROM loot WHERE who = ?1 AND ${loot.id ? 'id = ?2' : "kind = 'wc' AND day = ?2"}`).bind(hero, loot.id || msk(now)).first() }; else if (fell) res.fire = { t: 'news' };
  for (const id of (Array.isArray(q.clean) ? q.clean : []).filter(int).slice(0, 20)) wiped += changed(await db.prepare('UPDATE pranks SET clean = 1 WHERE clean = 0 AND id <= ? AND whom = ? AND kind = (SELECT kind FROM pranks WHERE id = ? AND whom = ?)').bind(id, hero, id, hero).run());   // одинаковое убирается разом
  if (int(q.seen)) await db.prepare('UPDATE pranks SET seen = 1 WHERE id <= ? AND whom = ?').bind(q.seen, hero).run();
  const a = q.act;
  if (a) {
    const nonce = String(a.nonce || '').slice(0, 40);
    if (!HEROES.has(a.whom) || a.whom === hero || !KIND(a.kind, a.whom) || !nonce) return { error: 'bad act' };
    if (dead[a.whom]) res.act = 'dead'; else {
    // одна из кармана, хоть все в одного; не чаще раза в 2 секунды; повтор той же (nonce) не считаем. Сначала берём из кармана, не записалась — возвращаем
    const had = () => db.prepare('SELECT 1 AS x FROM pranks WHERE nonce = ? AND who = ?').bind(nonce, hero).first();
    const spent = a.kind === 'sig' && (await db.prepare("SELECT 1 AS x FROM pranks WHERE who = ? AND kind = 'sig' AND ts >= ?").bind(hero, Math.max(SUPER, dawn(now))).first());
    if (await had()) res.act = 'ok'; else if (spent) res.act = 'super'; else if (!(await take(db, hero))) res.act = 'empty'; else {
    const w = await db.prepare(`INSERT INTO pranks (who, whom, kind, ts, nonce) SELECT ?1, ?2, ?3, ?4, ?5 WHERE NOT EXISTS (SELECT 1 FROM pranks WHERE nonce = ?5)
      AND NOT EXISTS (SELECT 1 FROM pranks WHERE who = ?1 AND ts > ?4 - 2) AND NOT (?3 = 'sig' AND EXISTS (SELECT 1 FROM pranks WHERE who = ?1 AND kind = 'sig' AND ts >= ?6))`).bind(hero, a.whom, a.kind, now, nonce, Math.max(SUPER, dawn(now))).run();
    const n = changed(w); if (!n) await giveBack(db, hero); res.act = n || (await had()) ? 'ok' : 'wait'; if (n) res.fire = { t: 'act', m: await db.prepare('SELECT id, who, whom, kind, ts FROM pranks WHERE nonce = ?').bind(nonce).first() }; } }
  }
  // Тело умершего: нарядить, помыть, пересадить. Из кармана не берём, в рейтинг и подляны не пишем
  if (q.body) {
    const { whom, do: did, fit = null, seat = 0 } = q.body; if (!HEROES.has(whom) || !['fit', 'wash', 'seat'].includes(did) || (did === 'fit' && fit !== null && !FITS.has(fit)) || (did === 'seat' && ![0, 1, 2, 3].includes(seat))) return { error: 'bad body' };
    if (!dead[whom]) res.body = 'no'; else {
      const [col, v] = { fit: ['fit', fit], wash: ['washed', now], seat: ['seat', seat] }[did];
      await db.prepare(`INSERT INTO bodies (hero, ${col}, who, did, ts) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (hero) DO UPDATE SET ${col} = excluded.${col}, who = excluded.who, did = excluded.did, ts = excluded.ts`).bind(whom, v, hero, did, now).run(); res.body = 'ok'; res.fire = { t: 'news' };
    }
  }
  if (hero) res.super = !!(await db.prepare("SELECT 1 AS x FROM pranks WHERE who = ? AND kind = 'sig' AND ts >= ?").bind(hero, Math.max(SUPER, dawn(now))).first());
  res.bodies = Object.fromEntries((await db.prepare('SELECT hero, fit, seat, washed, who, did, ts FROM bodies').all()).results.filter((b) => dead[b.hero]).map(({ hero: h, ...b }) => [h, b]));
  if (q.wash === true) wiped += changed(await db.prepare('UPDATE jails SET clean = 1 WHERE clean = 0 AND hero = ?').bind(hero).run()) + changed(await db.prepare("UPDATE loot SET clean = 1 WHERE clean = 0 AND kind = 'wc' AND who = ?").bind(hero).run());
  if (wiped && changed(await db.prepare(`UPDATE pockets SET n = n + 1, tidy = ?2 WHERE hero = ?1 AND n < ?3 AND tidy < ?2
    AND NOT EXISTS (SELECT 1 FROM pranks WHERE whom = ?1 AND clean = 0) AND NOT EXISTS (SELECT 1 FROM jails WHERE hero = ?1 AND clean = 0) AND NOT EXISTS (SELECT 1 FROM loot WHERE who = ?1 AND kind = 'wc' AND clean = 0)`).bind(hero, msk(now), FULL).run())) gift.tidy = 1;
  if (q.trap) {                                         // ловушка на дальняке: по одной каждого вида от человека, пока не сработали
    const nonce = String(q.trap.nonce || '').slice(0, 40); if (!TRAPS.has(q.trap.kind) || !nonce) return { error: 'bad trap' };
    if (await db.prepare('SELECT 1 AS x FROM traps WHERE nonce = ?1 AND who = ?2').bind(nonce, hero).first()) res.trap = 'ok'; else if (!(await take(db, hero))) res.trap = 'empty'; else {
    const w = await db.prepare('INSERT INTO traps (who, kind, ts, nonce) SELECT ?1, ?2, ?3, ?4 WHERE NOT EXISTS (SELECT 1 FROM traps WHERE nonce = ?4 OR (who = ?1 AND kind = ?2 AND jail IS NULL))').bind(hero, q.trap.kind, now, nonce).run(); res.trap = changed(w) ? 'ok' : 'wait'; if (changed(w)) res.fire = { t: 'news' }; else await giveBack(db, hero); }
  }
  // next — когда за новый заход дадут ещё (сегодня уже всё выбрал — полночь по Москве); tidy — дадут ли сегодня за уборку
  if (hero && !res.ghost) { const p = await db.prepare('SELECT n, visit, visits, tidy FROM pockets WHERE hero = ?').bind(hero).first(), eve = (msk(now) + 1) * DAY - 3 * 3600; res.pocket = { n: p.n, gift, next: p.visits < VISITS ? Math.min(p.visit + GAP, eve) : eve, day: p.visits >= VISITS || p.visit + GAP >= eve, tidy: p.tidy < msk(now) }; }
  const W = weekStart(now), P = W - 7 * 86400, by = (l) => Object.fromEntries(l.results.map((r) => [r.h, r.n]));
  // Петушара — кто один впереди всех по полученному за неделю и огрёб не меньше JAIL_FROM. Заряжен дальняк — идёт туда сразу, но не чаще раза в сутки.
  // Срач лежит, пока хозяин сам не уберёт. Засранная хата (или не отмылся после дальняка) — в Смотрящие не берём, и действующего может сменить тот, у кого чисто
  const mess = new Set((await db.prepare('SELECT whom AS h FROM pranks WHERE clean = 0 UNION SELECT hero AS h FROM jails WHERE clean = 0 UNION SELECT who AS h FROM loot WHERE clean = 0').all()).results.map((x) => x.h));
  const top = async (sql, neat) => { const l = (await db.prepare(sql).bind(W).all()).results.filter((x) => !dead[x.h] && !(neat && mess.has(x.h))); return l[0]?.n > (l[1]?.n || 0) ? l[0] : null; };
  const lc = await top(`SELECT whom AS h, sum(${WORTH}) AS n FROM pranks WHERE ts >= ? GROUP BY whom ORDER BY n DESC`), lb = await top(`SELECT h, sum(w) AS n FROM (SELECT who AS h, ${WORTH} AS w FROM pranks WHERE ts >= ?1 UNION ALL SELECT who AS h, 1 AS w FROM traps WHERE hit >= ?1) GROUP BY h ORDER BY n DESC`, true);
  const kc = await crown('cock', lc?.n >= JAIL_FROM ? lc.h : null, now, W, dead, db), kb = await crown('boss', lb?.h || null, now, W, dead, db), cock = kc.hero; Object.assign(res, { cock, boss: kb.hero, almost: { cock: kc.almost, boss: kb.almost } });
  if (cock && (await db.prepare('SELECT 1 AS x FROM traps WHERE jail IS NULL LIMIT 1').first())) {
    const day = Math.floor((now + 3 * 3600) / 86400), w = await db.prepare('INSERT INTO jails (hero, day, ts) VALUES (?,?,?) ON CONFLICT (hero, day) DO NOTHING').bind(cock, day, now).run();
    if (w.meta?.changes ?? w.changes) await db.prepare('UPDATE traps SET jail = (SELECT id FROM jails WHERE hero = ? AND day = ?), hit = ? WHERE jail IS NULL').bind(cock, day, now).run();
  }
  const [loaded, jail, jailed, dirty] = await db.batch([db.prepare('SELECT who, kind FROM traps WHERE jail IS NULL'), db.prepare('SELECT id, hero, ts FROM jails WHERE ts > ? ORDER BY id DESC LIMIT 1').bind(now - 3 * 86400), db.prepare('SELECT who, kind FROM traps WHERE jail = (SELECT max(id) FROM jails) ORDER BY id'), db.prepare('SELECT DISTINCT hero FROM jails WHERE clean = 0')]);
  res.wc = { n: loaded.results.length, mine: loaded.results.filter((t) => t.who === hero).map((t) => t.kind) }; res.jail = jail.results[0] ? { ...jail.results[0], traps: jailed.results } : null; const groped = (await db.prepare("SELECT DISTINCT who FROM loot WHERE kind = 'wc' AND clean = 0").all()).results.map((r) => r.who).filter((h) => !dead[h]); res.groped = groped; res.dirty = [...new Set([...dirty.results.map((r) => r.hero).filter((h) => !dead[h]), ...groped])];
  // open — что лежит прямо сейчас (сколько внутри, не говорим); log — кто что унёс; robbed — кто обнёс меня, пока я не видел; raid, grope — сегодня уже
  const [log, robbed, today] = await db.batch([db.prepare("SELECT id, kind, who, whom, room, n, ts FROM loot WHERE who IS NOT NULL AND (kind <> 'stash' OR who <> whom) ORDER BY ts DESC, id DESC LIMIT 15"), db.prepare("SELECT id, kind, who, whom, room, n, ts FROM loot WHERE kind = 'stash' AND whom = ?1 AND who <> ?1 AND told = 0 ORDER BY id DESC LIMIT 5").bind(res.ghost ? null : hero), db.prepare("SELECT DISTINCT kind FROM loot WHERE who = ?1 AND ts >= ?2 AND (kind <> 'stash' OR whom <> ?1)").bind(hero, dawn(now))]), did = (k) => today.results.some((r) => r.kind === k);
  res.loot = { open: (await openBags(db, now, dead)).filter((b) => b.room), log: log.results, robbed: robbed.results.reverse(), raid: did('stash'), grope: did('wc') && !sunk, party, again: sunk && did('wc'), got: loot };
  const [live, marks, fresh, feed, made, got, pm, pg, gh] = await db.batch([
    db.prepare('SELECT hero, last, room FROM tenants WHERE dead IS NULL'),
    db.prepare('SELECT max(id) AS id, whom, kind, who, ts, count(*) AS n FROM pranks WHERE clean = 0 GROUP BY whom, kind'),
    db.prepare('SELECT id, who, whom, kind, ts FROM pranks WHERE whom = ? AND seen = 0 ORDER BY id DESC LIMIT 12').bind(res.ghost ? null : hero),
    db.prepare('SELECT id, who, whom, kind, ts FROM pranks ORDER BY id DESC LIMIT 40'),
    db.prepare(`SELECT h, sum(w) AS n FROM (SELECT who AS h, ${WORTH} AS w FROM pranks WHERE ts >= ?1 UNION ALL SELECT who AS h, 1 AS w FROM traps WHERE hit >= ?1) GROUP BY h`).bind(W), db.prepare(`SELECT whom AS h, sum(${WORTH}) AS n FROM pranks WHERE ts >= ? GROUP BY whom`).bind(W),
    db.prepare(`SELECT who AS h, sum(${WORTH}) AS n FROM pranks WHERE ts >= ? AND ts < ? GROUP BY who ORDER BY n DESC, h LIMIT 1`).bind(P, W), db.prepare(`SELECT whom AS h, sum(${WORTH}) AS n FROM pranks WHERE ts >= ? AND ts < ? GROUP BY whom ORDER BY n DESC, h LIMIT 1`).bind(P, W),
    db.prepare('SELECT hero, room, ts FROM ghosts WHERE ts > ? ORDER BY ts DESC LIMIT 20').bind(now - 5 * DAY),
  ]);
  return { ...res, live: Object.fromEntries(live.results.map((r) => [r.hero, { last: r.last, room: r.room }])), ghosts: gh.results, marks: marks.results.filter((m) => !dead[m.whom]), fresh: fresh.results.reverse(), feed: feed.results, week: { made: by(made), got: by(got) }, prev: { boss: pm.results[0] || null, cock: pg.results[0] || null } };
}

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
// Живая связь: кто где стоит прямо сейчас и что только что сделал. Один дом — один объект House, спит, когда никого нет.
// от игрока: {t: 'hi', initData, v}, {t: 'go', room, x, z}; {t: 'fun', k, to, v, n} — поржать (не пишем в базу и не считаем); ask, yes, nope, hit, wake, flee — судье (выше)
// всем: {t: 'who', here: {hero: {room, x, z, ghost}}, eyes: {hero: от кого фингал}}, {t: 'act', m}, {t: 'news'}, {t: 'fun', m}, {t: 'duel', …}; одному: {t: 'ask'}, {t: 'no'}
// v — что умеет страница: до 2 не знает про двор и крышу, ей говорим «смотрит на дом» и новых сообщений не шлём
const FUN = new Set(['fart', 'bag', 'roof', 'kick']), COURT = new Set(['ask', 'yes', 'nope', 'hit', 'wake', 'flee']), PLACES = new Set([...ROOMS, 'yard', 'roof']);
export class House {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; ctx.blockConcurrencyWhile(async () => { const e = (await ctx.storage.get('court'))?.eyes || {}, d = moscow(Date.now()); this.eyes = Object.fromEntries(Object.entries(e).filter(([, x]) => x.day === d).map(([h, x]) => [h, x.by])); }); }   // объект засыпал — фингалы вспомнить
  async fetch(req) {
    if (req.method === 'POST') { this.all(await req.text()); return new Response('ok'); }
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('ws', { status: 426 }); 
    const L = this.ctx.getWebSockets().filter((w) => w.readyState === 1); if (L.length >= 60) { const at = (w) => w.deserializeAttachment(), x = L.find((w) => !at(w)) || L.find((w) => !at(w).hero); if (!x) return new Response('full', { status: 503 }); try { x.close(1013, 'full'); } catch {} }   // мест нет — уступает тот, кто не представился, потом зритель; жильца не выгоняем
    const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); return new Response(null, { status: 101, webSocket: a });
  }
  all(text, ver = 0, hero = null) { for (const w of this.ctx.getWebSockets()) { const a = w.deserializeAttachment(); if (a && (a.v || 1) >= ver && (!hero || a.hero === hero)) try { w.send(text); } catch {} } }
  here(gone) { const here = {}; for (const w of this.ctx.getWebSockets()) { const a = w !== gone && w.deserializeAttachment(); if (a?.hero && !(here[a.hero]?.at > a.at)) here[a.hero] = { room: a.room, x: a.x, z: a.z, ghost: a.ghost, at: a.at }; } return here; }
  who(gone) { const here = this.here(gone), old = Object.fromEntries(Object.entries(here).map(([h, p]) => [h, ROOMS.has(p.room) ? p : { ...p, room: null }])), now = JSON.stringify({ t: 'who', here, eyes: this.eyes || {} }), then = JSON.stringify({ t: 'who', here: old }); for (const w of this.ctx.getWebSockets()) { const a = w.deserializeAttachment(); if (a) try { w.send(a.v >= 2 ? now : then); } catch {} } }
  async court(me, q, now) {
    const st = (await this.ctx.storage.get('court')) || {}, L = []; court(st, me, q, now, this.here(), (m, to) => L.push([JSON.stringify(m), to])); await this.ctx.storage.put('court', st);
    const eyes = Object.fromEntries(Object.entries(st.eyes).map(([h, e]) => [h, e.by])), fresh = JSON.stringify(eyes) !== JSON.stringify(this.eyes || {}); this.eyes = eyes; for (const [m, to] of L) this.all(m, 2, to); if (fresh) this.who(); return st;
  }
  async webSocketMessage(w, text) {
    let q; try { q = JSON.parse(String(text).slice(0, 8192)); } catch { return; } const now = Date.now(); let a = w.deserializeAttachment();
    if (!q || (q.t === 'hi' && a)) return;   // представляются один раз
    if (q?.t === 'hi') { const u = await verify(String(q.initData || ''), Math.floor(now / 1000)); if (!u) return w.close(4001, 'unauthorized'); const hero = TENANTS[u.user.id] || null, d = hero && (await this.env.DB.prepare('SELECT dead FROM tenants WHERE hero = ?').bind(hero).first())?.dead; a = { hero, ghost: !!d, at: 0, v: int(q.v) || 1 }; }
    if ((q?.t === 'go' || q?.t === 'hi') && a && now - a.at > 60) { const n = (v, m) => (Number.isFinite(v) ? Math.max(-m, Math.min(m, v)) : 0); a = { ...a, room: PLACES.has(q.room) ? q.room : null, x: n(q.x, 5), z: n(q.z, 1.2), at: now }; w.serializeAttachment(a); if (q.t === 'hi' && a.v >= 2) { const st = await this.court(a.hero, { t: 'hi' }, now); if (st.d && (st.d.a === a.hero || st.d.b === a.hero)) try { w.send(JSON.stringify({ t: 'duel', ev: 'go', d: duelView(st.d), again: true })); } catch {} } if (a.hero || q.t === 'hi') this.who(); }   // зритель ходит — рассылать нечего
    if (!a?.hero || a.ghost || a.v < 2) return;
    if (q.t === 'fun' && FUN.has(q.k) && a.room && now - (a.f || 0) > 90) { a = { ...a, f: now }; w.serializeAttachment(a); this.all(JSON.stringify({ t: 'fun', m: { k: q.k, who: a.hero, to: HEROES.has(q.to) && q.to !== a.hero ? q.to : null, v: Math.min(99, int(q.v)), n: Math.min(9999, int(q.n)), room: a.room } }), 2); }
    if (COURT.has(q.t)) await this.court(a.hero, { t: q.t, k: String(q.k || ''), to: HEROES.has(q.to) ? q.to : null, who: HEROES.has(q.who) ? q.who : null, hit: q.hit, guard: q.guard }, now);
  }
  webSocketClose(w) { try { w.close(); } catch {} this.who(w); }
  webSocketError(w) { this.who(w); }
}
const room1 = (env) => env.HOUSE.get(env.HOUSE.idFromName('dom'));

// Тело читаем кусками и бросаем, как только больше max: заголовку Content-Length верить нельзя
async function body(req, max) {
  const r = req.body?.getReader(), L = []; let n = 0; if (!r) return '';
  for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > max) { await r.cancel().catch(() => {}); return null; } L.push(value); }
  const all = new Uint8Array(n); let i = 0; for (const x of L) { all.set(x, i); i += x.length; } return new TextDecoder().decode(all);
}

export default {
  async fetch(req, env) {
    const reply = (o, status = 200) => Response.json(o, { status }), path = new URL(req.url).pathname;
    // Не чаще: жилец — 120 запросов в минуту, зритель — 30, живая связь — 120 подключений с одного адреса. В проверках LIMIT нет
    const calm = async (key, delta = 1) => { if (!env.LIMIT) return true; for (let i = 0; i < delta; i++) if (!(await env.LIMIT.limit({ key })).success) return false; return true; };
    if (path === '/live') return req.method !== 'GET' || req.headers.get('Upgrade') !== 'websocket' ? reply({ error: 'not found' }, 404) : (await calm('live:' + req.headers.get('CF-Connecting-IP'))) ? room1(env).fetch(req) : reply({ error: 'slow down' }, 429);   // только GET: POST у House — наша рассылка всем, снаружи ему сюда нельзя
    if (req.method !== 'POST' || path !== '/house') return reply({ error: 'not found' }, 404);
    if (!(await calm('ip:' + req.headers.get('CF-Connecting-IP')))) return reply({ error: 'slow down' }, 429);
    const text = await body(req, 8192); if (text === null) return reply({ error: 'too big' }, 413);
    let q; try { q = JSON.parse(text); } catch { return reply({ error: 'bad json' }, 400); }
    const now = Math.floor(Date.now() / 1000), who = await verify(String(q?.initData || ''), now);
    if (!who) return reply({ error: 'unauthorized' }, 401);
    if (!(await calm('u:' + who.user.id, TENANTS[who.user.id] ? 1 : 4))) return reply({ error: 'slow down' }, 429);
    const { fire, ...r } = await house(q, who, now, env.DB); if (fire && env.HOUSE) try { await room1(env).fetch('https://dom/', { method: 'POST', body: JSON.stringify(fire) }); } catch {}
    return reply(r, r.error ? 400 : 200);
  },
};
