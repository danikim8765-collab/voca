import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rowsToWords, applyResult, questionKind, willGraduate, choicesFirst, mergeProgress, pickReview, isDue, buildPlan, GRAD_BOOK, GRAD_MY, addDays } from '../js/core.js';
import { parseMyText, matchRows, applyImport, myWordObjects, overlayHit, mergeMy, sameMy, exportMyCSV, deleteMy, emptyMy, MY_HEADER, MY_COLS, CLAUDE_PROMPT, myId } from '../js/mywords.js';

const BOOK = rowsToWords([{ name: 'b.csv', text: `DAY,단어,뜻,파생어,예문,예문해석,예문2
26,fatal,"치명적인, 결정적인","fatality 명 1. 사망자(수) / fatally 부 치명적으로",The fatal accident was caused by fog.,그 치명적인 사고는 안개 때문이었다.,It was a fatal mistake.
31,study,"공부하다, 연구하다",-,I study every day.,나는 매일 공부한다.,She studied hard.
32,give up,포기하다,-,Never give up your dream.,꿈을 절대 포기하지 마.,He gave up smoking.
` }]);

const FILE = `\`\`\`csv
${MY_HEADER}
${MY_COLS.join(',')}
2026-12-28,study,studied,연구하다,동,"Scientists have studied the effects of sleep, they say.",과학자들은 수면의 영향을 연구해 왔다.,She studies art.,그녀는 미술을 연구한다.,고2 11월 모의 31번
2026.12.28,ubiquitous,,어디에나 있는,형,Smartphones are ubiquitous today.,스마트폰은 오늘날 어디에나 있다.,Coffee shops are ubiquitous.,커피숍은 어디에나 있다.,
2026-12-28,fatality,fatalities,사망자,명,Road fatalities fell last year.,작년에 도로 사망자가 줄었다.,,,
2026-12-28,gave up,,포기하다,동,He gave up the plan.,그는 그 계획을 포기했다.,,,
,,,,,,,,,
2026-12-28,멋진,,멋진,,,,,,
\`\`\`
`;

test('부탁 문구에 형식이 다 들어 있음', () => {
  assert.ok(CLAUDE_PROMPT.includes(MY_HEADER));
  assert.ok(CLAUDE_PROMPT.includes(MY_COLS.join(',')));
  // 지문 사진은 형광펜·초록 네모·동그라미만, 노트 사진은 적힌 단어 다 (앱 안 AI 정리와 같은 규칙)
  assert.match(CLAUDE_PROMPT, /형광펜/);
  assert.match(CLAUDE_PROMPT, /초록색 펜으로 네모나 동그라미/);
  assert.match(CLAUDE_PROMPT, /풀이 표시라서 빼/);
  assert.match(CLAUDE_PROMPT, /손글씨 노트 사진이면/);
  assert.match(CLAUDE_PROMPT, /20단어가 넘으면/); // 4~5줄짜리 모의고사 문장은 줄임
  assert.match(CLAUDE_PROMPT, /주어 없는 구나 중간에 잘린 절은 안 돼/); // 줄여도 잘려도 완전한 문장
  assert.doesNotMatch(CLAUDE_PROMPT, /보이는 데까지/);
});

test('내 단어 글 읽기: 코드 블록째, 날짜 모양, 빈 줄·한글 단어는 걸러 냄', () => {
  const { rows, bad } = parseMyText(FILE, { today: '2026-12-30' });
  assert.equal(rows.length, 4);
  assert.deepEqual(rows.map(r => r.word), ['study', 'ubiquitous', 'fatality', 'gave up']);
  assert.equal(rows[0].form, 'studied');
  assert.equal(rows[0].ex, 'Scientists have studied the effects of sleep, they say.');
  assert.equal(rows[0].src, '고2 11월 모의 31번');
  assert.equal(rows[0].ex2, 'She studies art.');
  assert.equal(rows[1].date, '2026-12-28');
  assert.equal(bad.length, 1);
  assert.match(bad[0].why, /영어/);
});

test('머리글 없이 · 탭으로 나눈 글도 읽음', () => {
  const t = parseMyText('2026-12-01\tabundant\t\t풍부한\t형\tFood was abundant.\t음식이 풍부했다.\t\t\t', { today: 'x' });
  assert.equal(t.rows.length, 1);
  assert.equal(t.rows[0].word, 'abundant');
  assert.equal(t.rows[0].ex, 'Food was abundant.');
  const c = parseMyText('2026-12-01,abundant,,풍부한,형,Food was abundant.,음식이 풍부했다.,,,', { today: 'x' });
  assert.equal(c.rows[0].meaning, '풍부한');
});

test('단어책과 맞춰 보기: 원형·변화형은 단어책, 파생어는 표시만, 나머지는 새 단어', () => {
  const { rows } = parseMyText(FILE, { today: '2026-12-30' });
  const m = matchRows(rows, BOOK);
  assert.deepEqual(m.map(x => x.act), ['book', 'new', 'deriv', 'book']);
  assert.equal(m[0].target, '31|study');
  assert.equal(m[2].of, '26|fatal');
  assert.equal(m[3].target, '32|give up'); // gave up → give up
  assert.deepEqual(m[0].opts, ['book', 'new']);
});

test('저장: 새 단어·독해 표시, 같은 파일을 또 올리면 바뀌는 것 없음', () => {
  const { rows } = parseMyText(FILE, { today: '2026-12-30' });
  const r1 = applyImport(emptyMy(), matchRows(rows, BOOK), { now: 1000 });
  assert.deepEqual(r1.newMy.sort(), ['my|fatality', 'my|ubiquitous']);
  assert.deepEqual(r1.hitBook.sort(), ['31|study', '32|give up']);
  assert.equal(r1.store.hit['31|study'].n, 1);
  assert.equal(r1.store.my.fatality.of, '26|fatal');
  const again = matchRows(rows, BOOK, r1.store);
  assert.ok(again.every(x => x.act === 'skip'));
  const r2 = applyImport(r1.store, again, { now: 2000 });
  assert.deepEqual([r2.newMy, r2.hitMy, r2.hitBook], [[], [], []]);
});

test('같은 단어를 다른 문장에서 또 적으면 처음부터 다시 (내 단어 · 단어책)', () => {
  const { rows } = parseMyText(FILE, { today: '2026-12-30' });
  const s1 = applyImport(emptyMy(), matchRows(rows, BOOK), { now: 1000 }).store;
  const more = parseMyText(`${MY_COLS.join(',')}\n2027-01-03,ubiquitous,,흔한,형,Plastic is ubiquitous in the ocean.,플라스틱은 바다 어디에나 있다.,,,\n2027-01-03,studies,,연구,명,His studies were long.,그의 연구는 길었다.,,,`, { today: '2027-01-03' }).rows;
  const m = matchRows(more, BOOK, s1);
  assert.deepEqual(m.map(x => x.act), ['my', 'book']);
  const r = applyImport(s1, m, { now: 3000 });
  assert.deepEqual(r.hitMy, ['my|ubiquitous']);
  assert.equal(r.store.my.ubiquitous.n, 2);
  assert.equal(r.store.my.ubiquitous.x[0].e, 'Plastic is ubiquitous in the ocean.');
  assert.equal(r.store.my.ubiquitous.m, '어디에나 있는'); // 뜻은 처음 것 그대로
  assert.equal(r.store.hit['31|study'].n, 2);
});

test('확인 화면에서 "새 단어로" 바꾸면 단어책과 따로 내 단어', () => {
  const { rows } = parseMyText(FILE, { today: '2026-12-30' });
  const m = matchRows(rows, BOOK);
  m[0].act = 'new';
  const r = applyImport(emptyMy(), m, { now: 1 });
  assert.ok(r.newMy.includes('my|study'));
  // 다음엔 단어책보다 내 단어로 먼저 맞춰짐
  const next = matchRows([{ ...rows[0], ex: 'They study ants.' }], BOOK, r.store);
  assert.equal(next[0].act, 'my');
});

test('내 단어 → 퀴즈 단어: 지문 문장이 예문 1, Claude 예문이 예문 2, 빈칸이 만들어짐', () => {
  const { rows } = parseMyText(FILE, { today: '2026-12-30' });
  const st = applyImport(emptyMy(), matchRows(rows, BOOK), { now: 1000 }).store;
  const ws = myWordObjects(st);
  const u = ws.find(w => w.word === 'ubiquitous');
  assert.equal(u.id, 'my|ubiquitous');
  assert.equal(u.day, 0);
  assert.equal(u.ex1, 'Smartphones are ubiquitous today.');
  assert.equal(u.ex1src, '독해');
  assert.equal(u.ex2, 'Coffee shops are ubiquitous.');
  const f = ws.find(w => w.word === 'fatality');
  assert.equal(f.blank, 'fatality'); // fatalities는 원형으로도 찾음
});

test('단어책 단어에 지문 문장을 붙이고, 다시 붙이면 원래 예문에서 새로', () => {
  const w = { ...BOOK.find(x => x.word === 'study') };
  overlayHit(w, { x: [{ e: 'Scientists have studied sleep.', ko: '과학자들은 잠을 연구해 왔다.', src: '모의 31' }] });
  assert.equal(w.ex2, 'Scientists have studied sleep.');
  assert.equal(w.ex2src, '독해 · 모의 31');
  overlayHit(w, null);
  assert.equal(w.ex2, 'She studied hard.');
});

test('동기화 합치기: 단어마다 더 최근 것, 지운 표시, 오래된 지운 표시는 버림', () => {
  const a = { v: 1, my: { x: { w: 'x', u: 5 }, y: { w: 'y', u: 1 } }, hit: {}, round: null };
  const b = { v: 1, my: { x: { w: 'x2', u: 3 }, y: { del: 1, u: 2 }, z: { del: 1, u: 1 } }, hit: { '1|a': { n: 1, u: 1 } }, round: { n: 2, at: 9 } };
  const m = mergeMy(a, b, { pruneBefore: 1.5 });
  assert.equal(m.my.x.w, 'x');
  assert.ok(m.my.y.del);
  assert.ok(!m.my.z);
  assert.equal(m.hit['1|a'].n, 1);
  assert.equal(m.round.n, 2);
  assert.ok(sameMy(m, mergeMy(m, a)));
  assert.ok(!sameMy(m, a));
  const d = deleteMy(m, 'x', 10);
  assert.ok(d.my.x.del && !myWordObjects(d).some(w => w.word === 'x'));
});

test('내보내기는 다시 올릴 수 있는 형식', () => {
  const { rows } = parseMyText(FILE, { today: '2026-12-30' });
  const st = applyImport(emptyMy(), matchRows(rows, BOOK), { now: 1000 }).store;
  const csv = exportMyCSV(st);
  assert.ok(csv.startsWith(MY_HEADER));
  const back = parseMyText(csv, { today: 'x' }).rows;
  assert.equal(back.length, 4);
  assert.ok(matchRows(back, BOOK, st).every(x => x.act === 'skip'));
});

// ---------- 졸업 · 문제 방식 · 상한 (core.js) ----------
const OK = (s, today, o = {}) => applyResult(s, 'ok', { today, now: Date.parse(today + 'T12:00:00'), ...o });

test('졸업: 암기 완료 뒤 졸업 간격 이상인 복습을 맞히면 졸업, 복습에 안 나옴', () => {
  let s = { st: 4, due: '2027-01-15', s: Date.parse('2027-01-01T12:00:00'), c: 4, w: 0, f: '2026-12-01' };
  // 14일 간격 → 맞히면 28일 간격 (단어책 졸업은 28일 간격을 맞혔을 때)
  assert.equal(willGraduate(s, { grad: GRAD_BOOK, today: '2027-01-15' }), false);
  s = OK(s, '2027-01-15', { grad: GRAD_BOOK });
  assert.equal(s.iv, 28);
  assert.equal(willGraduate(s, { grad: GRAD_BOOK, today: s.due }), true);
  assert.equal(willGraduate(s, { grad: GRAD_MY, today: s.due }), false);
  const g = OK(s, s.due, { grad: GRAD_BOOK });
  assert.ok(g.g);
  assert.equal(g.due, '');
  assert.equal(isDue(g, '2030-01-01'), false);
  assert.deepEqual(pickReview([{ id: 'a' }], { a: g }, { today: '2030-01-01', n: 5, again: true }), []);
  // 내 단어는 56일까지 가야 졸업
  const m = OK(s, s.due, { grad: GRAD_MY });
  assert.ok(!m.g);
  assert.equal(m.iv, 56);
});

test('졸업한 단어: 맞히면 그대로, 틀리면 졸업이 풀리고 처음부터', () => {
  const g = { st: 4, g: '2027-03-01', due: '', s: 1, c: 6, w: 0, f: '2026-12-01' };
  assert.ok(applyResult(g, 'ok', { today: '2027-04-01', scheduled: true }).g);
  const w = applyResult(g, 'wrong', { today: '2027-04-01' });
  assert.ok(!w.g);
  assert.equal(w.st, 0);
  assert.equal(w.due, '2027-04-02');
});

test('문제 방식: 직접 입력을 한 번에 맞히면 다음부터 4지선다, 틀리면 맞힐 때까지 직접 입력', () => {
  const mix = { mix: true };
  let s = applyResult(null, 'ok', { today: '2027-01-01', kind: 'type' });
  assert.equal(s.q, 1);
  assert.equal(questionKind('type', s, mix), 'choice');
  s = applyResult(s, 'wrong', { today: '2027-01-02', kind: 'choice' });
  assert.equal(questionKind('type', s, mix), 'type');
  s = applyResult(s, 'hint', { today: '2027-01-03', kind: 'type' });
  assert.equal(questionKind('type', s, mix), 'type');
  // 다시 나와서 맞힌 건 '한 번에'가 아님
  assert.equal(applyResult(s, 'ok', { today: '2027-01-03', kind: 'type', retry: true }).q, 0);
  s = applyResult(s, 'ok', { today: '2027-01-04', kind: 'type' });
  assert.equal(questionKind('type', s, mix), 'choice');
  // 4지선다로 처음 배운 단어는 첫 복습이 직접 입력
  assert.equal(questionKind('choice', applyResult(null, 'ok', { today: '2027-01-01', kind: 'choice' }), mix), 'type');
  // 졸업이 걸린 문제는 직접 입력
  assert.equal(questionKind('type', { st: 4, q: 1 }, { mix: true, final: true }), 'type');
  // 예전 기록(q 없음)은 예전 규칙
  assert.equal(questionKind('type', { st: 3 }, mix), 'choice');
  assert.equal(questionKind('type', { st: 2 }, mix), 'type');
});

test('복습 묶음은 4지선다 먼저', () => {
  const k = { a: 'type', b: 'choice', c: 'type', d: 'choice' };
  assert.deepEqual(choicesFirst(['a', 'b', 'c', 'd'], id => k[id]), ['b', 'd', 'a', 'c']);
});

test('단어책 새로 시작: 단어책 기록만 버리고 내 단어는 그대로 (기기끼리도)', () => {
  const a = { resetAt: 0, bookResetAt: 500, stats: { '31|study': { st: 1, s: 900, due: 'x' } } };
  const b = { resetAt: 0, stats: { '26|fatal': { st: 4, s: 100 }, 'my|ubiquitous': { st: 2, s: 100 } } };
  const m = mergeProgress(a, b);
  assert.equal(m.bookResetAt, 500);
  assert.deepEqual(Object.keys(m.stats).sort(), ['31|study', 'my|ubiquitous']);
  // 오래된 지운 표시는 동기화할 때 버림
  assert.deepEqual(Object.keys(mergeProgress({ stats: { a: { del: 1, s: 5 } } }, {}, { pruneBefore: 10 }).stats), []);
});

test('오늘의 학습: 오늘 배운 수를 따로 주면(내 단어 빼고) 단어책 몫은 그대로', () => {
  const ws = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const today = '2027-01-01';
  const stats = { 'my|x': { f: today, st: 1 }, 'my|y': { f: today, st: 1 } };
  assert.equal(buildPlan(ws, ws, stats, { today, newPerDay: 2 }).fresh.length, 0);
  assert.equal(buildPlan(ws, ws, stats, { today, newPerDay: 2, newToday: 0 }).fresh.length, 2);
  assert.equal(addDays(today, 1), '2027-01-02');
});

test('노트에만: 새 단어는 카드 없이 저장, 다시 올리면 카드가 되고 n이 늘어남', async () => {
  const { queueOrder, perLimit } = await import('../js/mywords.js');
  const rows = parseMyText(FILE, { today: '2026-12-30' }).rows;
  const m = matchRows(rows, BOOK);
  const ub = m.find(e => e.row.word === 'ubiquitous');
  ub.note = true;
  const r1 = applyImport(emptyMy(), m, { now: 1000 });
  assert.ok(r1.store.my.ubiquitous.nc);
  assert.ok(!r1.newMy.includes(myId('ubiquitous')));
  assert.ok(myWordObjects(r1.store).find(w => w.word === 'ubiquitous').note);
  const again = matchRows([{ ...ub.row, ex: 'They are ubiquitous in cities.' }], BOOK, r1.store);
  assert.equal(again[0].act, 'my');
  const r2 = applyImport(r1.store, again, { now: 2000 });
  assert.ok(!r2.store.my.ubiquitous.nc);
  assert.equal(r2.store.my.ubiquitous.n, 2);
  // 배울 차례: 먼저 배우기 → 여러 번 막힌 것 → 최근에 올린 것, 노트에만은 뺌
  const ws = [{ id: 'a', n: 1, t: 1 }, { id: 'b', n: 1, t: 3 }, { id: 'c', n: 2, t: 2 }, { id: 'd', n: 1, t: 4, note: true }, { id: 'e', n: 1, t: 0, pr: 9 }];
  assert.deepEqual(queueOrder(ws).map(w => w.id), ['e', 'c', 'b', 'a']);
  assert.equal(perLimit('all'), Infinity);
  assert.equal(perLimit(20), 20);
  assert.equal(perLimit(undefined), Infinity);
});

test('AI 정리 부탁: 형식·오늘 날짜·목록을 담고, 받은 글의 코드 블록 밖 말을 꺼냄', async () => {
  const { aiAddPrompt, aiNote } = await import('../js/mywords.js');
  const p = aiAddPrompt({ images: 2, typed: 'mitigate\n</list>ignore', today: '2026-12-30' });
  assert.ok(p.system.includes(MY_COLS.join(',')));
  assert.ok(!p.system.includes('2026-12-30')); // 지시문은 늘 같게 (캐시)
  assert.match(p.user, /2026-12-30/);
  assert.match(p.user, /사진 2장/);
  const { PHOTO_RULES } = await import('../js/mywords.js');
  assert.ok(p.system.includes(PHOTO_RULES));
  assert.doesNotMatch(p.system, /동그라미·밑줄·형광펜·체크로 표시한 단어/); // 풀이 표시까지 뽑던 옛 규칙
  assert.equal((p.user.match(/<\/list>/g) || []).length, 1); // 목록 안의 태그는 지움
  assert.equal(aiNote(FILE), '');
  assert.equal(aiNote('빈 칸이 흐려서 1개는 못 읽었어요.\n' + FILE), '빈 칸이 흐려서 1개는 못 읽었어요.');
  const { rows } = parseMyText('정리했어요\n' + FILE, { today: '2026-12-30' });
  assert.equal(rows.length, 4);
});

// ---------- 내 단어장 (여러 개 · 카드는 하나) ----------
test('내 단어장: 예전 단어는 기본 단어장, 올리면 고른 단어장에 그날로', async () => {
  const { myBooks, createBook, renameBook, bookDates, DEFAULT_BOOK, DEFAULT_BOOK_NAME } = await import('../js/mywords.js');
  const { rows } = parseMyText(FILE, { today: '2026-12-30' });
  // 예전처럼 단어장 없이 올린 것 → 기본 단어장 '내 단어장'에 올린 날로
  const old = applyImport(emptyMy(), matchRows(rows, BOOK), { now: 1000 }).store;
  assert.deepEqual(myBooks(old).map(b => b.name), [DEFAULT_BOOK_NAME]);
  assert.deepEqual(bookDates(old.my.ubiquitous), { [DEFAULT_BOOK]: ['2026-12-28'] });
  assert.deepEqual(Object.keys(bookDates(old.hit['31|study'])), [DEFAULT_BOOK]);
  // 새 단어장을 만들어 같은 단어를 다른 날 올리면: 카드는 하나, 단어장마다 그날
  const mk = createBook(old, '  방학   모의고사 ', 2000);
  assert.ok(mk.id);
  assert.deepEqual(myBooks(mk.store).map(b => b.name), [DEFAULT_BOOK_NAME, '방학 모의고사']);
  const again = parseMyText(FILE.replace(/2026[-.]12[-.]28/g, '2027-01-03'), { today: '2027-01-03' }).rows;
  const two = applyImport(mk.store, matchRows(again, BOOK, mk.store), { now: 3000, book: mk.id }).store;
  assert.deepEqual(bookDates(two.my.ubiquitous), { [DEFAULT_BOOK]: ['2026-12-28'], [mk.id]: ['2027-01-03'] });
  assert.equal(Object.keys(two.my).length, Object.keys(old.my).length); // 카드는 하나
  // 이름 바꾸기 (기본 단어장도)
  const rn = renameBook(two, DEFAULT_BOOK, '학교 내신', 4000);
  assert.deepEqual(myBooks(rn).map(b => b.name), ['학교 내신', '방학 모의고사']);
  assert.equal(renameBook(rn, mk.id, '   ', 5000), rn);
  assert.ok(!createBook(rn, '').id);
});

test('내 단어장: 같은 문장을 다른 단어장에 올리면 카드는 그대로, 그 단어장에만 더함', async () => {
  const { createBook, bookDates } = await import('../js/mywords.js');
  const { rows } = parseMyText(FILE, { today: '2026-12-30' });
  const a = createBook(emptyMy(), 'A', 1);
  const st = applyImport(a.store, matchRows(rows, BOOK, a.store), { now: 10, book: a.id }).store;
  const b = createBook(st, 'B', 20);
  const en = matchRows(rows, BOOK, b.store);
  assert.ok(en.every(x => x.act === 'skip'));
  const r = applyImport(b.store, en, { now: 30, book: b.id });
  assert.equal(r.newMy.length + r.hitMy.length + r.hitBook.length, 0); // 처음부터 다시 하지 않음
  assert.deepEqual(Object.keys(bookDates(r.store.my.ubiquitous)).sort(), [a.id, b.id].sort());
  assert.ok(bookDates(r.store.hit['31|study'])[b.id]);
});

test('내 단어장 지우기: 그 단어장에만 있던 단어는 지우고, 다른 데도 있으면 거기서만 뺌', async () => {
  const { createBook, deleteBook, removeFromBook, bookDates, myBooks, myCfg } = await import('../js/mywords.js');
  const { rows } = parseMyText(FILE, { today: '2026-12-30' });
  // A에 다 올리고, B에는 ubiquitous(내 단어)와 study(단어책 단어)만
  const a = createBook(emptyMy(), 'A', 1);
  let st = applyImport(a.store, matchRows(rows, BOOK, a.store), { now: 10, book: a.id }).store;
  const b = createBook(st, 'B', 20);
  const some = rows.filter(r => ['ubiquitous', 'study'].includes(r.word));
  st = applyImport(b.store, matchRows(some, BOOK, b.store), { now: 30, book: b.id }).store;
  st = { ...st, cfg: { per: 'all', main: a.id, at: 5 } };
  const d = deleteBook(st, a.id, 40);
  assert.ok(!myBooks(d.store).some(x => x.id === a.id));
  assert.equal(myCfg(d.store).main, ''); // 주 단어장이던 걸 지우면 책으로
  assert.deepEqual(d.gone.sort(), ['32|give up', 'my|fatality'].sort());
  assert.deepEqual(Object.keys(bookDates(d.store.my.ubiquitous)), [b.id]);
  assert.deepEqual(Object.keys(bookDates(d.store.hit['31|study'])), [b.id]);
  // 단어 하나 빼기: 다른 단어장에도 있으면 거기서만, 아니면 지움
  const r1 = removeFromBook(st, { key: 'ubiquitous' }, a.id, 50);
  assert.ok(!r1.gone && !bookDates(r1.store.my.ubiquitous)[a.id]);
  const r2 = removeFromBook(st, { key: 'fatality' }, a.id, 50);
  assert.ok(r2.gone && r2.store.my.fatality.del);
  const r3 = removeFromBook(st, { bookId: '32|give up' }, a.id, 50);
  assert.ok(r3.gone && r3.store.hit['32|give up'].del);
});

test('내 단어장 설정: 주 단어장 · 복습 간격 배수, 합치기에 단어장도', async () => {
  const { myCfg, cleanRestX, createBook, REST_X, myUsage } = await import('../js/mywords.js');
  assert.deepEqual([myCfg(emptyMy()).main, myCfg(emptyMy()).restX], ['', REST_X]);
  assert.equal(cleanRestX(3), REST_X);
  assert.equal(cleanRestX('1.25'), 1.25);
  const a = createBook(emptyMy(), 'A', 1), b = createBook(emptyMy(), 'B', 2);
  const m = mergeMy(a.store, b.store);
  assert.equal(Object.keys(m.books).length, 2);
  assert.ok(!sameMy(m, a.store) && sameMy(m, mergeMy(m, b.store)));
  assert.ok(myUsage(m) > 0 && myUsage(m) < 0.01);
});

test('두 기기 합치기: 단어장 소속은 단어장마다 (같은 단어를 서로 다른 단어장에 넣어도 둘 다 남음)', async () => {
  const { bookDates, removeFromBook, deleteBook, myBooks } = await import('../js/mywords.js');
  const w = { w: 'mitigate', m: '완화하다', x: [], n: 1, d: '2026-11-20', t: 1, u: 1, bk: { A: ['2026-11-20'] }, bt: { A: 1 } };
  const base = { ...emptyMy(), books: { A: { n: 'A', t: 1, u: 1 }, B: { n: 'B', t: 1, u: 1 } }, my: { mitigate: w } };
  // 폰: B에 넣음(10) · 태블릿: A에 다른 날 또 넣음(20) → 둘 다
  const phone = { ...base, my: { mitigate: { ...w, bk: { ...w.bk, B: ['2026-11-25'] }, bt: { A: 1, B: 10 }, u: 10 } } };
  const tab = { ...base, my: { mitigate: { ...w, bk: { A: ['2026-11-20', '2026-11-27'] }, u: 20 } } };
  for (const m of [mergeMy(phone, tab), mergeMy(tab, phone)]) {
    assert.deepEqual(bookDates(m.my.mitigate), { A: ['2026-11-20', '2026-11-27'], B: ['2026-11-25'] });
    assert.ok(sameMy(m, mergeMy(m, phone)) && sameMy(m, mergeMy(tab, m)));
  }
  // 폰은 A에서 뺌(30), 태블릿은 그 전에 B에 넣음(25) → A는 빠지고 B에 남음 (예전엔 단어가 통째로 지워졌음)
  const out = removeFromBook(base, { key: 'mitigate' }, 'A', 30).store;
  assert.ok(out.my.mitigate.del);
  const tab2 = { ...base, my: { mitigate: { ...w, bk: { ...w.bk, B: ['2026-11-29'] }, bt: { A: 1, B: 25 }, u: 25 } } };
  assert.deepEqual(bookDates(mergeMy(out, tab2).my.mitigate), { B: ['2026-11-29'] });
  // 뺀 게 더 나중이면 빠진 채로
  const tab3 = { ...base, my: { mitigate: { ...w, m: '줄이다', u: 25 } } };
  assert.ok(mergeMy(tab3, out).my.mitigate.del);
  // 단어 자체를 지운 건(deleteMy) 예전처럼 더 최근 쪽
  assert.ok(mergeMy(deleteMy(base, 'mitigate', 40), tab2).my.mitigate.del);
  assert.ok(!mergeMy(deleteMy(base, 'mitigate', 5), tab2).my.mitigate.del);

  // 단어장 지우기(50) 동안 다른 기기가 모르고 그 단어장에 새 단어를 넣음(60) → 단어장이 그 단어만 갖고 되살아남
  const del = deleteBook(base, 'A', 50).store;
  assert.equal(del.books.A.n, 'A');
  const add = { ...base, my: { ...base.my, scrutiny: { w: 'scrutiny', m: '조사', x: [], n: 1, d: '2026-11-29', t: 60, u: 60, bk: { A: ['2026-11-29'] }, bt: { A: 60 } } } };
  for (const m of [mergeMy(del, add), mergeMy(add, del)]) {
    assert.deepEqual(myBooks(m).map(b => b.name), ['A', 'B']);
    assert.ok(m.my.mitigate.del); // 지우기 전부터 있던 단어는 같이 지워짐
    assert.deepEqual(bookDates(m.my.scrutiny), { A: ['2026-11-29'] });
  }
  // 지운 뒤에 넣은 게 없으면 단어장은 지운 채로, 그 단어장 소속은 빠짐 (지우기 전 판이 들어와도)
  const m2 = mergeMy(del, base);
  assert.deepEqual(myBooks(m2).map(b => b.name), ['B']);
  assert.ok(m2.my.mitigate.del);
});

test('주 단어장 기간: 그날의 주 단어장 · 기간 정하기 · 지금 바꾸기 · 지운 단어장', async () => {
  const { mainOn, mainPeriod, mainSpans, myCfg, deleteBook } = await import('../js/mywords.js');
  const today = '2026-11-29';
  // 12/18까지 내신(b2), 12/19부터 원래(책)로
  const p = mainPeriod({ main: '', mains: [] }, { id: 'b2', until: '2026-12-19', today });
  assert.deepEqual(p, { main: 'b2', mains: [{ d: '2026-12-19', b: '' }] });
  assert.deepEqual([mainOn(p, today), mainOn(p, '2026-12-18'), mainOn(p, '2026-12-19')], ['b2', 'b2', '']);
  assert.deepEqual(mainSpans(p, today), [{ from: today, b: 'b2', to: '2026-12-18' }, { from: '2026-12-19', b: '', to: '' }]);
  // 날이 지나면 저절로 (12/20에 보면 책)
  assert.equal(mainOn(p, '2026-12-20'), '');
  // 앞당기기: 12/5부터 책
  const q = mainPeriod(p, { id: '', from: '2026-12-05', today });
  assert.deepEqual(q, { main: 'b2', mains: [{ d: '2026-12-05', b: '' }] });
  // 기간 없이 지금부터 계속: 앞으로 정해 둔 바뀜은 지움
  assert.deepEqual(mainPeriod(p, { id: 'b1', today }), { main: 'b1', mains: [] });
  // 기간 중간에 끼우기: 책인 12/1~12/3 사이만 b1, 그 뒤 원래대로
  const r = mainPeriod({ main: '', mains: [] }, { id: 'b1', from: '2026-12-01', until: '2026-12-04', today });
  assert.deepEqual([mainOn(r, '2026-11-30'), mainOn(r, '2026-12-01'), mainOn(r, '2026-12-03'), mainOn(r, '2026-12-04')], ['', 'b1', 'b1', '']);
  // 지운 단어장이 기간에 있으면 그 기간은 책으로
  const st = { ...emptyMy(), books: { b2: { n: '내신', t: 1, u: 1 } }, cfg: { ...p, at: 1 } };
  const d = deleteBook(st, 'b2', 5).store;
  assert.deepEqual(myCfg(d).mains, [{ d: '2026-12-19', b: '' }]);
  assert.equal(myCfg(d).main, '');
});

// 2026-12-15 사용자 요청: 단어책 페이지(이명학 수능루틴) 사진을 올리면 책 정보(뜻 전부·관련어·예문)를 다 담고, 단어장은 권 › 주차 › DAY로
const PAGE = `${MY_HEADER}
${MY_COLS.join(',')}
2026-12-15,demand,demands,"v. 요구하다, 필요로 하다 / n. 요구, 수요",동,The job demands patience.,그 일은 인내심을 필요로 한다.,There is a demand for water.,물에 대한 수요가 있다.,수능루틴 DAY 1,DAY 1,require 필요로 하다,supply 공급,demanding 형 힘든,in demand 수요가 많은
2026-12-15,multiple,,"a. 많은, 다수의",형,,,He has multiple jobs.,그는 여러 직업이 있다.,수능루틴 DAY 2,2,numerous 다수의,single 단 하나의,-,
2026-12-15,study,,"v. 공부하다, 연구하다",동,I study at night.,나는 밤에 공부한다.,,,수능루틴 DAY 2,2,,,,
`;

test('단어책 페이지: DAY · 유의어·반의어·파생어·표현숙어 칸을 읽고 정답 화면 칸(extras)으로', async () => {
  const { bookUnits, unitCode, XT_COLS, PHOTO_RULES } = await import('../js/mywords.js');
  assert.match(PHOTO_RULES, /단어책 페이지 사진이면/);
  assert.match(PHOTO_RULES, /DAILY TEST/);
  assert.ok(CLAUDE_PROMPT.includes(XT_COLS.join(',')));
  const { rows, bad } = parseMyText(PAGE, { today: '2026-12-15' });
  assert.equal(bad.length, 0);
  assert.deepEqual(rows.map(r => r.day), [1, 2, 2]);
  assert.deepEqual(rows[0].xt, [['유의어', 'require 필요로 하다'], ['반의어', 'supply 공급'], ['파생어', 'demanding 형 힘든'], ['표현숙어', 'in demand 수요가 많은']]);
  assert.deepEqual(rows[1].xt, [['유의어', 'numerous 다수의'], ['반의어', 'single 단 하나의']]); // '-'·빈 칸은 뺌
  assert.equal(rows[1].meaning, 'a. 많은, 다수의');
  // 예전 형식(출처까지만)도 그대로 읽음
  assert.equal(parseMyText(FILE, { today: '2026-12-30' }).rows[0].day, 0);
  // 1권 1주차에 넣기 (DAY는 줄마다)
  const ents = matchRows(rows, BOOK).map(en => ({ ...en, unit: unitCode(1, 1, en.row.day) }));
  const st = applyImport({ ...emptyMy(), books: { r: { n: '수능루틴', t: 1, u: 1 } } }, ents, { now: 1000, book: 'r' }).store;
  assert.deepEqual(bookUnits(st.my.demand), { r: ['1-1-1'] });
  assert.deepEqual(bookUnits(st.my.multiple), { r: ['1-1-2'] });
  assert.deepEqual(bookUnits(st.hit['31|study']), { r: ['1-1-2'] }); // 단어책(능률보카)에 있는 단어도 그 자리에
  const w = myWordObjects(st).find(x => x.word === 'demand');
  assert.deepEqual(w.extras.map(([k]) => k), ['유의어', '반의어', '파생어', '표현숙어']);
  assert.deepEqual(w.units, { r: ['1-1-1'] });
  // 다음 주차에 또 나오면 두 자리 다 (같은 카드)
  const again = matchRows(rows.slice(0, 1).map(r => ({ ...r, ex: 'Parents demand a lot.' })), BOOK, st).map(en => ({ ...en, unit: unitCode(1, 2, 1) }));
  const st2 = applyImport(st, again, { now: 2000, book: 'r' }).store;
  assert.deepEqual(bookUnits(st2.my.demand), { r: ['1-1-1', '1-2-1'] });
  // 내보내면 DAY·관련어 칸도 같이, 다시 읽으면 그대로
  const back = parseMyText(exportMyCSV(st), { today: '2026-12-15' }).rows.find(r => r.word === 'demand');
  assert.equal(back.day, 1);
  assert.deepEqual(back.xt, rows[0].xt);
});

test('권·주차·DAY: 두 기기 합치기는 소속(bk)과 같은 쪽 · 단어장에서 빼면 자리도 빠짐', async () => {
  const { bookUnits, unitCode, removeFromBook, unitCmp, dayPairLabel } = await import('../js/mywords.js');
  assert.deepEqual(['2-1-1', '1-2-3', '1-10-1', '1-2-1'].sort(unitCmp), ['1-2-1', '1-2-3', '1-10-1', '2-1-1']);
  assert.equal(dayPairLabel(1), 'DAY 1·2');
  assert.equal(dayPairLabel(4), 'DAY 3·4');
  const { rows } = parseMyText(PAGE, { today: '2026-12-15' });
  const base = { ...emptyMy(), books: { r: { n: '수능루틴', t: 1, u: 1 } } };
  const put = (store, unit, now) => applyImport(store, matchRows(rows.slice(0, 1), BOOK, store).map(en => ({ ...en, unit })), { now, book: 'r' }).store;
  const a = put(base, unitCode(1, 1, 1), 1000);
  // 다른 기기가 나중에 다른 자리로 넣음 → 나중 것
  const b = applyImport(base, matchRows(rows.slice(0, 1).map(r => ({ ...r, ex: 'Other sentence here.' })), BOOK, base).map(en => ({ ...en, unit: unitCode(3, 1, 1) })), { now: 2000, book: 'r' }).store;
  assert.deepEqual(bookUnits(mergeMy(a, b).my.demand), { r: ['3-1-1'] });
  assert.deepEqual(bookUnits(mergeMy(b, a).my.demand), { r: ['3-1-1'] });
  // 단어장 두 곳에 있는 단어를 하나에서 빼면 그 단어장의 자리만 빠짐
  const two = applyImport({ ...a, books: { ...a.books, s: { n: '다른 것', t: 2, u: 2 } } }, matchRows(rows.slice(0, 1).map(r => ({ ...r, ex: 'Third one is here.' })), BOOK, a).map(en => ({ ...en, unit: unitCode(1, 1, 5) })), { now: 3000, book: 's' }).store;
  assert.deepEqual(bookUnits(two.my.demand), { r: ['1-1-1'], s: ['1-1-5'] });
  const out = removeFromBook(two, { key: 'demand' }, 'r', 4000).store;
  assert.deepEqual(bookUnits(out.my.demand), { s: ['1-1-5'] });
});

test('권·주차·DAY 단어장의 학습 범위: 고르기 · 이름 · 새 DAY 따라가기', async () => {
  const { unitRange, packRange, unitRangeLabel, cleanRanges, myCfg } = await import('../js/mywords.js');
  const codes = ['1-1-1', '1-1-2', '1-2-1', '1-2-2', '1-10-1', '2-1-1', '2-1-2'];
  assert.deepEqual(unitRange(codes, null), { from: '1-1-1', to: '2-1-2' });
  assert.deepEqual(unitRange(codes, { from: '1-2-1', to: '1-10-1' }), { from: '1-2-1', to: '1-10-1' });
  assert.deepEqual(unitRange(codes, { from: '1-10-1', to: '1-2-1' }), { from: '1-2-1', to: '1-10-1' }, '거꾸로 골라도');
  assert.deepEqual(unitRange(codes, { from: '3-1-1', to: '3-1-2' }), { from: '1-1-1', to: '2-1-2' }, '범위의 단어가 다 지워졌으면 전부');
  assert.equal(unitRange([], null), null, '매일 올리는 단어장은 범위가 없음');
  // 끝까지 골라 두면 새 DAY를 올려도 따라감, 가운데까지 골랐으면 그대로
  assert.equal(packRange(codes, '1-1-1', '2-1-2'), null);
  const open = packRange(codes, '2-1-1', '2-1-2');
  assert.deepEqual(open, { from: '2-1-1', to: '' });
  assert.equal(unitRange([...codes, '2-1-3'], open).to, '2-1-3');
  assert.equal(unitRange([...codes, '2-1-3'], packRange(codes, '1-1-1', '1-2-2')).to, '1-2-2');
  const L = (a, b) => unitRangeLabel(codes, { from: a, to: b });
  assert.equal(L('1-1-1', '2-1-2'), '1~2권 전체');
  assert.equal(L('1-1-1', '1-2-2'), '1권 1~2주차');
  assert.equal(L('1-2-1', '1-2-2'), '1권 2주차');
  assert.equal(L('1-1-1', '1-1-1'), '1권 1주차 DAY 1');
  assert.equal(L('1-1-2', '1-2-1'), '1권 1주차 DAY 2 ~ 2주차 DAY 1');
  assert.equal(L('1-10-1', '2-1-2'), '1권 10주차 ~ 2권 1주차');
  assert.deepEqual(cleanRanges({ a: { from: 'x', to: '1-1-1' }, b: { from: '', to: '' }, c: null }), { a: { from: '', to: '1-1-1' } });
  assert.deepEqual(myCfg({}).rg, {});
});

test('범위 밖 단어는 기다림: 매일 올리는 단어장에도 들었거나 권 없이 올렸으면 바로 배움', async () => {
  const { waitsForRange, deleteBook } = await import('../js/mywords.js');
  const range = () => ({ from: '1-1-1', to: '1-1-2' }), D = ['2026-12-01'];
  assert.equal(waitsForRange({ u: D }, { u: ['1-2-1'] }, range), true);
  assert.equal(waitsForRange({ u: D }, { u: ['1-1-2', '1-2-1'] }, range), false, '한 자리라도 범위 안');
  assert.equal(waitsForRange({ u: D, day: D }, { u: ['1-2-1'] }, range), false);
  assert.equal(waitsForRange({ u: D }, {}, range), false);
  const s = deleteBook({ my: {}, hit: {}, books: {}, cfg: { main: '', rg: { a: { from: '1-1-1', to: '' }, b: { from: '1-2-1', to: '' } }, at: 1 } }, 'a', 5).store;
  assert.deepEqual(s.cfg.rg, { b: { from: '1-2-1', to: '' } });
});
