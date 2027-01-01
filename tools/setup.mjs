// npm run setup — заводит config.json и проверяет, что он заполнен правильно. Ничего не отправляет.
import fs from 'fs'; import { fileURLToPath } from 'url';
const P = fileURLToPath(new URL('../config.json', import.meta.url)), EX = fileURLToPath(new URL('../config.example.json', import.meta.url));
export const SLOTS = ['surfer', 'glutton', 'critic', 'drinker', 'cook', 'miner', 'officer', 'geek', 'biker', 'driver', 'trainer'];
export function check() {
  if (!fs.existsSync(P)) { fs.writeFileSync(P, JSON.stringify({ botId: 0, launch: Math.floor(Date.now() / 1000), players: {} }, null, 2) + '\n'); console.log('Создал config.json (образец — config.example.json)'); }
  const c = JSON.parse(fs.readFileSync(P, 'utf8')), ex = JSON.parse(fs.readFileSync(EX, 'utf8')), bad = [], note = [];
  if (!c.launch) { c.launch = Math.floor(Date.now() / 1000); fs.writeFileSync(P, JSON.stringify(c, null, 2) + '\n'); }
  if (!Number.isSafeInteger(c.botId) || c.botId <= 0) bad.push('botId — число до двоеточия в токене от @BotFather. Сам токен сюда НЕ вставлять');
  const L = Object.entries(c.players || {}), used = new Set();
  for (const [id, h] of L) { if (!/^\d+$/.test(id)) bad.push(`«${id}» — не номер Телеграма`); if (ex.players[id]) bad.push(`${id} — номер из образца, убери`); if (!SLOTS.includes(h)) bad.push(`«${h}» — нет такого жильца. Есть: ${SLOTS.join(', ')}`); if (used.has(h)) bad.push(`${h} отдан двоим`); used.add(h); }
  if (!L.length) note.push('игроков пока нет: выложи игру, пусть друзья откроют её — внизу экрана увидят свой номер. Впиши номера в players и выложи ещё раз');
  return { bad, note, players: L.length };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const r = check(); r.bad.forEach((x) => console.log('✗', x)); r.note.forEach((x) => console.log('•', x)); if (!r.bad.length) console.log(`✓ config.json в порядке, игроков: ${r.players}`); process.exit(r.bad.length ? 1 : 0); }
