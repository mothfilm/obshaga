// Что за подляна: подпись кнопки, что написать, что показать. Время — секунды сценки; A — кто делает, B — кому.
import { WHO, WEAK } from './who.js';
import { own, OWN, LADY } from './own.js';
import { COMMON, superHit } from './more.js';
const PK = Object.keys(OWN).reduce((m, h) => Math.max(m, OWN[h].length), 0), PS = Array.from({ length: PK }, (_, i) => 'p' + (i + 1));
const n = (h) => WHO[h].n, g = (h) => WHO[h].dat;
export const PRANK = {
  weak: { n: 'Больное место', t: (a, b) => WEAK[b].t(n(a), WHO[b]) },
  ...Object.fromEntries(PS.map((k) => [k, { n: '', t: (a, b) => (own(b, k) || own(b, 'p1')).t(n(a), WHO[b]) }])),
  ...Object.fromEntries(Object.keys(COMMON).map((k) => [k, { n: COMMON[k].b, i: COMMON[k].i, t: (a, b) => COMMON[k].t.replace('{a}', n(a)).replace('{acc}', acc(b)).replace('{dat}', g(b)) }])),
  poop: { n: 'Насрать', t: (a, b) => `${n(a)} насрал ${g(b)} посреди хаты` },
  bucket: { n: 'Окатить', t: (a, b) => `${n(a)} окатил ${acc(b)} из ведра` },
  rat: { n: 'Крыса', t: (a, b) => `${n(a)} запустил ${g(b)} крысу` },
  borsch: { n: 'Вчерашний борщ', t: (a, b) => `${n(a)} накормил ${acc(b)} вчерашним борщом` },
  boom: { n: 'Петарда', t: (a, b) => `${n(a)} взорвал ${acc(b)} петардой` },
  paint: { n: '«Осёл»', t: (a, b) => `${n(a)} расписал ${g(b)} стену и отрастил уши` },
  music: { n: 'Музло в 4 утра', t: (a, b) => `${n(a)} врубил ${g(b)} музло в 4 утра` },
  cake: { n: 'Тортом в рожу', t: (a, b) => `${n(a)} залепил ${g(b)} тортом в рожу` },
  sig: { n: '', t: (a, b) => `${n(a)} ${SIG[a](b)}` },
};
export const acc = (h) => WHO[h].acc;
const SIG = { surfer: (b) => `устроил ${g(b)} газовую атаку`, glutton: (b) => `стал свинтусом и сожрал ${g(b)} всё`, critic: (b) => `обесценил ${g(b)} всё, что нажито`, drinker: (b) => `привёл к ${g(b)} толпу гостей`, cook: (b) => `закоптил ${acc(b)} вместе с хатой`, miner: (b) => `поставил ${g(b)} асик, теперь тут +50`, officer: (b) => `построил ${acc(b)} и влепил наряд`, geek: (b) => `замотал ${acc(b)} паутиной`, biker: (b) => `выписал ${g(b)} штраф: уже было`, driver: (b) => `дрифтанул на тачке прямо по ${g(b)}`, trainer: (b) => `прокачал ${acc(b)} до полусмерти` };

// Дальняк: что закладывают и как это срабатывает. Порядок = порядок в сценке
export const TRAP = {
  lock: { i: 'tlock', n: 'Запереть снаружи', w: 'ЗАПЕРТО!', t: 'Запер снаружи', p: 'Заперли снаружи', f: (s) => { s.pose('angry'); s.fx('clank'); s.shake(0.08, 0.7); } },
  paper: { i: 'tpaper', n: 'Спереть бумагу', w: 'БУМАГИ НЕТ!', t: 'Бумагу спёр', p: 'Бумагу спёрли', f: (s) => { s.pose('panic'); s.fx('paper'); } },
  film: { i: 'tfilm', n: 'Плёнка на унитаз', w: 'ВСЁ МИМО!', t: 'Плёнку натянул', p: 'Плёнку натянули', f: (s) => { s.sit(); s.fx('splash'); s.puff('#7a5a22', 34, 0.05, 2.3, 0.6); } },
  glue: { i: 'tglue', n: 'Клей на стульчак', w: 'ПРИКЛЕИЛСЯ!', t: 'Клей налил', p: 'Клей налили', f: (s) => { s.sit('stuck'); s.fx('gut'); } },
  rat: { i: 'trat', n: 'Крыса в унитаз', w: 'ОТТУДА КРЫСА!', t: 'Крысу посадил', p: 'Крысу посадили', f: (s) => { s.rat(); s.pose('panic'); s.fx('rat'); } },
  bomb: { i: 'tbomb', n: 'Бомба в бачок', w: 'БАБАХ!', t: 'Бомбу заложил', p: 'Бомбу заложили', f: (s) => { s.fx('boom'); s.flash(); s.puff('#6b3f1c', 46, 0.09, 3.2, 0.7); s.puff('#4a4542', 18, 0.16, 1.6, 1); s.shake(0.25, 0.7); s.pose('panic'); } },
};
export const TRAPS = Object.keys(TRAP);

// Сценарий: s — помощники (см. main.js): at(t, f) — один раз в момент t; A, B — человечки; pose, go, prop, fx, puff, say, state
export const SCENE = {
  ...Object.fromEntries([...PS, ...Object.keys(COMMON)].map((k) => [k, (s) => own(s.b, k).sc(s)])),
  weak(s) { if (s.b === 'drinker') return LADY(s); const w = WEAK[s.b], eat = ['glutton', 'critic'].includes(s.b); s.at(0, () => s.prop('A', w.i)); s.at(1.1, () => { s.pose('A', 'give'); s.word(w.w[0]); }); s.at(1.8, () => { s.prop('A', null); if (eat) { s.prop('B', w.i); s.pose('B', 'drink'); s.fx(s.b === 'glutton' ? 'chew' : 'gulp'); } else { s.pose('B', 'panic'); s.fx(s.b === 'biker' ? 'splat' : 'crash'); if (s.b === 'biker') s.pose('A', 'squash'); } });
    s.at(3.0, () => { s.prop('B', null); s.fx('magic'); s.puff('#ffe06a', 26, 0.07, 1.8, 'B', 1.3); s.puff('#ffffff', 16, 0.14, 1.2, 'B', 1.0); s.trace(); s.become(); s.word(w.w[1]); s.pose('B', 'panic'); s.pose('A', 'laugh'); }); s.at(3.7, () => { s.fx(w.snd || 'gut'); s.pose('B', w.pose); }); },
  poop(s) { s.at(1.3, () => s.pose('A', 'squat')); s.at(1.9, () => s.fx('fart')); s.at(2.7, () => { s.fx('plop'); s.trace(); }); s.at(3.3, () => s.pose('A', 'laugh')); s.at(3.6, () => { s.look('B'); s.pose('B', 'panic'); }); s.at(4.6, () => s.pose('B', 'angry')); },
  bucket(s) { s.at(0, () => s.prop('A', 'bucket')); s.at(1.2, () => s.pose('A', 'throwx')); s.at(1.8, () => { s.pose('A', 'threw'); s.fx('splash'); s.puff('#8fd3f5', 34, 0.05, 2.2); }); s.at(2.05, () => { s.state('B', 'wet', 1); s.pose('B', 'panic'); s.trace(); s.prop('A', null); }); s.at(3.2, () => { s.pose('A', 'laugh'); s.pose('B', 'angry'); }); },
  rat(s) { s.at(0, () => s.prop('A', 'rat')); s.at(1.2, () => s.pose('A', 'give')); s.at(2.0, () => { s.prop('A', null); s.trace(); s.fx('rat'); }); s.at(2.4, () => s.pose('B', 'panic')); s.at(2.7, () => s.pose('A', 'laugh')); s.at(3.9, () => s.fx('rat')); },
  borsch(s) { s.at(0, () => s.prop('A', 'borsch')); s.at(1.2, () => s.pose('A', 'give')); s.at(1.9, () => { s.prop('A', null); s.prop('B', 'borsch'); s.pose('B', 'drink'); s.fx('gulp'); }); s.at(3.3, () => { s.prop('B', null); s.pose('B', 'sick'); s.state('B', 'green', 1); s.pose('A', 'laugh'); s.fx('gut'); }); s.at(4.3, () => { s.fx('puke'); s.puff('#a3b03a', 22, 0.045, 1.4, 'B'); s.trace(); }); s.at(5.2, () => s.fx('fart')); },
  boom(s) { s.at(0, () => s.prop('A', 'boom')); s.at(1.2, () => s.pose('A', 'give')); s.at(1.9, () => { s.prop('A', null); s.ground('boom'); s.pose('A', 'ears'); s.fx('fuse'); }); s.at(3.0, () => { s.ground(null); s.fx('boom'); s.flash(); s.puff('#4a4542', 26, 0.16, 1.6); s.puff('#ffb03a', 24, 0.07, 2.6); s.state('B', 'soot', 1); s.pose('B', 'dead'); s.trace(); s.shake(0.22); }); s.at(4.5, () => { s.pose('B', 'idle'); s.pose('A', 'laugh'); }); s.at(5.4, () => s.pose('B', 'angry')); },
  paint(s) { s.at(0, () => s.prop('A', 'paint')); s.at(1.2, () => { s.face('A', Math.PI); s.pose('A', 'throwx'); }); s.at(1.4, () => { s.fx('spray'); s.puff('#c56aff', 30, 0.05, 0.8, 'A', 1.6); }); s.at(2.5, () => s.fx('spray')); s.at(2.9, () => { s.trace(); s.prop('A', null); s.face('A', 0); s.pose('A', 'laugh'); }); s.at(3.4, () => { s.fx('magic'); s.puff('#ffe06a', 18, 0.05, 1.2, 'B', 1.9); s.state('B', 'ears', 1); s.pose('B', 'panic'); }); s.at(4.6, () => s.pose('B', 'angry')); },
  music(s) { s.at(0, () => { s.pose('B', 'sleep'); s.prop('A', 'music'); }); s.at(1.5, () => { s.prop('A', null); s.trace(); s.music(5.5); s.pose('A', 'dance'); s.shake(0.05, 4); }); s.at(2.0, () => s.pose('B', 'ears')); s.at(5.0, () => s.pose('B', 'angry')); },
  cake(s) { s.at(0, () => s.prop('A', 'cake')); s.at(1.2, () => s.pose('A', 'throwx')); s.at(1.75, () => { s.pose('A', 'threw'); s.prop('A', null); s.fx('splat'); s.puff('#fff6ea', 26, 0.06, 1.8, 'B', 1.4); s.state('B', 'cake', 1); s.trace(); s.pose('B', 'panic'); }); s.at(3.0, () => { s.pose('B', 'idle'); s.pose('A', 'laugh'); }); },
  sig(s) { superHit(s, SIGS[s.a]); },
};
const SIGS = {
  surfer(s) { s.at(1.2, () => { s.face('A', Math.PI); s.pose('A', 'squat'); }); s.at(1.9, () => { s.fx('mega'); s.trace(); s.puff('#a8cf4a', 40, 0.14, 1.3, 'A', 0.8); s.shake(0.1, 1.2); }); s.at(3.0, () => { s.state('B', 'green', 1); s.pose('B', 'sick'); s.face('A', 0); s.pose('A', 'laugh'); }); s.at(4.6, () => s.pose('B', 'dead')); },
  glutton(s) { s.at(1.2, () => { s.pose('A', 'panic'); s.fx('magic'); s.puff('#ffb0c8', 24, 0.08, 1.4, 'A', 1.2); }); s.at(1.9, () => { s.pig(1); s.fx('pig'); s.go('A', 1.2, 0.8, 4); }); s.at(3.0, () => { s.go('A', -1.2, 0.9, 4); s.fx('chew'); s.trace(); s.pose('B', 'panic'); }); s.at(4.3, () => { s.fx('pig'); s.go('A', 0.2, 0.9, 4); }); s.at(5.3, () => { s.fx('burp'); s.pose('B', 'angry'); }); },
  critic(s) { s.at(1.2, () => { s.pose('A', 'angry'); s.word('ХУЙНЯ!'); }); s.at(2.5, () => { s.word('НЕ ТО!'); s.pose('B', 'sick'); }); s.at(3.7, () => { s.word('0 ИЗ 10'); s.trace(); s.pose('B', 'floor'); s.state('B', 'sad', 1); }); },
  drinker(s) { s.at(1.1, () => { s.pose('A', 'dance'); s.music(6); s.guests(); s.fx('crowd'); }); s.at(2.2, () => s.pose('B', 'ears')); s.at(3.4, () => { s.trace(); s.fx('crowd'); s.pose('B', 'dance'); }); },
  cook(s) { s.at(0, () => s.prop('A', 'smoke')); s.at(1.2, () => { s.pose('A', 'give'); s.fx('fuse'); }); s.at(1.9, () => { s.trace(); s.puff('#8d8a88', 44, 0.17, 1.0); s.prop('A', null); }); s.at(3.0, () => { s.state('B', 'soot', 0.75); s.pose('B', 'sick'); s.pose('A', 'laugh'); s.fx('gut'); }); s.at(4.4, () => { s.prop('A', 'food'); s.pose('A', 'drink'); s.fx('chew'); }); },
  miner(s) { s.at(0, () => s.prop('A', 'asic')); s.at(1.3, () => { s.prop('A', null); s.trace(); s.pose('A', 'give'); s.fx('magic'); }); s.at(2.1, () => { s.fx('hum'); s.puff('#ff9a5a', 30, 0.09, 1.0, 'B'); s.shake(0.04, 4); s.pose('B', 'sick'); s.word('+50°'); }); s.at(3.7, () => { s.pose('A', 'type'); s.pose('B', 'floor'); s.fx('hum'); }); },
  officer(s) { s.at(0, () => s.prop('A', 'army')); s.at(1.2, () => { s.pose('A', 'angry'); s.fx('whistle'); s.word('СМИРНО!'); s.pose('B', 'salute'); }); s.at(2.6, () => { s.word('УПОР ЛЁЖА!'); s.pose('B', 'pushup'); s.fx('whistle'); }); s.at(4.8, () => { s.trace(); s.pose('B', 'floor'); s.pose('A', 'laugh'); }); },
  geek(s) { s.at(1.2, () => s.pose('A', 'throwx')); s.at(1.7, () => { s.pose('A', 'threw'); s.fx('swing'); s.puff('#f4f6fa', 40, 0.035, 2.2); }); s.at(2.0, () => { s.state('B', 'web', 1); s.trace(); s.pose('B', 'salute'); }); s.at(2.8, () => { s.pose('A', 'laugh'); s.fx('burp'); }); s.at(4.0, () => s.pose('B', 'dead')); },
  biker(s) { s.at(0, () => s.prop('A', 'fine')); s.at(1.2, () => { s.pose('A', 'give'); s.word('ШТРАФ!'); s.fx('whistle'); }); s.at(2.3, () => { s.fx('paper'); s.trace(); s.pose('B', 'panic'); s.word('УЖЕ БЫЛО!'); }); s.at(3.6, () => { s.prop('A', null); s.pose('A', 'laugh'); s.pose('B', 'sick'); s.state('B', 'sad', 1); }); },
  driver(s) { s.at(1.0, () => { s.pose('A', 'give'); s.word('САДИСЬ!'); }); s.at(1.6, () => { s.car(); s.fx('car'); s.shake(0.12, 3.2); s.pose('A', 'laugh'); }); s.at(2.3, () => { s.puff('#c9c6c2', 34, 0.17, 1.6); s.pose('B', 'panic'); }); s.at(3.3, () => { s.puff('#c9c6c2', 26, 0.17, 1.6); s.pose('B', 'dead'); s.state('B', 'soot', 0.5); s.fx('crash'); s.trace(); }); s.at(4.6, () => s.word('ВОТ ЭТО ЗВУК!')); },
  trainer(s) { s.at(1.1, () => { s.pose('A', 'flex'); s.word('ПОДХОД!'); }); s.at(2.1, () => { s.prop('B', 'bar'); s.pose('B', 'squats'); s.fx('clank'); }); s.at(3.3, () => { s.word('ЕЩЁ РАЗ!'); s.fx('gut'); }); s.at(4.5, () => { s.prop('B', null); s.fx('clank'); s.trace(); s.pose('B', 'dead'); s.shake(0.15, 0.4); s.pose('A', 'zen'); }); },
};
