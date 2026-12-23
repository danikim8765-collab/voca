// 방울 에이전트: 언제 말 칸으로 뛰어내리는지, 받는 중인 답에서 기분 읽기, 파일이 빠지지 않았는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dropRises } from '../js/agent-drop.js';
import { streamedMood } from '../js/ai.js';
import { dropRects } from '../js/coach-art.js';

test('방울: 인사하거나 감정이 드러날 때만 뛰어내림', () => {
  assert.equal(dropRises('happy', '안녕'), true);
  assert.equal(dropRises('worry', '시험 망할 것 같아'), true);
  assert.equal(dropRises('sleep', '너무 졸려'), true);
  assert.equal(dropRises('normal', '안녕'), false);
  assert.equal(dropRises('', '안녕'), false);
  // 묻거나 시키는 말이면 AI가 기분을 붙였어도 머리에 앉아 있음
  assert.equal(dropRises('cheer', '오늘 뭐부터 할까?'), false);
  assert.equal(dropRises('happy', '퀴즈 내 줘'), false);
  assert.equal(dropRises('worry', '너무 힘들어서 일정 바꾸고 싶어'), true); // 감정도 같이 말했으면
});

test('방울: 연달아 뛰지 않음', () => {
  assert.equal(dropRises('happy', '고마워', ['happy']), false);
  assert.equal(dropRises('cheer', '다 했어', ['happy', '']), true);
  assert.equal(dropRises('worry', '불안해', ['happy', 'cheer']), false);
  assert.equal(dropRises('worry', '불안해', ['', 'cheer']), true);
});

test('받는 중인 답에서 기분만 먼저 읽음', () => {
  assert.equal(streamedMood('{"mood": "che'), '');
  assert.equal(streamedMood('{"mood": "cheer", "te'), 'cheer');
  assert.equal(streamedMood('{"mood":"몰라","text":"'), '');
  assert.equal(streamedMood('{"text": "\\"mood\\": \\"happy\\""'), '');
  assert.equal(streamedMood(''), '');
});

test('방울 파일이 오프라인 저장 목록에 있음', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of ['js/drop.js', 'js/agent-drop.js']) assert.ok(sw.includes(`'${f}'`), f);
});

test('도트 방울: 기분마다 그림이 다르고 칸 밖으로 안 나감', () => {
  const all = ['normal', 'cheer', 'happy', 'sleep', 'worry'].map(m => dropRects(m));
  assert.equal(new Set(all).size, 5);
  for (const s of all) for (const [, x, y, w] of s.matchAll(/x="(\d+)" y="(\d+)" width="(\d+)"/g)) assert.ok(+x + +w <= 32 && +y < 32);
});
