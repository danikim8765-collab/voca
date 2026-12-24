import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { railLayout, railSvg, railStops, railCard, cleanCards, mergeCards, sameCards, RAIL_MAX, RAIL_W, RAIL_H } from '../js/rail.js';

test('노선: 역 수만큼, 카드 안에, 서로 안 겹치게', () => {
  for (const n of [1, 2, 4, 5, 6, 7, 9, 12, 20, 33, 40, 77, 120, 300]) for (let seed = 1; seed < 30; seed++) {
    const { pts, r, d } = railLayout(n, seed * 1766500000123);
    assert.equal(pts.length, n);
    assert.ok(!/NaN/.test(d), d);
    for (const [x, y] of pts) assert.ok(x - r >= 0 && x + r <= RAIL_W && y - r >= 0 && y + r <= RAIL_H, `${n}/${seed}: ${x},${y}`);
    let min = Infinity;
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) min = Math.min(min, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]));
    assert.ok(min >= r * 2, `${n}개 ${seed}: 간격 ${min} 지름 ${r * 2}`);
  }
});

test('노선: 같은 학습이면 늘 같고, 학습마다 다름', () => {
  assert.deepEqual(railLayout(20, 1766500000123), railLayout(20, 1766500000123));
  assert.ok(new Set(Array.from({ length: 20 }, (_, i) => railLayout(20, 1766500000000 + i * 60000).d)).size > 5);
  assert.match(railSvg(3, '120', 5), /class="ra"/);
  assert.doesNotMatch(railSvg(3, '111', 5), /class="ra"/);
});

test('카드: 다시 나온 단어는 한 역, 틀렸거나 힌트를 본 역은 2', () => {
  const s = { sid: 100, label: '오늘의 복습', queue: ['a', 'b', 'a', 'c d', 'a'], done: ['b', 'c d', 'a'], wrong: ['a'], hinted: ['c d'] }; // 띄어쓰기가 든 단어도 한 역
  assert.deepEqual(railStops(s), { keys: ['a', 'b', 'c d'], st: '212' });
  assert.deepEqual(railStops({ ...s, done: ['b'] }).st, '010');
  assert.deepEqual(railCard(s, 'w', 200), { id: 100, t: 200, m: 'w', l: '오늘의 복습', k: 'a\nb\nc d', r: '212' });
  assert.equal(railCard({ queue: [] }, 'w', 1), null);
});

test('카드 모음: 새것부터, 같은 학습은 한 장, 고장 난 건 버리고 최근 것만', () => {
  const c = (id, t = id) => ({ id, t, m: 'e', l: 'x', k: 'a\nb', r: '12' });
  assert.deepEqual(cleanCards([c(1), c(3), c(2), c(3), null, { id: 9 }, 'x', { ...c(5), k: '' }]).map(x => x.id), [3, 2, 1]);
  assert.deepEqual(cleanCards('고장'), []);
  assert.equal(cleanCards(Array.from({ length: RAIL_MAX + 20 }, (_, i) => c(i + 1))).length, RAIL_MAX);
  const a = { cards: [c(1), c(2, 5)] }, b = { cards: [c(2, 7), c(4)] };
  assert.ok(sameCards(mergeCards(a, b), mergeCards(b, a)));
  assert.deepEqual(mergeCards(a, b).cards.map(x => [x.id, x.t]), [[2, 7], [4, 4], [1, 1]]);
  assert.ok(sameCards(mergeCards(mergeCards(a, b), b), mergeCards(a, b)));
  assert.ok(sameCards({}, null));
});

test('노선 카드 파일이 오프라인 저장 목록에 있음', () => {
  assert.ok(readFileSync(new URL('../sw.js', import.meta.url), 'utf8').includes("'js/rail.js'"));
});
