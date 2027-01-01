// npm run deploy — проверки, сборка, база и выкладка на Cloudflare. Перед первым разом: npx wrangler login
import fs from 'fs'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url'; import { check } from './setup.mjs';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), W = ROOT + 'worker/wrangler.jsonc', win = process.platform === 'win32';
const sh = (cmd, a, out) => execFileSync(win ? (cmd === 'node' ? cmd : cmd + '.cmd') : cmd, a, { cwd: ROOT, shell: win, stdio: out ? ['inherit', 'pipe', 'inherit'] : 'inherit' })?.toString(), wr = (a, out) => sh('npx', ['wrangler', ...a, '--config', 'worker/wrangler.jsonc'], out);
const c = check(); if (c.bad.length) { c.bad.forEach((x) => console.log('✗', x)); process.exit(1); } c.note.forEach((x) => console.log('•', x));
sh('node', ['tests/decks.mjs', '--write']); sh('npm', ['test']); sh('npm', ['run', 'build']);
let t = fs.readFileSync(W, 'utf8'); const name = t.match(/"database_name": "([^"]+)"/)[1];
if (!/"database_id"/.test(t)) {
  const out = sh('npx', ['wrangler', 'd1', 'create', name], true), id = out.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/)?.[0]; console.log(out);
  if (!id) { console.log('✗ Не нашёл номер базы в ответе. Впиши "database_id" в worker/wrangler.jsonc руками: npx wrangler d1 list'); process.exit(1); }
  fs.writeFileSync(W, t.replace(`"database_name": "${name}"`, `"database_name": "${name}", "database_id": "${id}"`));
}
wr(['d1', 'execute', name, '--remote', '--yes', '--file', 'worker/schema.sql']);   // везде IF NOT EXISTS: живую базу не трогает
wr(['deploy']); console.log('\n✓ Выложено. Адрес выше (https://….workers.dev) — его и дать @BotFather в /newapp');
