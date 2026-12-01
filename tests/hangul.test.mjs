// 앱 안 한글 키보드의 글자 조합 (js/hangul.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compose, decompose, hangulInput, jamoOfCode, CJI_CYCLE_MS } from '../js/hangul.js';

const dubeol = s => { const h = hangulInput(); for (const j of s) h.type(j); return h; };

test('두벌식 조합: 받침 · 겹받침 · 받침이 다음 글자로 · 겹모음', () => {
  assert.equal(compose([...'ㄱㅏㄱ']), '각');
  assert.equal(compose([...'ㅅㅓㄹㄷㅡㄱㅎㅏㄷㅏ']), '설득하다');
  assert.equal(compose([...'ㄷㅏㄹㄱ']), '닭');
  assert.equal(compose([...'ㄷㅏㄹㄱㅇㅣ']), '닭이');
  assert.equal(compose([...'ㄷㅏㄹㄱㅣ']), '달기'); // 겹받침 뒤 모음: 뒤 받침이 넘어감
  assert.equal(compose([...'ㄱㅏㄱㅏ']), '가가');
  assert.equal(compose([...'ㄱㅗㅏㄴㄱㅖ']), '관계');
  assert.equal(compose([...'ㅇㅡㅣㅅㅏ']), '의사');
  assert.equal(compose([...'ㅇㅏㄴㅈㄷㅏ']), '앉다');
  assert.equal(compose([...'ㅇㅣㅆㄷㅏ']), '있다');
  assert.equal(compose([...'ㄸㅏㄸ']), '따ㄸ'); // ㄸ은 받침이 안 됨
  assert.equal(compose([...'ㄱㄱ']), 'ㄱㄱ');
  assert.equal(compose([...'ㅏㄱ']), 'ㅏㄱ');
  assert.equal(compose([...'ㅗㅏ']), 'ㅘ');
  assert.equal(compose([...'ㅊㅣㅁㅕㅇㅈㅓㄱ, ㄱㅕㄹㅈㅓㅇㅈㅓㄱ']), '치명적, 결정적');
});

test('지우기는 자모 하나씩 · 글을 넣으면 자모로 풀어서 이어 쓸 수 있음', () => {
  const h = dubeol('ㄷㅏㄹㄱ');
  h.back(); assert.equal(h.value, '달');
  h.back(); assert.equal(h.value, '다');
  h.set('관계'); assert.deepEqual(h.items.map(i => i.j), [...'ㄱㅗㅏㄴㄱㅖ']);
  h.back(); h.type('ㅕ'); h.type('ㅇ'); assert.equal(h.value, '관경');
  h.back(); h.back(); h.back(); h.type('ㅏ'); assert.equal(h.value, '과나'); // 받침이 다음 글자로
  for (const w of ['설득하다', '닭이 앉다', '의외의 결과, 꿰뚫다', 'abc 1']) assert.equal(compose(decompose(w)), w);
});

test('띄어쓰기는 앞에·겹쳐서 안 들어감 · 글자 수 한도', () => {
  const h = dubeol(' ㄱㅏ  ㄴㅏ');
  assert.equal(h.value, '가 나');
  const k = hangulInput(3);
  for (const j of 'ㄱㅏㄴㅏㄷㅏㄹㅏ') k.type(j);
  assert.equal(k.value, '가나다'); // 넷째 글자 첫소리는 안 들어감
});

test('두벌식 꾹 누르기·⇧: 마지막 자모를 쌍자음으로 · 실제 키보드 자리', () => {
  const h = dubeol('ㄱ');
  h.swap('ㄲ'); h.type('ㅗ'); h.type('ㅊ');
  assert.equal(h.value, '꽃');
  assert.equal(jamoOfCode('KeyR'), 'ㄱ');
  assert.equal(jamoOfCode('KeyR', true), 'ㄲ');
  assert.equal(jamoOfCode('KeyK', true), 'ㅏ');
  assert.equal(jamoOfCode('Digit1'), '');
});

test('천지인: 모음 획 · 자음 키 이어 누르기 · 시간이 지나면 새 자음 · 지우기는 획 하나', () => {
  let t = 0;
  const h = hangulInput();
  const press = (keys, gap = 100) => { for (const k of keys) { t += gap; h.cji(k, t); } };
  // 거: ㄱ ㆍ ㅣ
  press(['ㄱ', 'ㆍ', 'ㅣ']); assert.equal(h.value, '거');
  h.set('');
  // 카: ㄱ ㄱ ㅣ ㆍ
  press(['ㄱ', 'ㄱ', 'ㅣ', 'ㆍ']); assert.equal(h.value, '카');
  h.set('');
  // 까: ㄱ ㄱ ㄱ ㅣ ㆍ
  press(['ㄱ', 'ㄱ', 'ㄱ', 'ㅣ', 'ㆍ']); assert.equal(h.value, '까');
  h.set('');
  // 먹고: ㅇ ㅇ(ㅁ) ㆍ ㅣ(ㅓ) ㄱ … 쉬고 … ㄱ ㆍ ㅡ(ㅗ)
  press(['ㅇ', 'ㅇ', 'ㆍ', 'ㅣ', 'ㄱ']); t += CJI_CYCLE_MS + 1; h.cji('ㄱ', t); press(['ㆍ', 'ㅡ']);
  assert.equal(h.value, '먹고');
  // 빨리 이어 누르면 ㅋ이 됨 (먹 → 머ㅋ … 처럼)
  h.set(''); press(['ㅇ', 'ㅇ', 'ㆍ', 'ㅣ', 'ㄱ', 'ㄱ']); assert.equal(h.value, '멐');
  // 관계: ㄱ ㆍ ㅡ(ㅗ) ㅣ(ㅚ) ㆍ(ㅘ) ㄴ ㄱ ㆍ ㆍ(‥) ㅣ(ㅕ) ㅣ(ㅖ)
  h.set(''); press(['ㄱ', 'ㆍ', 'ㅡ', 'ㅣ', 'ㆍ', 'ㄴ']); t += 2000; press(['ㄱ', 'ㆍ', 'ㆍ', 'ㅣ', 'ㅣ']);
  assert.equal(h.value, '관계');
  // 의 · 워 · 위 · 유
  for (const [keys, want] of [[['ㅇ', 'ㅡ', 'ㅣ'], '의'], [['ㅇ', 'ㅡ', 'ㆍ', 'ㆍ', 'ㅣ'], '워'], [['ㅇ', 'ㅡ', 'ㆍ', 'ㅣ'], '위'], [['ㅇ', 'ㅡ', 'ㆍ', 'ㆍ'], '유'], [['ㄴ', 'ㄴ', 'ㅣ', 'ㆍ'], '라']]) {
    h.set(''); t += 2000; press(keys); assert.equal(h.value, want, keys.join(''));
  }
  // 만드는 중인 점은 화면에만 (채점엔 안 보냄)
  h.set(''); t += 2000; press(['ㄱ', 'ㆍ']);
  assert.equal(h.shown, 'ㄱㆍ'); assert.equal(h.value, 'ㄱ');
  // 지우기: 모음은 획 하나씩(ㅘ → ㅚ → ㅗ), 자음은 통째로
  h.set(''); t += 2000; press(['ㄱ', 'ㆍ', 'ㅡ', 'ㅣ', 'ㆍ']); assert.equal(h.value, '과');
  h.back(); assert.equal(h.value, '괴');
  h.back(); assert.equal(h.value, '고');
  h.back(); h.back(); assert.equal(h.shown, 'ㄱ');
  h.back(); assert.equal(h.shown, '');
  // 지운 뒤 같은 자음 키는 새 자음 (ㄱ 지우고 ㄱ → ㄱ, ㅋ 아님)
  press(['ㄱ']); h.back(); press(['ㄱ']); assert.equal(h.shown, 'ㄱ');
});
