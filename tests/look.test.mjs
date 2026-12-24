import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { clean, DEFAULT } = require('../js/look.js');

test('꾸미기: 비었거나 고장 난 값이면 기본값 (테마는 오리지널)', () => {
  for (const bad of [null, undefined, 'x', 3, []]) {
    const o = clean(bad);
    assert.equal(o.skin, 'orig');
    assert.equal(o.theme, DEFAULT.theme);
    assert.deepEqual(o.hide, []);
    assert.equal(o.sound, false);
  }
});

test('꾸미기: 고를 수 있는 값만 남김', () => {
  const o = clean({ skin: 'neon', theme: 'dark', size: 'huge', font: 'serif', hide: ['days', 'today', 'coach', 'days'], sound: 'yes', buzz: true });
  assert.equal(o.skin, 'neon');
  assert.equal(o.theme, 'dark');
  assert.equal(o.size, 'm');           // 없는 크기 → 보통
  assert.equal(o.font, 'serif');
  assert.deepEqual(o.hide, ['coach', 'days']); // '오늘' 카드는 못 숨김, 겹친 건 하나로
  assert.equal(o.sound, false);        // true만 켬
  assert.equal(o.buzz, true);
  assert.equal(clean({ skin: 'pink' }).skin, 'orig'); // 없는 테마 → 오리지널
});

test('꾸미기: 글라스(리퀴드 글라스) 테마는 밝기를 그대로 가짐', () => {
  const o = clean({ skin: 'glass', theme: 'light' });
  assert.equal(o.skin, 'glass');
  assert.equal(o.theme, 'light');
  assert.equal(clean({ skin: 'glass', theme: 'dark' }).theme, 'dark');
});

test('꾸미기: 없앤 강조 색·모서리·카드·퀴즈 바탕은 예전에 저장돼 있어도 버림', () => {
  const o = clean({ radius: 'square', ex: { accent: 'grape', edge: 'line', glow: 'warm' }, word: { accent: 'coral' }, size: 'l', v: 2 });
  for (const k of ['radius', 'ex', 'word', 'accent', 'edge', 'glow']) assert.ok(!(k in o), k);
  assert.equal(o.size, 'l'); // 남은 건 그대로
  assert.equal(o.skin, 'orig');
  assert.equal(o.v, 3);
});

test('꾸미기 합치기: 바꾼 시각이 더 최근인 쪽, 기기마다인 share는 빼고', () => {
  const { mergeLook, shared } = require('../js/look.js');
  assert.equal(mergeLook({ at: 5, size: 'l' }, { at: 9, size: 's' }).size, 's');
  assert.equal(mergeLook({ at: 9, size: 'l' }, { at: 5, size: 's' }).size, 'l');
  assert.equal(mergeLook({ at: 5, size: 'l' }, { at: 5, size: 's' }).size, 'l'); // 같으면 이 기기
  assert.equal(mergeLook({ size: 'l' }, null).size, 'l');
  assert.equal(mergeLook(null, null), null);
  assert.ok(!('share' in shared({ share: false })));
});

test('꾸미기: 문제 화면은 기본(card) · 읽기 중심(read)만, 처음엔 기본', () => {
  assert.equal(clean({}).quiz, 'card');
  assert.equal(clean({ quiz: 'read' }).quiz, 'read');
  assert.equal(clean({ quiz: 'big' }).quiz, 'card');
});

test('디자인: 고르는 칸에 새 디자인 여섯 가지 · 일반 · 네온 · 글라스', () => {
  const { PICKS, DESIGNS, CHOICES } = require('../js/look.js');
  assert.deepEqual(PICKS.map(([, name]) => name), ['빈칸', '노선도', '승강장', '사전', '픽셀', '색종이', '단어 카드', '일반', '네온', '글라스']);
  for (const [id] of PICKS) assert.ok(DESIGNS[id] || CHOICES.skin.includes(id), id);
});

// '일반'과 네온은 새 디자인을 만들기 전 모습 그대로 (style.css의 lay-new · lay-old)
function page(look, design) {
  const store = { 'voca.look.v1': JSON.stringify(look), 'voca.design.v1': design }, attrs = {}, cls = new Set();
  const doc = { style: {}, setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: k => { delete attrs[k]; }, getAttribute: k => attrs[k] ?? null,
    classList: { contains: c => cls.has(c), toggle: (c, on) => { if (on) cls.add(c); else cls.delete(c); } } };
  const window = { document: { documentElement: doc, querySelector: () => null }, location: { search: '' }, innerWidth: 400,
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } } };
  new Function('window', 'document', 'localStorage', 'module', readFileSync(new URL('../js/look.js', import.meta.url), 'utf8'))(window, window.document, window.localStorage, undefined);
  return { L: window.VocaLook, attrs, cls };
}
test('디자인: 일반·네온만 예전 배치, 나머지는 새 배치', () => {
  const { L, attrs, cls } = page({ skin: 'orig' }, 'slot');
  for (const [id] of L.PICKS) {
    L.choose(id);
    assert.equal(L.current(), id);
    const old = id === 'classic' || id === 'neon';
    assert.equal(cls.has('lay-old'), old, id);
    assert.equal(cls.has('lay-new'), !old, id);
    assert.equal('data-design' in attrs, !['slot', 'classic', 'neon', 'glass'].includes(id), id);
  }
  L.choose('orig'); // 예전 이름
  assert.equal(L.current(), 'classic');
  L.reset();
  assert.equal(L.current(), 'slot');
});
