import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { railPill, railMap, railGeo, railPos, railAlong, railMid, railSvg, railStops, railCard, cleanCards, mergeCards, sameCards, RAIL_MAX } from '../js/rail.js';

const em = t => t.length * .55; // 글자 폭 흉내
const WORDS = ['fatal', 'definite', 'put up with', 'misunderstanding', 'back off', 'a', 'convince A of B', 'eminent'];
const map = (n, box, rest, F = 44, maxW = 336, blank = false) => railMap(Array.from({ length: n }, (_, i) => railPill(blank ? '' : WORDS[i % WORDS.length], F, maxW, em)), box, rest);

test('지도: 전체 보기에서 모든 역이 화면 안에, 서로 안 겹치게', () => {
  for (const [box, F, maxW] of [[{ w: 336, h: 560 }, 44, 336], [{ w: 760, h: 900 }, 72, 700], [{ w: 1100, h: 620 }, 72, 560], [{ w: 296, h: 170 }, 44, 336]])
    for (const n of [1, 2, 3, 5, 8, 10, 20, 33, 40, 77, 120, 300]) for (const blank of [false, true]) {
      const M = map(n, box, box, F, maxW, blank), g = railGeo(M, M.k), mid = railMid(M, g), r = M.pills.map((p, i) => { const [x, y] = railPos(M, g, i); return [(x - mid[0]) * M.k, (y - mid[1]) * M.k, p.w * M.k / 2, p.h * M.k / 2]; });
      for (const [x, y, w, h] of r) assert.ok(Math.abs(x) + w <= box.w / 2 + .5 && Math.abs(y) + h <= box.h / 2 + .5, `${n} ${box.w}: ${x},${y}`);
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) assert.ok(Math.abs(r[i][0] - r[j][0]) >= r[i][2] + r[j][2] || Math.abs(r[i][1] - r[j][1]) >= r[i][3] + r[j][3], `${n} ${box.w}: ${i}와 ${j} 겹침`);
    }
});

test('지도: 다가가면 옆 역과 옆 줄은 화면 밖', () => {
  const rest = { w: 360, h: 281 }, M = map(20, { w: 336, h: 560 }, rest), g = railGeo(M, 1), W = Math.max(...M.pills.map(p => p.w)), H = Math.max(...M.pills.map(p => p.h));
  assert.ok(g.sx - W / 2 >= rest.w / 2 && g.sy - H / 2 >= rest.h / 2 && g.e >= rest.w / 2);
});

test('지도: 선을 따라가면 끊김 없이 다음 역에 닿음', () => {
  const M = map(20, { w: 336, h: 560 }, { w: 360, h: 281 });
  for (const s of [M.k, .7, 1]) for (let i = 0; i < 19; i++) {
    const g = railGeo(M, s), near = (a, b, d) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= d, `${i}: ${a} ${b}`);
    near(railAlong(M, g, i, 0), railPos(M, g, i), .01); near(railAlong(M, g, i, 1), railPos(M, g, i + 1), .01);
    for (let f = 0; f < 1; f += .02) near(railAlong(M, g, i, f), railAlong(M, g, i, f + .02), (2 * g.e + g.sx + Math.PI * g.sy) * .021);
  }
});

test('역 이름판: 긴 단어는 글자를 줄이고, 여러 낱말은 줄을 바꿈', () => {
  assert.equal(railPill('fatal', 44, 336, em).f, 44);
  const long = railPill('misunderstandings', 44, 336, em);
  assert.ok(long.f < 44 && long.w <= 336 && long.lines.length === 1);
  assert.deepEqual(railPill('convince A of B', 44, 336, em).lines, ['convince A', 'of B']);
  assert.deepEqual(railPill('', 44, 336, em).lines, []);
});

test('카드 그림: 단어가 적혀 있고, 다시 푼 역만 표시', () => {
  const M = map(3, { w: 296, h: 170 }), svg = railSvg(M, '121', 320, 190);
  assert.equal(svg.match(/class="rp again"/g).length, 1);
  assert.match(svg, />fatal<\/text>/);
  assert.doesNotMatch(svg, /NaN|undefined/);
  assert.match(railSvg(railMap([railPill('a<b', 44, 336, em)], { w: 296, h: 170 }), '1', 320, 190), /a&#60;b/);
});

test('카드: 다시 나온 단어는 한 역, 틀렸거나 힌트를 본 역은 2', () => {
  const s = { sid: 100, label: '오늘의 복습', queue: ['a', 'b', 'a', 'c d', 'a'], done: ['b', 'c d', 'a'], wrong: ['a'], hinted: ['c d'] }; // 띄어쓰기가 든 단어도 한 역
  assert.deepEqual(railStops(s), { keys: ['a', 'b', 'c d'], st: '212' });
  assert.deepEqual(railStops({ ...s, done: ['b'] }).st, '313');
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
  for (const f of ['js/rail.js', 'js/rail-cam.js', 'designs/station.css']) assert.ok(readFileSync(new URL('../sw.js', import.meta.url), 'utf8').includes(`'${f}'`));
});

test('다음 역으로 가는 시간: 이웃 < 줄 바뀜 < 먼 역', async () => {
  const { travelTime } = await import('../js/rail-cam.js');
  const M = { cols: 3 };
  assert.equal(travelTime(M, 0, 1, 640), 640);
  assert.equal(travelTime(M, 1, 0, 640), 640);
  assert.ok(travelTime(M, 2, 3, 640) > 640);
  assert.ok(travelTime(M, 0, 9, 640) > travelTime(M, 2, 3, 640));
});
