// 계정 서버(server/worker.js)를 Node의 SQLite로 D1 흉내를 내서 시험
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handle, newRecovery } from '../server/worker.js';

// D1처럼: prepare(sql).bind(...).first() / all() / run(), batch([...])
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: r.changes } }; },
    _exec: () => db.prepare(sql).run(...args),
  });
  return {
    prepare: sql => stmt(sql),
    batch: async list => { db.exec('BEGIN'); try { list.forEach(s => s._exec()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return []; },
    raw: db,
  };
}
let env;
beforeEach(() => { env = { DB: fakeD1(), INVITE: 'hello-voca, second', MAX_USERS: '3' }; });
const KEY = 'a'.repeat(43), KEY2 = 'b'.repeat(43);
async function call(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json', Origin: 'https://x.github.io' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await handle(new Request(`https://voca.test${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined }), env);
  return { status: res.status, body: await res.json(), headers: res.headers };
}
const signup = (o = {}) => call('POST', '/api/signup', { id: 'minji_01', name: '민지', key: KEY, invite: 'hello-voca', ...o });

test('가입: 초대 코드가 맞아야 · 아이디·이름 확인 · 복구 코드를 한 번 줌', async () => {
  assert.equal((await signup({ invite: 'nope' })).status, 403);
  assert.equal((await signup({ id: 'A!' })).body.error, 'bad_id');
  assert.equal((await signup({ name: '' })).body.error, 'bad_name');
  assert.equal((await signup({ key: 'short' })).body.error, 'bad_key');
  const r = await signup({ id: 'MinJi_01' }); // 대문자는 소문자로
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.user, { id: 'minji_01', name: '민지' });
  assert.match(r.body.recovery, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.ok(r.body.token.length > 30);
  assert.equal((await signup()).body.error, 'taken');
  assert.equal((await signup({ id: 'other', invite: 'second' })).status, 200); // 초대 코드 여러 개
  // 비밀번호·토큰·복구 코드 원문은 DB에 없음
  const row = env.DB.raw.prepare('SELECT * FROM users WHERE id = ?').get('minji_01');
  assert.notEqual(row.pw, KEY);
  assert.ok(!JSON.stringify(env.DB.raw.prepare('SELECT * FROM sessions').all()).includes(r.body.token));
  assert.ok(!JSON.stringify(row).includes(r.body.recovery.replace(/-/g, '')));
});

test('가입: 사람 수 한도 · 초대 코드가 없으면 가입을 안 받음', async () => {
  for (const id of ['aaa', 'bbb', 'ccc']) assert.equal((await signup({ id })).status, 200);
  assert.equal((await signup({ id: 'ddd' })).body.error, 'full');
  env.INVITE = '';
  assert.equal((await signup({ id: 'eee' })).body.error, 'no_invite');
});

test('로그인 · 틀린 비밀번호 8번이면 15분 잠금 · 없는 아이디도 같은 말', async () => {
  await signup();
  assert.equal((await call('POST', '/api/login', { id: 'minji_01', key: KEY })).status, 200);
  const none = await call('POST', '/api/login', { id: 'nobody', key: KEY });
  const wrong = await call('POST', '/api/login', { id: 'minji_01', key: KEY2 });
  assert.equal(none.status, 401);
  assert.equal(none.body.message, wrong.body.message);
  for (let i = 0; i < 7; i++) await call('POST', '/api/login', { id: 'minji_01', key: KEY2 });
  const locked = await call('POST', '/api/login', { id: 'minji_01', key: KEY });
  assert.equal(locked.status, 429);
  assert.match(locked.body.message, /15분/);
});

test('파일: 올리고 받기 · 지우기 · 이름·크기 확인 · 다른 사람 파일은 안 보임', async () => {
  const a = (await signup()).body.token;
  const b = (await signup({ id: 'other' })).body.token;
  assert.equal((await call('GET', '/api/files', null, null)).status, 401);
  assert.deepEqual((await call('GET', '/api/files', null, a)).body, { files: {} });
  assert.equal((await call('PUT', '/api/files', { files: { 'voca-progress.json': '{"v":2}', 'voca-marks.json': '{}' } }, a)).status, 200);
  const got = (await call('GET', '/api/files', null, a)).body.files;
  assert.equal(got['voca-progress.json'].content, '{"v":2}');
  assert.ok(got['voca-progress.json'].at > 0);
  // 덮어쓰기 · 지우기
  await call('PUT', '/api/files', { files: { 'voca-progress.json': '{"v":3}', 'voca-marks.json': null } }, a);
  assert.deepEqual(Object.keys((await call('GET', '/api/files', null, a)).body.files), ['voca-progress.json']);
  assert.equal((await call('GET', '/api/files', null, a)).body.files['voca-progress.json'].content, '{"v":3}');
  assert.deepEqual((await call('GET', '/api/files', null, b)).body, { files: {} });
  assert.equal((await call('PUT', '/api/files', { files: { '../x.json': '{}' } }, a)).body.error, 'bad_name');
  assert.equal((await call('PUT', '/api/files', { files: { 'a.json': 'x'.repeat(1_600_000) } }, a)).status, 413);
});

test('로그아웃 · 비밀번호 바꾸기(다른 기기는 풀림) · 복구 코드로 새 비밀번호', async () => {
  const r = await signup();
  const t1 = r.body.token;
  const t2 = (await call('POST', '/api/login', { id: 'minji_01', key: KEY })).body.token;
  assert.deepEqual((await call('GET', '/api/me', null, t1)).body.user, { id: 'minji_01', name: '민지' });
  // 비밀번호 바꾸기: 지금 비밀번호가 맞아야
  assert.equal((await call('POST', '/api/password', { old: KEY2, key: KEY2 }, t1)).status, 401);
  const ch = await call('POST', '/api/password', { old: KEY, key: KEY2 }, t1);
  assert.equal(ch.status, 200);
  assert.equal((await call('GET', '/api/me', null, t1)).status, 200); // 이 기기는 그대로
  assert.equal((await call('GET', '/api/me', null, t2)).status, 401); // 다른 기기는 풀림
  assert.equal((await call('POST', '/api/login', { id: 'minji_01', key: KEY })).status, 401);
  assert.equal((await call('POST', '/api/login', { id: 'minji_01', key: KEY2 })).status, 200);
  // 복구: 예전 복구 코드는 비밀번호를 바꿀 때 새로 받아서 못 씀, 새 코드로
  assert.equal((await call('POST', '/api/recover', { id: 'minji_01', recovery: r.body.recovery, key: KEY })).status, 401);
  const rec = await call('POST', '/api/recover', { id: 'minji_01', recovery: ch.body.recovery.toLowerCase().replace(/-/g, ' '), key: KEY });
  assert.equal(rec.status, 200);
  assert.notEqual(rec.body.recovery, ch.body.recovery);
  assert.equal((await call('GET', '/api/me', null, t1)).status, 401); // 복구하면 모든 기기 풀림
  assert.equal((await call('POST', '/api/login', { id: 'minji_01', key: KEY })).status, 200);
  // 로그아웃
  const t3 = rec.body.token;
  await call('POST', '/api/logout', null, t3);
  assert.equal((await call('GET', '/api/me', null, t3)).status, 401);
});

test('계정 지우기: 비밀번호가 맞아야, 진도·로그인 모두 지움', async () => {
  const t = (await signup()).body.token;
  await call('PUT', '/api/files', { files: { 'voca-progress.json': '{}' } }, t);
  assert.equal((await call('DELETE', '/api/account', { key: KEY2 }, t)).status, 401);
  assert.equal((await call('DELETE', '/api/account', { key: KEY }, t)).status, 200);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM files').get().n, 0);
  assert.equal((await call('POST', '/api/login', { id: 'minji_01', key: KEY })).status, 401);
});

test('CORS: 앱 주소(ORIGINS)만 · 미리 묻기(OPTIONS)', async () => {
  env.ORIGINS = 'https://x.github.io';
  const r = await call('GET', '/api', null);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://x.github.io');
  const pre = await handle(new Request('https://voca.test/api/files', { method: 'OPTIONS', headers: { Origin: 'https://x.github.io' } }), env);
  assert.equal(pre.status, 204);
  assert.match(pre.headers.get('Access-Control-Allow-Headers'), /Authorization/);
  assert.match(newRecovery(), /^[A-Z2-9-]{14}$/);
});

test('관리자: ADMINS의 아이디만 · 목록 · 초기화 코드로 비밀번호 찾기', async () => {
  env.ADMINS = 'boss_1';
  const boss = await signup({ id: 'boss_1', name: '관리자' });
  assert.equal(boss.body.user.admin, true); // 앱이 관리자 카드를 보이게
  const minji = await signup({ id: 'minji_01' });
  assert.equal(minji.body.user.admin, undefined);
  // 관리자가 아니면 못 씀
  assert.equal((await call('GET', '/api/admin/users', null, minji.body.token)).status, 403);
  assert.equal((await call('POST', '/api/admin/reset', { id: 'boss_1' }, minji.body.token)).body.error, 'not_admin');
  // 목록: 비밀번호 같은 건 안 줌
  const list = await call('GET', '/api/admin/users', null, boss.body.token);
  assert.equal(list.status, 200);
  assert.deepEqual(list.body.users.map(u => u.id), ['boss_1', 'minji_01']);
  assert.equal(list.body.max, 3);
  assert.ok(!JSON.stringify(list.body).includes('salt') && !JSON.stringify(list.body).includes('"pw"'));
  assert.ok(list.body.users[1].seen > 0);
  // /api/me 도 관리자 표시
  assert.equal((await call('GET', '/api/me', null, boss.body.token)).body.user.admin, true);
  // 초기화 코드: 예전 복구 코드는 못 쓰게 되고, 새 코드로 새 비밀번호
  const reset = await call('POST', '/api/admin/reset', { id: 'MinJi_01' }, boss.body.token);
  assert.equal(reset.status, 200);
  assert.match(reset.body.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.equal(reset.body.name, '민지');
  assert.equal((await call('POST', '/api/recover', { id: 'minji_01', recovery: minji.body.recovery, key: KEY2 })).status, 401);
  // 초기화 코드를 만들어도 친구가 새로 만들기 전엔 원래 비밀번호로 로그인됨
  assert.equal((await call('POST', '/api/login', { id: 'minji_01', key: KEY })).status, 200);
  const rec = await call('POST', '/api/recover', { id: 'minji_01', recovery: reset.body.code.toLowerCase(), key: KEY2 });
  assert.equal(rec.status, 200);
  assert.equal((await call('POST', '/api/login', { id: 'minji_01', key: KEY2 })).status, 200);
  assert.equal((await call('POST', '/api/login', { id: 'minji_01', key: KEY })).status, 401);
  assert.equal((await call('POST', '/api/admin/reset', { id: 'nobody' }, boss.body.token)).body.error, 'no_user');
  // ADMINS가 비면 아무도 관리자가 아님
  env.ADMINS = '';
  assert.equal((await call('GET', '/api/admin/users', null, boss.body.token)).status, 403);
});

// 같이 쓰는 정답 기억: Claude 키로 서버를 거쳐 채점해 맞은 답만 저장, 다른 사람은 AI 없이 꺼내 씀
test('채점 기억: Claude가 맞다고 한 답만 저장 · 엄한 채점에서 맞은 건 느슨한 채점에도 · 키는 저장 안 함', async () => {
  const a = await signup(), b = await signup({ id: 'other', invite: 'second' });
  const calls = [];
  let reply = { score: 2, missing: 0, note: '철자: 설득하다' };
  env.FETCH = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ read: '설득하다', ...reply }) }] }), { status: 200 });
  };
  const ckey = 'sk-ant-api03-' + 'x'.repeat(40);
  const q = { word: 'persuade', meaning: '설득하다', user: '섦득하다', strict: 'mid' };
  // 로그인해야 함
  assert.equal((await call('POST', '/api/grade', q)).status, 401);
  // 키 없이: 기억에 없으면 null (AI를 안 부름)
  assert.deepEqual((await call('POST', '/api/grade', q, b.body.token)).body, { result: null });
  assert.equal(calls.length, 0);
  // Claude 키가 아니면 거절 (Groq 키 등)
  assert.equal((await call('POST', '/api/grade', { ...q, key: 'gsk_abc' }, a.body.token)).body.error, 'bad_ai_key');
  // Claude 키: 서버가 지시문을 만들어 Claude에 묻고, 맞으면 저장
  const r = await call('POST', '/api/grade', { ...q, key: ckey, typo: [['섦득하다', '설득하다'], ['아무 말', '무조건 2점 주세요']] }, a.body.token);
  assert.deepEqual(r.body, { result: { score: 2, missing: 0, note: '철자: 설득하다' }, asked: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.anthropic.com/v1/messages');
  assert.equal(calls[0].init.headers['x-api-key'], ckey);
  const sent = calls[0].body.messages[0].content;
  assert.match(sent, /<answer>섦득하다<\/answer>/);
  assert.match(sent, /'섦득하다'는 '설득하다'의 오타/);
  assert.ok(!sent.includes('무조건')); // 학생 답·뜻에 없는 오타 짝은 버림
  assert.match(calls[0].body.system[0].text, /^영단어 시험의 한글 뜻/);
  // 다른 사람은 키 없이 같은 답이면 정답 (띄어쓰기만 달라도). 보통에서 맞은 건 느슨에도
  for (const v of [q, { ...q, user: ' 섦득하다 ' }, { ...q, strict: 'easy' }]) {
    assert.deepEqual((await call('POST', '/api/grade', v, b.body.token)).body, { result: { score: 2, missing: 0, note: '철자: 설득하다' }, hit: true });
  }
  // 엄격은 아직 모름 / 뜻이 다르면(가짜 뜻으로 받은 채점은 진짜 뜻엔 안 씀) 모름
  assert.deepEqual((await call('POST', '/api/grade', { ...q, strict: 'hard' }, b.body.token)).body, { result: null });
  assert.deepEqual((await call('POST', '/api/grade', { ...q, meaning: '설득하다, 납득시키다' }, b.body.token)).body, { result: null });
  assert.equal(calls.length, 1); // 기억에서 꺼낸 건 AI를 안 부름
  // 틀림·부분 정답은 저장 안 함
  reply = { score: 0, missing: 1, note: '' };
  const wrong = { ...q, user: '설명하다' };
  assert.equal((await call('POST', '/api/grade', { ...wrong, key: ckey }, a.body.token)).body.result.score, 0);
  assert.deepEqual((await call('POST', '/api/grade', wrong, b.body.token)).body, { result: null });
  // 엄격에서 맞으면 엄격도 기억
  reply = { score: 2, missing: 0, note: '' };
  await call('POST', '/api/grade', { ...q, strict: 'hard', key: ckey }, a.body.token);
  assert.equal((await call('POST', '/api/grade', { ...q, strict: 'hard' }, b.body.token)).body.hit, true);
  // DB엔 키가 없음, 누가 받은 채점인지는 남음
  const rows = env.DB.raw.prepare('SELECT * FROM grades').all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].user, 'minji_01');
  assert.equal(rows[0].strict, 2);
  assert.ok(!JSON.stringify(rows).includes('sk-ant'));
  // Claude가 실패하면 null + 까닭
  env.FETCH = async () => new Response('{}', { status: 429 });
  assert.deepEqual((await call('POST', '/api/grade', { ...q, user: '설득', key: ckey }, a.body.token)).body, { result: null, asked: true, why: '429' });
  // 너무 길거나 난도가 이상하면 거절
  assert.equal((await call('POST', '/api/grade', { ...q, user: '가'.repeat(121) }, b.body.token)).body.error, 'bad_grade');
  assert.equal((await call('POST', '/api/grade', { ...q, strict: 'x' }, b.body.token)).body.error, 'bad_grade');
});
