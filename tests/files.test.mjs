import { test } from 'node:test';
import assert from 'node:assert/strict';

// 파일 이름을 바꿔도(VOCA_26-37.csv → 능률보카 수능 고난도_VOCA_26-37.csv) 예전 이름으로 저장해 둔 단어가 그대로 쓰임
test('CSV 저장본: 예전 이름은 새 이름으로 옮김', async () => {
  const store = {};
  globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  const { DATA_FILES, CSV_CACHE_KEY, cachedCSVTexts } = await import('../js/files.js');
  assert.ok(DATA_FILES.every(n => n.startsWith('능률보카 수능 고난도_')));
  store[CSV_CACHE_KEY] = JSON.stringify({ 'VOCA_26-37.csv': 'old', 'local:my.csv': 'mine' });
  assert.deepEqual(cachedCSVTexts(), [
    { name: 'local:my.csv', text: 'mine' },
    { name: '능률보카 수능 고난도_VOCA_26-37.csv', text: 'old' },
  ]);
  // 새 이름으로 이미 받아 둔 게 있으면 그걸 씀
  store[CSV_CACHE_KEY] = JSON.stringify({ 'VOCA_26-37.csv': 'old', '능률보카 수능 고난도_VOCA_26-37.csv': 'new' });
  assert.deepEqual(cachedCSVTexts().map(t => t.text), ['new']);
});

test('단어장(책) 이름은 파일 이름에서', async () => {
  const { bookNameOf } = await import('../js/files.js');
  assert.equal(bookNameOf('능률보카 수능 고난도_VOCA_26-37.csv'), '능률보카 수능 고난도');
  assert.equal(bookNameOf('local:수능특강_1.csv'), '수능특강');
  assert.equal(bookNameOf('words.csv'), 'words');
});
