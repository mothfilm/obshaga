-- Общий дом
-- dead — когда умер (семь дней не заходил)
CREATE TABLE IF NOT EXISTS tenants (hero TEXT PRIMARY KEY, last INTEGER NOT NULL, room TEXT, dead INTEGER, warned INTEGER);
-- статусы недели: boss — Смотрящий, cock — Петушара; cand — кто вышел вперёд и ждёт 15 минут
CREATE TABLE IF NOT EXISTS crowns (kind TEXT PRIMARY KEY, hero TEXT, since INTEGER NOT NULL, cand TEXT, cand_since INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ghosts (hero TEXT NOT NULL, room TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (hero, room));
CREATE TABLE IF NOT EXISTS pranks (
  id INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, whom TEXT NOT NULL, kind TEXT NOT NULL, ts INTEGER NOT NULL,
  seen INTEGER NOT NULL DEFAULT 0, clean INTEGER NOT NULL DEFAULT 0, nonce TEXT NOT NULL UNIQUE
);
CREATE INDEX IF NOT EXISTS pranks_whom ON pranks (whom, seen, id);
CREATE INDEX IF NOT EXISTS pranks_ts ON pranks (ts);
-- дальняк: jail — в какую отсидку сработала (NULL — ещё заряжена), hit — когда
CREATE TABLE IF NOT EXISTS traps (id INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, kind TEXT NOT NULL, ts INTEGER NOT NULL, jail INTEGER, hit INTEGER, nonce TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS jails (id INTEGER PRIMARY KEY AUTOINCREMENT, hero TEXT NOT NULL, day INTEGER NOT NULL, ts INTEGER NOT NULL, clean INTEGER NOT NULL DEFAULT 0, UNIQUE (hero, day));
CREATE INDEX IF NOT EXISTS traps_jail ON traps (jail);
-- карман пакостей: n — сколько есть, day — день (по Москве) последнего пополнения, visit — когда последний раз дали за заход, visits — сколько раз за день, tidy — день, когда дали за уборку
CREATE TABLE IF NOT EXISTS pockets (hero TEXT PRIMARY KEY, n INTEGER NOT NULL, day INTEGER NOT NULL, visit INTEGER NOT NULL, visits INTEGER NOT NULL DEFAULT 0, tidy INTEGER NOT NULL DEFAULT 0);
-- тела умерших: fit — наряд (NULL — своё), seat — как посажен (0–3), washed — когда мыли; who, did, ts — кто и что сделал последним. Нигде не считается
CREATE TABLE IF NOT EXISTS bodies (hero TEXT PRIMARY KEY, fit TEXT, seat INTEGER NOT NULL DEFAULT 0, washed INTEGER NOT NULL DEFAULT 0, who TEXT NOT NULL, did TEXT NOT NULL, ts INTEGER NOT NULL);
-- добыча: kind — stash (нычка из-под дивана), sack (мешок Кузьмича), wc (пошарил в очке); at — в котором часу появится (NULL — сегодня второй нычки нет); room, whom — где лежит и чья, решается, когда час настал;
-- who, n, ts — кто забрал, сколько и когда; told — хозяин видел, что его обнесли; clean = 0 — вылез из очка обосранный и не отмылся
CREATE TABLE IF NOT EXISTS loot (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, day INTEGER NOT NULL, slot TEXT NOT NULL, at INTEGER, room TEXT, whom TEXT, who TEXT, n INTEGER, ts INTEGER, told INTEGER NOT NULL DEFAULT 0, clean INTEGER NOT NULL DEFAULT 1, UNIQUE (kind, day, slot));
-- нычка после кражи или возвращения: n было на момент ts, дальше растёт сама; back — от какого захода уже отдали хозяину
CREATE TABLE IF NOT EXISTS stashes (hero TEXT PRIMARY KEY, n INTEGER NOT NULL, ts INTEGER NOT NULL, back INTEGER);
-- окно «Чё нового»: до какого номера человек уже прочитал
CREATE TABLE IF NOT EXISTS news (hero TEXT PRIMARY KEY, v INTEGER NOT NULL);
