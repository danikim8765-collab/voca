import {
  rowsToWords, makeBlanks, normalizeAnswer, displayAnswer, answerParts,
  applyResult, buildPlan, pickReview, pickSrsReview, reviewPace, retentionCurve, PRESETS, normalizeStat, isDue, dateStr, DAY_START_HOUR, daysBetween, pickDistractors, shuffle,
  highlightMeaning, nextLetterHint, nearLetters, typingHintTarget, blankUnit, answerWordCount, coachFeedback, makeWordFinder, addDays, gradeMeaning, pickMeaningDistractors,
  synAnt, mergeMarks, nearestKey, makeSynQuestion, hasSynAnt, shortMeaning, examAt, restAt, mergeChats, mergeCoachChat, mergeCoachData, sameCoachData, cleanLog, activityDigest, AGAIN_SLOTS, AGAIN_REC, AGAIN_OLD, AGAIN_FULL, cleanAgain, sameAgain, requeue, findMentioned, coachPlan, cleanRest, isRestDay, studyDays, questionKind,
  willGraduate, choicesFirst, GRAD_BOOK, GRAD_MY, isMyId, dueBacklog, spreadBacklog, SPREAD_MIN, withPause, pickBothSweep, sweepOrder, sweepKey, parseSweepKey, lapOneDays, lapTwoStart, lapChoice, WEAK_STAGE, KEEP_SIZE,
  LOADS, LOAD_NAME, cleanLoads, withLoads, dayWeight, weightBetween, dayForecast, NEW_COST, pinOf, loadName, freeWeightBetween, pinSum,
  rankWrong, wrongCSV, restoreStats, reviveStats } from './core.js';
import { MY_KEY, CLAUDE_PROMPT, aiAddPrompt, aiNote, queueOrder, perLimit, emptyMy, myCfg, mainOn, mainPeriod, mainSpans, unitRange, packRange, unitIn, parseUnitRange, unitRangeFromText, unitRangeLabel, waitsForRange, myId, keyOfId, parseMyText, matchRows, applyImport, myWordObjects, overlayHit, mergeMy, sameMy, exportMyCSV, myBooks, bookDates, createBook, renameBook, deleteBook, removeFromBook, cleanBookName, DEFAULT_BOOK, DEFAULT_BOOK_NAME, BOOK_NAME_MAX, cleanRestX, REST_XS, myUsage, deleteMy, editMy, MY_PRUNE, myKey, bookUnits, unitCode, unitParts, unitCmp, dayPairLabel } from './mywords.js';
import { createSync } from './sync.js';
import { railPill, railMap, railSvg, railStops, railCard, cleanCards, mergeCards, sameCards } from './rail.js';
import { curve, measurer, flyIn, travel, travelTime, flyOut } from './rail-cam.js';
import { hangulInput, DUBEOL_ROWS, DUBEOL_SHIFT, jamoOfCode } from './hangul.js';
import { accountApi, accountReady, adminUsers as acctAdminUsers, adminReset as acctAdminReset, signup as acctSignup, login as acctLogin, recover as acctRecover, changePassword as acctChangePw, deleteAccount as acctDelete, logout as acctLogout, passwordProblem, cleanId as acctId, ID_RE as ACCT_ID_RE } from './account.js';
import { KEYS_KEY, KEY_ACTIONS, WHILE_ANSWERING, cleanKeys, assignKey, actionFor, keyOf, isModKey, modBase, kbTypes, isTypingKey, keyLabel, keyFromText } from './keys.js';
import { aiGradeMeaning, aiExplainWrong, aiAskWord, aiHint, aiCoachSay, aiCoachResult, aiCoachChat, aiCoachSummary, chatStart, aiCoachError, aiConnect, aiDisconnect, aiEnabled, aiOnline, aiCoachOnline, aiCoachName, aiName, aiSwitch, setAiSwitch, aiHasKey, aiMakeWords, aiWordsReady, pickSets, controlsText, setGradeServer, sharedGradeOn } from './ai.js';
import { DATA_FILES, CSV_CACHE_KEY, loadCSVTexts, cachedCSVTexts, sameTexts, bookNameOf } from './files.js';
import { COACH_NAMES, COACH_BIO, COACH_LIST, coachRects, dropRects } from './coach-art.js';
import { reportRepo, reportReasons, reportText, issueUrl, pushError, REPORT_FORM, formReady, formRequest, queueReport } from './report.js';

// 앱 버전: PR에선 바꾸지 않음. 정해진 시간 머지(GitHub Actions)가 version.txt와 같이 올림. 다르면 홈 화면 앱이 스스로 새로고침
const APP_VERSION = '202612241640';

// 단어 CSV 파일 목록은 js/files.js (예문·단어 모드가 같이 씀)

// 예문 모드(./) · 단어 모드(./?m=word): 화면과 흐름은 같고 문제·색·진도 저장만 다름
const WORD = document.documentElement.dataset.mode === 'word';
// 컴퓨터(마우스·키보드): 화면 키보드는 숨기고 실제 키보드로 입력. 넓은 창(1000px~)이면 두 칸 배치 (index.html 머리에서 정함)
const DESK = document.documentElement.classList.contains('desk');
const wideDesk = () => DESK && window.innerWidth >= 1000;
const P = WORD ? 'voca.word.' : 'voca.';
const KEY = {
  stats: P + 'stats.v1',
  settings: P + 'settings.v1',
  session: P + 'session.v1',
  csv: CSV_CACHE_KEY,
  resetAt: P + 'resetAt.v1',
  marks: 'voca.marks.v1', // 단어장 형광펜 표시: 두 모드가 같이 씀
  day: P + 'day.v1', // 오늘의 복습 단어 목록 {date, review: [id]} (시작할 때 정해서 고정)
  undone: P + 'resetUndone.v1', // 되돌린 초기화 (core.js mergeProgress의 undone)
  bookResetAt: P + 'bookResetAt.v1', // '단어책 새로 시작'한 시각: 그 전 단어책 기록은 버림(내 단어 기록은 그대로)
};

const $ = s => document.querySelector(s);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// ---------- 아이콘: 선 굵기·모서리를 맞춘 SVG 한 벌 (이모지 대신. 기기마다 모양이 달라지지 않게) ----------
const svgIcon = body => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON = {
  speak: svgIcon('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>'),
  gear: svgIcon('<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>'),
  back: svgIcon('<path d="M19 12H5M12 19l-7-7 7-7"/>'),
  up: svgIcon('<path d="m6 15 6-6 6 6"/>'),
  close: svgIcon('<path d="M18 6 6 18M6 6l12 12"/>'),
  bulb: svgIcon('<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/>'),
  help: svgIcon('<circle cx="12" cy="12" r="9.5"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>'),
  edit: svgIcon('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  grid: svgIcon('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
  lines: svgIcon('<path d="M4 6h4M11 6h9M4 12h4M11 12h6M4 18h4M11 18h8"/>'),
  card: svgIcon('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M7.5 14.5h3.2a2 2 0 0 0 2-2v-1a2 2 0 0 1 2-2h1.8"/><circle cx="7.5" cy="14.5" r="1" fill="currentColor"/><circle cx="16.5" cy="9.5" r="1" fill="currentColor"/>'),
  heat: svgIcon('<rect x="3.5" y="3.5" width="4" height="4" rx="1"/><rect x="10" y="3.5" width="4" height="4" rx="1" fill="currentColor"/><rect x="16.5" y="3.5" width="4" height="4" rx="1"/><rect x="3.5" y="10" width="4" height="4" rx="1" fill="currentColor"/><rect x="10" y="10" width="4" height="4" rx="1"/><rect x="16.5" y="10" width="4" height="4" rx="1" fill="currentColor"/><rect x="3.5" y="16.5" width="4" height="4" rx="1"/><rect x="10" y="16.5" width="4" height="4" rx="1" fill="currentColor"/><rect x="16.5" y="16.5" width="4" height="4" rx="1"/>'),
  down: svgIcon('<path d="m6 9 6 6 6-6"/>'),
  flag: svgIcon('<path d="M6.5 21V4.5"/><path d="M6.5 4.5c4-2 7 2 11 0v9c-4 2-7-2-11 0"/>'), // 신고 (깃대·천을 합쳐 가운데에)
  mark: svgIcon('<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>'),
  // 아래 탭
  tabHome: svgIcon('<path d="M3.5 10.2 12 3.5l8.5 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-4.2v-6h-5.6v6H5A1.5 1.5 0 0 1 3.5 19z"/>'),
  tabDays: svgIcon('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
  tabBook: svgIcon('<path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v15H7a2.5 2.5 0 0 0-2.5 2.5z"/><path d="M4.5 20.5V5.5M19.5 18v3H7"/>'),
  send: svgIcon('<path d="M21 3 10.5 13.5"/><path d="M21 3 14.5 21l-4-7.5L3 9.5z"/>'), // 종이비행기
  calendar: svgIcon('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  memo: svgIcon('<path d="M6 3.5h9.5L19 7v13.5H6z"/><path d="M9.5 10h6M9.5 13.5h6M9.5 17h3.5"/>'),
  trash: svgIcon('<path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 12a2 2 0 0 0 2 1.8h7a2 2 0 0 0 2-1.8l1-12M9 7V4.8A.8.8 0 0 1 9.8 4h4.4a.8.8 0 0 1 .8.8V7"/>'),
  retry: svgIcon('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4.5V11h-6.5"/>'),
  plus: svgIcon('<path d="M12 5v14M5 12h14"/>'),
  tabCoach: svgIcon('<path d="M20.5 12a8.5 8.5 0 0 1-12.3 7.6L3.5 20.5l1-4.4A8.5 8.5 0 1 1 20.5 12z"/>'),
};
// 아이콘 + 글자 버튼: 글자만 바꿀 땐 setLabel (아이콘은 그대로)
const iconBtn = (cls, name, label) => { const b = el('button', cls); b.innerHTML = ICON[name] + '<span class="lbl"></span>'; b.lastChild.textContent = label; return b; };
const setLabel = (b, t) => { const s = b.querySelector('.lbl'); if (s) s.textContent = t; else b.textContent = t; };
// index.html의 data-icon 자리에 아이콘을 채움 (모듈이라 첫 화면 그리기 전에 실행됨)
document.querySelectorAll('[data-icon]').forEach(b => b.insertAdjacentHTML('afterbegin', ICON[b.dataset.icon] || ''));

// 꾸미기 설정 (js/look.js가 <head>에서 먼저 불러 둠: 밝기·색·글자 크기·홈에 보일 것 …)
const LOOK = window.VocaLook || { get: () => ({ skin: 'orig', days: 'grid', hide: [] }), set() {}, reset() {}, CHOICES: {}, HIDE: [] };

const load = (k, def) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; }
};
const save = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); if (k === KEY.stats) fullSaid = 0; return true; } catch { if (KEEP_KEYS.includes(k)) saveFailed(); return false; }
};
// 저장 공간이 꽉 차서 학습 기록이 안 남았을 때: 조용히 넘어가면 앱을 닫는 순간 사라지므로 알려 줌.
// 이 화면(메모리)에는 기록이 살아 있어서 그때 백업을 저장하면 다 담김. 문제마다 뜨지 않게 3분에 한 번만, 기록은 아무것도 안 지움
const KEEP_KEYS = [KEY.stats, KEY.session, KEY.marks];
let fullSaid = 0;
function saveFailed() {
  if (Date.now() - fullSaid < 180000) return;
  fullSaid = Date.now();
  setTimeout(() => toast('저장 공간이 꽉 차서 기록이 저장되지 않았어요 · 앱을 닫기 전에 설정 > 연결에서 백업을 저장해 두세요', 7000), 600); // 정답 시트가 올라온 다음에
}

// 버그 신고에 붙일 최근 오류 (두 모드가 같이 씀, 이 기기에만)
const ERR_KEY = 'voca.errlog.v1';
const logError = m => save(ERR_KEY, pushError(load(ERR_KEY, []), m));
window.addEventListener('error', e => logError(`${e.message || e.error || '오류'}${e.filename ? ` @${String(e.filename).split('/').pop()}:${e.lineno}` : ''}`));
window.addEventListener('unhandledrejection', e => logError(`(promise) ${(e.reason && (e.reason.stack || e.reason.message)) || e.reason}`));

let words = [];
let byId = new Map();
let days = [];
// 진도: stats(살아 있는 기록)와 tombs(DAY별로 지운 기록 표시 { del: 1, s }). 저장·동기화는 둘을 합쳐서
let stats = {}, tombs = {};
function setAllStats(all) {
  stats = {}; tombs = {};
  for (const [k, v] of Object.entries(all || {})) { if (v && v.del) tombs[k] = v; else if (v) stats[k] = v; }
}
setAllStats(load(KEY.stats, {}));
// 예전 형식(단계 0~6, 복습 시각)을 새 형식(단계 0~4, 복습일)으로. 원본은 따로 보관
if (Object.values(stats).some(v => v && v.st == null)) {
  save('voca.stats.backup-before-v2', stats);
  stats = Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, normalizeStat(v)]));
  save(KEY.stats, { ...stats, ...tombs });
}
const settings = Object.assign({
  from: null, to: null, kind: 'choice', newPerDay: 20, exam: '', prefsAt: 0,
  // 복습: 복습 간격 다섯 가지(srsPreset), 목표일(goal = 총정리를 시작하는 날. 시험일도 있으면 그날부터 시험 전날까지 범위 전체를 나눠 복습)
  srsPreset: 'm', goal: '',
  accent: 'en-US', rate: 0.9, autoSpeak: true, showKo: true, showMeaning: false, appKeyboard: true,
  koKb: 'qwerty', // 단어 모드 앱 키보드의 한글 자판: qwerty(두벌식) | cji(천지인)
  baseAccept: 'pause', // 원형이 예문 형태의 앞부분일 때(outlaw → outlawed): pause = 0.8초 멈추면 정답, instant = 바로
  extraN: 20, // 추가 학습·복습 개수
  strict: 'mid', // 단어 모드 직접 입력 채점: easy | mid | hard
  // 단어 에이전트: 시험일에 맞춰 목표일(coachGoal)과 하루 새 단어 수를 정해 줌. coachBase = 일정을 짤 때의 하루 개수, coachKey = 그때의 시험일·범위
  // coachReview = 에이전트와 상의해서 정한 시험 전 총정리 날 수 (0 = 에이전트가 정함)
  // coachFix = 에이전트와 정한 하루 새 단어 수(0 = 고정 안 함. 고정하면 복습 날 수는 거기서 정해짐), coachTail = 남는 단어를 'last' 마지막 날에 붙임 · 'extra' 하루 더
  // coachRest = 쉬는 요일(0 일 … 6 토). 그날은 새 단어·총정리 몫 없이 쉼
  coach: false, coachGoal: '', coachBase: 0, coachKey: '', coachReview: 0, coachRest: [], coachFix: 0, coachTail: '',
  // 다시 나오기 (core.js AGAIN_*): 틀림·힌트 두 번·힌트 한 번마다 이번 학습에서 다시 나올 때. 두 모드가 같이 씀(againAt = 바꾼 시각)
  again: AGAIN_REC, againAt: 0,
  // vac·vacAt: 예전 방학 모드 (2026-11-29 주 단어장으로 바뀜. 켜져 있던 기기는 처음 열 때 주 단어장을 내 단어장으로 옮김, migrateVac)
  reviewMix: false, // 복습은 외운 단어만 4지선다 (core.js questionKind)
}, load(KEY.settings, {}));
// 잠깐 있던 문제 방식 '섞어서'(새 단어도 직접 입력) → 직접 입력 + 복습은 외운 단어만 4지선다
if (settings.kind === 'mix') Object.assign(settings, { kind: 'type', reviewMix: true });
// 화면 설정 (기기마다, 예문·단어 모드가 같이 씀)
const UI_KEY = 'voca.ui.v1';
const ui = Object.assign({
  simpleHome: true, // 홈 간단히 보기: 학습 범위·문제 방식을 '학습 계획' 화면으로. 끄면 예전처럼 홈에
  choiceLayout: DESK ? 'list' : 'grid', // 4지선다 선지 배치: grid(2×2) · list(한 줄씩)
  lean: 'mid', // 폰 4지선다 선지 쏠림: left(왼쪽 칸 넓게) · mid · right(오른쪽 칸 넓게). 한 손으로 누를 때
  weekStart: 'mon', // 내 일정표 달력의 한 주 시작: mon(월화수목금토일) · sun(일월화수목금토)
}, load(UI_KEY, {}));
// 학습 범위·문제 방식 카드를 홈 또는 학습 계획 화면으로 옮김 (같은 요소라 기능은 그대로)
function applyHomeLayout() {
  const range = $('#card-range'), kind = $('#card-kind'), prog = $('#range-progress'), sum = $('#plan-sum-card'), pc = $('#prog-card');
  if (ui.simpleHome) {
    $('#plan > header').after(range);
    pc.appendChild(prog);
  } else {
    $('#card-today').after(range);
    range.appendChild(prog);
  }
  range.after(kind);
  kind.after($('#regular-opts')); // 하루 분량도 문제 카드 바로 아래에 같이 다님
  sum.hidden = pc.hidden = !ui.simpleHome;
}
applyHomeLayout();
settingsRows();
let session = null;
let planFrom = null; // 학습 계획 화면을 설정에서 열었으면 ←가 설정으로
let soloDay = null; // DAY 박스를 누르면 그 DAY만 따로 학습 (정규 카드 자리에 간단히)
let dataInfo = '';

const allStats = () => ({ ...stats, ...tombs });
const saveStats = () => save(KEY.stats, allStats());
let resetAt = load(KEY.resetAt, 0);
let bookResetAt = load(KEY.bookResetAt, 0);
let undone = load(KEY.undone, null);

// ---------- 내 단어 (js/mywords.js): 노트에서 올린 단어 · 독해에서 막힌 단어책 단어. 두 모드가 같이 씀 ----------
let myStore = load(MY_KEY, null) || emptyMy();
let myWords = []; // 퀴즈·단어장에서 쓰는 내 단어 객체 (day 0, my: true). byId에도 들어감
let myVer = 0; // 내 단어가 바뀔 때마다 +1 (reviewPool 다시 계산)
const hitOf = id => { const h = myStore.hit && myStore.hit[id]; return h && !h.del ? h : null; };
// 단어책 새로 시작 뒤에 독해에서 또 막힌, 아직 안 배운 단어책 단어 → 내 단어처럼 오늘의 학습에 먼저
const hitMine = id => { const h = hitOf(id); return !!h && (h.t || 0) > bookResetAt; };
//  권·주차·DAY 단어장의 학습 범위 밖이면 아직 아님(범위에 넣을 때까지 그냥 책 단어)
const hitNew = id => hitMine(id) && !waitsForRange(bookDates(hitOf(id)), bookUnits(hitOf(id)), rangeOfBook);
// 내 단어 몫으로 배운 단어 (단어책 하루 몫과 따로 셈)
const viaMy = id => isMyId(id) || hitMine(id);
const gradDays = id => (isMyId(id) || hitOf(id) ? GRAD_MY : GRAD_BOOK); // 내 단어·독해에서 막힌 단어는 56일, 단어책은 28일 간격에서 맞히면 졸업
const cfg = () => myCfg(myStore);
// 주 단어장 기간을 미리 볼 때(에이전트 안 카드의 날짜 칸) 잠깐 바꿔 끼우는 설정 (forecastWith)
let mainCfgPeek = null;
const mainCfg = () => mainCfgPeek || cfg();
// 단어장: 'csv' = GitHub에 올린 책(이름은 파일 이름에서) · 그 밖엔 학생이 만든 내 단어장 id (js/mywords.js books)
const BOOK_CSV = 'csv';
const csvBookName = () => bookNameOf(DATA_FILES[0]);
const myBookList = () => myBooks(myStore);
const bookName = id => (id === BOOK_CSV ? csvBookName() : (myBookList().find(b => b.id === id) || {}).name || DEFAULT_BOOK_NAME);
const shortDay = d => (d ? `${+d.slice(5, 7)}/${+d.slice(8, 10)}` : '');
const dayTag = w => (w && w.my ? '내 단어' : `DAY ${w ? w.day : ''}`);
function applyMy() {
  myVer++;
  myWords = myWordObjects(myStore);
  for (const id of [...byId.keys()]) if (isMyId(id)) byId.delete(id);
  for (const w of myWords) byId.set(w.id, w);
  for (const w of words) overlayHit(w, hitOf(w.id));
}
function saveMy(store, { quiet = false } = {}) {
  myStore = store;
  if (!save(MY_KEY, myStore)) toast('저장 공간이 부족해요. 설정 > 연결에서 백업을 저장해 두세요', 4000);
  applyMy();
  if (!quiet) sync.soon();
}

// 형광펜 표시 (두 모드 공용)
let marks = load(KEY.marks, {});
const isUnknown = id => !!(marks[id] && marks[id].on);
function toggleUnknown(id) {
  marks[id] = { on: isUnknown(id) ? 0 : 1, t: Date.now() };
  save(KEY.marks, marks);
  sync.soon();
  return isUnknown(id);
}
// 다른 모드 진도: 단어장에서 두 모드 기록을 합쳐 보여 줌
const OTHER_P = WORD ? 'voca.' : 'voca.word.';
const undonePart = u => (u ? { undone: u } : {});
const otherProgress = () => ({ resetAt: load(OTHER_P + 'resetAt.v1', 0), bookResetAt: load(OTHER_P + 'bookResetAt.v1', 0), ...undonePart(load(OTHER_P + 'resetUndone.v1', null)), stats: load(OTHER_P + 'stats.v1', {}) });

// 시험일을 바꾼 시각 (예전 설정엔 없어서 설정 전체를 바꾼 시각으로 봄)
const myExamAt = () => examAt({ examAt: settings.examAt, at: settings.prefsAt });
// 시험일은 예문·단어 모드가 같이 씀: 다른 모드의 설정에도 시험일과 그 시각만 적어 둠.
// 다른 모드의 prefsAt은 건드리지 않음 (건드리면 안 쓰던 모드의 기본값이 '최신 설정'으로 동기화돼 다른 기기 설정을 덮어씀)
function shareExam(v, at) {
  const o = load(OTHER_P + 'settings.v1', {});
  if (examAt({ examAt: o.examAt, at: o.prefsAt }) > at) return; // 다른 모드 쪽이 더 최근이면 그대로
  o.exam = v; o.examAt = at;
  save(OTHER_P + 'settings.v1', o);
}
// 쉬는 요일도 두 모드가 같이 씀(에이전트가 하나라서). 시험일처럼 다른 모드 설정에는 쉬는 요일과 그 시각만
const myRestAt = () => restAt({ restAt: settings.restAt, at: settings.prefsAt });
function shareRest(v, at) {
  const o = load(OTHER_P + 'settings.v1', {});
  if (restAt({ restAt: o.restAt, at: o.prefsAt }) > at) return;
  o.coachRest = cleanRest(v); o.restAt = at;
  save(OTHER_P + 'settings.v1', o);
}
// 날마다 공부량(에이전트와 정한 '화·수 가볍게' 같은 것)도 두 모드가 같이 씀 (바꾼 시각 loadsAt을 따로). core.js LOADS
function shareLoads(v, at) {
  const o = load(OTHER_P + 'settings.v1', {});
  if ((o.loadsAt || 0) > at) return;
  o.loads = cleanLoads(v); o.loadsAt = at;
  save(OTHER_P + 'settings.v1', o);
}
// patch: { 'YYYY-MM-DD': 무게 | null(보통으로 되돌림) }. 지난 날은 지움
function setLoads(patch) {
  const next = { ...cleanLoads(settings.loads, addDays(dateStr(), -1)) };
  for (const [d, w] of Object.entries(patch || {})) { if (w == null || w === LOADS.normal && !isRestDay(d, cleanRest(settings.coachRest))) delete next[d]; else next[d] = w; }
  settings.loads = cleanLoads(next);
  settings.loadsAt = Date.now();
  saveSettings();
  shareLoads(settings.loads, settings.loadsAt);
  sync.soon();
}
const loadsNow = () => cleanLoads(settings.loads, addDays(dateStr(), -1));
// 다시 나오기 설정도 두 모드가 같이 씀 (쉬는 요일처럼 바꾼 시각을 따로)
function shareAgain(v, at) {
  const o = load(OTHER_P + 'settings.v1', {});
  if ((o.againAt || 0) > at) return;
  o.again = cleanAgain(v); o.againAt = at;
  save(OTHER_P + 'settings.v1', o);
}
function setAgain(v) {
  settings.again = cleanAgain(v);
  settings.againAt = Date.now();
  saveSettings();
  shareAgain(settings.again, settings.againAt);
  sync.soon();
}
// 총정리 문제 방식도 두 모드가 같이 씀 (다시 나오기처럼 바꾼 시각을 따로)
function shareSweepKind(v, at) {
  const o = load(OTHER_P + 'settings.v1', {});
  if ((o.sweepKindAt || 0) > at) return;
  o.sweepKind = cleanSweepKind(v); o.sweepKindAt = at;
  save(OTHER_P + 'settings.v1', o);
}
function setSweep(patch, { quiet = false } = {}) {
  settings.sweepKind = cleanSweepKind({ ...cleanSweepKind(settings.sweepKind), ...patch });
  settings.sweepKindAt = Date.now();
  saveSettings();
  shareSweepKind(settings.sweepKind, settings.sweepKindAt);
  sync.soon();
  if (!quiet) renderHome();
}
const setSweepKind = (m, v) => setSweep({ [m]: m === 'first' ? (v === 'w' ? 'w' : 'e') : v === 'type' ? 'type' : 'choice' });
function setRest(v) {
  settings.coachRest = cleanRest(v);
  settings.restAt = Date.now();
  shareRest(settings.coachRest, settings.restAt);
}

// ---------- 기기 간 동기화 ----------
const sync = createSync({
  file: WORD ? 'voca-word-progress.json' : 'voca-progress.json',
  getLocal: () => ({ v: 2, resetAt, bookResetAt, ...undonePart(undone), stats: allStats(), prefs: { reviewMix: !!settings.reviewMix, exam: settings.exam, examAt: myExamAt(), newPerDay: settings.newPerDay, srs: true, srsPreset: settings.srsPreset, goal: settings.goal, from: settings.from, to: settings.to, coach: !!settings.coach, coachGoal: settings.coachGoal || '', coachBase: settings.coachBase || 0, coachKey: settings.coachKey || '', coachReview: settings.coachReview || 0, coachRest: cleanRest(settings.coachRest), restAt: myRestAt(), again: cleanAgain(settings.again), againAt: settings.againAt || 0, coachFix: settings.coachFix || 0, coachTail: settings.coachTail || '', ...(settings.sweepKindAt ? { sweepKind: cleanSweepKind(settings.sweepKind), sweepKindAt: settings.sweepKindAt } : {}), ...(settings.loadsAt ? { loads: loadsNow(), loadsAt: settings.loadsAt } : {}), at: settings.prefsAt || 0 }, sess: { at: load(SESS_AT, 0), data: load(KEY.session, null) } }),
  applyMerged: m => {
    setAllStats(m.stats);
    resetAt = m.resetAt;
    bookResetAt = m.bookResetAt || 0;
    saveStats();
    save(KEY.resetAt, resetAt);
    save(KEY.bookResetAt, bookResetAt);
    undone = m.undone || null; save(KEY.undone, undone);
    // 시험일은 다른 설정과 따로: 더 최근에 바꾼 쪽으로. 두 모드가 같이 쓰니 다른 모드 설정에도 적어 둠
    if (m.prefs && examAt(m.prefs) > myExamAt()) {
      Object.assign(settings, { exam: m.prefs.exam || '', examAt: examAt(m.prefs) });
      saveSettings();
      shareExam(settings.exam, settings.examAt);
    }
    // 다른 기기에서 더 최근에 하던 학습이 있으면 그걸로 (지금 이 기기에서 문제를 풀고 있으면 건드리지 않음)
    if (m.sess && (m.sess.at || 0) > load(SESS_AT, 0) && !(current === 'quiz' && session)) {
      const d = m.sess.data;
      if (d && d.queue) save(KEY.session, d); else localStorage.removeItem(KEY.session);
      save(SESS_AT, m.sess.at);
    }
    if (m.prefs && m.prefs.again && (m.prefs.againAt || 0) > (settings.againAt || 0)) {
      Object.assign(settings, { again: cleanAgain(m.prefs.again), againAt: m.prefs.againAt });
      saveSettings();
      shareAgain(settings.again, settings.againAt);
    }
    if (m.prefs && m.prefs.sweepKind && (m.prefs.sweepKindAt || 0) > (settings.sweepKindAt || 0)) {
      Object.assign(settings, { sweepKind: cleanSweepKind(m.prefs.sweepKind), sweepKindAt: m.prefs.sweepKindAt });
      saveSettings();
      shareSweepKind(settings.sweepKind, settings.sweepKindAt);
    }
    if (m.prefs && m.prefs.loads && (m.prefs.loadsAt || 0) > (settings.loadsAt || 0)) {
      Object.assign(settings, { loads: cleanLoads(m.prefs.loads), loadsAt: m.prefs.loadsAt });
      saveSettings();
      shareLoads(settings.loads, settings.loadsAt);
    }
    if (m.prefs && restAt(m.prefs) > myRestAt()) {
      Object.assign(settings, { coachRest: cleanRest(m.prefs.coachRest), restAt: restAt(m.prefs) });
      saveSettings();
      shareRest(settings.coachRest, settings.restAt);
    }
    if (m.prefs && (m.prefs.at || 0) > (settings.prefsAt || 0)) {
      const p = m.prefs;
      Object.assign(settings, { newPerDay: Number.isFinite(p.newPerDay) ? p.newPerDay : 20, prefsAt: p.at }); // 0(쉬기)도 그대로
      // srs: true는 예전 버전 앱이 복습 주기·목표일을 받아 가게 하려고 보냄 (주기 복습 스위치는 없어짐)
      if ('srs' in p || 'srsPreset' in p) Object.assign(settings, { srsPreset: p.srsPreset || 'm', goal: p.goal || '' });
      if ('reviewMix' in p) settings.reviewMix = !!p.reviewMix;
      if ('coach' in p) Object.assign(settings, { coach: !!p.coach, coachGoal: p.coachGoal || '', coachBase: p.coachBase || 0, coachKey: p.coachKey || '', coachReview: p.coachReview || 0, coachRest: cleanRest(p.coachRest), restAt: restAt(p), coachFix: p.coachFix || 0, coachTail: p.coachTail || '' });
      // 학습 범위도 기기끼리 맞춤 (없는 DAY면 renderHome이 맞춰 줌)
      if (p.from != null && p.to != null) Object.assign(settings, { from: p.from, to: p.to });
      saveSettings();
    }
    renderSynced();
  },
  onStatus: () => renderSyncStatus(),
  marks: {
    get: () => marks,
    set: m => { marks = m; save(KEY.marks, marks); if (current === 'list') renderList(); },
  },
  // 고른 에이전트 캐릭터: 동기화(토큰)를 켰을 때만 다른 기기와 맞춰짐. 안 켰으면 이 기기에만
  coach: {
    get: () => (COACH_NAMES[ui.coachChar] ? { char: ui.coachChar, at: ui.coachCharAt || 0 } : null),
    set: c => {
      if (!COACH_NAMES[c.char]) return; // 모르는 캐릭터(새 버전에서 고른 것 등)는 그대로 둠
      ui.coachChar = c.char;
      ui.coachCharAt = c.at;
      save(UI_KEY, ui);
      if (current === 'settings') renderSrs();
      if (current === 'home') renderCoach();
    },
  },
  // 화면 꾸미기 (js/look.js): '꾸미기도 동기화·백업하기'를 끈 기기는 주고받지 않음
  look: {
    get: () => (LOOK.get().share ? LOOK.shared(LOOK.get()) : null),
    set: o => { LOOK.adopt(o); if (current === 'settings') renderLook(); if (current === 'home') renderHome(); },
    merge: (l, r) => LOOK.mergeLook(l, r),
    same: (x, y) => LOOK.sameLook(x, y),
  },
  other: { get: otherProgress, set: (st, m) => { save(OTHER_P + 'stats.v1', st); dropOtherMemo(); if (m) { save(OTHER_P + 'bookResetAt.v1', m.bookResetAt || 0); save(OTHER_P + 'resetAt.v1', m.resetAt || 0); save(OTHER_P + 'resetUndone.v1', m.undone || null); } if (current === 'home') renderHome(); } },
  // 에이전트 이야기·기억과 학습 기록 (voca-coach.json): 다른 기기에서 한 학습과 이야기도 에이전트가 알게. 두 모드가 같이 씀
  extra: [{
    file: 'voca-coach.json',
    get: () => ({ v: 1, chat: mergeCoachChat(load(CHAT_KEY, null), null, { keep: CHAT_KEEP, notes: NOTE_KEEP }), log: cleanLog(load(LOG_KEY, [])) }),
    set: m => {
      save(LOG_KEY, cleanLog(m.log));
      const fail = (load(CHAT_KEY, null) || {}).sumFail;
      save(CHAT_KEY, { ...m.chat, ...(fail ? { sumFail: fail } : {}) });
      if (liveChat) liveChat(); // 에이전트와 이야기하는 화면이 열려 있으면 바로 합쳐 다시 그림
    },
    merge: (l, r) => mergeCoachData(l, r),
    same: sameCoachData,
  }, {
    // 노선 카드 (js/rail.js): 두 모드가 같이 씀. 한 장도 없는 기기도 받음
    file: 'voca-cards.json',
    get: () => ({ v: 1, cards: railCards() }),
    set: m => { save(RAIL_KEY, m.cards); if (current === 'days') renderHome(); },
    merge: mergeCards,
    same: sameCards,
  }],
  // 내 단어 (voca-mywords.json): 단어마다 더 최근에 고친 쪽으로
  mine: {
    get: () => myStore,
    set: m => { saveMy(m, { quiet: true }); if (current === 'list') renderList(); else renderSynced(); },
    merge: (l, r) => mergeMy(l, r, { pruneBefore: Date.now() - MY_PRUNE }),
    same: sameMy,
  },
});
// 같이 쓰는 정답 기억(계정 서버)은 계정으로 로그인했을 때만 (GitHub 동기화는 아님)
setGradeServer(() => (sync.kind === 'account' ? { token: sync.token, server: sync.server } : null));
LOOK.onChange = () => sync.soon(); // 꾸미기를 바꾸면 잠깐 뒤 다른 기기로
const saveSettings = () => save(KEY.settings, settings);
// 유반의어 테스트(noSave)는 기록에 영향을 주지 않아서 이어하기에도 안 남김 (하던 정규 학습의 이어하기를 지우지 않게)
// 하던 학습은 기기끼리도 맞춤(동기화를 켰을 때): 바꾼 시각을 같이 적어 두고, 더 최근에 바꾼 기기의 것으로
const SESS_AT = P + 'sessionAt.v1';
const putSession = s => { if (s) save(KEY.session, s); else localStorage.removeItem(KEY.session); save(SESS_AT, Date.now()); };
const dropSession = () => putSession(null);
const saveSession = () => (session ? session.noSave || putSession(session) : dropSession());

// ---------- 움직임 규칙 (style.css :root의 --ease · --t-* 를 그대로 읽어 씀) ----------
// 들어오는 건 --ease, 나가는 건 --ease-exit. 크기(width·height)는 움직이지 않고 transform·opacity만 (갤럭시에서도 매끄럽게).
// 폰의 '동작 줄이기'면 움직이지 않고 짧게 옅어지기만 (CSS가 거리를 0으로). docs/기능기록서.md '움직임 규칙'
const reduceMq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
let motionCache = null;
if (reduceMq && reduceMq.addEventListener) reduceMq.addEventListener('change', () => (motionCache = null));
function mv() {
  if (motionCache) return motionCache;
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  const ms = n => parseFloat(v(n)) || 0;
  return (motionCache = {
    reduce: !!(reduceMq && reduceMq.matches),
    ease: v('--ease') || 'ease-out', exit: v('--ease-exit') || 'ease-in',
    tIn: ms('--t-in'), move: ms('--t-move'), out: ms('--t-out'), moveOut: ms('--t-move-out'), rise: ms('--rise'), shift: ms('--shift'),
    ride: ms('--t-ride'), railHold: ms('--t-rail-hold'), railZoom: ms('--t-rail-zoom'), easeRide: v('--ease-ride') || 'ease-in-out',
  });
}
const canAnimate = el => !!(el && el.animate && el.isConnected);
// 새 화면을 그리는 일(문제 만들기 등)이 길어도 움직임이 그새 흘러가 버리지 않게: 첫 장면은 시작 모습에 멈춰 두고 다음 장면부터
function playNext(a) {
  a.pause();
  requestAnimationFrame(() => { if (a.playState === 'paused') a.play(); });
  return a;
}
// 화면·다음 문제가 뚝 바뀌지 않게: 옅게 시작해 제자리로 (x · y만큼 떨어진 데서 들어옴)
function enterAnim(el, { x = 0, y = 0, dur, fade = true } = {}) {
  if (!canAnimate(el)) return;
  const m = mv(), go = x || y;
  playNext(el.animate([{ ...(fade && { opacity: 0 }), ...(go && { transform: `translate(${x}px, ${y}px)` }) }, { ...(fade && { opacity: 1 }), ...(go && { transform: 'none' }) }],
    { duration: dur || m.tIn, easing: m.ease }));
}
// 화면이 들어간 쪽에서 나옴: 화면 전체는 옅게 시작하고, 안의 칸들만 옆(또는 위아래)에서 제자리로.
// 화면째 옮기면 안에 고정된 것(보기 줄 · 시트 · 아래 버튼)이 흔들려서, 고정된 것과 그걸 품은 칸은 그대로 둠
const PINNED = '.sheet, .sticky-bottom, .quiz-actions, .kb';
function enterKids(box, dx, dy) {
  const m = mv(), x = Math.sign(dx) * m.shift, y = Math.sign(dy) * m.shift;
  if (m.reduce || !(x || y) || !canAnimate(box)) return;
  const kids = [...box.children].filter(k => {
    const r = k.getBoundingClientRect();
    return r.width && r.height && r.top < innerHeight && r.bottom > 0 && !k.matches(PINNED) && !k.querySelector(PINNED) && getComputedStyle(k).position !== 'fixed';
  });
  for (const k of kids) enterAnim(k, { x, y, dur: m.move, fade: false });
}
// 고른 칸이 앞 칸에서 새 칸으로 미끄러짐 (아래 탭 · 고르기 버튼 · 설정 탭 · 정답 시트 탭).
// 디자인마다 고른 칸의 모양(색 · 줄 · 빛)이 달라서, 켜진 버튼의 모양을 그대로 읽어 움직이는 동안만 쓰고 지움. 멈춘 모습은 CSS 그대로.
const sliding = new WeakMap();
const seeThrough = c => c === 'transparent' || /,\s*0\)$|\/\s*0\)$/.test(c);
function slidePick(from, to) {
  if (!from || !to || from === to || !canAnimate(to) || !from.isConnected) return;
  const m = mv(), group = to.parentElement;
  if (m.reduce || from.parentElement !== group) return;
  const last = sliding.get(group), a = last ? last.rect() : from.getBoundingClientRect(); // 미끄러지는 중에 또 누르면 그 자리부터
  if (last) last.end();
  const b = to.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const on = getComputedStyle(to), off = getComputedStyle(from), opt = { duration: m.tIn, easing: m.ease };
  const keep = [to, group].map(e => [e, e.getAttribute('style')]);
  const set = (e, k, v) => e.style.setProperty(k, v, 'important');
  const colors = [on.color, off.color], anims = [];
  const lookOf = c => [c.backgroundColor, c.backgroundImage, c.boxShadow, parseFloat(c.borderBottomWidth) ? c.borderBottomColor : ''].join('|'); // 테두리가 없으면 그 색(글자색)은 안 봄
  let pill = null;
  if (lookOf(on) !== lookOf(off)) {
    // 버튼 자신이 색칠된 칸: 같은 모양의 조각을 버튼 뒤에 깔고 버튼은 꺼진 모습으로
    pill = el('span', 'pick-pill');
    pill.setAttribute('aria-hidden', 'true');
    const side = k => on[`border${k}Width`];
    pill.style.cssText = `inset:-${side('Top')} -${side('Right')} -${side('Bottom')} -${side('Left')};border-style:${on.borderStyle};border-width:${on.borderWidth};border-color:${on.borderColor};border-radius:${on.borderRadius};background:${on.background};box-shadow:${on.boxShadow}`;
    const offLook = [['background-color', off.backgroundColor], ['background-image', off.backgroundImage], ['box-shadow', off.boxShadow], ['border-color', off.borderColor]];
    const solid = !seeThrough(off.backgroundColor) || off.backgroundImage !== 'none'; // 칸마다 바탕이 있는 칩 줄: 뒤로 지나가면 안 보이므로 제자리에서 옅게 나타남
    for (const [k, v] of offLook) set(to, k, v);
    if (on.position === 'static') set(to, 'position', 'relative');
    set(to, 'isolation', 'isolate');
    if (!solid) { set(to, 'z-index', '-1'); set(group, 'isolation', 'isolate'); }
    to.appendChild(pill);
    anims.push(pill.animate([solid ? { opacity: 0 } : { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }, solid ? { opacity: 1 } : { transform: 'none' }], opt));
  }
  // 고른 표시가 버튼의 ::before · ::after인 디자인 (아래 탭)
  for (const pe of ['::before', '::after']) {
    const p = getComputedStyle(to, pe);
    if (p.content === 'none' || p.content === 'normal' || p.display === 'none' || p.position !== 'absolute' || !/^(none|normal)$/.test(getComputedStyle(from, pe).content)) continue;
    const x = a.left + a.width / 2 - b.left - b.width / 2, y = a.top + a.height / 2 - b.top - b.height / 2, own = p.transform === 'none' ? '' : ` ${p.transform}`;
    if (!pill && on.position !== 'static') set(to, 'z-index', '-1'); // 다른 탭의 그림 뒤로 지나가게
    try { anims.push(to.animate([{ transform: `translate(${x}px, ${y}px)${own}` }, { transform: own.trim() || 'none' }], { ...opt, pseudoElement: pe })); } catch {}
  }
  if (colors[0] !== colors[1]) {
    to.animate([{ color: colors[1] }, { color: colors[0] }], opt);
    from.animate([{ color: colors[0] }, { color: colors[1] }], opt);
  }
  if (!anims.length) { for (const [e, st] of keep) if (st === null) e.removeAttribute('style'); else e.setAttribute('style', st); return; }
  anims.forEach(playNext);
  const me = {
    rect: () => (pill ? pill.getBoundingClientRect() : to.getBoundingClientRect()),
    end: () => {
      if (sliding.get(group) !== me) return;
      sliding.delete(group);
      clearTimeout(timer);
      anims.forEach(x => x.cancel());
      if (pill) pill.remove();
      for (const [e, st] of keep) if (st === null) e.removeAttribute('style'); else e.setAttribute('style', st);
    },
  };
  const timer = setTimeout(me.end, m.tIn + 60); // 그새 화면이 숨어도 꼭 원래 모습으로
  sliding.set(group, me);
}
// 막대 채우기: 폭은 한 번에 바꾸고, 보이는 건 가로 늘이기(scaleX)로 전 길이에서 새 길이까지 (폭을 움직이면 매 장면 배치를 다시 함)
function fillTo(fill, r, width) {
  const prev = fill.dataset.r === undefined ? null : Number(fill.dataset.r);
  fill.dataset.r = String(r);
  fill.style.width = width;
  fill.style.setProperty('--v', r); // 디자인 '사전'은 폭 대신 각도로 채움
  if (prev === null || Math.abs(prev - r) < 0.002 || r <= 0 || !canAnimate(fill)) return;
  if (getComputedStyle(fill).getPropertyValue('--arc')) return; // 디자인 '사전'의 반원은 각도로 채워서 CSS(transform: rotate)가 움직임
  const m = mv();
  if (m.reduce) return;
  fill.animate([{ transform: `scaleX(${Math.max(0, prev / r)})` }, { transform: 'none' }], { duration: m.move, easing: m.ease });
}
// 닫을 때 툭 사라지지 않게: hidden이 되는 순간 복사본을 남겨 빠져나가는 움직임(style.css '.leaving')을 보여 주고 지움.
// 원본은 그대로 바로 hidden이라 '열려 있나'를 보는 코드는 바뀌지 않음. 다시 열면 남은 복사본은 바로 지움
const ghosts = new WeakMap();
function dropGhost(el) { const g = ghosts.get(el); if (g) { g.remove(); ghosts.delete(el); } }
function ghostOut(el) {
  dropGhost(el);
  if (!el.isConnected || el.hidden || !el.getClientRects().length) return; // 이미 숨었거나 화면째 안 보임
  const kids = [el, ...el.querySelectorAll('*')];
  const scrolls = [];
  kids.forEach((k, i) => { if (k.scrollTop) scrolls.push([i, k.scrollTop]); });
  const g = el.cloneNode(true);
  g.classList.add('leaving');
  g.setAttribute('aria-hidden', 'true');
  g.removeAttribute('role');
  g.inert = true;
  if (dropMod) dropMod.copy(g); // 방울은 복사본에 그림이 안 따라가서 따로 옮김
  el.after(g); // 원본 바로 뒤: 같은 CSS를 받고, 같은 id여도 $()는 원본을 먼저 찾음
  if (scrolls.length) { const gk = [g, ...g.querySelectorAll('*')]; for (const [i, t] of scrolls) if (gk[i]) gk[i].scrollTop = t; }
  ghosts.set(el, g);
  const m = mv();
  setTimeout(() => { if (ghosts.get(el) === g) dropGhost(el); }, Math.max(m.moveOut, m.out) + 80);
}
function exitOnHide(el) {
  if (!el) return;
  const d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidden');
  if (!d || !d.set) return;
  Object.defineProperty(el, 'hidden', {
    configurable: true,
    get() { return d.get.call(this); },
    set(v) {
      if (v && !d.get.call(this)) ghostOut(this);
      else if (!v) dropGhost(this);
      d.set.call(this, v);
    },
  });
}

// 알림: 아래 탭 바로 위에 붙는 반투명 유리 띠(toastPlace). 긴 말은 첫 마디를 굵은 제목, 나머지(' · '나 줄바꿈으로 나뉜 것)는 한 줄씩.
// 긴 말은 읽을 시간을 더 줌(글자 수만큼, 7초까지). 누르면 바로 닫힘. docs/기능기록서.md '알림(토스트)'
const TOAST_LONG = 34;
function toastParts(msg) {
  const s = String(msg || '').trim();
  if (s.length <= TOAST_LONG && !s.includes('\n')) return null;
  const segs = s.split(/\s·\s|\n+/).map(x => x.trim()).filter(Boolean);
  if (segs.length > 1) return { title: segs[0], body: segs.slice(1) };
  // 나눌 데가 없으면 첫 문장(…요. / …어요!)을 제목으로
  const m = s.match(/^(.{6,}?[요다][.!?])\s+(.+)$/s);
  return m ? { title: m[1], body: [m[2]] } : { title: '', body: [s] };
}
// 자리: 아래 탭이 보이면 그 바로 위, 없으면(퀴즈 등) 화면 맨 아래, 아래 탭이 왼쪽 사이드바면(넓은 화면) 오른쪽 칸 아래에 떠 있게
function toastPlace(t) {
  const bar = $('#tabbar');
  const r = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect() : null;
  const on = r && r.width && r.height, side = on && r.height > r.width;
  t.classList.toggle('float', !!side);
  t.classList.toggle('edge', !on);
  t.style.setProperty('--toast-b', on && !side ? `${Math.max(0, innerHeight - r.top)}px` : '0px');
  t.style.setProperty('--toast-l', side ? `${r.right}px` : '0px');
}
function toast(msg, ms = 2200) {
  const t = $('#toast');
  toastPlace(t);
  const parts = toastParts(msg);
  t.innerHTML = '';
  t.classList.toggle('long', !!parts);
  if (parts) {
    if (parts.title) t.appendChild(el('b', 'toast-t', parts.title));
    for (const line of parts.body) t.appendChild(el('span', 'toast-b', line));
    ms = Math.min(7000, Math.max(ms, 2000 + String(msg).length * 45));
  } else t.textContent = msg;
  t.hidden = false;
  t.classList.remove('in'); void t.offsetWidth; t.classList.add('in'); // 새 알림마다 다시 올라오게
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), ms);
}

// 열린 창(확인 창·숫자 키패드)과 뒤로 가기: 창을 열 때 기록을 하나 쌓아 두고, 뒤로 가기를 누르면 창만 닫음.
// 버튼으로 닫으면 쌓아 둔 기록을 되돌린 다음에 결과를 넘김 (그 뒤에 화면을 바꿔도 기록이 꼬이지 않게)
let modal = null, afterPop = null;
function modalOpen(onBack) {
  modal = { onBack };
  history.pushState({ ...(history.state || {}), dlg: 1 }, '');
}
function modalDone(cb) {
  if (!modal) { cb(); return; } // 뒤로 가기로 이미 닫힘
  modal = null;
  const run = () => { if (afterPop !== run) return; afterPop = null; cb(); };
  afterPop = run;
  history.back();
  setTimeout(run, 500); // 혹시 popstate가 안 오면
}

// 창을 닫은 뒤의 되돌리기(history.back)가 끝날 때까지 기다림. 창을 닫자마자 다른 창을 열 때 (새 창이 되돌리기에 같이 닫히지 않게)
const modalSettled = () => new Promise(r => { const t = () => (afterPop ? setTimeout(t, 30) : r()); t(); });

// 확인 창: await ask({ title, body, ok: '지우기', danger: true }) → 누르면 true, 취소·바깥·Esc는 false
function ask({ title, body = '', ok = '확인', cancel = '취소', danger = false }) {
  const d = $('#dialog'), okb = $('#dlg-ok'), nob = $('#dlg-cancel');
  $('#dlg-title').textContent = title;
  $('#dlg-body').textContent = body;
  $('#dlg-body').hidden = !body;
  $('#dlg-icon').hidden = !danger;
  okb.textContent = ok;
  okb.classList.toggle('danger', danger);
  nob.textContent = cancel;
  const prev = document.activeElement;
  d.hidden = false;
  nob.focus(); // 실수로 Enter를 눌러도 지워지지 않게 취소에 먼저
  return new Promise(resolve => {
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } };
    const close = () => {
      d.hidden = true;
      okb.onclick = nob.onclick = d.onclick = null;
      document.removeEventListener('keydown', key, true);
      if (prev && prev.focus) prev.focus();
    };
    const done = v => { close(); modalDone(() => resolve(v)); };
    modalOpen(() => { close(); resolve(false); });
    okb.onclick = () => done(true);
    nob.onclick = () => done(false);
    d.onclick = e => { if (e.target === d) done(false); };
    document.addEventListener('keydown', key, true);
  });
}

// ---------- 화면 전환 (안드로이드 뒤로가기 지원) ----------
let current = 'home';
// 퀴즈 바탕 색: 유반의어 테스트는 파랑→빨강, DAY 학습은 연두→초록 (DAY 박스를 밀 때 띠 색). 홈으로 가면 원래대로
function setTint(t) { if (t) document.body.dataset.tint = t; else delete document.body.dataset.tint; }
function show(id, push = true) {
  if (id === 'home') setTint(null);
  endRailZoom();
  if (current === 'coach' && id !== 'coach' && coachLeave) { const f = coachLeave; coachLeave = null; f(); }
  if (current === 'coach' && id !== 'coach' && dropMod) dropMod.close();
  if (id === 'quiz' && current !== 'quiz' && dropOn() && settings.coach) setTimeout(() => loadDrop().then(m => m && m.warm()), 700); // 첫 정답 시트에서 안 멈칫하게 미리
  const was = current;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  if (was !== id) enterAnim(document.getElementById(id)); // 화면이 뚝 바뀌지 않게 옅게 시작
  document.body.dataset.screen = id; // 화면별 CSS (style.css body[data-screen])
  LOOK.bar(); // 상태 표시줄 색: 폰 홈은 오늘 칸 색, 다른 화면은 바탕색
  document.documentElement.classList.toggle('no-ptr', id === 'quiz'); // 퀴즈 중엔 당겨서 새로고침 막기 (정답 시트를 끌어내리다 홈으로 가지 않게)
  if (id !== 'settings') stopKeyCapture();
  if (push && id !== 'home' && current === 'home') history.pushState({ s: id }, '');
  if (id === 'quiz' && current !== 'quiz') { clearTimeout(toast.timer); $('#toast').hidden = true; }
  current = id;
  if (id === 'home') maybeTour();
  if (kindsHome) placeSweepKinds(); // 총정리 홈 카드에 옮겨 둔 '총정리 문제' 칸을 학습 계획 화면으로 (또는 그 반대)
  let tabWas = null, tabNow = null;
  document.querySelectorAll('#tabbar [data-tab]').forEach(b => {
    const on = b.dataset.tab === id;
    if (b.classList.contains('on')) tabWas = b;
    if (on) tabNow = b;
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  if (was !== id) {
    const [dx, dy] = enterFrom(was, id, tabWas, tabNow);
    if (id !== 'coach') enterKids(document.getElementById(id), dx, dy); // 에이전트 탭은 화면째 고정이라 옅게만
    slidePick(tabWas, tabNow);
  }
}
// 새 화면이 들어올 쪽: 탭끼리는 누른 탭이 있는 쪽(아래 탭은 좌우, 왼쪽 메뉴는 위아래), 더 들어가는 화면은 오른쪽, 돌아올 땐 왼쪽
const DEPTH = { home: 0, days: 0, list: 0, coach: 0, settings: 0, plan: 1, account: 1, myimport: 1, quiz: 2, result: 3 };
function enterFrom(was, id, tabWas, tabNow) {
  if (tabWas && tabNow) {
    const a = tabWas.getBoundingClientRect(), b = tabNow.getBoundingClientRect(), x = b.left - a.left, y = b.top - a.top;
    if (a.width && b.width) return Math.abs(x) >= Math.abs(y) ? [x, 0] : [0, y];
  }
  return [(DEPTH[id] || 0) >= (DEPTH[was] || 0) ? 1 : -1, 0];
}
// 아래 탭: 진도 · 단어장 · 홈 · 에이전트 · 설정. 에이전트를 끄면 에이전트 탭을 숨기고 홈이 가운데 오게 다시 놓음
let coachLeave = null; // 에이전트 탭을 떠날 때 할 일 (채팅 정리)
function renderTabs() {
  const bar = $('#tabbar');
  const shown = { days: true, list: true, coach: !!settings.coach, settings: true };
  const side = ['days', 'list', 'coach', 'settings'].filter(k => shown[k]);
  const order = [...side];
  order.splice(Math.floor(side.length / 2), 0, 'home');
  for (const b of bar.querySelectorAll('[data-tab]')) b.hidden = !order.includes(b.dataset.tab);
  // 총정리 전날부터 에이전트와 총정리 일정을 상의할 때까지 에이전트 탭에 빨간 느낌표
  const cb = bar.querySelector('[data-tab="coach"]');
  const swa = shown.coach && words.length > 0 && sweepTalkPending(), mna = shown.coach && !!mainAskNow();
  const alert = swa || mna;
  cb.classList.toggle('alert', alert);
  cb.setAttribute('aria-label', swa ? '에이전트 · 총정리 일정을 상의해요' : mna ? '에이전트 · 주 단어장을 물어봐요' : '에이전트');
  order.forEach(k => bar.appendChild(bar.querySelector(`[data-tab="${k}"]`)));
  if (current === 'coach' && !shown.coach) goHome();
}
function openTab(tab) {
  checkNewDay();
  // 총정리 기간의 홈 버튼은 총정리 홈으로 (모드 홈에 있었어도)
  if (tab === 'home' && modeHome && inSweep()) { setHomeView('sweep'); if (current === 'home') return; }
  if (tab === current && tab !== 'list') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (tab === 'home') goHome();
  else if (tab === 'days') { renderHome(); show('days'); }
  else if (tab === 'list') openBook();
  else if (tab === 'coach') openCoach();
  else if (tab === 'settings') { renderSettings(); renderSyncStatus(); show('settings'); }
}
function openBook() { bookOnly = null; listFilter = 'all'; bookQuery = ''; $('#book-search').value = ''; show('list'); renderList(true); }
window.addEventListener('popstate', () => {
  if (afterPop) { afterPop(); return; } // 창을 버튼으로 닫은 뒤의 되돌리기
  if (modal) { const m = modal; modal = null; m.onBack(); return; } // 창이 열린 채 뒤로 가기 → 창만 닫음
  if (current === 'quiz') { $('#feedback').hidden = true; }
  if (current !== 'home') goHome(false);
});
// ---------- 사용법 둘러보기: 처음 홈에 오면 한 번, 설정 > 연결 > 앱 정보 '사용법 둘러보기'로 다시 ----------
// 짚는 곳만 밝게 하고 에이전트가 말풍선으로 설명. 없는(숨긴) 곳은 건너뜀. 끝내거나 건너뛰면 ui.tourDone (이 기기에만)
let tourShown = false;
// 처음 한 번: 홈에 있고 단어를 다 불러왔을 때만. 잠깐 뒤에 아직 홈이면 띄움(처음 열 때 홈이 잠깐 보였다 계정 화면으로 가는 때는 건너뜀)
function maybeTour() {
  if (ui.tourDone || tourShown || !words.length) return;
  setTimeout(() => { if (!ui.tourDone && !tourShown && current === 'home' && $('#tour').hidden && words.length) { tourShown = true; startTour(); } }, 800);
}
function tourSteps() {
  const coachOn = !!settings.coach;
  return [
    { t: '반가워요!', d: 'VOCA를 처음 쓰면 30초만 같이 둘러봐요. 언제든 건너뛰어도 돼요.', mood: 'cheer' },
    { at: '#card-today', t: '오늘 할 일', d: '오늘 배울 새 단어와 복습이 여기 있어요. 카드를 누르면 바로 시작해요. 다 하면 학습 → 복습 → 더 하기로 넘어가요.' },
    { at: '#home .mode-switch', t: '예문 · 단어 두 모드', d: '왼쪽은 예문 빈칸 채우기, 오른쪽은 단어를 보고 뜻 맞히기예요. 진도는 모드마다 따로 쌓여요.' },
    { at: '#plan-sum-card', t: '학습 계획', d: '범위, 문제 방식, 하루 새 단어, 시험일을 여기서 정해요. 내 단어장이 생기면 주 단어장도 여기서 골라요. 단어 에이전트를 켜면 시험일에 맞춰 하루 분량을 짜 줘요.' },
    { at: '#tabbar [data-tab="days"]', t: '진도', d: 'DAY마다 얼마나 외웠는지 한눈에 봐요. 칸을 누르면 그 DAY 단어장이에요.' },
    { at: '#tabbar [data-tab="list"]', t: '단어장', d: 'DAY 칩 앞의 단어장 칩을 누르면 책과 내 단어장을 오가요. 책은 DAY별, 내 단어장은 올린 날짜별이에요. 문제를 풀다 모른 단어는 오른쪽 위 +로 내 단어장에 올려요.' },
    ...(coachOn ? [{ at: '#tabbar [data-tab="coach"]', t: '에이전트', d: '일정을 상의하거나 퀴즈를 내 달라고 해요. "월요일 125개"처럼 말하면 바로 바꿔 줘요. 에이전트 탭 위 에이전트를 누르면 다른 에이전트로 바꿔요.' }] : []),
    { at: '#tabbar [data-tab="settings"]', t: '설정', d: '디자인, 글자 크기, 소리, 백업이 있어요. 이 둘러보기도 설정 > 연결에서 다시 볼 수 있어요.' },
    { at: '#btn-sched', t: '내 일정표', d: '시험까지 날마다 할 양을 달력으로 봐요. 새 단어 · 총정리 · 시험 주간이 색으로 나뉘고, 날을 누르면 그날 양을 바로 바꿔요.' },
    { at: '#btn-account', t: '계정', d: '로그인하면 폰 · 패드 · 컴퓨터 어디서든 같은 진도로 이어서 공부해요.' },
    { t: '문제 풀 때', d: '막히면 전구(힌트)를 눌러요. 헷갈리는 단어는 정답 칸의 형광펜으로 표시해 두면, 단어장에서 형광펜 단어만 모아 테스트할 수 있어요.', mood: 'happy', last: true },
  ];
}
function startTour() {
  if (current !== 'home') { goHome(false); }
  const d = $('#tour'), spot = $('#tour-spot'), card = $('#tour-card');
  const shown = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && el.getClientRects().length > 0; };
  const steps = tourSteps().filter(x => !x.at || shown($(x.at)));
  let i = 0;
  const place = () => {
    const st = steps[i], target = st.at ? $(st.at) : null;
    const vw = window.innerWidth, vh = window.innerHeight, m = 16;
    const cw = card.offsetWidth, ch = card.offsetHeight;
    if (!target) {
      spot.classList.add('none');
      Object.assign(spot.style, { top: `${vh / 2}px`, left: `${vw / 2}px`, width: '0px', height: '0px' });
      card.style.left = `${Math.round((vw - cw) / 2)}px`; card.style.top = `${Math.round((vh - ch) / 2)}px`;
      return;
    }
    spot.classList.remove('none');
    const r = target.getBoundingClientRect(), pad = 6;
    Object.assign(spot.style, { top: `${r.top - pad}px`, left: `${r.left - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    let left, top;
    if (r.right < 140 && r.height < vh / 2) { // 넓은 화면의 왼쪽 메뉴: 말풍선은 오른쪽에
      left = r.right + 18; top = r.top + r.height / 2 - ch / 2;
    } else {
      left = r.left + r.width / 2 - cw / 2;
      top = r.bottom + pad + 14 + ch <= vh - m ? r.bottom + pad + 14 : r.top - pad - 14 - ch; // 아래 자리가 없으면 위에
    }
    card.style.left = `${Math.round(Math.min(Math.max(m, left), vw - cw - m))}px`;
    card.style.top = `${Math.round(Math.min(Math.max(m, top), vh - ch - m))}px`;
  };
  const draw = () => {
    const st = steps[i];
    putCoach($('#tour-char'), st.mood || 'normal');
    $('#tour-step').textContent = `${i + 1} / ${steps.length}`;
    $('#tour-title').textContent = st.t;
    $('#tour-text').textContent = st.d;
    $('#tour-next').textContent = st.last ? '시작하기' : '다음';
    $('#tour-dots').innerHTML = steps.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('');
    const target = st.at ? $(st.at) : null;
    if (target && !target.closest('.tabbar')) target.scrollIntoView({ block: 'center', behavior: 'instant' });
    requestAnimationFrame(place);
    $('#tour-next').focus();
  };
  const close = () => {
    d.hidden = true;
    window.removeEventListener('resize', place);
    document.removeEventListener('keydown', key, true);
    ui.tourDone = Date.now(); save(UI_KEY, ui);
  };
  const done = () => { close(); modalDone(() => {}); };
  const key = e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); $('#tour-next').click(); }
    else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); e.stopPropagation(); i--; draw(); }
  };
  $('#tour-next').onclick = () => { if (i >= steps.length - 1) { done(); return; } i++; draw(); };
  $('#tour-skip').onclick = done;
  d.hidden = false;
  modalOpen(close);
  window.addEventListener('resize', place);
  document.addEventListener('keydown', key, true);
  draw();
}
function goHome(viaHistory = true) {
  if (viaHistory && current !== 'home' && history.state && history.state.s) { history.back(); return; }
  if (updateReady && !coachTalking && !unsavedInput()) { location.reload(); return; } // 에이전트가 답하는 중이거나 쓰던 글이 있으면 다음에 (답이 끊기거나 글이 사라지지 않게)
  show('home', false);
  renderHome();
}

// ---------- 발음 (Web Speech API) ----------
let voices = [];
const loadVoices = () => { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; };
if (window.speechSynthesis) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}
// 기기 안의 목소리를 먼저: 크롬·엣지의 'Google …'·'… Online' 목소리는 인터넷으로 받아 와서 한 박자 늦게 나옴
function pickVoice() {
  if (!voices.length) loadVoices();
  const lang = settings.accent.toLowerCase();
  const en = voices.filter(v => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(lang));
  const pref = /samantha|google us|google uk|daniel|serena|karen|ava|allison|natural|premium|enhanced/i;
  const local = en.filter(v => v.localService);
  return local.find(v => pref.test(v.name)) || local[0] || en.find(v => pref.test(v.name)) || en[0] || voices.find(v => /^en/i.test(v.lang)) || null;
}
function speak(text) {
  if (!text) return;
  if (!window.speechSynthesis) { toast('이 브라우저는 발음 듣기를 지원하지 않아요'); return; }
  // 말하는 중일 때만 끊음 (크롬은 아무것도 안 할 때 cancel()하면 바로 다음 말이 늦게 나옴)
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  if (speechSynthesis.paused) speechSynthesis.resume();
  const u = new SpeechSynthesisUtterance(text.replace(/\[[^\]]*\]/g, ' ').replace(/[~〜…_]+|\.{3}/g, ' '));
  u.lang = settings.accent;
  u.rate = settings.rate;
  const v = pickVoice();
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
function speakBtn(text, big) {
  const b = el('button', 'speak' + (big ? ' big' : ''));
  b.innerHTML = ICON.speak;
  b.setAttribute('aria-label', '발음 듣기');
  b.addEventListener('click', e => { e.stopPropagation(); speak(text); });
  return b;
}

// ---------- 데이터 ----------
const describeData = (texts, fromCache, missing) =>
  `${texts.map(t => t.name.replace('local:', '폰: ')).join(', ') || '없음'}`
  + (fromCache ? ` (오프라인: 저장된 데이터 ${fromCache}개 사용)` : '')
  + (missing.length ? `\n못 찾은 파일: ${missing.join(', ')}` : '');

// 서버에서 받아서 씀. shown과 같으면 단어 목록은 그대로 두고 false
async function loadData(shown) {
  const { texts, fromCache, missing } = await loadCSVTexts();
  const changed = !shown || !sameTexts(texts, shown);
  if (changed) setWords(rowsToWords(texts));
  await applyHighlights();
  dataInfo = describeData(texts, fromCache, missing);
  return changed;
}

// 해석에서 뜻 부분이 자동으로 안 찾아지는 단어용 강조어 목록 (없어도 됨)
const applyHighlightMap = map => { for (const w of words) if (!w.koMark && map[w.word]) w.koMark = map[w.word]; };
async function applyHighlights() {
  let map = load('voca.highlights.v1', {});
  try {
    const res = await fetch('highlights.json?t=' + Date.now(), { cache: 'no-store' });
    if (res.ok) { map = await res.json(); save('voca.highlights.v1', map); }
  } catch {}
  applyHighlightMap(map);
}

let findWord = () => null; // 단어장에서 그 말(변화형 포함)인 단어 찾기 (오답 풀이용)
function setWords(list) {
  words = list;
  findWord = makeWordFinder(words);
  byId = new Map(words.map(w => [w.id, w]));
  byDay = new Map();
  for (const w of words) { if (!byDay.has(w.day)) byDay.set(w.day, []); byDay.get(w.day).push(w); }
  days = [...byDay.keys()].sort((a, b) => a - b);
  applyMy();
}
// DAY별 단어 (setWords에서 한 번 나눠 둠. 화면마다 words 전체를 다시 거르지 않게)
let byDay = new Map();
const dayWords = d => byDay.get(d) || [];

// ---------- 홈 ----------
// 학습 범위 단어: 홈 한 번 그릴 때 수십 번 불려서 범위·단어 목록이 같으면 앞서 거른 걸 그대로 씀 (고치지 말고 읽기만)
let rangeMemo = { list: null, from: 0, to: 0, out: [] };
function rangeWords() {
  const from = Math.min(settings.from, settings.to), to = Math.max(settings.from, settings.to);
  const m = rangeMemo;
  if (m.list !== words || m.from !== from || m.to !== to) rangeMemo = { list: words, from, to, out: words.filter(w => w.day >= from && w.day <= to) };
  return rangeMemo.out;
}
// 단어 에이전트: 켜져 있고 시험일이 앞으로 남아 있으면 에이전트가 목표일과 하루 새 단어 수를 정함
const coachActive = () => !!(settings.coach && settings.exam && settings.exam > dateStr());
const goalDate = () => (coachActive() ? settings.coachGoal || '' : settings.goal);
// 시험 전 총정리가 있는 일정인지: 목표일·시험일이 둘 다 있고 목표일이 먼저일 때 (에이전트가 켜져 있으면 에이전트의 목표일로 언제나)
const sweepOn = () => (coachActive() ? !!settings.coachGoal : !!(settings.goal && settings.exam && settings.goal < settings.exam));
const intervals = () => PRESETS[settings.srsPreset] || PRESETS.m;
const maxStage = () => intervals().length; // 기본 4단계(1·3·7·14일)
// ---------- 총정리 (목표일 ~ 시험 전날): 예문·단어 두 모드 문제를 한 학습에서 같이 ----------
// 두 모드가 목표일을 따로 갖고 있어서(에이전트 일정도 모드마다) 둘 중 먼저 오는 목표일부터 총정리. 어느 모드에서 열든 같은 학습
const ME = WORD ? 'w' : 'e', OTHER_M = WORD ? 'e' : 'w';
function otherGoal() {
  const ex = settings.exam, o = load(OTHER_P + 'settings.v1', {});
  if (!ex) return '';
  // 에이전트는 두 모드가 같이 켜고 끔. 그 모드가 지금 시험일로 짠 일정일 때만 (오래 안 연 모드의 예전 일정은 안 믿음)
  if (settings.coach && ex > dateStr()) return o.coachGoal && String(o.coachKey || '').split('|')[0] === ex && o.coachGoal <= ex ? o.coachGoal : '';
  return o.goal && o.goal < ex ? o.goal : '';
}
const sweepGoal = () => {
  const sk = cleanSweepKind(settings.sweepKind), ex = settings.exam;
  if (sk.start && ex && sk.startExam === ex && sk.start < ex) return sk.start; // 에이전트와 정한 첫날
  const a = sweepOn() ? goalDate() : '', b = otherGoal();
  return a && b ? (a < b ? a : b) : a || b;
};
// 총정리 기간: 오늘의 복습이 범위 전체를 나눠 두 모드로 훑는 때. 총정리를 일찍 끝내기로 했으면(sweepKind.end) 그 뒤 시험 전날까지는
// '시험 주간 · 감 유지'(inKeep): 복습일 된 문제 + 약한 단어 조금만. 감 유지도 두 모드를 한 학습에서 같이 보니 홈이 셋인 건 같음(inSweep이 참)
const inSweep = (today = dateStr()) => { const g = sweepGoal(); return !!g && today >= g && !!settings.exam && today < settings.exam; };
// 총정리가 끝나는 날의 다음 날 (따로 안 정했으면 시험일 = 시험 전날까지 총정리)
function sweepUntil() {
  const sk = cleanSweepKind(settings.sweepKind), ex = settings.exam, g = sweepGoal();
  return sk.end && ex && sk.endExam === ex && g && sk.end >= g && sk.end < addDays(ex, -1) ? addDays(sk.end, 1) : ex;
}
const inKeep = (today = dateStr()) => inSweep(today) && today >= sweepUntil();
const keepOn = () => !!settings.exam && sweepUntil() < settings.exam; // 감 유지 날이 있는 일정인지
// 다른 모드 진도 (총정리에서 그 모드 문제를 풀면 거기에 적음). 저장된 걸 읽어 두고, 동기화로 바뀌면 다시 읽음
let otherMemo = null;
function otherAll() { if (!otherMemo) otherMemo = load(OTHER_P + 'stats.v1', {}); return otherMemo; }
const otherStats = () => { const all = otherAll(), out = {}; for (const [k, v] of Object.entries(all)) if (v && !v.del) out[k] = v; return out; };
let otherLive = null; // otherStats()를 한 번 그린 동안 나눠 씀
const statsOf = m => (m === ME ? stats : (otherLive || (otherLive = otherStats())));
const dropOtherMemo = () => { otherMemo = null; otherLive = null; };
function putStat(m, id, st) {
  if (m === ME) { delete tombs[id]; stats[id] = st; saveStats(); return; }
  const all = otherAll();
  all[id] = st;
  save(OTHER_P + 'stats.v1', all);
  if (otherLive) otherLive[id] = st;
}
const otherSettings = () => load(OTHER_P + 'settings.v1', {});
const intervalsOf = m => (m === ME ? intervals() : PRESETS[otherSettings().srsPreset] || PRESETS.m);
// 주 단어장 (학습 계획의 '주 단어장', 두 모드·기기가 같이 씀 = 내 단어 설정 cfg.main. '' = 책). 지운 단어장이면 책으로
//  오늘의 학습·복습은 주 단어장 것만. 책이 주 단어장이 아니면 책 새 단어는 쉼(오늘만 숫자를 눌러 더할 수 있음).
//  내 단어장에 올린 단어는 주 단어장이 아니어도 올린 날 바로 배움(일부러 올린 단어라서).
//  주 단어장이 아닌 단어장의 복습은 '더 하기'에서 골라서 하고, 간격은 restX배로 늘려 덜 나오게(기본 1.5배, 학습 계획·에이전트에서 바꿈)
// 주 단어장은 날마다 (학생이 기간을 정했으면 그날의 것: '12/18까지 내신, 12/19부터 책'). 지운 단어장이면 책
const liveBookIds = () => new Set(myBookList().map(b => b.id));
const mainAt = (day, ids = liveBookIds()) => { const m = mainOn(mainCfg(), day); return m && ids.has(m) ? m : BOOK_CSV; };
const mainBook = () => mainAt(dateStr());
// 단어책 새 단어를 쉬는 날: [from, until) 중 주 단어장이 내 단어장인 날 (에이전트 일정 · 일정표가 이 날엔 새 단어를 안 나눔)
function pauseDays(from, until) {
  const c = mainCfg(), out = [];
  if (!from || !until || (!c.main && !c.mains.length)) return out;
  const ids = liveBookIds();
  for (let d = from; d < until && out.length < 400; d = addDays(d, 1)) if (mainAt(d, ids) !== BOOK_CSV) out.push(d);
  return out;
}
// 앞으로의 주 단어장 기간 [{ from, to, id }] (지운 단어장은 책으로, 이어지는 같은 단어장은 합침)
function mainSpansNow() {
  const ids = liveBookIds(), out = [];
  for (const sp of mainSpans(mainCfg(), dateStr())) {
    const id = sp.b && ids.has(sp.b) ? sp.b : BOOK_CSV;
    const last = out[out.length - 1];
    if (last && last.id === id) last.to = sp.to; else out.push({ from: sp.from, to: sp.to, id });
  }
  return out;
}
// 안의 주 단어장 기간(plan: { id, from, until })대로 했을 때의 기간
function mainSpansWith(plan) {
  mainCfgPeek = { ...cfg(), ...mainPeriod(cfg(), { ...plan, id: plan.id === BOOK_CSV ? '' : plan.id, today: dateStr() }) };
  try { return mainSpansNow(); } finally { mainCfgPeek = null; }
}
// 주 단어장 기간을 한 줄로: '내신 12/18까지 → 능률보카 12/19부터' (기간이 없으면 '')
const mainSpanText = (spans = mainSpansNow()) => (spans.length > 1 ? spans.map((sp, i) => `${bookName(sp.id)} ${i === 0 ? `${shortDay(sp.to)}까지` : sp.to ? `${shortDay(sp.from)}~${shortDay(sp.to)}` : `${shortDay(sp.from)}부터`}`).join(' → ') : '');
const mainIsCsv = () => mainBook() === BOOK_CSV;
const restX = () => cfg().restX;
// 카드가 주 단어장에 드나: 책이 주면 책 단어(독해로 또 적은 것 포함), 내 단어장이 주면 그 단어장에 넣은 단어
function inMain(id) {
  const m = mainBook();
  if (m === BOOK_CSV) return !isMyId(id);
  const it = isMyId(id) ? myStore.my && myStore.my[keyOfId(id)] : hitOf(id);
  return !!(it && bookDates(it)[m]);
}
// ---------- 권·주차·DAY 내 단어장의 학습 범위 (cfg.rg, 두 모드·기기가 같이 씀) ----------
// 책처럼 권·DAY가 있는 단어장만 범위가 있음. 매일 올리는 단어장은 늘 전부(날짜로 자르면 예전에 올린 단어의 복습이 빠짐)
let unitMemo = { ver: -1, codes: new Map(), range: new Map() };
function unitInfo() {
  if (unitMemo.ver === myVer) return unitMemo;
  const by = new Map(), codes = new Map(), range = new Map(), rg = cfg().rg;
  for (const it of [...Object.values(myStore.my || {}), ...Object.values(myStore.hit || {})]) {
    for (const [b, us] of Object.entries(bookUnits(it))) { if (!by.has(b)) by.set(b, new Set()); us.forEach(u => by.get(b).add(u)); }
  }
  for (const [b, set] of by) { const list = [...set].sort(unitCmp); codes.set(b, list); range.set(b, unitRange(list, rg[b])); }
  return (unitMemo = { ver: myVer, codes, range });
}
const unitCodes = id => unitInfo().codes.get(id) || []; // 그 단어장에 있는 자리들 (순서대로). 비었으면 매일 올리는 단어장
const rangeOfBook = id => unitInfo().range.get(id) || null;
// 그 단어장에서 단어(id)가 범위 안인지. 권 없이 올린 단어는 자리가 없어서 늘 안
function inBookRange(id, book) {
  const it = isMyId(id) ? myStore.my && myStore.my[keyOfId(id)] : hitOf(id), us = it ? bookUnits(it)[book] : null;
  return !us || !us.length || unitIn(us, rangeOfBook(book));
}
// 아직 안 배우고 기다리는 내 단어 (범위에 넣으면 배움). '먼저 배우기'를 누른 단어는 범위와 상관없이 배움
const waitsRange = w => !w.pr && waitsForRange(w.books, w.units, rangeOfBook);
const waitingN = () => myWords.filter(w => !w.note && !stats[w.id] && waitsRange(w)).length;
// 학습 계획·홈 숫자가 보는 단어장: 주 단어장. 총정리 기간엔 총정리가 훑는 책
const scopeBook = () => (inSweep() ? BOOK_CSV : mainBook());
// 그 단어장의 범위 단어 (암기 완료 · 다시 볼 단어 · 범위 순서대로 연습). 권·DAY 순서 또는 올린 순서. '노트에만'인 단어는 안 배우니 뺌
let scopeMemo = { words: null, ver: -1, st: null, b: '', out: [] };
function scopeWords() {
  const b = scopeBook();
  if (b === BOOK_CSV) return rangeWords();
  if (scopeMemo.words !== words || scopeMemo.ver !== myVer || scopeMemo.b !== b) {
    const r = rangeOfBook(b), key = x => (r && x.units.find(u => unitIn([u], r))) || '';
    const list = myBookItems(b).filter(x => !x.w.note && (!r || !x.units.length || unitIn(x.units, r))).map((x, i) => ({ w: x.w, k: key(x), d: x.dates[0], i }));
    list.sort((x, y) => (!x.k - !y.k) || (x.k && unitCmp(x.k, y.k)) || (x.d < y.d ? -1 : x.d > y.d ? 1 : 0) || x.i - y.i);
    scopeMemo = { words, ver: myVer, b, out: list.map(x => x.w) };
  }
  return scopeMemo.out;
}
// 범위 이름: 'DAY 26~40' · '1권 1~2주차' · '전체 24단어'
function scopeLabel() {
  const b = scopeBook();
  if (b === BOOK_CSV) return csvRangeLabel();
  const r = rangeOfBook(b);
  return r ? unitRangeLabel(unitCodes(b), r) : `전체 ${scopeWords().length.toLocaleString('ko-KR')}단어`;
}
function csvRangeLabel() {
  const lo = Math.min(settings.from, settings.to), hi = Math.max(settings.from, settings.to);
  return lo === hi ? `DAY ${lo}` : `DAY ${lo}~${hi}`;
}
// 주 단어장(권·DAY)의 고른 범위를 다 배웠는데 범위 밖에 남은 단어가 있을 때
const rangeDoneNote = () => (scopeBook() !== BOOK_CSV && rangeOfBook(scopeBook()) && !myQueue().length && scopeWords().every(w => stats[w.id]) && waitingN()
  ? '고른 범위의 새 단어를 다 배웠어요. 학습 계획에서 범위를 넓히면 더 나와요.' : '');
function setUnitRange(from, to) {
  const id = mainBook(), { [id]: _old, ...rg } = cfg().rg, r = packRange(unitCodes(id), from, to);
  setMyCfg({ rg: r ? { ...rg, [id]: r } : rg });
  renderHome();
}
// 학습 계획의 학습 범위 카드: 주 단어장에 맞는 칸. 내 단어장일 땐 단어책 범위를 아래에 접어 둠 (총정리와 단어책으로 돌아왔을 때 씀)
let rangeKind = '';
function renderRangeCard() {
  const b = scopeBook(), my = b !== BOOK_CSV, r = my ? rangeOfBook(b) : null, sw = scopeWords();
  $('#range-my').hidden = !my;
  const box = $('#range-csv');
  if (rangeKind !== b) { rangeKind = b; box.open = !my; } // 단어장이 바뀔 때만 접고 폄 (펼쳐 둔 걸 다시 접지 않게)
  box.classList.toggle('plain', !my);
  $('#range-csv-t').hidden = !my;
  $('#range-csv-t').textContent = `단어책 범위 · ${csvRangeLabel()}`;
  if (!my) return;
  $('#range-units').hidden = !r;
  $('#range-all').hidden = !!r;
  const seen = sw.filter(w => stats[w.id]).length, num = n => n.toLocaleString('ko-KR');
  if (r) {
    const codes = unitCodes(b), oneVol = unitParts(codes[0]).v === unitParts(codes[codes.length - 1]).v;
    $('#unit-from').parentElement.classList.toggle('long', !oneVol);
    for (const [sel, v] of [[$('#unit-from'), r.from], [$('#unit-to'), r.to]]) {
      sel.innerHTML = '';
      for (const u of codes) {
        const p = unitParts(u), o = el('option', null, `${oneVol ? '' : `${p.v}권 `}${p.w}주차 DAY ${p.d}`);
        o.value = u;
        sel.appendChild(o);
      }
      sel.value = v;
    }
  } else $('#range-all').textContent = scopeLabel();
  $('#range-my-sum').textContent = r ? `${bookName(b)} · ${num(sw.length)}단어 중 ${num(seen)}개 배움`
    : `${bookName(b)} · ${num(seen)}개 배움 · 올린 단어가 전부 나와요`;
}
// 카드가 든 단어장들 (더 하기의 '다른 단어장 복습'): 책 단어는 책 + 넣은 내 단어장들, 내 단어는 넣은 내 단어장들
function booksOfId(id) {
  if (isMyId(id)) return Object.keys(bookDates(myStore.my && myStore.my[keyOfId(id)]));
  const h = hitOf(id);
  return [BOOK_CSV, ...(h ? Object.keys(bookDates(h)) : [])];
}
// 학습 계획의 주 단어장 줄 · 다른 단어장 복습 간격 (내 단어장이 있을 때만)
function renderMainBook() {
  const has = myBookList().length > 0;
  $('#main-book-row').hidden = $('#rest-x-row').hidden = !has;
  if (!has) return;
  $('#btn-main-book').textContent = bookName(mainBook());
  // 기간을 정해 뒀으면 설명 자리에 '내신 12/18까지 → 능률보카 12/19부터'
  $('#main-book-d').textContent = mainSpanText() || '오늘의 학습·복습은 이 단어장 것만';
  setSeg('#seg-rest-x', String(restX()));
}
function openMainPicker() {
  const plan = mainSpanText();
  openPickSheet('주 단어장', '오늘의 학습·복습은 주 단어장 것만 나와요. 주 단어장이 내 단어장인 동안 단어책 새 단어는 쉬고, 일정표에도 그렇게 나와요.', (body, done) => {
    const list = el('div', 'book-list in-ps');
    for (const id of [BOOK_CSV, ...myBookList().map(b => b.id)]) list.appendChild(bookRow(id, { on: id === mainBook(), onPick: async () => { done(); const p = await askMainPeriod(id); if (p) setMainBook(id, p); } }));
    body.appendChild(list);
    if (plan) {
      const box = el('div', 'main-plan-now');
      box.append(el('span', 'muted', '정해 둔 기간'), el('b', null, plan));
      const clear = el('button', 'btn ghost small', '기간 없애기');
      clear.type = 'button';
      clear.addEventListener('click', () => { done(); setMainBook(mainBook(), { quiet: true }); toast(`주 단어장은 '${bookName(mainBook())}' 그대로 계속이에요`); });
      box.appendChild(clear);
      body.appendChild(box);
    }
  });
}
// 주 단어장을 언제까지(또는 언제부터) → { from, until } (그만두면 null). '까지'는 그다음 날부터 원래 그날의 주 단어장으로 돌아감
async function askMainPeriod(id) {
  await modalSettled();
  const today = dateStr(), cur = mainBook(), same = id === cur, name = bookName(id);
  const ex = settings.exam && settings.exam > today ? settings.exam : '';
  return new Promise(resolve => {
    let out = null;
    openPickSheet(`'${name}' 언제까지 할까요?`, same ? '지금 주 단어장이에요. 기간을 정하면 그다음 날부터 원래대로 돌아가요.' : `지금 주 단어장은 '${bookName(cur)}'이에요.`, (body, done) => {
      const opts = el('div', 'mp-opts');
      const dateRow = el('div', 'mp-date'), inp = el('input', 'type-input'), ok = el('button', 'btn primary small', '정하기');
      Object.assign(inp, { type: 'date', min: addDays(today, 1) });
      inp.setAttribute('aria-label', '날짜');
      ok.type = 'button';
      dateRow.append(inp, ok);
      dateRow.hidden = true;
      let mode = '';
      const opt = (label, sub, onPick) => {
        const o = el('button', 'ps-opt ps-two');
        o.type = 'button';
        const t = el('span', 'ps-t');
        t.append(el('b', null, label), el('small', null, sub));
        o.appendChild(t);
        o.addEventListener('click', () => { opts.querySelectorAll('.ps-opt').forEach(x => x.classList.toggle('on', x === o)); onPick(); });
        opts.appendChild(o);
      };
      opt('계속', same ? '정해 둔 기간을 없애고 계속 이 단어장으로' : '다시 바꿀 때까지 이 단어장으로', () => { out = {}; done(); });
      if (ex) opt(`시험(${shortDay(ex)})까지`, `${shortDay(addDays(ex, 1))}부터 다시 원래대로`, () => { out = { until: addDays(ex, 1) }; done(); });
      opt('날짜까지만', '그 날까지 이 단어장, 다음 날부터 다시 원래대로', () => { mode = 'until'; dateRow.hidden = false; inp.focus(); });
      if (!same) opt('날짜부터', `그 전까지는 지금처럼 '${bookName(cur)}'`, () => { mode = 'from'; dateRow.hidden = false; inp.focus(); });
      ok.addEventListener('click', () => {
        const d = inp.value;
        if (!/^\d{4}-\d\d-\d\d$/.test(d) || d <= today) { toast('내일부터 고를 수 있어요'); inp.focus(); return; }
        out = mode === 'from' ? { from: d } : { until: addDays(d, 1) };
        done();
      });
      body.append(opts, dateRow);
      return () => resolve(out);
    });
  });
}
// 오늘 카드(학습·복습)에 다른 단어장 복습이 쌓인 걸 알려 줌: '더 하기'까지 가야 보여서 모른 채 쌓이지 않게 (단어 수, 여러 단어장에 든 단어는 한 번)
function withOtherDue(note) {
  const n = new Set(otherDue().flatMap(x => x.words.map(w => w.id))).size;
  return n ? [note, `다른 단어장 복습 ${n}개는 오늘 할 걸 다 하면 '더\u00a0하기'에서 해요.`].filter(Boolean).join(' ') : note;
}
// '더 하기'의 다른 단어장 복습: 단어장마다 '이름 · 복습 n개 [시작]'
function renderOtherDue() {
  const box = $('#other-due');
  box.innerHTML = '';
  const list = otherDue();
  box.hidden = !list.length;
  if (!list.length) return;
  box.appendChild(el('div', 'label', '다른 단어장 복습'));
  // 한 번에 위에서 고른 개수(추가 학습·복습과 같은 settings.extraN)만큼, 까먹었을 것 같은 것부터. 120개를 한 판에 풀지 않게
  const n = Math.max(1, settings.extraN || 20);
  for (const { id, words: ws } of list) {
    const r = el('div', 'od-row');
    r.append(el('span', 'od-name', bookName(id)), el('span', 'od-n', `복습 ${ws.length}개`));
    const k = Math.min(n, ws.length);
    const b = el('button', 'btn secondary small', k < ws.length ? `${k}개 시작` : '시작');
    b.addEventListener('click', () => startSession('other', dueBacklog(ws, stats, dateStr()).slice(0, n), { label: `${bookName(id)} 복습` }));
    r.appendChild(b);
    box.appendChild(r);
  }
  box.appendChild(el('p', 'muted od-tip', `위에서 고른 개수만큼씩 해요 · 주 단어장이 아니라 복습 간격을 ${restX()}배로 늘려 두었어요.`));
}
// 주 단어장 바꾸기. from(앞날이면 그날부터) · until(그날부터 원래 그날의 주 단어장으로 돌아감)이 없으면 지금부터 계속(앞으로 정해 둔 바뀜은 지움)
function setMainBook(id, { quiet = false, from = '', until = '' } = {}) {
  const today = dateStr(), was = mainBook();
  setMyCfg(mainPeriod(cfg(), { id: id === BOOK_CSV ? '' : id, from, until, today }));
  ui.lastMain = mainBook(); save(UI_KEY, ui);
  if (was !== mainBook()) { const day = loadDay(); if (day.newTarget != null) { delete day.newTarget; save(KEY.day, day); } } // '오늘만' 정한 단어책 개수는 앞 단어장 기준이라 지움
  if (coachActive()) planCoach(true);
  if (!quiet) toast(from > today ? `${shortDay(from)}부터 주 단어장이 '${bookName(id)}'(으)로 바뀌어요` : `주 단어장을 '${bookName(id)}'(으)로 바꿨어요${until ? ` · ${shortDay(addDays(until, -1))}까지` : ''} · 오늘의 학습·복습은 이 단어장 것만 나와요`, 3400);
  renderHome();
  askBacklog();
}
// 학생이 정해 둔 날이 와서 주 단어장이 바뀌었으면 알리고, 새 주 단어장에 밀린 복습이 많으면 나눌지 물어봄.
// 다른 기기에서 바꾼 건(동기화) 조용히 따라감 (바꾼 기기에서 이미 물어봤음)
function checkMainSwitch() {
  const now = mainBook();
  if (ui.lastMain === now) return;
  const planned = !!ui.lastMain && cfg().mains.some(e => e.d <= dateStr() && (e.b || BOOK_CSV) === now);
  ui.lastMain = now; save(UI_KEY, ui);
  if (planned) setTimeout(async () => { const lead = `오늘부터 주 단어장은 '${bookName(now)}'이에요 (정해 둔 기간).`; if (!(await askBacklog({ lead }))) toast(lead, 3600); }, 900);
}
// 주 단어장을 바꾼 뒤: 새 주 단어장에 밀린 복습이 SPREAD_MIN개 넘으면(주 단어장이 아니던 동안 '더 하기'에서 안 한 것) 며칠에 나눌지 학생이 고름.
// 까먹었을 것 같은 것부터 오늘 · 다음 날 …, 두 모드 같은 날 수로. 총정리 중엔 범위 전체를 따로 나누니 묻지 않음
// lead: 창 맨 앞에 붙일 말(정해 둔 날이 와서 바뀌었을 때). 창을 띄웠으면 true
async function askBacklog({ lead = '' } = {}) {
  if (inSweep()) return false;
  const today = dateStr(), pool = mainPool();
  const nMe = dueBacklog(pool, stats, today).length, nOt = dueBacklog(pool, statsOf(OTHER_M), today).length;
  const n = Math.max(nMe, nOt);
  if (n <= SPREAD_MIN) return false;
  await modalSettled();
  const ex = settings.exam && settings.exam > today ? settings.exam : '';
  const cap = ex ? Math.max(1, studyDays(today, ex, restNow())) : Infinity;
  const ds = [...new Set([7, 3].map(d => Math.min(d, cap)))].filter(d => d > 1);
  const other = nOt && nOt !== nMe ? ` (${WORD ? '예문' : '단어'} 모드는 ${nOt}개, 같은 날 수로 나눠요)` : '';
  openPickSheet('밀린 복습 나누기', `${lead ? `${lead} ` : ''}'${bookName(mainBook())}'에 복습일이 지난 단어가 ${nMe}개 있어요${other}. 며칠에 나눠 할까요? 까먹었을 것 같은 단어부터 해요.`, (body, done) => {
    const opt = (d, label, sub) => {
      const o = el('button', 'ps-opt ps-two' + (d === ds[0] ? ' on' : ''));
      o.type = 'button';
      const t = el('span', 'ps-t');
      t.append(el('b', null, label), el('small', null, sub));
      o.appendChild(t);
      o.addEventListener('click', () => { done(); spreadMain(d); });
      body.appendChild(o);
    };
    ds.forEach((d, i) => opt(d, `${d}일에 나눠${i === 0 ? ' (추천)' : ''}`, `하루 ${Math.ceil(nMe / d)}개쯤${ex && d === cap ? ' · 시험 전날까지' : ''}`));
    opt(1, '오늘 다 하기', `${nMe}개`);
  });
  return true;
}
// 밀린 복습을 d일에 나눔 (두 모드). 학습 시각(s)을 1ms 늘려 다른 기기와 합칠 때 나눈 쪽이 남게 (날짜는 그대로라 오늘 본 걸로 치지 않음)
function spreadMain(d) {
  if (d <= 1) { toast('밀린 복습을 오늘 다 해요'); return; }
  const today = dateStr(), pool = mainPool(), opt = { today, days: d, exam: settings.exam, rest: restNow() };
  const put = S => { const p = spreadBacklog(pool, S, opt); for (const [id, due] of Object.entries(p)) S[id] = { ...normalizeStat(S[id]), due, s: (S[id].s || 0) + 1 }; return Object.keys(p).length; };
  put(stats);
  saveStats();
  const os = load(OTHER_P + 'stats.v1', {});
  if (put(os)) { save(OTHER_P + 'stats.v1', os); dropOtherMemo(); }
  sync.soon();
  renderHome();
  toast(`밀린 복습을 ${d}일에 나눴어요 · 오늘은 ${dueBacklog(pool, stats, today).length}개`, 3200);
}
function setRestX(x, { quiet = false } = {}) {
  setMyCfg({ restX: cleanRestX(x) });
  if (!quiet) toast(`다른 단어장 복습 간격을 ${cleanRestX(x)}배로 바꿨어요`);
  renderHome();
}
// 업데이트 전부터 내 단어가 있던 학생에게 한 번 (에이전트를 켰으면 에이전트가 묻고, 아니면 알림): 내 단어 복습이 '더 하기'로 옮겨졌다고
function noticeBooks() {
  if (ui.booksNotice || !myBookList().length) return;
  ui.booksNotice = true; save(UI_KEY, ui);
  if (settings.coach || !mainIsCsv()) return;
  setTimeout(() => toast(`이제 단어장을 골라 공부해요. 주 단어장(${csvBookName()}) 것만 오늘의 복습에 나오고, 내 단어 복습은 '더\u00a0하기'에서 해요. 학습 계획에서 주 단어장을 바꿀 수 있어요`, 6000), 1200);
}
// 예전 방학 모드가 켜져 있던 기기: 주 단어장을 내 단어장으로 (처음 한 번, 내 단어장이 있을 때만)
function migrateVac() {
  if (!settings.vac) return;
  const list = myBookList();
  if (list.length && !cfg().main) setMyCfg({ main: list[0].id });
  settings.vac = false; settings.vacAt = Date.now();
  saveSettings();
  const o = load(OTHER_P + 'settings.v1', {});
  if (o.vac) { o.vac = false; o.vacAt = settings.vacAt; save(OTHER_P + 'settings.v1', o); }
}
const ivFor = (m, id) => { const iv = intervalsOf(m), x = inMain(id) ? 1 : restX(); return x === 1 ? iv : iv.map(d => Math.max(1, Math.round(d * x))); };
function dueLoadOf(m) {
  if (m === ME) return dueLoad();
  const S = statsOf(m), mm = new Map();
  for (const w of reviewPool()) { const s = S[w.id]; if (s && s.due && !s.g) mm.set(s.due, (mm.get(s.due) || 0) + 1); }
  return d => mm.get(d) || 0;
}
// 총정리 문제 하나: 'w:<id>' 단어 문제 · 'e:<id>' 예문 문제. 그 밖의 학습은 단어 id 그대로(지금 보는 모드)
const itemOf = k => { const p = parseSweepKey(k); return { id: p.id, m: p.m || ME }; };
const seenKey = k => { const { id, m } = itemOf(k); const s = statsOf(m)[id]; return !!(s && s.s && dateStr(s.s) === dateStr()); };
// credit을 주면 그걸로 셈 (진도 맞추기 창에서 저장하기 전에 미리 보기)
const sweepPick = (credit = sweepCredit()) => pickBothSweep(reviewPool(), rangeWords(), { [ME]: stats, [OTHER_M]: statsOf(OTHER_M) }, { today: dateStr(), goal: sweepGoal(), exam: settings.exam, end: sweepUntil(), rest: restNow(), lap1: cleanSweepKind(settings.sweepKind).lap1, credit });
const sweepCredit = () => { const c = cleanSweepKind(settings.sweepKind).credit; return c && c.exam === settings.exam ? c : null; };
// 총정리 설정 (두 모드가 같이 씀, sweepKindAt = 바꾼 시각): 단어 문제(처음엔 직접 입력)·예문 문제(처음엔 4지선다), 먼저 풀 문제(first, 처음엔 예문),
// 1바퀴 날 수(lap1, 0 = 알아서 앞 70%쯤), 에이전트와 상의를 마친 총정리(talked = 그때의 총정리 첫날. 에이전트 탭 느낌표를 끔)
const SWEEP_KIND0 = { w: 'type', e: 'choice', first: 'e' };
const cleanSweepKind = v => ({
  w: v && v.w === 'choice' ? 'choice' : v && v.w === 'type' ? 'type' : SWEEP_KIND0.w,
  e: v && v.e === 'type' ? 'type' : v && v.e === 'choice' ? 'choice' : SWEEP_KIND0.e,
  first: v && v.first === 'w' ? 'w' : 'e',
  lap1: v && Number.isFinite(+v.lap1) && +v.lap1 > 0 ? Math.round(+v.lap1) : 0,
  talked: v && /^\d{4}-\d\d-\d\d$/.test(v.talked || '') ? v.talked : '',
  // 에이전트와 정한 총정리 첫날 (그때의 시험일 startExam과 같을 때만 씀. 두 모드·기기가 같은 날 시작하게)
  start: v && /^\d{4}-\d\d-\d\d$/.test(v.start || '') ? v.start : '',
  startExam: v && /^\d{4}-\d\d-\d\d$/.test(v.startExam || '') ? v.startExam : '',
  // 총정리를 끝내는 날 (그때의 시험일 endExam과 같을 때만 씀). 그다음 날부터 시험 전날까지는 시험 주간 · 감 유지
  end: v && /^\d{4}-\d\d-\d\d$/.test(v.end || '') ? v.end : '',
  endExam: v && /^\d{4}-\d\d-\d\d$/.test(v.endExam || '') ? v.endExam : '',
  // 총정리 단어 문제 채점 난도. 비어 있으면 단어 모드의 채점 설정을 따름
  strict: v && ['easy', 'mid', 'hard'].includes(v.strict) ? v.strict : '',
  // 학생이 맞춘 진도 (그 바퀴 첫날 start · 그때의 시험일 exam이 같을 때만): ids 한 걸로 칠 단어, n 그 밖에 한 걸로 칠 단어 수 (core.js pickBothSweep credit)
  credit: cleanCredit(v && v.credit),
});
function cleanCredit(c) {
  if (!c || typeof c !== 'object' || !/^\d{4}-\d\d-\d\d$/.test(c.start || '') || !/^\d{4}-\d\d-\d\d$/.test(c.exam || '')) return null;
  const ids = [...new Set((Array.isArray(c.ids) ? c.ids : []).map(String))].slice(0, 5000);
  const n = Math.max(0, Math.min(5000, Math.round(Number(c.n) || 0)));
  return ids.length || n ? { start: c.start, exam: c.exam, ids, n } : null;
}
const sweepFirst = () => cleanSweepKind(settings.sweepKind).first;
// 단어 모드의 직접 입력 채점 설정 (예문 모드 화면에서도 단어 모드 설정을 읽음)
const wordStrict = () => (WORD ? settings.strict : load('voca.word.settings.v1', {}).strict) || 'mid';
const sweepStrict = () => cleanSweepKind(settings.sweepKind).strict || wordStrict();
// 지금 문제의 채점 난도: 총정리면 총정리 설정(예전엔 총정리를 연 모드의 설정을 써서, 예문 모드에서 열면 단어 모드에서 고른 '느슨'이 안 먹었음)
const gradeStrict = () => (session && session.both ? sweepStrict() : settings.strict);
const sweepKind = m => cleanSweepKind(settings.sweepKind)[m === 'w' ? 'w' : 'e'];
// 복습에 나오는 단어: 학습 범위 + 내 단어 + 범위 밖이어도 독해에서 막힌 단어책 단어
let poolMemo = { rw: null, ver: -1, out: [] };
function reviewPool() {
  const rw = rangeWords();
  if (poolMemo.rw !== rw || poolMemo.ver !== myVer) {
    const inRange = new Set(rw.map(w => w.id));
    const extra = [...words.filter(w => !inRange.has(w.id) && hitOf(w.id)), ...myWords];
    poolMemo = { rw, ver: myVer, out: extra.length ? [...rw, ...extra] : rw };
  }
  return poolMemo.out;
}
// 오늘의 복습에 나오는 단어: 복습에 나오는 단어 중 주 단어장 것 (총정리 때는 따로 sweepPick)
let mainMemo = { pool: null, ver: -1, mb: '', out: [] };
function mainPool() {
  const pool = reviewPool();
  const mb = mainBook(); // 기간을 정해 두면 날이 바뀌며 주 단어장도 바뀜
  if (mainMemo.pool !== pool || mainMemo.ver !== myVer || mainMemo.mb !== mb) mainMemo = { pool, ver: myVer, mb, out: pool.filter(w => inMain(w.id) && (mb === BOOK_CSV || inBookRange(w.id, mb))) };
  return mainMemo.out;
}
// 주 단어장이 아닌 단어장마다 오늘 복습일이 된 단어 → [{ id: 단어장, words }] ('더 하기'의 다른 단어장 복습. 카드가 여러 단어장에 들면 단어장마다 셈)
function otherDue() {
  const today = dateStr(), by = new Map();
  for (const w of reviewPool()) {
    if (inMain(w.id) && (mainIsCsv() || inBookRange(w.id, mainBook()))) continue;
    const st = stats[w.id];
    if (!isDue(st, today) || seenToday(w.id)) continue;
    for (const b of booksOfId(w.id)) { if (b !== BOOK_CSV && !inBookRange(w.id, b)) continue; if (!by.has(b)) by.set(b, []); by.get(b).push(w); }
  }
  const order = [BOOK_CSV, ...myBookList().map(b => b.id)];
  return order.filter(b => by.has(b)).map(id => ({ id, words: by.get(id) }));
}
// 날짜별로 이미 잡힌 복습 수 (복습에 나오는 단어만). 다음 복습일을 덜 붐비는 날로 고르려고
function dueLoad() {
  const m = new Map();
  for (const w of reviewPool()) { const s = stats[w.id]; if (s && s.due && !s.del && !s.g) m.set(s.due, (m.get(s.due) || 0) + 1); }
  return d => m.get(d) || 0;
}
// 오늘 넣을 새 내 단어: 하루 개수(설정, 기본 '전부')에서 오늘 이미 배운 내 단어를 뺌
const myQuotaLeft = () => Math.max(0, perLimit(cfg().per) - myNewToday());
// 새 내 단어 대기열: 독해에서 또 막힌 안 배운 단어책 단어(적은 순) → 내 단어(먼저 배우기 → 여러 번 막힌 것 → 최근에 올린 것. 노트에만은 뺌)
const myQueue = () => [
  ...words.filter(w => !stats[w.id] && hitNew(w.id)).sort((a, b) => hitOf(a.id).t - hitOf(b.id).t),
  ...queueOrder(myWords.filter(w => !stats[w.id] && !waitsRange(w))),
];
const isMastered = s => s && s.st >= maxStage(); // 마지막 단계(기본 14일 간격)까지 올라간 단어
const isWrongRaw = s => !!(s && s.st === 0);        // 마지막에 틀린 단어 (0단계)
// 다시 볼 단어: 0단계인데, '다시 볼 단어'에서 오늘 다시 맞힌 것(r = 오늘)은 뺌. 복습 일정은 그대로라 내일 복습에 다시 나옴
const isWrongNote = s => isWrongRaw(s) && s.r !== dateStr();
// 복습도 학습 범위 안의 단어에서만 (범위 밖 DAY를 실수로 풀어도 복습에 안 섞이게)
// 오늘 배울 새 단어 총수: 맨 위 숫자로 오늘만 바꿨으면 그 값, 아니면 하루 새 단어 수
// 오늘 배운 새 단어 수: 단어책 몫(newToday)과 내 단어 몫(myNewToday)을 따로
const newToday = () => { const t = dateStr(); return Object.entries(stats).filter(([id, s]) => s && s.f === t && !viaMy(id)).length; };
const myNewToday = () => { const t = dateStr(); return Object.entries(stats).filter(([id, s]) => s && s.f === t && viaMy(id)).length; };
const todayNewTarget = () => { const d = loadDay(); return d.newTarget != null ? d.newTarget : !mainIsCsv() ? 0 : coachActive() ? coachDaily() : pinOf(dateStr(), restNow()) ?? Math.round(settings.newPerDay * dayWeight(dateStr(), restNow())); };
const newTargetMine = () => loadDay().newTarget != null; // 오늘 새 단어 수를 맨 위 숫자로 직접 정했는지
// 오늘의 학습: 단어책 몫(fresh, 내 단어 대기열에 든 단어는 빼고) + 내 단어 몫(mine)
function todayPlan() {
  const rw = rangeWords();
  const bookRange = rw.some(w => hitNew(w.id) && !stats[w.id]) ? rw.filter(w => !(hitNew(w.id) && !stats[w.id])) : rw;
  const plan = buildPlan(mainPool(), bookRange, stats, { today: dateStr(), newPerDay: todayNewTarget(), exam: settings.exam, srs: sweepOn() || inSweep() ? { goal: inSweep() ? sweepGoal() : goalDate(), exam: settings.exam } : null, newToday: newToday() });
  plan.mine = myQueue().slice(0, myQuotaLeft());
  return plan;
}
// 오늘의 복습 고르기: 복습일이 된 단어 전부(까먹었을 가능성이 큰 것부터, 개수 제한 없음). 목표일부터 시험 전날까진 범위 전체를 나눈 오늘 몫도 같이
// limit은 '오늘 복습할 단어' 숫자를 오늘만 바꿨을 때만
const reviewPick = (limit = 0) => pickSrsReview(mainPool(), rangeWords(), stats, { today: dateStr(), goal: sweepOn() ? goalDate() : '', exam: settings.exam, limit, rest: restNow() });
const pickToday = () => reviewPick().words;
// 오늘의 복습 목록(고정해 둘 것): 총정리면 'w:id'·'e:id' 문제, 아니면 단어 id. limit > 0이면 그 개수까지
const reviewKeys = (limit = 0) => {
  if (!inSweep()) return reviewPick(limit).words.map(w => w.id);
  // 총정리는 오늘 몫만 (복습일 된 문제는 몫을 다 하면 '더 하기'에서 골라서). 감 유지는 복습일 된 문제가 그날 할 것이라 그대로
  const sp = sweepPick() || { items: [] };
  const keys = sp.items.filter(x => sp.keep || !x.due).map(x => sweepKey(x.m, x.id));
  return limit > 0 ? keys.slice(0, limit) : keys;
};
// 총정리에서 몫과 안 겹치는 복습 문제 (몫을 다 하면 '더 하기'에서 골라서 하는 '남은 복습')
const sweepDueKeys = () => (sweepPick() || { items: [] }).items.filter(x => x.due).map(x => sweepKey(x.m, x.id));
// 오늘 목록을 고정: 총정리면 복습 문제도 따로 적어 둠 (day.due)
// 오늘의 학습·복습을 고른 바탕 (주 단어장 + 그 범위). 오늘 목록을 고정한 뒤 이게 바뀌면 옛 단어장 것이 남지 않게 새로 고름
function scopeKey() {
  const b = scopeBook(), r = b === BOOK_CSV ? null : cfg().rg[b];
  return `${b}|${b === BOOK_CSV ? csvRangeLabel() : r ? `${r.from}~${r.to}` : ''}`;
}
const sameScope = k => !k || k === scopeKey(); // 예전 기록(k 없음)은 그대로 둠
// 오늘의 복습 목록을 고정해 뒀고 아직 쓸 수 있는지. 총정리는 하루 몫이 정해져 있어 범위가 바뀌어도 그대로
const reviewFixed = day => Array.isArray(day.review) && !!day.both === inSweep() && (inSweep() || sameScope(day.scope));
function fixReview(day, keys) {
  const both = inSweep();
  day.review = keys;
  day.scope = scopeKey();
  if (both) { const due = new Set(sweepDueKeys()); day.both = true; day.due = keys.filter(k => due.has(k)); } else { delete day.both; delete day.due; }
  save(KEY.day, day);
}
const seenToday = id => { const s = stats[id]; return !!(s && s.s && dateStr(s.s) === dateStr()); };
const loadDay = () => { const d = load(KEY.day, null); return d && d.date === dateStr() ? d : { date: dateStr() }; };

// 오늘의 복습: 시작하면 그날 목록을 고정. 그 전에는 지금 고르면 나올 단어로 미리 보여 줌
// 힌트를 쓴 채 그만둔 문제 (다시 열어도 힌트 쓴 걸로)
const hintedId = () => loadDay().hint || null;
function reviewState() {
  const day = loadDay();
  const both = inSweep();
  // 고정해 둔 목록이 총정리인지가 지금과 다르면(목표일·시험일을 바꿈) 새로 고름
  const started = reviewFixed(day);
  // 총정리(감 유지 말고)는 오늘 몫만 하면 그날 끝. 몫과 안 겹치는 복습일 된 문제는 몫을 다 하면 '더 하기'에서 골라서 해요(dueLeft, 사용자와 정함).
  // 예전 앱이 고정해 둔 목록에 섞인 복습 문제(day.due)는 몫에서 뺌
  const sweepOnly = both && !inKeep();
  const old = new Set(sweepOnly && started ? day.due || [] : []);
  const ids = (started ? day.review.filter(k => byId.has(itemOf(k).id)) : reviewKeys()).filter(k => !old.has(k));
  const left = started ? ids.filter(k => !seenKey(k)) : ids;
  const inList = new Set(ids);
  const dueLeft = sweepOnly ? sweepDueKeys().filter(k => !inList.has(k) && byId.has(itemOf(k).id) && !seenKey(k)) : [];
  return { started, both, total: ids.length, left, done: !left.length, sweepLeft: left, dueLeft, sweepTotal: ids.length, dueTotal: dueLeft.length };
}

// 오늘의 학습 → 오늘의 복습 → 추가 학습·복습 순서로 열림
function flowState() {
  const plan = todayPlan();
  const learnLeft = plan.final.length + plan.fresh.length + plan.mine.length;
  const rv = reviewState();
  // 복습을 이미 시작했으면(그 사이 하루 새 단어 수를 늘렸어도) 복습부터 마저
  let stage = learnLeft && !rv.started ? 'learn' : !rv.done ? 'review' : learnLeft ? 'learn' : 'extra';
  // 총정리: 몫을 다 하면 그날 끝('더 하기'도 열림). 남은 복습(몫과 안 겹치는 복습일 된 문제)이 있으면 같은 총정리 카드에서 골라서 (stage 'due')
  if (stage === 'extra' && rv.both && !inKeep() && rv.dueLeft.length) stage = 'due';
  return { plan, learnLeft, rv, stage };
}
// 추가 학습: 기다리는 내 단어 먼저, 그다음 범위의 새 단어
const extraNew = n => [...myQueue(), ...rangeWords().filter(w => !stats[w.id] && !hitNew(w.id))].slice(0, n);
const extraReview = n => pickReview(mainPool(), stats, { n, again: true }); // 다 봤으면 오늘 본·배운 단어도 다시

function fillDaySelects() {
  for (const sel of [$('#day-from'), $('#day-to')]) {
    sel.innerHTML = '';
    for (const d of days) {
      const o = el('option', null, `DAY ${d}`);
      o.value = d;
      sel.appendChild(o);
    }
  }
}

function setRange(from, to) {
  settings.from = from;
  settings.to = to;
  settings.prefsAt = Date.now(); // 학습 범위도 동기화
  saveSettings();
  renderHome();
  sync.soon();
}

// 진도 막대 채우기: 조금이라도 했으면(0~5%) 막대 끝에 점 하나만큼은 보이게 (예전엔 바탕과 구분이 안 됐음)
function barTo(fill, ratio) {
  const r = Math.max(0, Math.min(1, ratio || 0));
  fillTo(fill, r, r > 0 ? `max(var(--bar-min, 8px), ${(r * 100).toFixed(2)}%)` : '0');
}
let homeDay = ''; // 홈을 마지막으로 그린 날 (새벽 4시에 바뀜)
// 앱을 켜 둔 채 날이 바뀌면 어제의 할 일·복습 개수·D-n이 남아 있어서 다시 그림 (앱으로 돌아올 때 · 1분마다 · 탭을 누를 때)
// 다른 기기에서 받은 뒤: 홈·학습 계획·진도를 보고 있으면 바로 새로. 칸에 쓰는 중이면 두고 (나갈 때 그려짐)
function renderSynced() {
  const a = document.activeElement;
  if (['home', 'plan', 'days'].includes(current) && !(a && a.closest('#plan') && a.matches('input, select'))) renderHome();
}
function checkNewDay() {
  if (homeDay && homeDay !== dateStr() && ['home', 'days', 'plan'].includes(current)) renderHome();
}
function renderHome() {
  checkMainSwitch();
  renderTabs();
  syncSchedBtns();
  if (!words.length) return;
  homeDay = dateStr();
  const last = days[days.length - 1];
  if (!days.includes(settings.from)) settings.from = days[0];
  if (!days.includes(settings.to)) settings.to = last;
  // 새 DAY가 추가됐는데 끝 범위가 이전 마지막 DAY였다면 따라가게 함
  if (settings.lastMax != null && settings.to === settings.lastMax && last > settings.lastMax) settings.to = last;
  settings.lastMax = last;
  saveSettings();

  $('#day-from').value = settings.from;
  $('#day-to').value = settings.to;
  setSeg('#seg-kind', settings.kind);
  $('#opt-review-mix').checked = !!settings.reviewMix;
  setSeg('#seg-ko', settings.showKo ? 'show' : 'hide');
  setSeg('#seg-new', String(settings.newPerDay));
  dropOtherMemo(); // 다른 모드 진도·설정은 다른 화면(그 모드)에서 바뀌었을 수 있어서 홈을 그릴 때마다 다시 읽음
  renderTabs(); // 에이전트 탭 느낌표 (총정리 상의)
  $('#sweep-kinds').hidden = !sweepGoal() || !settings.exam || dateStr() >= settings.exam;
  setSeg('#seg-sweep-w', sweepKind('w'));
  setSeg('#seg-sweep-e', sweepKind('e'));
  setSeg('#seg-sweep-first', sweepFirst());
  setSeg('#seg-sweep-strict', sweepStrict());
  $('#row-sweep-strict').hidden = sweepKind('w') !== 'type'; // 단어 문제가 4지선다면 채점할 게 없음
  renderSweepEnd();
  $('#exam-date').value = settings.exam || '';
  // 시험일 옆 D-n, 목표일(에이전트가 켜져 있으면 에이전트 일정의 목표일을 보여 주고 바꾸면 거기에 맞춰 다시 짬)
  const dn = settings.exam ? daysBetween(dateStr(), settings.exam) : null;
  $('#exam-dn').textContent = dn == null ? '' : dn > 0 ? `D-${dn}` : dn === 0 ? 'D-day' : '지났어요';
  $('#exam-dn').hidden = dn == null;
  renderPlan(); // 에이전트 일정을 먼저 맞춘 뒤에 목표일 칸을 채움
  fillGoalInput($('#plan-goal-date'));
  $('#plan-goal-d').textContent = goalNote();
  $('#btn-goal-clear').hidden = !$('#plan-goal-date').value;

  const rw = scopeWords(); // 주 단어장의 범위
  let mastered = 0, wrong = 0;
  for (const w of rw) {
    const s = stats[w.id];
    if (isMastered(s)) mastered++;
    if (isWrongNote(s)) wrong++;
  }
  // 홈 진도 카드는 외운 수 하나만 크게. 범위 단어 수·배운 수는 학습 범위 카드에
  const num = n => n.toLocaleString('ko-KR');
  $('#prog-done').textContent = num(mastered);
  $('#prog-total').textContent = ` / ${num(rw.length)}`;
  $('#range-sum').textContent = `${num(rangeWords().length)}단어 중 ${num(rangeWords().filter(w => stats[w.id]).length)}개 배움`;
  renderRangeCard();
  $('#home-days-t').textContent = scopeBook() === BOOK_CSV ? 'DAY별 진도' : '단어책 DAY별 진도'; // 지도는 늘 책의 DAY
  barTo($('#range-bar'), rw.length ? mastered / rw.length : 0);
  $('#home-pet').innerHTML = dropOn() && document.documentElement.dataset.design !== 'pixel' ? '' : coachSvg('normal'); // 픽셀 디자인만 보임
  document.documentElement.style.setProperty('--done', rw.length ? (mastered / rw.length).toFixed(4) : 0); // 디자인이 씀 (단어 카드)
  // 홈의 학습 계획 요약 한 줄 (바꾸는 건 학습 계획 화면에서)
  const sumBox = $('#plan-sum');
  sumBox.innerHTML = '';
  const kn = k => (k === 'type' ? '직접 입력' : '4지선다');
  const sweepTxt = dateStr() === settings.exam ? '오늘 시험' : '총정리 중'; // 시험 당일은 총정리가 아님 (inSweep도 시험 전날까지)
  sumBox.append(el('b', 'plan-sum-range', scopeLabel().replace(/DAY /g, 'DAY\u00a0')), el('span', 'plan-sum-desc', inSweep() ? [
    `${inKeep() ? '시험 주간 · 감 유지' : '총정리 중'} · 시험 ${fmtDay(settings.exam)}`, `단어 ${kn(sweepKind('w'))}`, `예문 ${kn(sweepKind('e'))}`,
  ].join(' · ') : [
    settings.kind === 'type' ? '직접 입력' : '4지선다',
    ...(settings.reviewMix ? ['복습 섞어서'] : []),
    ...(!WORD && !settings.showKo ? ['해석 가림'] : []),
    ...(!mainIsCsv() ? [`주 단어장 ${bookName(mainBook())}`, mainSpansNow()[0].to ? `${shortDay(mainSpansNow()[0].to)}까지 단어책 쉼` : '단어책 쉼'] : coachActive()
      ? (dateStr() < goalDate() ? [`에이전트 · 새 단어 ${todayNewTarget()}`, `${fmtDay(lastLearnDay())}까지`] : [`에이전트 · ${sweepTxt}`])
      : [settings.newPerDay ? `새 단어 ${settings.newPerDay}` : '새 단어 쉬는 중', ...(!sweepOn() ? [] : dateStr() < goalDate() ? [`${fmtDay(addDays(goalDate(), -1))}까지`] : [sweepTxt])]),
  ].join(' · ')));
  $('#wrong-count').textContent = wrong || '';
  $('#btn-wrong').disabled = !wrong || $('#range-practice').classList.contains('dim');

  const grid = $('#day-grid');
  grid.innerHTML = '';
  // 보기 방식: 격자 · 줄 막대 · 잔디 (설정은 js/look.js, 제목 옆 버튼으로 바꿈)
  const useCards = railOn(); // '노선 카드'는 디자인 '노선도'에서만 (다른 디자인에선 버튼도 없음)
  $('#seg-days [data-v="card"]').hidden = !useCards;
  const view = LOOK.get().days === 'card' && !useCards ? 'grid' : LOOK.get().days;
  grid.className = 'days' + (view === 'grid' ? '' : ' ' + view);
  setSeg('#seg-days', view);
  $('#heat-legend').hidden = view !== 'heat';
  $('#days-title').textContent = view === 'card' ? '노선 카드' : 'DAY별 진도';
  grid.hidden = view === 'card';
  renderRailCards(view === 'card' ? railCards() : null);
  const from = Math.min(settings.from, settings.to), to = Math.max(settings.from, settings.to);
  let now = false;
  for (const d of days) {
    const dw = dayWords(d);
    let seen = 0, m = 0, wr = 0;
    for (const w of dw) { const s = stats[w.id]; if (s) seen++; if (isMastered(s)) m++; if (isWrongNote(s)) wr++; }
    const wrap = el('div', 'day-wrap');
    const b = el('button', 'day' + (d >= from && d <= to ? ' sel' : ''));
    const p = (seen + m) / (2 * dw.length || 1);
    b.classList.toggle('dense', p > .55);
    if (view === 'heat') b.style.setProperty('--p', p.toFixed(3));
    // 디자인 '노선도'의 칠해진 선 · 지금 역 (홈의 DAY 노선 renderHomeDays와 같은 셈)
    if (seen >= dw.length) b.classList.add('full'); else if (!now && d >= from && d <= to) { now = true; b.classList.add('now'); }
    b.append(el('b', null, view === 'heat' ? String(d) : `DAY ${d}`), el('span', 'muted', `${seen}/${dw.length}` + (wr ? ` · 다시 ${wr}` : '')));
    b.title = `학습 ${seen} · 암기 완료 ${m} · 다시 볼 것 ${wr}`;
    b.dataset.guide = guideWords(dw);
    // 막대: 학습한 단어는 연하게, 암기 완료(14일 간격까지 올라간 단어)는 진하게
    const bar = el('div', 'bar two');
    const fs = el('div', 'bar-fill seen');
    barTo(fs, seen / dw.length);
    const f = el('div', 'bar-fill');
    barTo(f, m / dw.length);
    bar.append(fs, f);
    b.appendChild(bar);
    if (!seen) b.classList.add('none'); // 아직 안 배운 DAY
    if (d === soloDay) b.classList.add('solo');
    // 누르면 그 DAY 단어장 · 왼쪽으로 밀면 유반의어 테스트 · 오른쪽으로 밀면 그 DAY 학습
    const study = el('div', 'swipe-bg study'), synBg = el('div', 'swipe-bg syn');
    study.appendChild(el('span', null, '학습'));
    synBg.appendChild(el('span', null, '유반의어'));
    wrap.append(study, synBg, b);
    b.setAttribute('aria-label', `DAY ${d} 단어장 (왼쪽으로 밀면 유반의어, 오른쪽으로 밀면 학습)`);
    attachSwipe(b, wrap, { onTap: () => openDayBook(d), onLeft: () => startSynSession(d), onRight: () => startDayStudy(d) });
    grid.appendChild(wrap);
  }
  swipeHintOnce(grid);
  renderHomeDays(from, to);

  renderResume();
  applyView();
  renderSweepHome();
}

// 아이패드·넓은 화면 홈의 DAY별 진도 (폰은 CSS로 숨김): 학습 범위 DAY만 잔디 칸으로. 진할수록 많이 외움 (진도 탭 잔디와 같은 셈)
// 폰 배치를 그대로 늘리면 아이패드 홈 아래 절반이 비어서 넣음 (2026-12-16 사용자 요청)
// 안내어: 사전 쪽 위에 적힌 그 쪽의 첫 낱말 – 끝 낱말 (디자인 '사전'이 data-guide로 보여 줌)
const guideWords = ws => (ws.length ? `${ws[0].word} – ${ws[ws.length - 1].word}` : '');
function renderHomeDays(from, to) {
  const box = $('#home-days-grid');
  if (!box) return;
  box.innerHTML = '';
  $('#card-today .today-head').dataset.guide = '';
  let now = false; // 지금 배우는 DAY = 범위에서 다 안 배운 첫 DAY
  for (const d of days) {
    if (d < from || d > to) continue;
    const dw = dayWords(d);
    let seen = 0, m = 0;
    for (const w of dw) { const s = stats[w.id]; if (s) seen++; if (isMastered(s)) m++; }
    const p = (seen + m) / (2 * dw.length || 1);
    const b = el('button', 'hd-day' + (p > .55 ? ' dense' : '') + (d === soloDay ? ' solo' : ''), String(d));
    b.type = 'button';
    b.style.setProperty('--p', p.toFixed(3));
    if (seen >= dw.length) b.classList.add('full'); else if (!now) { now = true; b.classList.add('now'); $('#card-today .today-head').dataset.guide = guideWords(dw); }
    // 디자인 '사전'에서만 보이는 반원: 본 만큼(결) · 외운 만큼(먹)을 각도로
    const arc = el('span', 'hd-arc'), as = el('i', 'seen'), am = el('i');
    as.style.setProperty('--v', (seen / (dw.length || 1)).toFixed(3));
    am.style.setProperty('--v', (m / (dw.length || 1)).toFixed(3));
    arc.append(as, am);
    b.appendChild(arc);
    b.title = `DAY ${d} · 학습 ${seen}/${dw.length} · 암기 완료 ${m}`;
    b.setAttribute('aria-label', `DAY ${d} 단어장 (학습 ${seen}/${dw.length})`);
    b.addEventListener('click', () => openDayBook(d));
    box.appendChild(b);
  }
}

// 이어서 학습하기: 하던 학습이 오늘 카드의 그 학습(오늘의 학습 · 오늘의 복습)이면 카드를 따로 두지 않고 오늘 카드 안에
// 'n/m 완료' 막대를 넣고 '시작'을 '이어하기'로 (예전엔 같은 학습이 위아래 두 카드로 나왔음, 2026-12-16 사용자 요청).
// 오늘 카드를 누르면 startSession이 같은 학습은 이어서 함. 다른 학습(DAY · 단어장 · 다시 볼 단어…)이면 예전처럼 따로 카드
function renderResume() {
  const saved = load(KEY.session, null);
  const rc = $('#resume-card'), card = $('#card-today');
  const live = !!(saved && saved.queue && saved.pos < saved.queue.length && saved.date === dateStr());
  const stage = card.dataset.stage;
  const scoped = live && (saved.mode === 'today' || (saved.mode === 'review' && !saved.both)); // 주 단어장·범위를 따라 고른 학습
  const other = scoped && !sameScope(saved.scope); // 그 뒤에 주 단어장·범위를 바꿈: 오늘 카드는 새 단어장 것, 하던 건 따로 이어하기
  const same = live && !other && saved.pos > 0 && card.classList.contains('go')
    && ((saved.mode === 'today' && stage === 'learn') || (saved.mode === 'review' && stage === 'review' && !inSweep() && !saved.part));
  rc.hidden = !live || same || (other && !saved.pos);
  card.classList.toggle('resuming', same);
  const box = $(`#stage-${stage === 'review' ? 'review' : 'learn'}`);
  $('#today-resume')?.remove();
  for (const g of card.querySelectorAll('.today-go')) g.firstChild.textContent = '시작';
  if (same) {
    const tr = el('div', 'today-resume');
    tr.id = 'today-resume';
    const bar = el('div', 'bar'), f = el('div', 'bar-fill');
    bar.appendChild(f);
    tr.append(bar, el('span', 'nobr', `${saved.done.length}/${saved.total} 완료`));
    box.querySelector('.go-row').after(tr);
    barTo(f, saved.done.length / Math.max(1, saved.total));
    box.querySelector('.today-go').firstChild.textContent = '이어하기';
    const btn = box.querySelector('.stretch');
    btn.textContent = btn.textContent.replace('시작', '이어하기');
  } else if (live) {
    // 좁으면 '학습 이름'과 '몇 개 완료' 사이에서만 줄이 바뀌게 (낱말 중간 '완/료'에서 갈리지 않게)
    const info = $('#resume-info');
    info.innerHTML = '';
    info.append(saved.label, ' · ', el('span', 'nobr', `${saved.done.length}/${saved.total} 완료`));
  }
}

// ---------- 총정리 홈 ----------
// 총정리 기간(inSweep)엔 홈이 셋: 총정리 홈(기본, 두 모드를 같이 보는 총정리라 어느 모드에도 속하지 않음) · 예문 홈 · 단어 홈.
// 총정리 홈에선 위 모드 전환이 둘 다 안 눌려 있고, 모드를 누르면 그 모드 홈으로(?v=mode). 아래 탭·옆 메뉴의 홈은 총정리 홈으로.
// 모드 홈엔 오늘 카드 대신 '총정리 기간이에요' 띠(누르면 총정리 홈)와 그 모드의 다시 볼 단어·범위 연습·암기 완료가 남음.
// 총정리 기간이 아니면 예전 그대로 (html.sweep-on · data-view="sweep"은 style.css에서 씀, index.html 머리가 첫 화면 전에 짐작)
let modeHome = /[?&]v=mode(&|$)/.test(location.search);
let kindsHome = null; // 학습 계획 화면에서 '총정리 문제' 칸이 원래 있던 자리 (총정리 홈에선 총정리 계획 카드로 옮김)
function applyView() {
  const root = document.documentElement, on = inSweep();
  root.classList.toggle('sweep-on', on);
  if (on && !modeHome) root.dataset.view = 'sweep'; else delete root.dataset.view;
  // 시험 주간 · 감 유지: 불 색 대신 차분한 색, 이름도 '시험 주간' (style.css의 data-phase="keep")
  const keep = on && inKeep();
  if (keep) root.dataset.phase = 'keep'; else delete root.dataset.phase;
  $('.sw-title').textContent = keep ? '시험 주간' : '총정리';
  if (window.vocaNav) window.vocaNav.sync();
  try { if (on) localStorage.setItem('voca.sweep.span', `${sweepGoal()}|${settings.exam}`); else localStorage.removeItem('voca.sweep.span'); } catch {}
  placeSweepKinds();
}
function placeSweepKinds() {
  const k = $('#sweep-kinds'), slot = $('#swp-kinds-slot');
  if (!kindsHome) kindsHome = { parent: k.parentNode, next: k.nextSibling };
  const home = document.documentElement.dataset.view === 'sweep' && current !== 'plan';
  if (home && k.parentNode !== slot) slot.appendChild(k);
  else if (!home && k.parentNode === slot) kindsHome.parent.insertBefore(k, kindsHome.next);
}
// 'sweep' = 총정리 홈, 'mode' = 지금 페이지 모드의 홈 (주소에 v=mode를 남겨서 새로고침해도 그대로)
function setHomeView(v) {
  modeHome = v === 'mode';
  try {
    const u = new URL(location.href);
    if (modeHome) u.searchParams.set('v', 'mode'); else u.searchParams.delete('v');
    history.replaceState(history.state, '', u);
  } catch {}
  renderHome();
  if (current === 'home') window.scrollTo({ top: 0 });
}
function renderSweepHome() {
  const view = document.documentElement.dataset.view === 'sweep';
  if (!inSweep()) return;
  const ex = settings.exam, L = daysBetween(dateStr(), ex), keep = inKeep(), until = sweepUntil();
  $('#sweep-banner-title').textContent = keep ? '시험 주간이에요' : '총정리 기간이에요';
  $('#sweep-banner-sub').textContent = keep ? `시험까지 ${L}일 · 오늘 감 유지는 홈에서` : `시험까지 ${L}일 · 오늘 몫은 총정리 홈에서`;
  if (!view) return;
  const sp = sweepPick(), g = sweepGoal();
  const lo = Math.min(settings.from, settings.to), hi = Math.max(settings.from, settings.to);
  const rw = rangeWords();
  $('#swp-range').textContent = `${lo === hi ? `DAY ${lo}` : `DAY ${lo}~${hi}`} · ${rw.length.toLocaleString('ko-KR')}단어`;
  $('#swp-exam').textContent = `${fmtDay(ex)} (${weekday(ex)}) · ${L > 0 ? `D-${L}` : 'D-day'}`;
  const D = Math.max(1, studyDays(g, until, restNow())), L1 = lapOneDays(D, cleanSweepKind(settings.sweepKind).lap1);
  $('#swp-span').textContent = `${fmtDay(g)} ~ ${fmtDay(addDays(until, -1))}` + (keep ? ' · 끝남' : L1 < D ? ` · 한 바퀴 ${L1}일 + 약한 단어 ${D - L1}일` : ` · ${D}일 동안 한 바퀴`);
  $('#swp-keep-row').hidden = until >= ex;
  $('#btn-swp-fix').hidden = !(sp && sp.phase === 'final');
  if (until < ex) $('#swp-keep').textContent = `${fmtDay(until)} ~ ${fmtDay(addDays(ex, -1))} · 감 유지`;
  // 약한 단어: 그 모드 단계가 WEAK_STAGE 아래이거나 그 모드로 안 배운 단어 (core.js pickBothSweep의 2바퀴와 같은 기준)
  const weak = s => { const t = normalizeStat(s); return !t || (!t.g && (t.st || 0) < WEAK_STAGE); };
  const W = statsOf('w'), E = statsOf('e');
  let nw = 0, ne = 0, n = 0;
  for (const w of rw) { const a = weak(W[w.id]), b = weak(E[w.id]); if (a) nw++; if (b) ne++; if (a || b) n++; }
  $('#sww-n').textContent = n.toLocaleString('ko-KR');
  $('#sww-of').textContent = ` / ${rw.length.toLocaleString('ko-KR')}`;
  const split = $('#sww-split');
  split.innerHTML = '';
  split.append(el('span', null, `단어 → 뜻 ${nw}`), el('span', null, `예문 빈칸 ${ne}`));
  $('#sww-note').textContent = !n ? '약한 단어가 없어요. 이대로 시험까지!'
    : keep ? `시험 주간엔 이 단어들을 약한 것부터 하루 ${KEEP_SIZE}개쯤 봐요. 맞히면 빠져요`
    : sp && sp.lap === 2 ? '지금은 2바퀴: 약한 단어만 약한 쪽 문제로 한 번 더 봐요. 맞히면 빠져요'
      : sp && sp.lap2Start ? `${fmtDay(sp.lap2Start)}부터 2바퀴에서 이 단어들만 한 번 더 봐요. 그 전에 맞히면 빠져요`
        : '맞혀서 단계가 오르면 빠져요';
}

// DAY 박스 오른쪽으로 밀기: 오늘 카드가 그 DAY만 학습하는 카드로 (예전에 누르면 하던 것)
function startDayStudy(d) {
  soloDay = d;
  if (current !== 'home') { goHome(); return; }
  renderHome();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
// DAY 박스 누르기: 그 DAY 단어장 (단어장의 DAY 고르기는 건드리지 않고 이번에만)
let bookOnly = null;
function openDayBook(d) {
  if (inMyBook()) { ui.book = BOOK_CSV; save(UI_KEY, ui); }
  bookOnly = d;
  bookQuery = ''; $('#book-search').value = '';
  listFilter = 'all';
  show('list');
  renderList(true);
}

// 옆으로 밀기: 밀면 뒤에 색 띠가 드러나고, 박스 폭의 30% 넘게 밀었다 놓거나 휙 튕기면 실행. 위아래로 움직이면 그냥 스크롤
// - 손가락이 6px 움직였을 때 가로가 세로보다 크면 밀기로 봄 (엄지로 밀면 비스듬히 움직여서, 너무 엄격하면 자꾸 스크롤로 빠짐)
// - 거리가 모자라도 빠르게 튕기면(0.45px/ms 넘게, 20px 넘게) 실행
function attachSwipe(card, wrap, { onTap, onLeft, onRight }) {
  let x0 = 0, y0 = 0, dx = 0, mode = null, pid = null, moved = false, trail = [];
  const limit = () => card.offsetWidth * 0.72;
  const th = () => Math.max(32, card.offsetWidth * 0.3);
  const reset = () => {
    wrap.classList.remove('dragging');
    card.style.transform = '';
    clearTimeout(reset.t);
    reset.t = setTimeout(() => wrap.classList.remove('to-left', 'to-right', 'armed'), 230);
  };
  // 손을 떼기 전 100ms 동안 움직인 속도 (px/ms, 부호 있음). 시각은 이벤트가 생긴 때(e.timeStamp)로
  const speed = now => {
    const recent = trail.filter(p => now - p.t <= 100);
    if (recent.length < 2) return 0;
    const a = recent[0], b = recent[recent.length - 1];
    return b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;
  };
  card.addEventListener('pointerdown', e => {
    if (e.button !== 0 || mode === 'drag') return; // 밀고 있는 중의 두 번째 손가락만 무시 (남은 상태는 새로 시작)
    x0 = e.clientX; y0 = e.clientY; dx = 0; mode = 'wait'; pid = e.pointerId; moved = false;
    trail = [{ x: e.clientX, t: e.timeStamp }];
  });
  card.addEventListener('pointermove', e => {
    if (e.pointerId !== pid || !mode) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (mode === 'wait') {
      if (Math.hypot(mx, my) < 6) return;
      if (Math.abs(mx) < Math.abs(my)) { mode = null; return; } // 세로 → 스크롤
      mode = 'drag'; moved = true;
      try { card.setPointerCapture(pid); } catch {}
      clearTimeout(reset.t);
      wrap.classList.add('dragging');
    }
    trail.push({ x: e.clientX, t: e.timeStamp });
    if (trail.length > 12) trail.shift();
    dx = Math.max(-limit(), Math.min(limit(), e.clientX - x0));
    card.style.transform = `translateX(${dx}px)`;
    wrap.classList.toggle('to-left', dx < 0);
    wrap.classList.toggle('to-right', dx > 0);
    const armed = Math.abs(dx) >= th();
    if (armed && !wrap.classList.contains('armed') && navigator.vibrate) navigator.vibrate(8);
    wrap.classList.toggle('armed', armed);
  });
  const end = e => {
    if (e.pointerId !== pid) return;
    const was = mode;
    mode = null; pid = null;
    if (was !== 'drag') return;
    const v = speed(e.timeStamp);
    const flick = Math.abs(dx) >= 20 && Math.abs(v) >= 0.45 && Math.sign(v) === Math.sign(dx);
    const fire = e.type === 'pointerup' && (Math.abs(dx) >= th() || flick) ? (dx < 0 ? onLeft : onRight) : null;
    reset();
    if (fire) { ui.swiped = true; save(UI_KEY, ui); $('#toast').hidden = true; setTimeout(fire, 170); }
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
  card.addEventListener('lostpointercapture', end);
  card.addEventListener('click', e => {
    if (moved) { moved = false; e.preventDefault(); return; } // 밀고 난 뒤 생기는 클릭은 무시
    onTap();
  });
}

// 처음 몇 번은 DAY 박스가 화면에 보일 때 하나를 살짝 좌우로 흔들어서 밀 수 있다는 걸 보여 줌 (한 번이라도 밀어 보면 그만)
let swipeHinted = false, swipeIO = null; // 홈을 다시 그리면 박스도 새로 생기니 그때마다 새로 지켜봄
function swipeHintOnce(grid) {
  if (swipeIO) { swipeIO.disconnect(); swipeIO = null; }
  if (swipeHinted || ui.swiped || (ui.swipeHints || 0) >= 3 || !('IntersectionObserver' in window)) return;
  const first = grid.querySelector('.day-wrap .day.sel') || grid.querySelector('.day-wrap .day');
  if (!first) return;
  const io = swipeIO = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting) || current !== 'home' || ui.swiped || swipeHinted) return;
    io.disconnect();
    swipeHinted = true;
    const wrap = first.parentElement;
    if (!wrap || !wrap.isConnected) return;
    ui.swipeHints = (ui.swipeHints || 0) + 1;
    save(UI_KEY, ui);
    setTimeout(() => {
      if (current !== 'home' || ui.swiped) return;
      wrap.classList.add('hinting');
      setTimeout(() => wrap.classList.remove('hinting'), 2000);
      toast('DAY 박스 · 누르면 단어장\n← 밀면 유반의어 · 밀면 학습 →', 3800);
    }, 500);
  }, { threshold: 0.9 });
  io.observe(first.parentElement);
}

// ---------- 단어 에이전트 ----------
// 시험일만 알려 주면 남은 날을 '새 단어를 배우는 날'과 '범위 전체를 훑는 날'로 나눠 목표일과 하루 분량을 정하고(core.js coachPlan),
// 매일 남은 단어 ÷ 목표일까지 남은 날로 오늘 몫을 다시 계산함. 홈 맨 위에서 고른 에이전트 캐릭터가 말로 알려 줌. 설정에서 끌 수 있음
const fmtDay = d => { const [, m, dd] = String(d || '').split('-'); return m ? `${+m}월 ${+dd}일` : ''; };
const leftNew = () => rangeWords().filter(w => !stats[w.id]).length;
// 목표일(coachGoal)은 총정리를 시작하는 날이라 새 단어를 보는 마지막 날은 그 전날
const lastLearnDay = () => addDays(settings.coachGoal, -1);
// 쉬는 요일은 다른 모드에서 바뀔 수 있어서(두 모드가 같이 씀) 있을 때만 붙임 (없으면 예전 열쇠 그대로라 일정을 괜히 다시 짜지 않음)
// 주 단어장 기간도 넣음(정해 두면 그 기간은 단어책을 쉬어서 일정을 다시 짬). 기간이 없으면 예전 열쇠 그대로
const mainKey = () => { const c = cfg(); return c.main || c.mains.length ? `|m${c.main}>${c.mains.map(e => `${e.d}:${e.b}`).join(',')}` : ''; };
const coachKeyNow = () => { const r = cleanRest(settings.coachRest); return [settings.exam, Math.min(settings.from, settings.to), Math.max(settings.from, settings.to)].join('|') + (r.length ? `|r${r.join('')}` : '') + (planEnd() < settings.exam ? `|e${planEnd()}` : '') + mainKey(); };
// 오늘 배울 새 단어 수: (남은 새 단어 + 오늘 이미 배운 수) ÷ 목표일까지 남은 날. 밀리면 늘고 앞서가면 줄어듦
// 쉬는 요일이 있으면 쉬는 날은 0개, 공부하는 날로만 나눔
// 하루 개수를 고정했으면(coachFix) 그 개수 그대로. 마지막 날만 남는 단어에 맞춤 (그 개수로 모자라게 되면 남은 날에 고르게)
function coachDaily() {
  const today = dateStr(), goal = settings.coachGoal, rest = withPause(restNow(), pauseDays(today, goal || today)); // 단어책을 쉬는 날은 빼고 나눔
  if (!goal || today >= goal || isRestDay(today, rest)) return 0;
  const left = leftNew() + newToday();
  // 오늘 개수를 딱 정했으면 그 개수 (남은 새 단어까지)
  const pin = pinOf(today, rest);
  if (pin != null) return Math.min(pin, left);
  if (settings.coachFix) { const p = coachPlanNow(); if (p && p.fix) return p.todayNew; }
  // 남은 새 단어에서 뒤에 개수를 정한 날 몫을 빼고, 정하지 않은 날의 공부량 무게로 나눈 오늘 몫
  // (정한 날이 없으면 남은 공부하는 날 수로 나눈 것과 같음. core.js dayForecast와 같은 셈)
  const free = Math.max(0, left - Math.min(left, pinSum(addDays(today, 1), goal, rest)));
  return Math.ceil(free * dayWeight(today, rest) / Math.max(0.01, freeWeightBetween(today, goal, rest)) - 1e-9);
}
// 쉬는 요일 (에이전트가 켜져 있을 때만 씀)
// 쉬는 요일(에이전트가 켜져 있을 때만) + 날마다 공부량(에이전트가 꺼져 있어도: 에이전트와 정한 걸 하루 새 단어 수·총정리 몫에 씀)
const restNow = () => withLoads(coachActive() ? settings.coachRest : [], loadsNow());
const restLabel = rest => (rest.length ? rest.map(i => WEEKDAY[i]).join('·') + '요일' : '');
// 일정 짜기. byUser: 사람이 시킨 것(켜기, 다시 짜기, 시험일 바꾸기)이면 다른 기기에도 이 일정이 가게 설정 바꾼 시각을 올림
// 배우는 날 + 총정리 날이 끝나는 날: 총정리를 일찍 끝내기로 했으면(sweepKind.end) 그다음 날, 아니면 시험일. 그 뒤는 감 유지라 에이전트 일정은 여기까지로 나눔
const planEnd = () => { const sk = cleanSweepKind(settings.sweepKind), ex = settings.exam; return sk.end && ex && sk.endExam === ex && sk.end < addDays(ex, -1) ? addDays(sk.end, 1) : ex; };
const coachPlanFor = (review, rest = restNow(), fix = 0, tail = '') => coachPlan({ today: dateStr(), exam: planEnd(), total: rangeWords().length, remaining: leftNew() + newToday(), review, rest, fix, tail, pause: pauseDays(dateStr(), planEnd()) });
// 지금 설정대로의 일정 (복습 날 수를 정했거나, 하루 개수를 고정했거나, 에이전트에게 맡겼거나)
const coachPlanNow = () => coachPlanFor(settings.coachReview || 0, restNow(), settings.coachFix || 0, settings.coachTail || '');
function planCoach(byUser) {
  const p = coachPlanNow();
  if (!p) return null;
  Object.assign(settings, { coachGoal: p.goal, coachBase: p.perDay, coachKey: coachKeyNow() });
  if (byUser) settings.prefsAt = Date.now();
  saveSettings();
  if (byUser) sync.soon();
  return p;
}
// 일정이 지금 상황과 안 맞으면 다시 짬: 처음이거나, 시험일·범위가 바뀌었거나, 목표일이 됐는데 새 단어가 남았을 때
let coachMoved = false; // 목표일이 지나 일정을 미뤘다는 걸 말해 주려고
function ensureCoachPlan() {
  if (!coachActive() || !words.length) return;
  const today = dateStr(), g = settings.coachGoal, left = leftNew();
  // 총정리를 이미 시작했으면(첫날을 고정해 둠) 남은 새 단어가 있어도 목표일을 뒤로 미루지 않음. 예전엔 총정리 둘째 날에
  // 새 단어가 남았다고 다시 짜서 총정리 첫날이 '오늘'로 밀리고 어제 한 총정리가 안 쳐졌음 (2026-11-29 사용자 신고)
  const sk = cleanSweepKind(settings.sweepKind);
  if (sk.start && sk.startExam === settings.exam && sk.start <= today) {
    if (settings.coachKey !== coachKeyNow()) planCoach(false);
    if (settings.coachGoal !== sk.start) { settings.coachGoal = sk.start; saveSettings(); }
    return;
  }
  if (settings.coachKey !== coachKeyNow() || !g || g > settings.exam) { planCoach(false); return; }
  // 하루 개수를 고정했으면 목표일이 진도를 따라 움직임 (덜 하면 뒤로, 더 하면 앞으로)
  if (settings.coachFix && left > 0) { const p = coachPlanNow(); if (p && p.goal !== g) planCoach(false); return; }
  // 목표일이 됐는데 새 단어가 남았으면 미룸. 단, 시험 전까지 단어책을 쉬기로 한 일정(주 단어장 기간)이면 미루지 않고 총정리를 시작함
  if (today >= g && left > 0) { const p = coachPlanNow(); if (p && p.paused) return; planCoach(false); coachMoved = true; return; }
  // 새 단어를 일찍 다 끝냈으면(오늘 끝낸 날은 빼고) 오늘부터 전체 훑기
  if (today < g && !left && !newToday()) { settings.coachGoal = today; saveSettings(); }
}
// 에이전트 켜고 끄기. 예문·단어 모드가 같이 씀(시험일처럼): 다른 모드 설정에도 적어 두면 그 모드를 열 때 제 진도로 일정을 짬
function setCoach(on) {
  settings.coach = !!on;
  settings.prefsAt = Date.now();
  ui.coachAsked = true;
  save(UI_KEY, ui);
  const o = load(OTHER_P + 'settings.v1', {});
  o.coach = settings.coach;
  save(OTHER_P + 'settings.v1', o);
  if (on && coachActive()) planCoach(true); else { saveSettings(); sync.soon(); }
  coachMoved = false;
  if (current === 'settings') renderSrs();
  renderHome();
}

// 에이전트 캐릭터 (js/coach-art.js의 48×48 도트 그림, 코드로 찍음): 고양이·햄스터·부엉이·슬라임 가운데 고름. 기기에 저장(ui.coachChar, 고른 때 ui.coachCharAt), 두 모드가 같이 씀.
// 동기화를 켰으면 더 최근에 고른 쪽으로 다른 기기와 맞춰짐(Gist의 voca-marks.json)
// 기분: normal 기본 · happy 기쁨(정답) · worry 걱정(오답) · sleep 졸림 · cheer 응원
const COACH_MOOD = { normal: 'idle', happy: 'correct', worry: 'wrong', sleep: 'sleepy', cheer: 'cheer' };
// 일반 · 네온을 뺀 디자인에서는 고른 동물 대신 방울 하나 (js/agent-drop.js). 고른 동물(ui.coachChar)은 그대로 남아서 다른 디자인으로 바꾸면 다시 나옴
const dropOn = () => document.documentElement.classList.contains('drop-on');
const coachChar = () => (dropOn() ? 'drop' : COACH_NAMES[ui.coachChar] ? ui.coachChar : 'cat');
const coachTitle = () => (dropOn() ? '방울' : `${COACH_NAMES[coachChar()]} 에이전트`);
// 방울 파일은 방울이 나오는 디자인일 때만 불러옴. 못 불러오면(오프라인 첫 실행 등) 그림(dropSvg) 그대로
let dropMod = null, dropLoading = null;
function loadDrop() {
  dropLoading = dropLoading || import('./agent-drop.js').then(m => (dropMod = m)).catch(e => { console.warn(e); dropLoading = null; return null; });
  return dropLoading;
}
// 에이전트 탭의 방울에게 시킴. 이 탭을 보고 있고 다 불러왔을 때만
const drop = () => (dropOn() && current === 'coach' ? dropMod : null);
// 작은 자리(정답 시트 · 결과 · 상의 창 · 사용법): 그림을 넣고, 준비되면 같은 자리에 진짜 방울
function putCoach(host, mood = 'normal', act = '') {
  host.innerHTML = coachSvg(mood);
  if (!dropOn()) return;
  const pic = host.firstChild;
  // 화면이 다 열린 다음 장면에 (칸 크기를 재야 함)
  const go = m => { if (m) requestAnimationFrame(() => { if (pic.isConnected) m.small(host, mood, act); }); };
  if (dropMod) go(dropMod); else loadDrop().then(go);
}
// 방울 그림: 방울을 불러오는 동안, 3D를 못 그리는 기기에서
let dropSvgN = 0;
function dropSvg(mood) {
  if (document.documentElement.dataset.design === 'pixel') return `<svg class="buddy-svg drop-svg dot" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${dropRects(mood)}</svg>`;
  const look = getComputedStyle(document.documentElement).getPropertyValue('--drop-look').trim(); // 디자인에 맞춘 방울이면 그림도 같은 재료로
  const id = `dr${++dropSvgN}`, ink = 'fill="none" stroke="#0e1836" stroke-width="2" stroke-linecap="round"';
  const eye = x => (mood === 'happy' ? `<path d="M${x - 3} 30q3-4 6 0" ${ink}/>` : mood === 'sleep' ? `<path d="M${x - 3} 29q3 3 6 0" ${ink}/>`
    : `<ellipse cx="${x}" cy="29" rx="${mood === 'cheer' ? 3 : 2.6}" ry="${mood === 'cheer' ? 4.2 : 3.6}" fill="#0e1836"/><circle cx="${x - .9}" cy="27.6" r="1" fill="#fff"/>`);
  const brow = mood === 'worry' ? `<path d="M15 24.5l5-2M33 24.5l-5-2" ${ink}/>` : '';
  const body = mood === 'sleep' ? 'M4 35c0-10 9-17 20-17s20 7 20 17c0 6-8 9-20 9S4 41 4 35z' : 'M5 28C5 16 13 8 24 8s19 8 19 20c0 11-7 16-19 16S5 39 5 28z';
  const at = (k, x, y) => `transform="translate(${x} ${y}) scale(${k})"`, low = mood === 'sleep' ? 6 : 0;
  const art = {
    paper: () => `<path class="a" d="${body}"/><path class="b" d="${body}" ${at(.8, 5.6, 5)}/><path class="c" d="${body}" ${at(.52, 14, 16 + low * .4)}/><path class="w" d="M11 ${17 + low}l8-5 2.6 4-8 5z"/>`,
    pen: () => `<path class="w" d="${body}" stroke="var(--drop-ink)" stroke-width="1.8"/><g fill="none" stroke="var(--drop-ink)" stroke-width=".9" stroke-linecap="round">${low ? '<path d="M8 33c1-7 8-11.5 16-11.5M11 32c1.5-5 7-7.5 13-7.5M34 40c4-1 6-3 6-5"/>' : '<path d="M8.5 31C7.5 19 15 11.5 25 11.5M11.5 30C11 21 16.5 14.5 25 14.5M14.5 28.5C14.5 22 19 17.5 25 17.5M34 39.5c4-2 6-6 6-11"/>'}</g>`,
    station: () => `<path class="w" d="${body}" stroke="var(--drop-out)" stroke-width="5" ${at(.88, 2.9, 3.4)}/>`,
  }[look];
  if (art) return `<svg class="buddy-svg drop-svg ${look}" viewBox="0 0 48 48" aria-hidden="true">${art()}${eye(18)}${eye(30)}${brow}</svg>`;
  return `<svg class="buddy-svg drop-svg" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="${id}" cx=".62" cy=".78" r=".85"><stop offset="0" class="d1"/><stop offset=".55" class="d2"/><stop offset="1" class="d3"/></radialGradient></defs><path d="${body}" fill="url(#${id})"/><path d="M14 ${mood === 'sleep' ? 23 : 18}q3-5 9-5.5-1 4-5 6z" fill="#fff" opacity=".92"/>${eye(18)}${eye(30)}${brow}</svg>`;
}
const coachSvgCache = new Map();
function coachSvg(mood = 'normal', char = coachChar()) {
  if (char === 'drop') return dropSvg(mood);
  // 네온 테마면 옷을 입음(고양이 후드·헤드폰 · 햄스터 야구 점퍼·머리띠 · 부엉이 안경·가디건 · 슬라임 속빛·담요).
  // 빛나는 칸은 n1(모드 주색) · n2(모드 보조색) 클래스라 CSS가 예문·단어 모드 색으로 칠함 (style.css .buddy-svg .n1)
  const neon = document.documentElement.dataset.skin === 'neon';
  const key = `${char}|${mood}|${neon ? 'neon' : ''}`;
  if (coachSvgCache.has(key)) return coachSvgCache.get(key);
  const r = coachRects(char, COACH_MOOD[mood] || 'idle', neon);
  let out = '<svg class="buddy-svg" viewBox="0 0 48 48" shape-rendering="crispEdges" aria-hidden="true" overflow="visible">';
  if (r.glow) out += '<defs><filter id="coach-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="0.9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
  out += r.base;
  if (r.glow) out += `<g filter="url(#coach-glow)">${r.glow}</g>`;
  if (r.blink) out += `<g class="buddy-blink">${r.blink}</g>`; // 평소 표정: 가끔 눈 깜빡임 (style.css)
  out += '</svg>';
  coachSvgCache.set(key, out);
  return out;
}

// 에이전트 고르기 창: 처음 켤 때 뜨고, 설정에서 언제든 바꿀 수 있음. 고르면 캐릭터 이름, 취소면 null
// 에이전트 고르기 창. 처음 켤 때와 에이전트 탭에서 바꿀 때 같이 씀
function pickCoach({ change = false } = {}) {
  const d = $('#coach-pick'), box = $('#cp-choices');
  $('#cp-title').textContent = change ? '에이전트 바꾸기' : '함께할 에이전트를 골라 주세요';
  $('#cp-desc').textContent = change ? '진도와 이야기는 그대로예요. 말투와 그림만 바뀌어요.' : '에이전트 탭 위 에이전트를 누르면 언제든 바꿀 수 있어요.';
  let cur = coachChar();
  const draw = () => {
    box.innerHTML = '';
    for (const c of COACH_LIST) {
      const b = el('button', 'coach-choice' + (c === cur ? ' on' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', c === cur);
      b.innerHTML = coachSvg(c === cur ? 'cheer' : 'normal', c);
      b.appendChild(el('span', null, COACH_NAMES[c]));
      b.addEventListener('click', () => { cur = c; draw(); });
      box.appendChild(b);
    }
    $('#cp-bio').textContent = COACH_BIO[cur] || '';
  };
  draw();
  d.hidden = false;
  return new Promise(resolve => {
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(cur); } };
    const close = () => { d.hidden = true; d.onclick = null; document.removeEventListener('keydown', key, true); };
    const done = v => { close(); modalDone(() => resolve(v)); };
    modalOpen(() => { close(); resolve(null); });
    $('#cp-ok').onclick = () => done(cur);
    $('#cp-cancel').onclick = () => done(null);
    d.onclick = e => { if (e.target === d) done(null); };
    document.addEventListener('keydown', key, true);
  });
}
async function changeCoach() {
  if (dropOn()) return; // 방울은 하나뿐
  const c = await pickCoach({ change: true });
  if (c && c !== coachChar()) { setCoachChar(c); toast(`${COACH_NAMES[c]} 에이전트로 바꿨어요`); }
}
function setCoachChar(c) {
  ui.coachChar = c;
  ui.coachCharAt = Date.now();
  save(UI_KEY, ui);
  sync.soon();
  if (current === 'settings') renderSrs();
  $('#cc-name').textContent = coachTitle(); // 이야기하다가 바꿨을 때도 바로
  renderCoach();
}
// 스위치·'켜기' 버튼: 처음 켤 땐 에이전트부터 고름 (취소하면 안 켬)
async function toggleCoach(on) {
  if (on && !dropOn() && !COACH_NAMES[ui.coachChar]) {
    const c = await pickCoach();
    if (!c) { renderPlan(); if (current === 'settings') renderSrs(); return; } // 스위치를 원래대로
    ui.coachChar = c;
    ui.coachCharAt = Date.now();
    save(UI_KEY, ui);
  }
  setCoach(on);
}
// 정답 시트 한쪽에서 에이전트가 맞았는지 틀렸는지 같이 반응 (에이전트가 켜져 있을 때만)
function setFbCoach(state) {
  const box = $('#fb-coach');
  box.hidden = !settings.coach;
  if (settings.coach) putCoach(box, state === 'ok' ? 'happy' : state === 'bad' ? 'worry' : 'normal', state === 'ok' ? 'hop' : state === 'bad' ? 'sink' : '');
}

// 에이전트가 지금 할 말: { mood, text, acts: [[버튼 글자, 할 일]] }
function coachSay() {
  const today = dateStr();
  const openPlan = () => { planFrom = null; show('plan'); setTimeout(() => { const i = $('#exam-date'); i.scrollIntoView({ block: 'center' }); i.focus(); }, 60); };
  if (!settings.exam) return { mood: 'normal', text: '시험일을 알려 주면 남은 날에 맞춰 목표일과 하루 분량을 짜 줄게요.', acts: [['시험일 정하기', openPlan]] };
  if (settings.exam === today) return { mood: 'cheer', text: '오늘이 시험 날이에요. 외운 만큼 다 쓰고 와요! 가기 전에 다시 볼 단어만 한 번 훑어도 좋아요.', acts: [] };
  if (settings.exam < today) return { mood: 'sleep', text: '시험이 끝났어요. 수고했어요! 다음 시험일을 정하면 일정을 다시 짜 줄게요.', acts: [['시험일 정하기', openPlan]] };
  const D = daysBetween(today, settings.exam), goal = settings.coachGoal, rd = daysBetween(goal, settings.exam);
  const f = flowState();
  const fresh = f.plan.fresh.length, mine = f.plan.mine.length, rv = f.rv.left.length, allDone = !f.learnLeft && f.rv.done;
  const moved = coachMoved ? '목표일이 지나서 일정을 다시 짰어요. ' : '';
  const replan = ['일정 다시 짜기', () => { planCoach(true); coachMoved = false; renderHome(); toast('남은 날에 맞춰 일정을 다시 짰어요'); }];
  const talk = [aiCoachOnline() ? '에이전트와 이야기하기' : '일정 상의하기', talkCoach];
  const rest = restNow(), restTxt = rest.length ? ` ${restLabel(rest)}은 쉬어요.` : '';
  // 쉬는 날: 새 단어·총정리 몫 없이 복습일 된 단어만 (오늘 개수를 직접 정했으면 아래 그대로)
  if (isRestDay(today, rest) && !newTargetMine()) {
    if (today >= goal) return { mood: 'sleep', text: `오늘은 쉬는 날이에요. ${rv ? `복습일이 된 단어 ${rv}개만 보면 돼요.` : '푹 쉬고 내일 다시 훑어요.'}`, acts: aiCoachOnline() ? [talk] : [] };
    const next = addDays(today, 1), n = studyDays(next, goal, rest), more = n ? Math.ceil(leftNew() / n) : 0;
    return { mood: 'sleep', text: `오늘은 쉬는 날이에요. 새 단어는 쉬고${rv ? ` 복습 ${rv}개만 하면 돼요` : ' 푹 쉬어요'}.` + (more ? ` 다음 공부하는 날부터 하루 ${more}개쯤이에요.` : ''), acts: [talk] };
  }
  const todo = [fresh ? `새 단어 ${fresh}개` : '', mine ? `내 단어 ${mine}개` : '', rv ? `복습 ${rv}개` : ''].filter(Boolean).join(' + ');
  const chat = aiCoachOnline() ? [talk] : [];
  if (today >= goal) { // 범위 전체를 다시 훑는 기간
    if (allDone) return { mood: 'happy', text: `오늘 복습 끝! 시험까지 ${D}일, 내일도 이어서 훑어요.`, acts: chat };
    return { mood: 'normal', text: `새 단어는 다 봤어요. 시험까지 ${D}일 동안 범위 전체를 다시 훑어요.${restTxt} 오늘은 복습 ${rv}개예요.`, acts: chat };
  }
  const span = rd === 1 ? '하루' : `${rd}일`;
  const tail = rd > 0 ? `마지막 ${span}는 총정리예요`.replace('일는', '일은') : '시험 전날까지 새 단어를 봐요';
  const last = lastLearnDay(), by = last === today ? '오늘' : fmtDay(last);
  // 주 단어장이 내 단어장이라 단어책을 쉬는 때: 언제까지 쉬고 언제부터 하루 몇 개인지 (일정표와 같은 셈)
  if (!mainIsCsv() && !newTargetMine()) {
    const p = coachPlanNow(), sp = mainSpansNow(), back = sp.find(x => x.id === BOOK_CSV), name = bookName(mainBook());
    if (p && p.paused) return { mood: 'worry', text: `${moved}주 단어장이 '${name}'이라 시험 전까지 단어책 새 단어를 못 봐요. 남은 새 단어 ${leftNew()}개는 ${fmtDay(goal)}부터 총정리에서 같이 훑어요. 단어책을 다시 할 날을 정하면 일정을 다시 짤게요.`, acts: [talk] };
    const head = allDone ? '오늘 몫 끝! ' : todo ? `오늘은 ${todo}. ` : '';
    return { mood: allDone ? 'happy' : 'normal', text: `${moved}${head}${sp[0].to ? `${fmtDay(sp[0].to)}까지` : '지금은'} 주 단어장이 '${name}'이라 단어책은 쉬어요.` + (back && p ? ` ${fmtDay(back.from)}부터 하루 ${p.perDay}개쯤 해서 ${by}에 새 단어를 다 보고, ${tail}.` : ''), acts: [talk] };
  }
  if (allDone) return { mood: 'happy', text: `${moved}오늘 몫 끝! ` + (last === today ? `새 단어를 다 봤어요. 내일부터 시험 전날까지는 총정리예요.` : `이대로면 ${by}에 새 단어를 다 보고, ${tail}.`), acts: last === today ? chat : [talk] };
  // 밀렸는지는 에이전트 계산(남은 새 단어 ÷ 남은 날)으로 봄. 오늘 개수를 직접 늘린 건 밀린 게 아님
  const target = todayNewTarget(), need = coachDaily(), base = settings.coachBase || 0;
  const fixed = settings.coachFix ? coachPlanNow() : null;
  if (fixed && fixed.fix && !fixed.fits && fresh && !newTargetMine()) {
    return { mood: 'worry', text: `하루 ${fixed.fix}개로는 시험 전에 새 단어를 다 못 보게 됐어요. 그래서 오늘은 ${need}개예요. 일정을 다시 상의해요.`, acts: [talk] };
  }
  if (newTargetMine() && fresh && target !== need) {
    return {
      mood: target > need ? 'cheer' : 'normal',
      text: `${moved}오늘은 직접 정한 대로 새 단어 ${target}개예요 (에이전트 계획은 하루 ${need}개). ` + (target > need ? '많이 해 두는 만큼 내일부터 하루 몫이 줄어요.' : '덜 한 만큼 내일부터 하루 몫이 조금 늘어요.'),
      acts: [talk],
    };
  }
  if (base && fresh && need > base * 1.25 + 2) {
    return { mood: 'worry', text: `조금 밀렸어요. ${by}까지 새 단어를 끝내려면 오늘 ${need}개예요 (처음 계획은 하루 ${base}개). 벅차면 일정을 다시 짜거나 같이 바꿔 봐요.`, acts: [replan, talk] };
  }
  if (base > 80) {
    return { mood: 'worry', text: `${moved}시험까지 ${D}일인데 새 단어가 ${leftNew()}개 남았어요. 하루 ${need}개는 많이 빡빡해요. 학습 범위를 줄이는 걸 권해요. 오늘은 ${todo}예요.`, acts: [['학습 범위 바꾸기', () => { planFrom = null; show('plan'); }], talk] };
  }
  return { mood: 'normal', text: `${moved}시험까지 ${D}일. ${by}까지 새 단어를 끝내고 ${tail}.${restTxt} 오늘은 ${todo || '할 게 없어요'}${todo ? '예요' : ''}.`, acts: last === today ? chat : [talk] };
}

// 일정 상의하기: 에이전트가 시험 전 총정리 날 수를 몇 가지 골라 주고(여유 있게 · 추천 · 길게 · 아주 길게), 고르면 그 날 수를 계속 따름
// (목표일 = 시험일 − 복습 날 수, 하루 새 단어 수는 거기에 맞춰 매일 다시 계산). 추천을 고르면 다시 에이전트가 정함
function coachOptions() {
  const auto = coachPlanFor(0);
  if (!auto || auto.days < 2) return [];
  const a = auto.auto, max = auto.days - 1; // 새 단어를 볼 날은 적어도 하루
  const opts = [];
  const add = (r, name) => {
    r = Math.max(1, Math.min(max, r));
    if (opts.some(o => o.r === r)) return;
    const p = coachPlanFor(r);
    if (r !== a && p.perDay > 80) return; // 너무 벅찬 건 권하지 않음
    opts.push({ r, name, p, rec: r === a });
  };
  add(a, '에이전트 추천');
  add(Math.ceil(a / 2), '새 단어 여유 있게');
  add(Math.max(a + 2, a * 2), '복습 길게');
  add(Math.max(a + 4, a * 3), '복습 아주 길게');
  if (settings.coachReview) add(settings.coachReview, '지금 일정');
  return opts.sort((x, y) => x.r - y.r);
}
// 고른 선택지에 대한 에이전트의 말
function optionSay({ r, p, rec }, a) {
  const end = addDays(p.goal, -1), by = end === dateStr() ? '오늘' : fmtDay(end);
  const plan = `${by}까지 새 단어를 하루 ${p.perDay}개씩 보고, 마지막 ${r === 1 ? '하루' : `${r}일`}는 하루 ${p.finalPerDay}단어쯤 단어·예문 두 문제씩 총정리해요.`.replace('일는', '일은');
  if (rec) return ['happy', `${plan} 배우는 날과 복습하는 날의 부담이 비슷해서 제일 무난해요.`];
  if (p.perDay > 40) return ['worry', `${plan} 새 단어가 하루 ${p.perDay}개라 조금 빡빡해요. 할 수 있으면 좋아요!`];
  if (r > a) return ['cheer', `${plan} 시험 전에 천천히 여러 날 훑을 수 있어요.`];
  return ['normal', `${plan} 새 단어는 여유 있지만 복습 날이 바빠요.`];
}
// AI를 못 부른 까닭을 에이전트 말로
function coachErrorText() {
  const e = aiCoachError();
  return e === '429' ? 'AI가 지금 바쁘거나 무료 한도를 다 썼어요. 1분쯤 뒤에 다시 보내 주세요.'
    : e === '413' ? '보낼 이야기가 AI 무료 한도보다 길어요. 1분쯤 뒤에 짧게 다시 보내 주세요.'
    : e === 'timeout' ? 'AI 답이 너무 늦어요. 다시 보내 볼까요?'
      : e === 'offline' || e === 'network' ? '인터넷이 안 돼서 AI와 이야기할 수 없어요. 연결을 확인하고 다시 보내 주세요.'
        : e === '401' || e === '403' ? 'AI 키가 맞지 않아요. 설정 > AI에서 다시 연결해 주세요.'
          : e === '404' ? `${aiCoachName()} 모델을 찾을 수 없어요. 설정 > AI에서 에이전트 AI를 끊고 다시 연결해 주세요.`
            : e === 'cut' ? 'AI 답이 중간에 끊겼어요. 다시 보내 볼까요?'
              : /^5\d\d$/.test(e) ? `AI 쪽에 사람이 몰려서 지금 답을 못 받았어요(${e}). 조금 뒤에 다시 보내 주세요.`
                : /^\d+$/.test(e) ? `AI가 오류(${e})를 냈어요. 조금 뒤에 다시 보내 주세요.`
                  : 'AI 답을 제대로 못 받았어요. 다시 보내 볼까요?';
}
// 에이전트와 이야기하기 / 일정 상의하기: AI가 되면 대화 화면, 아니면 선택지 창
function talkCoach() { return aiCoachOnline() ? openCoach() : pickSchedule(); }
const canPlanNow = () => coachActive() && !!leftNew() && dateStr() < settings.coachGoal;

// 일정 상의하기(선택지): 시험 전 총정리를 며칠 할지 고름. 고르면 하루 개수 고정은 풀림
function pickSchedule() {
  const opts = canPlanNow() ? coachOptions() : [];
  if (opts.length < 2) { toast(coachActive() && leftNew() ? '시험이 너무 가까워서 일정을 바꿀 수 없어요' : '지금은 바꿀 일정이 없어요'); return; }
  const d = $('#coach-talk'), box = $('#ct-opts');
  const recOpt = opts.find(o => o.rec), a = recOpt ? recOpt.r : 0;
  let cur = (!settings.coachFix && opts.find(o => o.r === (settings.coachReview || a))) || recOpt || opts[0];
  const draw = () => {
    const [mood, say] = optionSay(cur, a);
    putCoach($('#ct-char'), mood, 'hop');
    $('#ct-text').textContent = say;
    box.innerHTML = '';
    for (const o of opts) {
      const b = el('button', 'preset' + (o === cur ? ' on' : ''));
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', o === cur);
      const main = el('span', 'p-main');
      main.append(el('span', 'p-name', o.name), el('span', 'p-days', `복습 ${o.r}일 · 새 단어 하루 ${o.p.perDay}개`));
      b.appendChild(main);
      b.appendChild(el('i', 'p-radio'));
      b.addEventListener('click', () => { cur = o; draw(); });
      box.appendChild(b);
    }
  };
  draw();
  d.hidden = false;
  return new Promise(resolve => {
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(true); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const i = opts.indexOf(cur) + (e.key === 'ArrowDown' ? 1 : -1);
        if (opts[i]) { cur = opts[i]; draw(); }
      }
    };
    const close = () => { d.hidden = true; d.onclick = null; document.removeEventListener('keydown', key, true); };
    const done = ok => {
      close();
      modalDone(() => {
        if (ok && cur) {
          Object.assign(settings, { coachReview: cur.rec ? 0 : cur.r, coachFix: 0, coachTail: '' }); // 추천이면 에이전트에게 맡김 (범위·진도가 바뀌면 추천도 따라 바뀌게)
          planCoach(true);
          coachMoved = false;
          toast(`시험 전 ${cur.r}일은 총정리`, 3000);
          renderHome();
          if (current === 'settings') renderSrs();
        }
        resolve(ok);
      });
    };
    modalOpen(() => { close(); resolve(false); });
    $('#ct-ok').onclick = () => done(true);
    $('#ct-cancel').onclick = () => done(false);
    d.onclick = e => { if (e.target === d) done(false); };
    document.addEventListener('keydown', key, true);
  });
}

// ---------- 에이전트와 이야기하기 (AI) ----------
// 메신저처럼 주고받는 화면. 이야기와 에이전트가 기억해 둔 것은 날이 바뀌어도 이어지고, 동기화를 켜면 기기끼리도 맞춤(voca-coach.json).
// 일정 얘기면 AI는 학생이 원하는 값만 뽑고(js/ai.js aiCoachChat), 계산과 숫자는 앱이 카드로 보여 줌(coachProposal).
// 실제로 바뀌는 건 카드의 '이렇게 할게요'를 눌렀을 때
// 에이전트는 예문·단어 모드가 하나: 이야기와 기억도 같이 씀. 예전 단어 모드 기록(voca.word.coach.chat.v1)은 처음 열 때 합침
const CHAT_KEY = 'voca.coach.chat.v1'; // { items: [{ who: 'me'|'coach'|'app'|'note', text, t, mood?, err? }], notes: [{ text, t }] }
const OFFER_KEY = P + 'coach.offer.v1'; // 학습이 끝나고 에이전트가 먼저 낼 제안 { t, ids: 틀린 단어, label } (모드마다, 이 기기만)
const OLD_WORD_CHAT = 'voca.word.coach.chat.v1';
const CHAT_KEEP = 200, NOTE_KEEP = 30;
const MODE_NAME = WORD ? '단어 모드' : '예문 모드';
const OTHER_NAME = WORD ? '예문 모드' : '단어 모드';
function loadChat() {
  const old = load(OLD_WORD_CHAT, null);
  if (old) {
    save(CHAT_KEY, mergeChats(load(CHAT_KEY, null), old, { keep: CHAT_KEEP, notes: NOTE_KEEP }));
    try { localStorage.removeItem(OLD_WORD_CHAT); } catch {}
  }
  const c = load(CHAT_KEY, null) || {};
  return { items: Array.isArray(c.items) ? c.items.filter(m => m && m.text) : [], notes: Array.isArray(c.notes) ? c.notes.filter(n => n && n.text) : [], sum: c.sum && (c.sum.text || c.sum.upTo) ? c.sum : null, sumFail: c.sumFail || 0, wiped: c.wiped || 0, gone: c.gone || {}, who: c.who && c.who.at ? c.who : null };
}
// 실패 안내(err)는 저장하지 않음: 다시 열면 사라짐
// sum = 창 밖으로 밀려난 앞선 이야기의 요약 { text, upTo: 거기까지 줄인 마지막 이야기의 시각, at: 고친 시각 }
// wiped = '모두 지우기' 시각, gone = { 지운 기억: 시각 } (다른 기기에서 받은 이야기에 되살아나지 않게)
// 저장할 때 저장돼 있던 것(다른 기기에서 받은 이야기)과 합치고, 합친 걸 c에도 넣음 (c의 말은 그대로 같은 것이라 카드도 그대로 누를 수 있음)
function saveChat(c) {
  const m = mergeCoachChat({ ...c, items: c.items.filter(x => !x.err) }, load(CHAT_KEY, null), { keep: CHAT_KEEP, notes: NOTE_KEEP });
  const errs = c.items.filter(x => x.err);
  Object.assign(c, { items: [...m.items, ...errs], notes: m.notes, sum: m.sum || null, wiped: m.wiped || 0, gone: m.gone || {}, who: m.who || null });
  save(CHAT_KEY, { ...m, ...(c.sumFail ? { sumFail: c.sumFail } : {}) });
}
let liveChat = null; // 열린 이야기 화면이 동기화로 받은 이야기를 합치는 함수
const whenSeen = () => new Promise(done => {
  if (!document.hidden) return done();
  const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); done(); } };
  document.addEventListener('visibilitychange', f);
});
// 에이전트가 답하는 중엔 탭을 옮겨도 앱을 나가도 이어서 받음 (docs/기능기록서.md '에이전트와 이야기 이어 가기')
let coachTalking = false; // 답을 받는 중 (그동안은 새 버전이 와도 새로고침을 미룸)
let coachBack = null; // 답하는 중에 에이전트 탭으로 돌아오면 그 이야기 화면을 그대로 다시 엶 (새로 만들면 받던 답이 안 보였음)
const PENDING_KEY = 'voca.coach.pending.v1'; // 이 기기에서 보내고 아직 답을 못 받은 말 { t, text } (앱이 꺼져도 다시 열면 이어 받음)
const PENDING_MS = 30 * 60e3;

// ---------- 에이전트가 아는 학습 기록 (두 모드가 같이 씀, 동기화를 켜면 기기끼리도) ----------
// 문제를 풀 때마다·학습을 시작하고 끝낼 때·정답 화면에서 AI에게 물을 때 한 줄씩 (core.js cleanLog: 최근 14일, 800줄까지)
const LOG_KEY = 'voca.coach.log.v1';
function logAct(e) {
  const log = load(LOG_KEY, []);
  log.push({ t: Date.now(), m: WORD ? 'w' : 'e', ...e });
  save(LOG_KEY, cleanLog(log));
}
const sessId = s => s.sid || (s.sid = Date.now());
const logStart = s => logAct({ ev: 'start', sid: sessId(s), label: s.label, total: s.total });
// 에이전트에게 넘기는 최근 학습 기록 (since: 학생이 에이전트에게 마지막으로 말한 시각)
function recentText(since = 0) {
  const live = session && current === 'quiz' ? { m: WORD ? 'w' : 'e', sid: session.sid, pos: session.pos, total: session.total } : null;
  return activityDigest(cleanLog(load(LOG_KEY, [])), { word: id => byId.get(id) || null, mode: m => (m === 'w' ? '단어 모드' : '예문 모드'), since, live });
}

// 약한 단어: 틀린 적이 있는 단어를 많이 틀린 순으로 (지금 0단계면 앞으로). 에이전트가 짚어 주려고
// 에이전트는 두 모드가 하나라 예문·단어 기록을 합쳐서 봄 (틀린·맞힌 횟수는 더하고, 마지막에 틀렸는지는 더 최근에 푼 쪽)
function weakWords(n = 12, pool = scopeWords()) {
  const os = load(OTHER_P + 'stats.v1', {});
  const live = x => (x && !x.del ? x : null);
  return pool.map(w => {
    const a = live(stats[w.id]), b = live(os[w.id]);
    if (!a && !b) return null;
    const last = !b || (a && (a.s || 0) >= (b.s || 0)) ? a : b;
    const s = { w: ((a && a.w) || 0) + ((b && b.w) || 0), c: ((a && a.c) || 0) + ((b && b.c) || 0), st: last.st, s: last.s || 0, here: (a && a.w) || 0, there: (b && b.w) || 0 };
    return { w, s };
  }).filter(x => x && x.s.w > 0)
    .map(x => ({ ...x, score: x.s.w * 2 + (x.s.st === 0 ? 3 : 0) + 3 * x.s.w / (x.s.w + (x.s.c || 0)) }))
    .sort((a, b) => b.score - a.score || (b.s.s || 0) - (a.s.s || 0)).slice(0, n);
}
function weakText() {
  const today = dateStr();
  const where = s => (s.here && s.there ? ` (${MODE_NAME.slice(0, 2)} ${s.here} · ${OTHER_NAME.slice(0, 2)} ${s.there})` : s.there ? ` (${OTHER_NAME}에서)` : ` (${MODE_NAME}에서)`);
  const line = ({ w, s }) => `- ${w.word}: ${String(w.meaning || '').slice(0, 60)} (틀림 ${s.w}번${where(s)}, 맞힘 ${s.c || 0}번${s.st === 0 ? ', 마지막에도 틀림' : ''})`;
  const lines = weakWords().map(line);
  if (scopeBook() !== BOOK_CSV) { // 주 단어장이 내 단어장: 그 단어 먼저, 단어책 것은 따로
    if (lines.length) lines.unshift(`주 단어장 '${bookName(scopeBook())}':`);
    const csv = weakWords(6, rangeWords().filter(w => !inMain(w.id))).map(line);
    if (csv.length) lines.push('단어책:', ...csv);
  }
  // 복습일이 지났는데 오래 안 본 단어
  const late = scopeWords().filter(w => { const s = stats[w.id]; return s && s.due && s.due < today; })
    .sort((a, b) => stats[a.id].due.localeCompare(stats[b.id].due)).slice(0, 5);
  if (late.length) lines.push(`${MODE_NAME}에서 복습일이 지났는데 아직 안 본 단어: ${late.map(w => `${w.word}(${daysBetween(stats[w.id].due, today)}일 지남)`).join(', ')}`);
  return lines.join('\n');
}
// 그날 처음 열면 에이전트가 먼저 건네는 말 (앱이 씀. AI를 부르지 않음)
function coachGreeting() {
  const hello = {
    cat: '왔어요? 딱히 기다린 건 아니에요.',
    hamster: '왔다! 오늘도 같이 차곡차곡 모아 봐요!',
    owl: '어서 와요. 오늘은 무슨 이야기를 해 볼까요?',
    slime: '어서 와요~ 천천히 이야기해요.',
    drop: '왔네요. 오늘 할 것부터 또렷하게 볼까요?',
  }[coachChar()];
  const weak = weakWords(2).map(x => `'${x.w.word}'`);
  return `${hello} ${weak.length ? `요즘 ${weak.join(', ')}에서 자주 걸리던데, 같이 볼까요? 일정 얘기도 좋아요.` : '일정이든 단어든 공부 고민이든 편하게 말해 줘요.'}`;
}

/**
 * 학생이 원하는 값(ch: { rest?, perDay?, review?, today? })으로 일정을 계산해 카드로.
 * 반환 { title, lines: [글자], choices?: [{ label, sub, pick }], ok?: 적용할 값, alt?: [버튼 글자, 다시 계산할 값] }
 */
function coachProposal(ch) {
  if (!coachActive()) return { title: '지금은 계산할 일정이 없어요', lines: [settings.exam ? '단어 에이전트가 꺼져 있어요. 설정에서 켜면 같이 짤 수 있어요.' : '시험일을 먼저 정해 주세요. 학습 계획 화면에서 정할 수 있어요.'] };
  const today = dateStr(), cur = coachPlanNow();
  const rest = ch.rest ? cleanRest(ch.rest) : restNow();
  const restTxt = rest.length ? `${restLabel(rest)} 쉼` : '쉬는 날 없이 매일';
  const by = p => { const end = addDays(p.goal, -1); return end === today ? '오늘' : fmtDay(end); };
  const span = n => (n === 1 ? '하루' : `${n}일`);
  if (!canPlanNow()) { // 새 단어를 다 봤으면 바꿀 수 있는 건 쉬는 요일뿐
    if (!ch.rest) return { title: '지금은 바꿀 일정이 없어요', lines: ['새 단어를 다 봐서 시험 전날까지 총정리만 남았어요. 쉬는 요일은 바꿀 수 있어요.'] };
    const k = studyDays(today, settings.exam, rest);
    return { title: restTxt, lines: [`총정리: 시험 전날까지 공부하는 날 ${k}일, 하루 ${Math.ceil(rangeWords().length / Math.max(1, k))}개쯤`], ok: { rest } };
  }
  const left = leftNew() + newToday();
  const fix = ch.perDay || (ch.review ? 0 : settings.coachFix || 0);
  const review = fix ? 0 : ch.review || settings.coachReview || 0;
  const mk = tail => coachPlanFor(review, rest, fix, tail);
  const reviewLine = p => (p.reviewDays ? `총정리: ${fmtDay(p.goal)}부터 ${span(p.reviewDays)} (공부하는 날 ${studyDays(p.goal, settings.exam, rest)}일), 하루 ${p.finalPerDay}단어쯤(단어·예문 두 문제씩)` : '총정리: 할 날이 안 남아요 (시험 전날까지 새 단어)');
  const curLine = cur ? `지금 일정: 하루 ${cur.perDay}개, 총정리 ${cur.reviewDays}일${restNow().length ? `, ${restLabel(restNow())} 쉼` : ''}` : '';
  const todayN = ch.today != null ? Math.max(ch.today, newToday()) : null;
  const todayLine = todayN != null ? `오늘 새 단어: ${todayN}개 (오늘만)` : '';
  // 에이전트의 한마디 (앱이 씀)
  const verdict = p => (!p.reviewDays ? '복습할 날이 하나도 안 남아서 권하고 싶진 않아요.'
    : p.load === 'heavy' ? '솔직히 이건 너무 많아요. 범위를 줄이는 쪽을 권해요.'
      : p.load === 'busy' ? '조금 빡빡하지만 할 수 있어요.'
        : p.reviewDays === 1 ? '할 만해요. 다만 복습이 하루뿐이라 빠듯해요.' : '할 만해요.');
  // 오늘 개수만 바꾸기
  if (todayN != null && !ch.rest && !ch.perDay && !ch.review) {
    const next = addDays(today, 1), n = studyDays(next, settings.coachGoal, rest), more = Math.max(0, left - todayN);
    return {
      title: `오늘만 새 단어 ${todayN}개`,
      lines: [settings.coachFix ? `내일부터는 다시 하루 ${settings.coachFix}개` : n ? `내일부터는 하루 ${Math.ceil(more / n)}개쯤 (${fmtDay(lastLearnDay())}까지)` : '오늘이 새 단어를 보는 마지막 날이에요', `지금 계획으로는 오늘 ${coachDaily()}개`],
      ok: { today: todayN },
    };
  }
  const head = `${restTxt} · 새 단어 하루 ${fix || mk('').perDay}개`;
  if (fix) {
    const p = mk(ch.perDay ? '' : settings.coachTail);
    const all = studyDays(today, settings.exam, rest);
    if (!p.fits) {
      return {
        title: `하루 ${fix}개로는 모자라요`,
        lines: [`남은 새 단어 ${left}개 · 시험 전날까지 공부하는 날 ${all}일 (${restTxt})`, `하루 ${fix}개씩이면 ${all * fix}개까지만 볼 수 있어요.`, `적어도 하루 ${p.minPerDay}개는 해야 시험 전날까지 다 볼 수 있어요.`, curLine].filter(Boolean),
        alt: p.minPerDay !== fix ? [`하루 ${p.minPerDay}개로 계산해 보기`, { ...ch, perDay: p.minPerDay }] : null,
      };
    }
    // 남는 단어: 마지막 날에 붙일지, 하루를 늘릴지 학생이 고름
    if (p.over && ch.perDay) {
      const a = mk('last'), b = mk('extra');
      return {
        title: head,
        lines: [`남은 새 단어 ${left}개를 하루 ${fix}개씩 보면 ${p.over}개가 남아요. 어떻게 할까요?`, todayLine, curLine].filter(Boolean),
        choices: [
          { label: '마지막 날에 붙이기', sub: `${by(a)}에 끝 (그날만 ${a.lastDay}개) · 총정리 ${a.reviewDays}일`, pick: { rest: ch.rest ? rest : null, fix, tail: 'last', today: todayN } },
          { label: '하루 늘리기', sub: `${by(b)}에 끝 (그날은 ${b.lastDay}개) · 총정리 ${b.reviewDays}일`, pick: { rest: ch.rest ? rest : null, fix, tail: 'extra', today: todayN } },
        ],
      };
    }
    if (p.studyN === 1) { // 남은 단어가 하루치도 안 됨
      return {
        title: `${restTxt} · 새 단어 하루 ${fix}개`,
        lines: [`남은 새 단어가 ${left}개라 ${isRestDay(today, rest) ? `${by(p)} 하루에` : '오늘 하루에'} 다 보게 돼요.`, reviewLine(p), curLine, left > 80 ? '솔직히 하루에 보기엔 너무 많아요. 나눠서 보는 쪽을 권해요.' : ''].filter(Boolean),
        ok: { rest: ch.rest ? rest : null, fix, tail: '', today: null },
      };
    }
    return {
      title: head,
      lines: [
        `새 단어: ${by(p)}까지 공부하는 날 ${p.studyN}일` + (p.studyN > 1 && p.lastDay !== fix ? ` (마지막 날은 ${p.lastDay}개)` : ''),
        reviewLine(p), todayLine, curLine, verdict(p),
      ].filter(Boolean),
      ok: { rest: ch.rest ? rest : null, fix, tail: p.tail, today: todayN },
    };
  }
  const p = mk('');
  if (!p) return null;
  return {
    title: head,
    lines: [`새 단어: ${by(p)}까지 공부하는 날 ${studyDays(today, p.goal, rest)}일 동안 하루 ${p.perDay}개`, reviewLine(p), todayLine, curLine, verdict(p)].filter(Boolean),
    ok: { rest: ch.rest ? rest : null, review: ch.review ? p.reviewDays : null, today: todayN },
  };
}
// 카드 제목에 어느 모드 일정인지 (하루 개수·복습 날 수는 지금 모드만, 쉬는 요일만 바꾸면 두 모드 같이)
function modeProposal(ch) {
  const d = coachProposal(ch);
  if (!d || !(d.ok || d.choices)) return d;
  const restOnly = ch.rest && !ch.perDay && !ch.review && ch.today == null;
  if (restOnly) return { ...d, lines: [...d.lines, `쉬는 요일은 예문·단어 모드에 같이 적용돼요. 위 개수는 ${MODE_NAME} 기준이에요.`] };
  return { ...d, title: `${MODE_NAME} · ${d.title}` };
}
// 카드에서 '이렇게 할게요'를 눌렀을 때: 일정을 실제로 바꿈. 반환: 바뀐 것을 알리는 말
function applyProposal(o) {
  const msgs = [];
  if (o.rest) { setRest(o.rest); msgs.push(o.rest.length ? `${restLabel(o.rest)}은 쉬어요` : '쉬는 요일 없이 해요'); }
  if (o.fix) { Object.assign(settings, { coachFix: o.fix, coachTail: o.tail || '', coachReview: 0 }); msgs.push(`새 단어 하루 ${o.fix}개`); }
  else if (o.review) {
    const auto = coachPlanFor(0, cleanRest(settings.coachRest));
    Object.assign(settings, { coachFix: 0, coachTail: '', coachReview: auto && o.review === auto.auto ? 0 : o.review });
    msgs.push(`시험 전 ${o.review}일은 총정리`);
  }
  if (o.today != null) { const day = loadDay(); day.newTarget = o.today; save(KEY.day, day); msgs.push(`오늘은 새 단어 ${o.today}개`); }
  if (coachActive()) planCoach(true); else { settings.prefsAt = Date.now(); saveSettings(); sync.soon(); }
  coachMoved = false;
  renderHome();
  if (current === 'settings') renderSrs();
  return msgs.join(' · ');
}

// 지금 일정을 한 줄로 (AI가 바뀐 결과를 정확히 알게)
function planNowText() {
  const p = coachActive() ? coachPlanNow() : null;
  if (!p) return '';
  const rest = restNow();
  return `바뀐 일정: ${p.perDay ? `새 단어는 ${fmtDay(addDays(p.goal, -1))}까지 하루 ${p.perDay}개` + (p.fix && p.fits && p.studyN > 1 && p.lastDay !== p.fix ? `(마지막 날만 ${p.lastDay}개)` : '') + ', ' : ''}총정리는 ${p.reviewDays}일${rest.length ? `, ${restLabel(rest)} 쉼` : ''}`;
}

// 에이전트가 부를 이름 (에이전트 탭에서 처음 만날 때 물어봄. 회원가입 이름과 따로: 사용자가 정함)
const coachName = () => { const w = load(CHAT_KEY, null); return (w && w.who && w.who.name) || ''; };
// ---------- 에이전트: 일정 안 비교 카드 (docs/기능기록서.md '에이전트') ----------
// AI가 학생 사정에 맞춰 안을 1~3개 내면(ai.js cleanOption) 앱이 안마다 날짜별 양을 계산해(core.js dayForecast) 카드로 보여 줌.
// 학생은 안을 탭으로 바꿔 보고, 날짜 칸을 눌러 쉬기·가볍게·보통·몰아서로 고치고, '이렇게 할게요'를 눌러야 바뀜. 바꾼 건 되돌릴 수 있음
const LOAD_OF = { rest: LOADS.rest, light: LOADS.light, normal: LOADS.normal, heavy: LOADS.heavy };
// 안의 날 하나 → loads 값 (개수를 말했으면 { n }, 아니면 무게)
const dayLoad = d => (d.n != null ? { n: d.n } : LOAD_OF[d.load]);
const sameLoad = (a, b) => (a != null && typeof a === 'object' ? b != null && typeof b === 'object' && a.n === b.n : a === b);
// 그날 공부량을 글로: '가볍게' · '125문제' · '새 단어 30' (kind: dayForecast의 그날 할 것)
const loadText = (v, kind) => (v != null && typeof v === 'object' ? (kind === 'learn' ? `새 단어 ${v.n}` : `${v.n}문제`) + (v.n ? '' : '(쉬기)') : LOAD_NAME[v] || '');
const MIN_PER = 3; // 문제 셋에 1분쯤 (날짜 칸의 '약 n분')
// 약한 단어: 두 모드 중 하나라도 단계가 WEAK_STAGE 아래이거나 안 배운 범위 단어 수 (총정리 2바퀴와 같은 기준)
function weakCount() {
  const weak = s => { const t = normalizeStat(s); return !t || (!t.g && (t.st || 0) < WEAK_STAGE); };
  const W = statsOf('w'), E = statsOf('e');
  let nw = 0, ne = 0, n = 0;
  for (const w of rangeWords()) { const a = weak(W[w.id]), b = weak(E[w.id]); if (a) nw++; if (b) ne++; if (a || b) n++; }
  return { n, nw, ne };
}
// 안 o(+ 카드에서 고친 날 extra: {날짜: 무게})를 settings에 넣음 (저장은 안 함: 계산해 볼 때 · 적용할 때 같이 씀)
function optionIntoSettings(o, extra = {}) {
  if (o.exam) settings.exam = o.exam;
  const ex = settings.exam, coach = coachActive();
  // 총정리 끝: 날짜면 그날까지 총정리, 그 뒤 시험 전날까지는 감 유지. '-'면 다시 시험 전날까지 (아래 총정리 날 수·시작일은 이 끝에 맞춤)
  if (o.sweepEnd && ex) settings.sweepKind = cleanSweepKind({ ...cleanSweepKind(settings.sweepKind), ...(o.sweepEnd !== '-' && o.sweepEnd < addDays(ex, -1) ? { end: o.sweepEnd, endExam: ex } : { end: '', endExam: '' }) });
  const pe = planEnd();
  if (o.rest) settings.coachRest = cleanRest(o.rest);
  if (o.perDay) { if (coach) Object.assign(settings, { coachFix: o.perDay, coachTail: '', coachReview: 0 }); else settings.newPerDay = o.perDay; }
  else if (o.review && ex) { if (coach) Object.assign(settings, { coachFix: 0, coachTail: '', coachReview: o.review }); else settings.goal = addDays(pe, -o.review); }
  // 이미 시작한 총정리의 첫날을 지난 날로 (학생: "어제부터 총정리 했는데 오늘부터로 바뀌었어"): 두 모드·기기가 같이 쓰는 첫날(start)로 고정.
  // 그날부터 푼 기록이 이번 바퀴에 다시 쳐짐
  if (o.goal && ex && o.goal <= dateStr()) settings.sweepKind = cleanSweepKind({ ...cleanSweepKind(settings.sweepKind), start: o.goal, startExam: ex });
  else if (o.goal && ex && o.goal < pe) { if (coach) Object.assign(settings, { coachReview: daysBetween(o.goal, pe), coachFix: 0, coachTail: '' }); else settings.goal = o.goal; }
  const loads = { ...loadsNow() };
  for (const d of o.days || []) loads[d.date] = dayLoad(d);
  for (const [d, w] of Object.entries(extra)) loads[d] = w;
  settings.loads = cleanLoads(loads);
  // 총정리 1바퀴 · 2바퀴 나누기 (2026-12-03 사용자 신고: 에이전트가 말로는 못 정했음). 시험일·총정리 첫날·끝·공부량을 다 넣은 다음에 셈
  if ((o.lap1 || o.lap2) && ex) {
    if (coach) { const p = coachPlanNow(); if (p) settings.coachGoal = p.goal; }
    const g = sweepGoal();
    if (g && g < ex) settings.sweepKind = cleanSweepKind({ ...cleanSweepKind(settings.sweepKind), lap1: lapChoice(g, sweepUntil(), restNow(), { n: o.lap1, from: o.lap2 }) });
  }
}
// 총정리 바퀴 나누기 { g: 첫날, D: 총정리 날 수, L1: 1바퀴 날 수, lap2: 2바퀴 첫날('' = 없음) }. o를 주면 그 안대로(설정은 그대로 둠). 총정리 일정이 없으면 null
function lapsWith(o = null, extra = {}) {
  const snap = o ? JSON.stringify(settings) : '';
  try {
    if (o) optionIntoSettings(o, extra);
    const g = sweepGoal(), ex = settings.exam;
    if (!g || !ex || g >= ex) return null;
    const u = sweepUntil(), rest = restNow(), lap1 = cleanSweepKind(settings.sweepKind).lap1;
    const D = Math.max(1, studyDays(g, u, rest)), L1 = lapOneDays(D, lap1);
    return { g, D, L1, lap2: lapTwoStart(g, u, rest, lap1) };
  } finally {
    if (o) { for (const k of Object.keys(settings)) delete settings[k]; Object.assign(settings, JSON.parse(snap)); }
  }
}
const lapsText = l => (l.L1 === l.D ? `${l.D}일 동안 전체 한 바퀴 (2바퀴 없음)` : `전체 ${l.L1}일 + 약한 단어 ${l.D - l.L1}일 · 2바퀴 ${fmtDay(l.lap2)}(${weekday(l.lap2)})부터`);
// 날짜별 양: o가 없으면 지금 일정. 반환 { days: dayForecast 결과, exam, goal, today(오늘 새 단어를 따로 정했으면) }
function forecastWith(o = null, extra = {}) {
  const snap = JSON.stringify(settings);
  try {
    if (o) optionIntoSettings(o, extra);
    // 안이 주 단어장 기간을 바꾸면 그 기간으로 미리 셈 (단어책을 쉬는 날)
    if (o && o.mainPlan) mainCfgPeek = { ...cfg(), ...mainPeriod(cfg(), { ...o.mainPlan, id: o.mainPlan.id === BOOK_CSV ? '' : o.mainPlan.id, today: dateStr() }) };
    const today = dateStr(), ex = settings.exam;
    if (!ex || ex <= today) return { days: [], exam: ex, goal: '' };
    const coach = coachActive();
    if (coach) { const p = coachPlanNow(); if (p) settings.coachGoal = p.goal; }
    const g = sweepGoal();
    const sp = inSweep() ? sweepPick() : null;
    const days = dayForecast({
      today, exam: ex, goal: g, end: sweepUntil(), until: addDays(ex, 1), rest: restNow(), pause: pauseDays(today, ex), coach, learnLeft: leftNew() + newToday(),
      fix: coach ? settings.coachFix || 0 : 0, perDay: settings.newPerDay, total: rangeWords().length,
      lap1: cleanSweepKind(settings.sweepKind).lap1, sweepLeft: sp && sp.lap === 1 ? Math.max(0, sp.total - sp.done) : undefined, weak: weakCount().n,
    });
    // 오늘 새 단어: 직접 정한 개수(안의 today 또는 이미 정해 둔 것)가 있으면 그대로
    const t0 = o && o.today != null ? o.today : newTargetMine() ? todayNewTarget() : null;
    if (t0 != null && days[0] && days[0].kind === 'learn') Object.assign(days[0], { words: t0, problems: t0 * NEW_COST });
    return { days, exam: ex, goal: g };
  } finally {
    mainCfgPeek = null;
    for (const k of Object.keys(settings)) delete settings[k];
    Object.assign(settings, JSON.parse(snap));
  }
}
// 정한 개수대로면 시험 전까지 못 끝내는 양 (dayForecast의 short), 없으면 ''
function shortText(days) {
  const sh = days && days.short;
  if (!sh) return '';
  const out = [];
  if (sh.learn > 0) out.push(`새 단어 ${sh.learn}개`);
  if (sh.lap1 > 0 || sh.lap2 > 0) out.push(`총정리 ${sh.lap1 * 2 + sh.lap2}문제`);
  return out.join('와 ');
}
// 'pause' = 단어책을 쉬는 날(주 단어장이 내 단어장): '쉼' + 아래에 '단어책'
const dayCellText = x => (x.kind === 'exam' ? '시험' : x.kind === 'rest' || x.kind === 'pause' ? '쉼' : x.kind === 'after' ? '' : String(x.kind === 'learn' ? x.words : x.problems));
const dayCellUnit = x => (x.kind === 'learn' ? '새 단어' : x.kind === 'sweep' || x.kind === 'lap2' || x.kind === 'keep' ? '문제' : x.kind === 'pause' ? '단어책' : '');
const minutesOf = x => Math.max(0, Math.round(x.problems / MIN_PER));
// '이번 주 · 다음 주 · 다다음 주' (월요일부터 한 주). AI가 '다음 주 수요일'을 날짜로 잘못 옮기지 않게 달력에 적어 줌
function weekTag(today, d) {
  const mon = x => addDays(x, -((weekdayIdx(x) + 6) % 7));
  const k = Math.round(daysBetween(mon(today), mon(d)) / 7);
  return k === 0 ? '이번 주 ' : k === 1 ? '다음 주 ' : k === 2 ? '다다음 주 ' : '';
}
const weekdayIdx = d => new Date(`${d}T00:00:00Z`).getUTCDay();
// AI에게 넘기는 달력: 오늘부터 3주(또는 시험 다음 날까지), 날마다 무엇을 얼마나 · 정해 둔 공부량
function calendarText() {
  const today = dateStr();
  const f = forecastWith();
  const byDay = new Map(f.days.map(x => [x.day, x]));
  // 시험 뒤 한 주도 보여 줌: 시험일을 주간 앞으로 잡아 둔 학생이 '시험 주간 화수목'이라고 하면 그 날짜가 여기 있어야 해서
  const end = f.exam && f.exam >= today ? addDays(f.exam, 8) : addDays(today, 14);
  // 지난 이틀도 (학생이 "어제부터 총정리 했어"처럼 지난 날을 말할 때 날짜를 셈하지 않게)
  const lines = [-2, -1].map(k => { const d = addDays(today, k); return `${d} (${weekTag(today, d)}${weekday(d)}) ${k === -1 ? '어제' : '그제'}: 지난 날`; });
  for (let d = today; d < end && lines.length < 34; d = addDays(d, 1)) {
    const x = byDay.get(d), w = dayWeight(d, restNow()), pin = pinOf(d, restNow());
    const what = !x ? (f.exam && d > f.exam ? '앱 시험일 뒤 (앱 일정 없음)' : '') : x.kind === 'exam' ? '앱 시험일 (영어 단어 시험)' : x.kind === 'rest' ? (pin === 0 ? '쉬는 날 (학생이 0개로 정함)' : '쉬는 날') : x.kind === 'pause' ? `단어책 새 단어 쉼 (주 단어장 '${bookName(mainAt(d))}')` : x.kind === 'learn' ? `새 단어 ${x.words}` : x.kind === 'sweep' ? `총정리 ${x.problems}문제` : x.kind === 'lap2' ? `총정리 2바퀴(약한 단어) ${x.problems}문제` : x.kind === 'keep' ? `시험 주간 감 유지(총정리 아님): 약한 단어 ${x.problems}문제` : '';
    const tag = !x || x.kind === 'exam' || x.kind === 'after' || x.kind === 'rest' || x.kind === 'pause' ? '' : pin != null ? ' · 학생이 개수를 정한 날' : w !== 1 ? ` · 공부량 ${LOAD_NAME[w]}` : '';
    lines.push(`${d} (${weekTag(today, d)}${weekday(d)})${d === today ? ' 오늘' : d === addDays(today, 1) ? ' 내일' : ''}: ${what || '-'}${tag}`);
  }
  lines.push('(복습일이 된 단어는 날마다 따로 더해짐)');
  const sh = shortText(f.days);
  if (sh) lines.push(`정한 개수대로면 시험 전까지 ${sh}가 남아요 (개수를 정하지 않은 날이 없어서 나눠 맡을 날이 없음)`);
  return lines.join('\n');
}
const anyChange = o => !!((o.days || []).length || o.exam || o.goal || o.sweepEnd || o.lap1 || o.lap2 || o.rest || o.perDay || o.review || o.today != null || o.mainPlan || o.restX);
// 에이전트 안의 주 단어장 이름 → 단어장 id와 기간(mainPlan: { id, from, until }). 정확히 같은 이름 → 이름이 들어 있는 것. 못 찾았거나 지금과 달라지는 게 없으면 뺌.
// 다른 단어장 복습 간격(restX)도 지금과 같거나 내 단어장이 없으면 뺌. 바꾸는 게 하나도 없게 된 안은 버림
function resolveBookOpts(opts) {
  const has = myBookList().length > 0;
  const squash = x => String(x || '').replace(/\s+/g, '').toLowerCase();
  return (opts || []).map(o => {
    const out = { ...o };
    delete out.main; delete out.mainFrom; delete out.mainUntil;
    if ((o.lap1 || o.lap2) && !lapsWith(o)) { out.lap1 = 0; out.lap2 = ''; if (!o.main && !o.restX && !anyChange(out)) return null; }
    if (!o.main && !o.restX) return out;
    if (o.main) {
      const n = squash(o.main), all = [BOOK_CSV, ...myBookList().map(b => b.id)];
      const id = all.find(x => squash(bookName(x)) === n) || all.find(x => squash(bookName(x)).includes(n) || n.includes(squash(bookName(x))));
      // 주 단어장 기간 (mainUntil은 그날까지라 앱은 다음 날을 until로). 지금과 달라지는 게 없으면 뺌
      const plan = id ? { id, from: o.mainFrom || '', until: o.mainUntil ? addDays(o.mainUntil, 1) : '' } : null;
      if (has && plan && JSON.stringify(mainSpansWith(plan)) !== JSON.stringify(mainSpansNow())) out.mainPlan = plan;
    }
    if (!has || !out.restX || out.restX === restX()) out.restX = 0;
    return anyChange(out) ? out : null;
  }).filter(Boolean);
}
// 안을 실제로 적용. 되돌리기용으로 전의 값을 돌려줌
function applyOption(o, extra = {}) {
  const book0 = { main: cfg().main, mains: cfg().mains, restX: restX() };
  const day = loadDay();
  const sk0 = cleanSweepKind(settings.sweepKind);
  const before = { exam: settings.exam, goal: settings.goal, coachRest: cleanRest(settings.coachRest), coachReview: settings.coachReview || 0, coachFix: settings.coachFix || 0, coachTail: settings.coachTail || '', newPerDay: settings.newPerDay, loads: loadsNow(), newTarget: day.newTarget ?? null, end: sk0.end, endExam: sk0.endExam, start: sk0.start, startExam: sk0.startExam, lap1: sk0.lap1 };
  const examWas = settings.exam;
  optionIntoSettings(o, extra);
  // 총정리 끝 · 지난 총정리 첫날 · 바퀴 나누기는 두 모드가 같이 쓰는 총정리 설정으로 (setSweep이 바꾼 시각을 적고 다른 모드에도)
  const pastGoal = o.goal && o.goal <= dateStr(), laps = !!(o.lap1 || o.lap2);
  if (o.sweepEnd || pastGoal || laps) {
    const sk = cleanSweepKind(settings.sweepKind);
    settings.sweepKind = sk0;
    setSweep({ ...(o.sweepEnd ? { end: sk.end, endExam: sk.endExam } : {}), ...(pastGoal ? { start: sk.start, startExam: sk.startExam } : {}), ...(laps ? { lap1: sk.lap1 } : {}) }, { quiet: true });
  }
  const now = Date.now();
  if (settings.exam !== examWas) { settings.examAt = now; shareExam(settings.exam, now); }
  if (o.rest) { const r = settings.coachRest; settings.coachRest = before.coachRest; setRest(r); }
  settings.loadsAt = now; shareLoads(settings.loads, now);
  if (o.today != null) { day.newTarget = o.today; save(KEY.day, day); }
  // 주 단어장 · 다른 단어장 복습 간격 (내 단어 설정, 두 모드·기기가 같이 씀)
  if (o.mainPlan || o.restX) setMyCfg({ ...(o.mainPlan ? mainPeriod(cfg(), { ...o.mainPlan, id: o.mainPlan.id === BOOK_CSV ? '' : o.mainPlan.id, today: dateStr() }) : {}), ...(o.restX ? { restX: o.restX } : {}) });
  if (o.mainPlan) { ui.lastMain = mainBook(); save(UI_KEY, ui); askBacklog(); }
  settings.prefsAt = now;
  saveSettings();
  if (coachActive()) planCoach(true);
  coachMoved = false;
  sync.soon();
  renderHome();
  return { ...before, book: book0 };
}
function undoOption(before) {
  const now = Date.now();
  if (before.book && (before.book.main !== cfg().main || JSON.stringify(before.book.mains || []) !== JSON.stringify(cfg().mains) || before.book.restX !== restX())) {
    setMyCfg({ main: before.book.main, mains: before.book.mains || [], restX: before.book.restX });
    ui.lastMain = mainBook(); save(UI_KEY, ui);
  }
  if (settings.exam !== before.exam) { settings.exam = before.exam; settings.examAt = now; shareExam(before.exam, now); }
  Object.assign(settings, { goal: before.goal, coachReview: before.coachReview, coachFix: before.coachFix, coachTail: before.coachTail, newPerDay: before.newPerDay, loads: cleanLoads(before.loads), loadsAt: now, prefsAt: now });
  shareLoads(settings.loads, now);
  if (String(cleanRest(settings.coachRest)) !== String(before.coachRest)) setRest(before.coachRest);
  const sk = cleanSweepKind(settings.sweepKind);
  if (before.end != null && (sk.end !== before.end || sk.endExam !== before.endExam)) setSweep({ end: before.end, endExam: before.endExam }, { quiet: true });
  if (before.start != null && (sk.start !== before.start || sk.startExam !== before.startExam)) setSweep({ start: before.start, startExam: before.startExam }, { quiet: true });
  if (before.lap1 != null && sk.lap1 !== before.lap1) setSweep({ lap1: before.lap1 }, { quiet: true });
  const day = loadDay();
  if (before.newTarget == null) delete day.newTarget; else day.newTarget = before.newTarget;
  save(KEY.day, day);
  saveSettings();
  if (coachActive()) planCoach(true);
  sync.soon();
  renderHome();
}
// 안이 바꾸는 것을 한 줄씩 (카드 아래 요약 · 적용 뒤 '이렇게 바꿨어요')
function optionChanges(o, extra = {}) {
  const out = [];
  if (o.exam && o.exam !== settings.exam) out.push(['시험일', `${fmtDay(settings.exam)} → ${fmtDay(o.exam)} (${weekday(o.exam)})`]);
  if (o.goal) out.push(['총정리 시작', `${fmtDay(o.goal)} (${weekday(o.goal)})`]);
  if (o.sweepEnd) {
    const ex = o.exam || settings.exam;
    out.push(['총정리 끝', o.sweepEnd === '-' || o.sweepEnd >= addDays(ex, -1) ? '시험 전날까지'
      : `${fmtDay(o.sweepEnd)} (${weekday(o.sweepEnd)}) · ${fmtDay(addDays(o.sweepEnd, 1))}~${fmtDay(addDays(ex, -1))}은 시험 주간 감 유지`]);
  }
  if (o.lap1 || o.lap2) { const l = lapsWith(o, extra); if (l) out.push(['총정리 바퀴', lapsText(l)]); }
  const loads = {};
  for (const d of o.days || []) loads[d.date] = dayLoad(d);
  Object.assign(loads, extra);
  const ds = Object.keys(loads).sort();
  if (ds.length) {
    const kind = new Map(forecastWith(o, extra).days.map(x => [x.day, x.kind]));
    out.push(['공부량', ds.map(d => `${+d.slice(5, 7)}/${+d.slice(8)}(${weekday(d)}) ${loadText(loads[d], kind.get(d))}`).join(', ')]);
  }
  if (o.rest) out.push(['쉬는 요일', o.rest.length ? restLabel(o.rest) : '없음']);
  if (o.perDay) out.push(['하루 새 단어', `${o.perDay}개`]);
  if (o.review) out.push(['총정리', `시험 전 ${o.review}일`]);
  if (o.today != null) out.push(['오늘 새 단어', `${o.today}개`]);
  if (o.mainPlan) {
    // '내신 → 고2 모의 12/18까지 → 능률보카 12/19부터'처럼 기간까지
    const sp = mainSpansWith(o.mainPlan);
    out.push(['주 단어장', sp.length > 1 ? mainSpanText(sp) : `${bookName(mainBook())} → ${bookName(sp[0].id)}`]);
  }
  if (o.restX) out.push(['다른 단어장 복습 간격', `${restX()}배 → ${o.restX}배`]);
  return out;
}
// 날짜 칸: 앞뒤로 보여 줄 범위. 바뀌는 날이 있으면 그 주변, 아니면 오늘부터. 시험 날까지(최대 14칸)
function stripRange(fc, o, extra) {
  const today = dateStr();
  const marks = [...(o.days || []).map(d => d.date), ...Object.keys(extra), ...(o.exam ? [o.exam] : []), ...(o.goal ? [o.goal] : []), ...(o.sweepEnd && o.sweepEnd !== '-' ? [o.sweepEnd] : []), ...(o.lap1 || o.lap2 ? [(lapsWith(o, extra) || {}).lap2 || ''].filter(Boolean) : []), ...(o.mainPlan ? [o.mainPlan.from || today, ...(o.mainPlan.until ? [o.mainPlan.until] : [])] : [])].filter(d => d >= today).sort();
  const last = fc.exam && fc.exam >= today ? fc.exam : addDays(today, 13);
  let from = marks.length ? addDays(marks[0], -1) : today;
  if (from < today) from = today;
  let to = last;
  if (daysBetween(from, to) > 13) to = addDays(from, 13);
  if (marks.length && marks[marks.length - 1] > to) { to = marks[marks.length - 1]; from = addDays(to, -13) < today ? today : addDays(to, -13); }
  return fc.days.filter(x => x.day >= from && x.day <= to);
}
// 그날 개수의 단위가 무엇인지(새 단어 날인지 총정리 날인지). 쉬는 날도 그날 공부하게 되면 어느 쪽인지
function kindOn(day, fc) {
  const x = fc.days.find(y => y.day === day);
  if (x && (x.kind === 'learn' || x.kind === 'sweep' || x.kind === 'lap2' || x.kind === 'keep')) return x.kind;
  return fc.goal && day >= fc.goal ? 'sweep' : 'learn';
}
// 하루 공부량 고르기: 쉬기·가볍게·보통·몰아서, 또는 개수를 딱 정하기 (에이전트 카드의 '조금 바꿀래요'와 '내 일정표'가 같이 씀)
// cur: 지금 값(무게 또는 { n }), shown: 지금 그날 개수(화면 단위), onPick(값, 또는 clear면 null = 정한 것 지우기)
function dayEditor(day, kind, cur, shown, onPick, { clear = false } = {}) {
  const box = el('div', 'day-edit');
  const unit = kind === 'learn' ? '새 단어' : '문제';
  box.appendChild(el('div', 'opt-hint', `${fmtDay(day)}(${weekday(day)}) · ${kind === 'learn' ? '새 단어 배우는 날' : kind === 'lap2' ? '총정리 2바퀴' : kind === 'keep' ? '시험 주간 · 감 유지' : '총정리'}`));
  const row = el('div', 'opt-levels');
  row.setAttribute('role', 'radiogroup');
  row.setAttribute('aria-label', `${fmtDay(day)} 공부량`);
  for (const [name, w] of [['쉬기', LOADS.rest], ['가볍게', LOADS.light], ['보통', LOADS.normal], ['몰아서', LOADS.heavy]]) {
    const on = sameLoad(cur, w);
    const b = el('button', 'opt-level' + (on ? ' on' : ''), name);
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', on);
    b.addEventListener('click', () => onPick(w));
    row.appendChild(b);
  }
  box.appendChild(row);
  // 개수 직접: − [숫자] + 단위 [이 개수로]. 총정리 1바퀴는 단어 하나에 두 문제라 2씩
  const step = kind === 'sweep' ? 2 : 1;
  const pinned = cur != null && typeof cur === 'object';
  const nrow = el('div', 'day-count' + (pinned ? ' on' : ''));
  const inp = el('input', 'type-input dc-input');
  Object.assign(inp, { type: 'number', inputMode: 'numeric', min: 0, max: 2000, step, value: String(pinned ? cur.n : shown) });
  inp.setAttribute('aria-label', `${fmtDay(day)} 개수 (${unit})`);
  const val = () => Math.max(0, Math.min(2000, Math.round(Number(inp.value) || 0)));
  const bump = d => { inp.value = String(Math.max(0, val() + d)); };
  const minus = el('button', 'dc-step', '−'), plus = el('button', 'dc-step', '+');
  minus.type = plus.type = 'button';
  minus.setAttribute('aria-label', `${step}개 줄이기`);
  plus.setAttribute('aria-label', `${step}개 늘리기`);
  minus.addEventListener('click', () => bump(-step));
  plus.addEventListener('click', () => bump(step));
  const ok = el('button', 'btn small cp-ok dc-ok', '이 개수로');
  ok.type = 'button';
  const pick = () => onPick({ n: val() });
  ok.addEventListener('click', pick);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); pick(); } });
  nrow.append(minus, inp, plus, el('span', 'dc-unit', unit), ok);
  box.appendChild(nrow);
  if (kind === 'sweep') box.appendChild(el('div', 'opt-hint', '총정리는 단어 하나에 예문·단어 두 문제라 2문제씩 바뀌어요'));
  if (clear) {
    const c = el('button', 'btn ghost small dc-clear', '정한 것 지우기 (앱이 알아서)');
    c.type = 'button';
    c.addEventListener('click', () => onPick(null));
    box.appendChild(c);
  }
  return box;
}
// 비교 카드. item = 이야기 속 카드 { opts, pick, extra, done }. live = 아직 누를 수 있는 카드(가장 최근)
function optionsCard(item, live, onApply) {
  const box = el('div', 'chat-plan opt-card' + (live ? '' : ' past'));
  const opts = item.opts;
  let pick = Math.min(item.pick || 0, opts.length - 1), extra = { ...(item.extra || {}) }, editing = null, tweak = false;
  const render = () => {
    box.innerHTML = '';
    const o = opts[pick];
    const head = el('div', 'opt-head');
    head.append(el('b', 'cp-title', opts.length > 1 ? '에이전트가 짠 안' : o.label || '에이전트 안'), el('span', 'opt-note', '숫자는 앱이 계산'));
    box.appendChild(head);
    if (opts.length > 1) {
      const tabs = el('div', 'opt-tabs');
      tabs.setAttribute('role', 'tablist');
      opts.forEach((x, i) => {
        const b = el('button', 'opt-tab' + (i === pick ? ' on' : ''), `${String.fromCharCode(65 + i)} ${x.label}`);
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', i === pick);
        b.disabled = !live && i !== pick;
        b.addEventListener('click', () => { pick = i; extra = {}; editing = null; item.pick = i; item.extra = {}; render(); });
        tabs.appendChild(b);
      });
      box.appendChild(tabs);
    }
    const fc = forecastWith(o, extra);
    const shown = stripRange(fc, o, extra);
    const changed = new Set([...(o.days || []).map(d => d.date), ...Object.keys(extra)]);
    const strip = el('div', 'opt-strip');
    strip.style.setProperty('--n', shown.length);
    const max = Math.max(1, ...shown.map(x => x.problems));
    for (const x of shown) {
      const c = el('button', `opt-day k-${x.kind}` + (changed.has(x.day) ? ' changed' : '') + (editing === x.day ? ' editing' : '') + (x.pin != null && x.pin > 0 ? ' pinned' : ''));
      c.type = 'button';
      const lvl = x.kind === 'exam' || x.kind === 'rest' || x.kind === 'after' ? 0 : Math.min(3, Math.ceil(3 * x.problems / max));
      c.dataset.lvl = lvl;
      c.append(el('small', 'od-wd', x.day === dateStr() ? '오늘' : weekday(x.day)), el('span', 'od-date', `${+x.day.slice(5, 7)}/${+x.day.slice(8)}`), el('b', 'od-n', dayCellText(x)), el('small', 'od-unit', x.pin != null && x.pin > 0 ? '정함' : dayCellUnit(x)));
      c.setAttribute('aria-label', `${fmtDay(x.day)} ${weekday(x.day)}요일: ${x.kind === 'exam' ? '시험' : x.kind === 'rest' ? '쉼' : x.kind === 'pause' ? '단어책 쉼' : `${dayCellText(x)} ${dayCellUnit(x)}, 약 ${minutesOf(x)}분`}`);
      c.disabled = !live || !tweak || x.kind === 'exam' || x.kind === 'after' || x.kind === 'pause'; // 단어책을 쉬는 날은 공부량을 고쳐도 소용없음
      c.addEventListener('click', () => { editing = editing === x.day ? null : x.day; render(); });
      strip.appendChild(c);
    }
    box.appendChild(strip);
    if (live && tweak && editing) {
      const inOpt = (o.days || []).find(x => x.date === editing);
      const cur = extra[editing] ?? (inOpt ? dayLoad(inOpt) : loadsNow()[editing] ?? dayWeight(editing, restNow()));
      const x = fc.days.find(y => y.day === editing);
      box.appendChild(dayEditor(editing, kindOn(editing, fc), cur, x ? (x.kind === 'learn' ? x.words : x.problems) : 0, v => { extra[editing] = v; item.extra = { ...extra }; render(); }));
    } else if (live && tweak) box.appendChild(el('div', 'opt-hint', '바꿀 날을 눌러요. 개수를 정하지 않은 날이 나머지를 나눠 맡아요.'));
    // 요약: 보이는 날의 합 · 바뀌는 것
    const sum = shown.reduce((n, x) => n + x.problems, 0);
    // 적용한 카드는 그때 바뀐 것(적용 뒤엔 지금 설정과 같아서 다시 셀 수 없음)
    const sh = shortText(fc.days);
    const rows = [['모두', `${sum.toLocaleString('ko-KR')}문제 · 약 ${Math.round(sum / MIN_PER)}분 (+ 그날 복습)`], ...(item.done && item.changes ? item.changes : optionChanges(o, extra)), ...(sh && !item.done ? [['남는 양', `정한 개수대로면 시험 전까지 ${sh}가 남아요`]] : [])];
    const tbl = el('div', 'opt-rows');
    for (const [k, v] of rows) { const r = el('div', 'opt-row'); r.append(el('span', null, k), el('b', null, v)); tbl.appendChild(r); }
    box.appendChild(tbl);
    if (o.why) box.appendChild(el('p', 'opt-why', o.why));
    if (item.done) { box.appendChild(el('div', 'opt-done', item.done)); return; }
    if (!live) return;
    const btns = el('div', 'opt-btns');
    const tw = el('button', 'btn small secondary', tweak ? '고치기 끝' : '조금 바꿀래요');
    tw.type = 'button';
    tw.addEventListener('click', () => { tweak = !tweak; editing = null; render(); });
    const ok = el('button', 'btn small cp-ok', '이렇게 할게요');
    ok.type = 'button';
    ok.addEventListener('click', () => onApply(opts[pick], { ...extra }, render));
    btns.append(tw, ok);
    box.appendChild(btns);
  };
  render();
  return box;
}
// 퀴즈 바로 시작 카드
function quizWords(q) {
  if (q.what === 'words') {
    const want = new Set(q.words.map(w => w.toLowerCase()));
    return [...myWords, ...words].filter(w => want.has(String(w.word).toLowerCase())).slice(0, q.n);
  }
  if (q.what === 'wrong') return scopeWords().filter(w => isWrongNote(stats[w.id])).slice(0, q.n);
  // 약한 단어: 이 모드에서 단계가 낮고 많이 틀린 범위 단어부터 (안 배운 단어는 빼고)
  const sc = w => { const s = normalizeStat(stats[w.id]); return s ? (s.st || 0) * 10 - (s.w || 0) * 3 + (s.c || 0) : 999; };
  return scopeWords().filter(w => { const s = normalizeStat(stats[w.id]); return s && !s.g && (s.st || 0) < WEAK_STAGE; }).sort((a, b) => sc(a) - sc(b)).slice(0, q.n);
}
// ---------- 에이전트가 바꿀 수 있는 설정 (설정·학습 계획 화면에 가지 않고 말로) ----------
// 화면의 그 버튼·스위치를 대신 눌러서 바꿈 → 화면에서 바꿀 때와 똑같이 저장·동기화·다시 그리기. 고를 값의 이름도 화면 글자 그대로.
// 새 설정이 생기면 여기에 한 줄 더하면 에이전트도 바로 다룸 (docs/기능기록서.md '에이전트가 바꾸는 설정·바로 가기')
const segVals = sel => [...document.querySelectorAll(`${sel} button[data-v]`)].filter(b => !b.hidden).map(b => [b.dataset.v, b.textContent.trim() || b.getAttribute('aria-label') || b.dataset.v]);
const pressSeg = (sel, v) => { const b = [...document.querySelectorAll(`${sel} button[data-v]`)].find(x => x.dataset.v === v); if (b) b.click(); };
const flipSwitch = (sel, on) => { const e = $(sel); if (!e) return; e.checked = on; e.dispatchEvent(new Event('change', { bubbles: true })); };
const ON_OFF = [['on', '켜기'], ['off', '끄기']];
// 이 모드·기기에서 보이는 설정만 (예문 모드만 있는 것, 폰에서만 쓰는 것 등)
const ctrlShown = sel => { const e = $(sel); return !!e && !e.closest(`[data-only="${WORD ? 'ex' : 'word'}"]`) && !(DESK && e.closest('.touch-only')) && !(!DESK && e.closest('.desk-only')); };
const segCtl = (k, sel, name, get, more = {}) => ({ k, name, kind: 'pick', vals: () => segVals(sel), get, set: v => pressSeg(sel, v), when: () => ctrlShown(sel), ...more });
const swCtl = (k, sel, name, get, more = {}) => ({ k, name, kind: 'pick', vals: () => ON_OFF, get: () => (get() ? 'on' : 'off'), set: v => flipSwitch(sel, v === 'on'), when: () => ctrlShown(sel), ...more });
// HOME_PART는 아래쪽에 있어서 이름은 쓸 때 읽음
const homePart = k => ({ k: `home_${k}`, get name() { return `홈에 ${HOME_PART[k] || k} 보이기`; }, when: () => !!HOME_PART[k], kind: 'pick', vals: () => ON_OFF, get: () => (LOOK.get().hide.includes(k) ? 'off' : 'on'),
  set: v => { const hide = LOOK.get().hide.filter(x => x !== k); if (v === 'off') hide.push(k); LOOK.set({ hide }); renderLook(); renderHome(); } });
const CTRL = [
  // 학습 계획
  { k: 'range', get name() { return mainIsCsv() ? '학습 범위' : '단어책 학습 범위'; }, kind: 'range', get: () => `${Math.min(settings.from, settings.to)}-${Math.max(settings.from, settings.to)}`, set: v => { const [a, b] = v.split('-').map(Number); setRange(a, b); } },
  { k: 'unitRange', get name() { return `학습 범위('${bookName(mainBook())}')`; }, kind: 'own', when: () => !mainIsCsv() && !!rangeOfBook(mainBook()),
    get hint() { const c = unitCodes(mainBook()); return `권-주차-DAY로 "시작~끝", ${c[0]}~${c[c.length - 1]} 안에서. 주차만 "1-2~1-3", 전부는 all`; },
    parse: v => parseUnitRange(unitCodes(mainBook()), v), show: v => { const [from, to] = v.split('~'); return unitRangeLabel(unitCodes(mainBook()), { from, to }); },
    get: () => { const x = rangeOfBook(mainBook()); return `${x.from}~${x.to}`; }, set: v => setUnitRange(...v.split('~')) },
  segCtl('kind', '#seg-kind', '문제 방식', () => settings.kind),
  swCtl('reviewMix', '#opt-review-mix', '복습은 외운 단어만 4지선다', () => settings.reviewMix, { note: '직접 입력일 때' }),
  segCtl('showKo', '#seg-ko', '예문 해석', () => (settings.showKo ? 'show' : 'hide')),
  // 단어 에이전트(settings.coach)는 안 넣음: 끄면 에이전트 탭이 사라져서 에이전트 화면에서 쫓겨남
  segCtl('newPerDay', '#seg-new', '하루 새 단어', () => String(settings.newPerDay), { when: () => ctrlShown('#seg-new') && !coachActive() }),
  segCtl('myPer', '#seg-my-per', '하루 새 내 단어', () => String(cfg().per), { when: () => ctrlShown('#seg-my-per') && myWords.length > 0 }),
  { k: 'extraN', name: '추가 학습·복습 개수', kind: 'num', min: 5, max: 100, step: 5, get: () => String(settings.extraN), set: v => { settings.extraN = +v; saveSettings(); renderPlan(); } },
  segCtl('sweepFirst', '#seg-sweep-first', '총정리 먼저 풀 문제', sweepFirst),
  segCtl('sweepW', '#seg-sweep-w', '총정리 단어 → 뜻 문제', () => sweepKind('w')),
  segCtl('sweepE', '#seg-sweep-e', '총정리 예문 빈칸 문제', () => sweepKind('e')),
  segCtl('sweepStrict', '#seg-sweep-strict', '총정리 단어 채점', sweepStrict),
  // 총정리 진도 맞추기의 '개수로 맞추기' (기록이 날아갔을 때). 총정리 기간에만, 실제로 푼 기록보다 줄일 수 없음
  { k: 'sweepDone', name: '총정리 이번 바퀴에서 한 단어 수', note: '기록이 날아가 한 게 안 쳐졌을 때 맞춤. 단어마다의 기록은 그대로', kind: 'num', step: 1,
    min: () => { const sp = sweepPick(), c0 = sweepCredit(), ids = c0 && c0.start === sp.start ? c0.ids : []; return sweepPick(ids.length ? { start: sp.start, exam: settings.exam, ids, n: 0 } : null).done; }, max: () => sweepPick().total, when: () => { const sp = words.length ? sweepPick() : null; return !!sp && sp.phase === 'final'; },
    get: () => String(sweepPick().done), set: v => setSweepDone(+v) },
  // 설정 > 공부
  swCtl('meaning', '#opt-meaning', '단어 뜻 미리 보기', () => settings.showMeaning),
  segCtl('layout', '#seg-layout', '4지선다 선지 배치', () => ui.choiceLayout),
  segCtl('base', '#seg-base', '원형만 써도 정답', () => settings.baseAccept),
  segCtl('strict', '#seg-strict', '직접 입력 채점', () => settings.strict),
  segCtl('again', '#again-preset', '틀린 단어 다시 나오기', () => Object.keys(AGAIN_PRESETS).find(k => sameAgain(cleanAgain(settings.again), AGAIN_PRESETS[k])) || '직접 고름'),
  ...[['wrong', '틀렸을 때'], ['hint2', '힌트 두 번 썼을 때'], ['hint1', '힌트 한 번 썼을 때']].map(([a, name]) => ({ k: `again_${a}`, name: `${name} 다시 나올 자리`, kind: 'own', only: /다시|나오|힌트|틀렸|틀리/,
    hint: '여러 개면 쉼표로: soon=곧, mid=조금 뒤, late=나중에, end=맨 끝, none=안 나옴', parse: v => parseAgain(v), show: v => (v === 'none' ? '안 나옴' : v.split(',').map(x => AGAIN_NAME[x]).join(' · ')),
    get: () => cleanAgain(settings.again)[a].join(',') || 'none', set: v => { setAgain({ ...cleanAgain(settings.again), [a]: v === 'none' ? [] : v.split(',') }); renderAgain(); } })),
  { k: 'srs', name: '복습 주기', kind: 'pick', vals: () => Object.entries(PRESET_LABEL), get: () => settings.srsPreset, set: v => { settings.srsPreset = v; settings.prefsAt = Date.now(); saveSettings(); sync.soon(); renderSrs(); renderHome(); } },
  swCtl('appKb', '#opt-appkb', '직접 입력 때 앱 키보드', () => settings.appKeyboard),
  segCtl('koKb', '#seg-kokb', '앱 키보드 한글 자판', () => settings.koKb),
  segCtl('kbH', '#seg-kb', '앱 키보드 키 높이', () => LOOK.get().kb),
  swCtl('kbSound', '#opt-kb-sound', '키 누를 때 소리', () => LOOK.get().kbSound),
  // 단축키 (키보드·마우스 기기에서만)
  ...KEY_ACTIONS.map(([a, name]) => ({ k: `key_${a}`, name: `단축키 · ${name}`, kind: 'own', only: /단축키|키보드|키로|키를|자판/, hint: '키 이름(예: H, 3, Space, ←, 왼쪽 Shift), 없음', when: () => ctrlShown('#set-keys'),
    parse: v => { const c = keyFromText(v); return c == null ? null : c || 'none'; }, show: v => keyLabel(v === 'none' ? '' : v), get: () => keymap[a] || 'none',
    set: v => { stopKeyCapture(); keymap = assignKey(keymap, a, v === 'none' ? '' : v).map; save(KEYS_KEY, keymap); renderKeys(); } })),
  { k: 'keysReset', name: '단축키', kind: 'pick', once: true, only: /단축키|자판/, when: () => ctrlShown('#set-keys'), vals: () => [['none', '안 함'], ['go', '처음대로']], get: () => 'none',
    set: () => { const was = { ...keymap }; stopKeyCapture(); keymap = cleanKeys({}); save(KEYS_KEY, keymap); renderKeys(); return was; }, undo: was => { keymap = cleanKeys(was); save(KEYS_KEY, keymap); renderKeys(); } },
  // 설정 > 화면 · 소리
  segCtl('skin', '#design-pick', '디자인(테마)', () => LOOK.current(), { vals: () => LOOK.PICKS, set: v => { LOOK.choose(v); renderLook(); } }),
  segCtl('theme', '#seg-theme', '밝기', () => LOOK.get().theme, { note: '네온은 늘 어두워서 안 바뀜' }),
  segCtl('size', '#seg-size', '글자 크기', () => LOOK.get().size),
  segCtl('quizLook', '#seg-quiz', '문제 화면', () => LOOK.get().quiz),
  segCtl('font', '#seg-font', '예문 글꼴', () => LOOK.get().font),
  segCtl('react', '#seg-react', '정답 반응', () => LOOK.get().react),
  swCtl('sound', '#opt-fx-sound', '맞히면 효과음', () => LOOK.get().sound),
  swCtl('buzz', '#opt-fx-buzz', '틀리면 진동', () => LOOK.get().buzz, { when: () => !!navigator.vibrate }),
  swCtl('speak', '#opt-autospeak', '정답 확인 후 단어 자동 발음', () => settings.autoSpeak),
  segCtl('accent', '#seg-accent', '발음 억양', () => settings.accent),
  { k: 'rate', name: '말하기 속도', kind: 'num', min: 0.6, max: 1.2, step: 0.1, get: () => String(settings.rate), set: v => { const r = $('#rate'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); } },
  swCtl('simpleHome', '#opt-simplehome', '홈 간단히 보기', () => ui.simpleHome, { note: '켜면 범위·문제 방식은 학습 계획 화면으로' }),
  segCtl('days', '#seg-days', '홈 DAY별 진도 보기', () => LOOK.get().days),
  segCtl('weekStart', '#seg-week', '내 일정표 첫 요일', () => ui.weekStart),
  ...LOOK.HIDE.map(homePart),
  swCtl('lookShare', '#opt-look-share', '꾸미기도 동기화·백업하기', () => LOOK.get().share, { only: /꾸미기|동기화|백업|이 기기|다른 기기/ }),
  { k: 'lookReset', name: '꾸미기', note: '디자인·밝기·글자 크기·홈 보이기를 모두', kind: 'pick', once: true, only: /꾸미기|처음|원래|초기화/, vals: () => [['none', '안 함'], ['go', '처음대로']], get: () => 'none',
    set: () => { const { share, at, ...look } = LOOK.get(), was = { look: { ...look }, design: LOOK.design() }; LOOK.reset(); renderLook(); renderHome(); return was; },
    undo: was => { LOOK.set(was.look); LOOK.setDesign(was.design); renderLook(); renderHome(); } },
  { k: 'char', name: '에이전트 캐릭터', kind: 'pick', only: /에이전트|캐릭터|고양이|햄스터|부엉이|슬라임|너 말고|다른 (애|친구)/, vals: () => COACH_LIST.map(c => [c, COACH_NAMES[c]]), get: coachChar, set: setCoachChar, when: () => !dropOn() },
  swCtl('ai', '#opt-ai', 'AI 사용하기', aiSwitch, { note: '끄면 에이전트와 이야기도 못 함', only: /AI|에이아이|인공지능/i }),
  // 진도 초기화: 한 번 하는 일이라 지금 값은 늘 '안 함'. set이 되돌릴 번호를 돌려주고, 되돌리기는 undo로 (설정과 같은 카드·같은 줄)
  { k: 'reset', name: '진도 초기화', kind: 'pick', once: true, only: /초기화|리셋|처음|새로|진도|기록|지우|지워|없애|날려/, get note() { return `모드를 말 안 하면 ${ME === 'w' ? 'word' : 'ex'}`; }, vals: () => RESET_VALS, get: () => 'none', set: v => resetProgress(v), undo: id => undoReset(id),
    show: v => RESET_VALS.find(([x]) => x === v)[1], what: '초기화했어요', back: v => `진도 (${ctrlValName('reset', v)})`, canUndo: id => canUndoReset(id),
    when: () => [stats, otherAll()].some(o => Object.values(o).some(x => x && !x.del)) },
  { k: 'resetDay', name: 'DAY 기록 지우기', kind: 'own', once: true, only: /DAY|데이/i, hint: '두 모드에서 지울 DAY "27"이나 "3-5"', get: () => 'none', set: v => resetDays(...v.split('-').map(Number)), undo: id => undoReset(id),
    parse: v => { const m = /^(?:DAY\s*)?(\d+)(?:\s*[-~]\s*(\d+))?$/i.exec(v), a = m && +m[1], b = m && (m[2] ? +m[2] : a); return m && days.includes(a) && days.includes(b) ? `${Math.min(a, b)}-${Math.max(a, b)}` : null; },
    show: v => { const [a, b] = v.split('-'); return a === b ? `DAY ${a}` : `DAY ${a}~${b}`; }, what: '기록을 지웠어요', back: v => `${ctrlValName('resetDay', v)} 기록`, canUndo: id => canUndoReset(id) },
];
// '곧, 맨 끝' · 'soon,end' → 'soon,end' (화면 차례대로). 모르는 말이 섞였으면 null
function parseAgain(v) {
  const t = String(v || '').trim();
  if (/^(none|없음|안 ?나옴|안 ?나오게)$/.test(t)) return 'none';
  const got = t.split(/\s*[,·+/]\s*/).map(x => AGAIN_SLOTS.find(s => s === x.toLowerCase() || AGAIN_NAME[s].replace(/\s/g, '') === x.replace(/\s/g, '')));
  return got.every(Boolean) ? AGAIN_SLOTS.filter(s => got.includes(s)).join(',') : null;
}
const CTRL_BY = Object.fromEntries(CTRL.map(c => [c.k, c]));
// ---------- 진도 초기화와 되돌리기 (에이전트가 말로) ----------
// 지우기 바로 전 기록을 이 기기에 남겨 두고(RESET_KEY, 세 번까지 · 30일) 되돌리기로 그대로 살림. 못 남기면(저장 공간 부족) 지우지 않음
const RESET_VALS = [['none', '안 함'], ['ex', '예문 모드'], ['word', '단어 모드'], ['book', '단어책 새로 시작(두 모드, 내 단어는 그대로)'], ['exmy', '예문 모드(내 단어 진도까지)'], ['wordmy', '단어 모드(내 단어 진도까지)'], ['all', '두 모드 전부(내 단어 진도까지)']];
const RESET_KEY = 'voca.resetSnap.v1', RESET_KEEP = 30 * 864e5;
const resetSnaps = () => (load(RESET_KEY, null) || []).filter(x => x && Date.now() - x.id < RESET_KEEP);
const canUndoReset = id => resetSnaps().some(x => x.id === id);
// 반환: 되돌릴 번호, 지울 게 없거나 못 했으면 0 (까닭은 resetWhy)
let resetWhy = '';
function keepSnap(snap) {
  const old = resetSnaps();
  let snaps = [...old, snap].slice(-3);
  while (!save(RESET_KEY, snaps)) { // 자리가 모자라면 오래된 것부터 버리고, 그래도 안 되면 지우지 않음
    if (snaps.length < 2) { save(RESET_KEY, old); toast(resetWhy = '저장 공간이 부족해서 지우지 않았어요. 되돌릴 기록을 남길 수 없어서요', 4000); return false; }
    snaps = snaps.slice(1);
  }
  return true;
}
// DAY a~b의 기록만 두 모드에서 지움 (단어장의 '기록 지우기'와 같음)
function resetDays(a, b) {
  const ids = words.filter(w => w.day >= a && w.day <= b).map(w => w.id), o = otherAll(), ME_K = WORD ? 'word' : 'ex';
  const pick = all => Object.fromEntries(ids.filter(id => all[id] && !all[id].del).map(id => [id, all[id]]));
  const mine = pick(stats), theirs = pick(o), day = loadDay(), review = Array.isArray(day.review) ? day.review.filter(id => mine[id]) : [];
  if (!Object.keys(mine).length && !Object.keys(theirs).length) { toast(resetWhy = `${ctrlValName('resetDay', `${a}-${b}`)}에는 지울 기록이 없어요`); return 0; }
  const now = Date.now();
  if (!keepSnap({ id: now, what: 'day', part: 1, date: dateStr(), review, m: { [ME_K]: { stats: mine }, [WORD ? 'ex' : 'word']: { stats: theirs } } })) return 0;
  wipeIds(Object.keys(mine), Object.keys(theirs), now);
  return now;
}
function undoDays(snap, now) {
  const ME_K = WORD ? 'word' : 'ex';
  for (const [m, x] of Object.entries(snap.m)) {
    const me = m === ME_K, p = me ? P : OTHER_P;
    const all = reviveStats(x.stats, me ? allStats() : load(p + 'stats.v1', {}), now);
    if (me) { setAllStats(all); saveStats(); } else { save(p + 'stats.v1', all); dropOtherMemo(); }
    if (me && snap.date === dateStr() && snap.review.length) { const day = loadDay(); if (Array.isArray(day.review)) { day.review = [...new Set([...day.review, ...snap.review])]; save(KEY.day, day); } }
  }
}
function resetProgress(what) {
  const ME_K = WORD ? 'word' : 'ex', keyOf = { [ME_K]: P, [WORD ? 'ex' : 'word']: OTHER_P };
  const mine = /my$|^all$/.test(what), modes = what === 'book' || what === 'all' ? ['ex', 'word'] : [what.replace('my', '')];
  if (!modes.every(m => keyOf[m])) return 0;
  const get = (m, k) => load(keyOf[m] + k, null), all = m => (m === ME_K ? allStats() : get(m, 'stats.v1') || {});
  const gone = ([id, s]) => s && !s.del && (mine || !isMyId(id));
  if (!modes.some(m => Object.entries(all(m)).some(gone))) { toast(resetWhy = '지울 진도가 없어요'); return 0; }
  const now = Date.now(), snap = { id: now, what, m: {}, ...(what === 'book' ? { round: myStore.round || null } : {}) };
  for (const m of modes) snap.m[m] = { stats: all(m), resetAt: get(m, 'resetAt.v1') || 0, bookResetAt: get(m, 'bookResetAt.v1') || 0, day: get(m, 'day.v1'), session: get(m, 'session.v1') };
  if (!keepSnap(snap)) return 0;
  if (what === 'book') { // 지난 바퀴에 틀린 횟수는 단어마다 숫자 하나로 남김 (restartBook과 같음)
    const n = {}, a = all('ex'), b = all('word');
    for (const w of words) { const k = [a, b].reduce((t, o) => t + ((o[w.id] && !o[w.id].del && o[w.id].w) || 0), 0); if (k) n[w.id] = k; }
    saveMy({ ...myStore, round: { n: ((myStore.round && myStore.round.n) || 1) + 1, at: now, w: n } }, { quiet: true });
  }
  for (const m of modes) {
    const left = mine ? {} : Object.fromEntries(Object.entries(all(m)).filter(([id]) => isMyId(id)));
    putReset(m === ME_K, keyOf[m], left, mine ? { resetAt: now } : { bookResetAt: now }, { day: null, session: null });
  }
  sync.soon();
  return now;
}
// 한 모드의 진도를 통째로 바꿔 씀 (초기화 · 되돌리기). 오늘 고정해 둔 복습 목록과 하던 학습도 같이
function putReset(me, p, all, at, { day, session: sess }) {
  if (me) {
    setAllStats(all); saveStats();
    if (at.resetAt != null) resetAt = at.resetAt;
    if (at.bookResetAt != null) bookResetAt = at.bookResetAt;
    if (at.undone) undone = at.undone;
    putSession(sess || null);
  } else {
    save(p + 'stats.v1', all);
    if (sess) save(p + 'session.v1', sess); else localStorage.removeItem(p + 'session.v1');
    save(p + 'sessionAt.v1', Date.now());
    dropOtherMemo();
  }
  for (const [k, n] of [['resetAt', 'resetAt.v1'], ['bookResetAt', 'bookResetAt.v1'], ['undone', 'resetUndone.v1']]) if (at[k] != null) save(p + n, at[k]);
  if (day && day.date === dateStr()) save(p + 'day.v1', day); else localStorage.removeItem(p + 'day.v1');
}
function undoReset(id) {
  const snaps = resetSnaps(), snap = snaps.find(x => x.id === id);
  if (!snap) return false;
  const now = Date.now(), ME_K = WORD ? 'word' : 'ex';
  if (snap.part) { undoDays(snap, now); save(RESET_KEY, snaps.filter(x => x !== snap)); sync.soon(); return true; }
  for (const [m, x] of Object.entries(snap.m)) {
    const me = m === ME_K, p = me ? P : OTHER_P, g = k => load(p + k, 0) || 0;
    const prev = load(p + 'resetUndone.v1', null) || {};
    // 앞서 되돌린 더 나중 초기화도 다른 기기에 남아 있을 수 있어서 같이 없던 것으로
    const mark = (cur, was, u) => (cur > was ? { at: now, to: Math.max(cur, (u && u.to) || 0), was } : null);
    const r = mark(g('resetAt.v1'), x.resetAt, prev.r), b = mark(g('bookResetAt.v1'), x.bookResetAt, prev.b);
    putReset(me, p, restoreStats(x.stats, me ? allStats() : load(p + 'stats.v1', {})),
      { resetAt: x.resetAt, bookResetAt: x.bookResetAt, undone: { ...prev, ...(r ? { r } : {}), ...(b ? { b } : {}) } }, x);
  }
  if ('round' in snap) saveMy({ ...myStore, round: { ...(snap.round || { n: 1, w: {} }), at: now } }, { quiet: true });
  // 이 초기화와, 그 뒤에 같은 모드를 또 초기화한 것은 더 되돌릴 게 없음 (이미 그 전으로 돌아왔음)
  save(RESET_KEY, snaps.filter(x => x.id < id || (x.part ? !Object.keys(x.m).every(m => snap.m[m]) : !Object.keys(x.m).some(m => snap.m[m]))));
  sync.soon();
  return true;
}
// 지금 이 기기에서 에이전트가 바꿀 수 있는 설정과 지금 값 (ai.js pickSets · controlsText)
// said: 이번에 오간 말. 가끔만 쓰는 것(only)은 그 얘기가 나왔을 때만 넘기고, 그때만 바꿀 수 있음 (글자 수를 아끼고, 엉뚱하게 바꾸지 않게)
// null이면 전부 (Groq가 아닌 곳은 글자 수가 넉넉하고, 표가 말마다 달라지면 캐시를 못 씀)
function ctrlTable(said = null) {
  const val = x => (typeof x === 'function' ? x() : x);
  return CTRL.filter(c => (!c.only || said == null || c.only.test(said)) && (!c.when || c.when())).map(c => ({ k: c.k, name: c.name, kind: c.kind, note: c.note || '', now: String(c.get()),
    ...(c.kind === 'pick' ? { vals: c.vals() } : c.kind === 'num' ? { min: val(c.min), max: val(c.max), step: c.step } : c.kind === 'own' ? { hint: c.hint, parse: c.parse } : { days }) }));
}
// 총정리 이번 바퀴에서 한 단어를 n개로 (진도 맞추기 창의 '개수로 맞추기'와 같음. '기록에서 찾기'로 고른 단어는 그대로 두고 모자란 만큼만 개수로)
function setSweepDone(total) {
  const sp = sweepPick();
  if (!sp || sp.phase !== 'final') return;
  const c0 = sweepCredit(), ids = c0 && c0.start === sp.start ? c0.ids : [];
  const cred = n => (ids.length || n ? { start: sp.start, exam: settings.exam, ids, n } : null);
  const n = Math.max(0, Math.min(sp.total, Math.round(total)) - sweepPick(cred(0)).done);
  setSweep({ credit: cred(n) });
}
// 값을 화면 이름으로 (카드·바뀐 줄)
function ctrlValName(k, v) {
  const c = CTRL_BY[k];
  if (!c) return v;
  if (c.show) return c.show(v);
  if (c.kind === 'range') { const [a, b] = String(v).split('-'); return a === b ? `DAY ${a}` : `DAY ${a}~${b}`; }
  if (c.kind === 'num') return k === 'rate' ? `${v}x` : k === 'sweepDone' ? `${v}단어` : `${v}개`;
  const hit = c.vals().find(([x]) => x === v);
  return hit ? hit[1] : v;
}
const setLine = s => (CTRL_BY[s.k] && CTRL_BY[s.k].once ? `${CTRL_BY[s.k].name}${CTRL_BY[s.k].what ? ':' : ''} ${ctrlValName(s.k, s.v)}` : `${CTRL_BY[s.k] ? CTRL_BY[s.k].name : s.k} ${ctrlValName(s.k, s.from)} → ${ctrlValName(s.k, s.v)}`);
// 설정을 바꾸고 되돌릴 값을 돌려줌. 이미 그 값이면 건너뜀
function applySets(sets) {
  const done = [];
  for (const s of sets) {
    const c = CTRL_BY[s.k];
    if (!c || (c.when && !c.when())) continue;
    const from = String(c.get());
    if (from === s.v) continue;
    const id = c.set(s.v);
    if (c.once && !id) continue; // 못 했음
    done.push({ k: s.k, v: s.v, from, ...(c.once ? { id } : {}) });
  }
  return done;
}
// 되돌리기: 거꾸로 (테마 → 밝기처럼 서로 걸린 것도 원래대로)
function undoSets(done) {
  for (const s of [...done].reverse()) { const c = CTRL_BY[s.k]; if (c && c.once) c.undo(s.id); else if (c && String(c.get()) !== s.from) c.set(s.from); }
}

// ---------- 에이전트의 단어장 일: 형광펜 칠하기·지우기, 내 단어장에 넣기 ----------
// 단어 이름 → 단어책 단어들(같은 단어가 여러 DAY면 다), 없으면 내 단어
const wordsNamed = w => { const k = myKey(w); const b = words.filter(x => myKey(x.word) === k); return b.length ? b : myWords.filter(x => myKey(x.word) === k); };
// 에이전트가 낸 형광펜(mark)을 단어장에서 찾음 → { marks: [{ w, on, ids, day }], miss: [못 찾은 단어] }. 이미 그 상태면 뺌
function pickMarks(mark) {
  const marks = [], miss = [];
  for (const [list, on] of [[(mark && mark.on) || [], true], [(mark && mark.off) || [], false]]) {
    for (const w of list) {
      const hit = wordsNamed(w);
      if (!hit.length) { miss.push(w); continue; }
      const ids = hit.filter(x => isUnknown(x.id) !== on).map(x => x.id);
      if (ids.length) marks.push({ w: hit[0].word, on, ids, day: hit[0].day || 0 });
    }
  }
  return { marks, miss };
}
function applyMarks(list) {
  const done = [], now = Date.now();
  for (const x of list) for (const id of x.ids) {
    const from = isUnknown(id);
    if (from === x.on) continue;
    marks[id] = { on: x.on ? 1 : 0, t: now };
    done.push({ id, w: x.w, on: x.on, from });
  }
  if (done.length) { save(KEY.marks, marks); sync.soon(); }
  return done;
}
function undoMarks(done) {
  const now = Date.now();
  for (const x of done) marks[x.id] = { on: x.from ? 1 : 0, t: now };
  if (done.length) { save(KEY.marks, marks); sync.soon(); }
}
// 에이전트가 낸 내 단어(add) → { adds: [{ row }] 새로 넣을 것, info: ['ubiquitous: 단어책 DAY 27에 있어요', …] }
// 단어책 단어·이미 있는 내 단어는 넣지 않음 (넣으면 그 카드가 처음부터 다시가 됨. 단어책 단어는 형광펜으로)
const coachRow = x => ({ line: 0, word: x.w, meaning: x.m, date: dateStr(), form: '', pos: '', ex: x.ex || '', exko: x.exko || '', ex2: '', ex2ko: '', src: '에이전트' });
function pickAdds(add) {
  const rows = (add || []).map(coachRow);
  const adds = [], info = [];
  matchRows(rows, words, myStore).forEach((en, i) => {
    if (en.act === 'new' || en.act === 'deriv') adds.push({ row: rows[i] });
    else if (en.act === 'book' && en.book) info.push(`${en.book.word}: 단어책 DAY ${en.book.day}에 있어서 안 넣었어요`);
    else info.push(`${rows[i].word}: 이미 내 단어예요`);
  });
  return { adds, info };
}
function applyAdds(list) {
  if (!list.length) return null;
  const entries = matchRows(list.map(x => x.row), words, myStore).filter(en => en.act === 'new' || en.act === 'deriv');
  if (!entries.length) return null;
  const book = addBookPick() || DEFAULT_BOOK;
  const { store, newMy } = applyImport(myStore, entries, { book });
  saveMy(store);
  sync.now();
  return { book, keys: newMy.map(keyOfId), words: entries.map(en => en.row.word) };
}
function undoAdds(done) {
  if (!done || !done.keys.length) return;
  let st = myStore;
  const now = Date.now();
  for (const k of done.keys) st = deleteMy(st, k, now);
  saveMy(st);
  sync.now();
}
// 아직 안 한 카드의 줄: 설정은 지금 값 → 바꿀 값, 형광펜, 내 단어(뜻까지)
function setItemLines(m) {
  return [
    ...(m.sets || []).map(s => setLine({ ...s, from: CTRL_BY[s.k] ? String(CTRL_BY[s.k].get()) : '' })),
    ...(m.marks || []).map(x => `형광펜 ${x.on ? '칠하기' : '지우기'}: ${x.w}${x.day ? ` (DAY ${x.day})` : ''}`),
    ...(m.adds || []).map(x => `내 단어장에 넣기: ${x.row.word} — ${x.row.meaning}`),
  ];
}
// 카드·바뀐 줄에 보일 글 (설정 · 형광펜 · 내 단어)
function bookLines({ k = [], a = null } = {}) {
  const on = [...new Set(k.filter(x => x.on).map(x => x.w))], off = [...new Set(k.filter(x => !x.on).map(x => x.w))];
  return [on.length ? `형광펜 칠함: ${on.join(', ')}` : '', off.length ? `형광펜 지움: ${off.join(', ')}` : '', a && a.words.length ? `'${bookName(a.book)}'에 넣음: ${a.words.join(', ')}` : ''].filter(Boolean);
}

// ---------- 에이전트의 바로 가기 (지금 할 것 · 열 화면) ----------
const BOOK_FILTER = { all: '전체', wrong: '오답', new: '미학습', done: '암기 완료', unknown: '형광펜' };
const goNum = g => { const n = parseInt(g.arg, 10); return Number.isFinite(n) && n > 0 ? n : 0; };
// [이름, 버튼 글자] · 못 하는 것이면 null
// 계정 창: 로그인했을 때만 되는 것과 안 했을 때만 되는 것 (지금 안 맞으면 '' = 계정 화면)
const acctArg = g => ((sync.enabled && sync.kind === 'account' ? ['password', 'delete'] : ['login', 'signup']).includes(g.arg) ? g.arg : '');
// 설정 화면을 그 칸이 보이게 엶
function openSettingsAt(arg) {
  openTab('settings');
  const c = $({ quiz: '#set-quiz', look: '#set-screen', ai: '#ai-card', app: '#set-app' }[arg] || '#none');
  if (c) { pressSeg('#set-tabs', c.dataset.tab); c.scrollIntoView({ block: 'start' }); }
}
function goInfo(g) {
  const n = goNum(g);
  switch (g.what) {
    case 'today': return [inSweep() ? (inKeep() ? '오늘 감 유지' : '오늘 총정리') : '오늘의 학습', '시작'];
    case 'review': return ['오늘의 복습', '시작'];
    case 'extraNew': return [`추가 학습 ${n ? Math.min(100, Math.max(5, n)) : settings.extraN}개`, '시작'];
    case 'extraReview': return [`추가 복습 ${n ? Math.min(100, Math.max(5, n)) : settings.extraN}개`, '시작'];
    case 'day': return days.includes(n) ? [`DAY ${n} 학습`, '시작'] : null;
    case 'wrong': return ['범위의 다시 볼 단어', '시작'];
    case 'unknown': return ['형광펜 단어 테스트', '시작'];
    case 'book': return [`단어장 · ${BOOK_FILTER[g.arg] || '전체'}`, '열기'];
    case 'dayBook': return days.includes(n) ? [`DAY ${n} 단어장`, '열기'] : null;
    case 'sched': return settings.exam ? ['내 일정표', '열기'] : null;
    case 'plan': return ['학습 계획', '열기'];
    case 'settings': return [`설정${{ quiz: ' · 공부', look: ' · 화면', ai: ' · AI', app: ' · 앱 정보' }[g.arg] || ''}`, '열기'];
    case 'account': return [{ login: '로그인', signup: '회원가입', password: '비밀번호 바꾸기', delete: '계정 지우기' }[acctArg(g)] || '계정 · 다른 기기와 진도 맞추기', '열기'];
    case 'mode': return ['ex', 'word'].includes(g.arg) && (g.arg === 'word') !== WORD ? [`${g.arg === 'word' ? '단어' : '예문'} 모드로 가기`, '가기'] : null;
    case 'syncNow': return sync.enabled ? ['지금 동기화', '하기'] : ['로그인하면 다른 기기와 맞춰져요', '열기'];
    case 'logout': return sync.enabled ? ['로그아웃', '하기'] : null;
    case 'backup': return ['백업 저장', '저장'];
    case 'restore': return ['백업 불러오기', '고르기'];
    case 'myFile': return myWords.length ? [`내 단어 ${myWords.length}개 파일`, '내보내기'] : null;
    case 'update': return ['새 버전 확인', '하기'];
    case 'reload': return ['단어장 다시 불러오기', '하기'];
    case 'voice': return ['발음 들어 보기', '듣기'];
    case 'tour': return ['사용법 둘러보기', '시작'];
    case 'report': return ['이상한 점 알려 주기', '열기'];
    case 'myImport': return [aiWordsReady(true) ? '내 단어 올리기' : '내 단어 올리기 (사진 · 글)', '열기'];
    case 'wrongFile': { const k = wrongRows(n).length; return k ? [`많이 틀린 단어 ${k}개 정리 파일`, '내보내기'] : null; }
  }
  return null;
}
// 많이 틀린 단어 정리: 단어책·내 단어 전부(학습 범위 밖 포함)에서 두 모드 기록을 합쳐 많이 틀린 순 (core.js rankWrong)
// 최근에 쓴 오답은 에이전트가 아는 학습 기록(최근 14일)에서 단어마다 세 개까지
function wrongRows(n = 0) {
  const os = load(OTHER_P + 'stats.v1', {}), live = x => (x && !x.del ? x : null);
  const given = new Map();
  for (const e of cleanLog(load(LOG_KEY, [])).reverse()) {
    if (e.o !== 'wrong' || !e.id || !e.g) continue;
    const g = given.get(e.id) || [];
    if (g.length < 3 && !g.includes(e.g)) given.set(e.id, [...g, e.g]);
  }
  const items = [];
  for (const w of [...words, ...myWords]) {
    const a = live(stats[w.id]), b = live(os[w.id]);
    if (!((a && a.w) || (b && b.w))) continue;
    const last = !b || (a && (a.s || 0) >= (b.s || 0)) ? a : b;
    items.push({
      word: w.word, pos: w.pos, meaning: w.meaning, where: dayTag(w), ex: w.ex1, exko: w.ex1ko,
      e: WORD ? b : a, m: WORD ? a : b, state: wordState(normalizeStat(last)), mark: isUnknown(w.id), given: given.get(w.id) || [],
    });
  }
  return rankWrong(items, n);
}
function exportWrong(n = 0) {
  const rows = wrongRows(n);
  if (!rows.length) return toast('아직 틀린 단어가 없어요');
  const blob = new Blob(['\ufeff' + wrongCSV(rows)], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `voca-wrong-${dateStr()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(`많이 틀린 단어 ${rows.length}개를 파일로 내보냈어요`);
}
function runGo(g) {
  const n = goNum(g);
  const extra = () => { if (n) { settings.extraN = Math.min(100, Math.max(5, Math.round(n / 5) * 5)); saveSettings(); } };
  switch (g.what) {
    case 'today': return inSweep() ? startSession('review') : startSession('today');
    case 'review': return startSession('review');
    case 'extraNew': extra(); return startSession('extraNew');
    case 'extraReview': extra(); return startSession('extraReview');
    case 'day': soloDay = n; return startSession('day');
    case 'wrong': case 'unknown': return startSession(g.what);
    case 'book': openBook(); if (BOOK_FILTER[g.arg]) { listFilter = g.arg; renderList(); } return;
    case 'dayBook': return openDayBook(n);
    case 'sched': return openSched();
    case 'plan': planFrom = null; renderHome(); return show('plan');
    case 'settings': return openSettingsAt(g.arg);
    case 'account': return acctArg(g) ? openAccount(acctArg(g)) : openAccountScreen();
    case 'mode': return document.querySelector(`.mode-switch a[data-m="${g.arg === 'word' ? 'wd' : 'ex'}"]`).click();
    case 'syncNow': return sync.enabled ? $('#btn-sync-now').click() : openAccountScreen();
    case 'logout': return $('#btn-sync-off').click();
    case 'backup': return exportProgress();
    case 'restore': return $('#import-file').click();
    case 'myFile': return exportMy();
    case 'update': return $('#btn-update').click();
    case 'reload': return $('#btn-reload').click();
    case 'voice': return $('#btn-test-voice').click();
    case 'tour': goHome(false); setTimeout(startTour, 250); return;
    case 'report': return openReport(null);
    case 'myImport': return openMyImport();
    case 'wrongFile': return exportWrong(n);
  }
}
function goCard(g) {
  const box = el('div', 'chat-plan quiz-card');
  const info = goInfo(g) || ['지금은 할 수 없어요', '시작'];
  const text = el('div', 'qc-text');
  text.append(el('b', null, info[0]), el('span', null, { 열기: '눌러서 그 화면으로 가요', 내보내기: '눌러서 받아요 · 엑셀·구글 시트에서 열려요', 저장: '눌러서 받아요 · 진도·설정 모두', 고르기: '눌러서 백업 파일을 골라요', 시작: '눌러서 바로 시작해요' }[info[1]] || '눌러서 바로 해요'));
  const go = el('button', 'btn small cp-ok', info[1]);
  go.type = 'button';
  go.disabled = !goInfo(g);
  go.addEventListener('click', () => runGo(g));
  box.append(text, go);
  return box;
}

function quizCard(q) {
  const box = el('div', 'chat-plan quiz-card');
  const list = q.what === 'due' ? null : quizWords(q);
  const title = q.what === 'due' ? '오늘의 복습' : q.what === 'wrong' ? '다시 볼 단어' : q.what === 'words' ? '에이전트가 고른 단어' : '약한 단어';
  const text = el('div', 'qc-text');
  text.append(el('b', null, list ? `${title} ${list.length}개` : title), el('span', null, list && list.length ? list.slice(0, 4).map(w => w.word).join(', ') + (list.length > 4 ? ' …' : '') : list ? '지금 풀 단어가 없어요' : `${MODE_NAME} 문제로 풀어요`));
  const go = el('button', 'btn small cp-ok', '시작');
  go.type = 'button';
  go.disabled = !!list && !list.length;
  go.addEventListener('click', () => {
    if (q.what === 'due') startSession('review');
    else startSession('mine', list, { label: `에이전트와 · ${title}` });
  });
  box.append(text, go);
  return box;
}

function openCoachChat() {
  const d = $('#coach'), log = $('#cc-log'), inp = $('#cc-input'), send = $('#cc-send'), chips = $('#cc-chips'), mem = $('#cc-mem');
  const chat = loadChat();
  const today = dateStr(), opened = Date.now();
  let busy = false, card = null, mood = 'normal', open = true;
  // 받는 중인 에이전트 말: 받은 글(target)을 한 번에 붙이지 않고 몇 글자씩 늘려 보여 줌 (조각이 몰려 와도 고르게)
  const live = { target: '', n: 0, raf: 0, el: null, done: null };
  const last = chat.items[chat.items.length - 1];
  // 그날 첫 인사 (g: 날짜, 기기마다 하나씩 생겨도 동기화로 합칠 때 하루에 하나만 남김)
  if (!last || dateStr(last.t) !== today) chat.items.push({ who: 'coach', text: coachGreeting(), t: Date.now(), mood: 'cheer', g: today });
  // 총정리 상의: 느낌표가 떠 있으면 에이전트가 먼저 꺼내고(그 총정리에 한 번만 말함) 카드를 이야기 맨 아래에
  let sweepEl = null, mainEl = null;
  // 주 단어장 묻기: 그 일에 한 번만 말하고 카드를 이야기 맨 아래에
  const openMainAsk = () => {
    const a = mainAskNow();
    if (!a) return;
    if (!chat.items.some(m => m.ma === `${a.kind}:${a.key}`)) chat.items.push({ who: 'coach', text: a.say, t: Date.now(), mood: 'cheer', ma: `${a.kind}:${a.key}` });
    mainEl = mainAskCard(a, (id, same) => {
      mainEl = null;
      chat.items.push({ who: 'note', text: mainAskSaid(id, same), t: Date.now() });
      chat.items.push({ who: 'app', text: `학생이 에이전트 화면의 주 단어장 카드에서 고름: ${mainAskSaid(id, same)}`, t: Date.now(), hide: true });
      saveChat(chat);
      mood = 'happy';
      draw();
    });
    saveChat(chat);
  };
  // 에이전트가 먼저 제안: 학습이 끝난 뒤 처음 에이전트 화면을 열면 '방금 틀린 단어에 형광펜 칠해 둘까요?' 카드 (AI를 부르지 않음, 한 번만, 6시간 안)
  const offerMarks = () => {
    const offer = load(OFFER_KEY, null);
    if (!offer) return;
    save(OFFER_KEY, null);
    if (Date.now() - offer.t > 6 * 3600e3) return;
    const ws = (offer.ids || []).map(id => byId.get(id)).filter(w => w && !isUnknown(w.id));
    if (ws.length < 2) return;
    const names = ws.slice(0, 4).map(w => w.word).join(', ') + (ws.length > 4 ? ' …' : '');
    const t = Date.now();
    chat.items.push({ who: 'coach', text: `방금 '${offer.label}'에서 틀린 ${ws.length}개(${names})에 형광펜 칠해 둘까요? 나중에 단어장의 형광펜이나 형광펜 테스트로 모아 볼 수 있어요.`, t, mood: 'normal' });
    const m = { who: 'app', kind: 'set', sets: [], marks: ws.map(w => ({ w: w.word, on: true, ids: [w.id], day: w.day || 0 })), adds: [], t: t + 1 };
    m.text = `[앱] 에이전트가 먼저 낸 바꾸기 카드: ${setItemLines(m).join(' · ')}`;
    chat.items.push(m);
    saveChat(chat);
  };
  const openSweepTalk = () => {
    const g = sweepGoal();
    if (!chat.items.some(m => m.sw === g && dateStr(m.t) === today)) chat.items.push({ who: 'coach', text: sweepTalkSay(), t: Date.now(), mood: 'cheer', sw: g });
    sweepEl = sweepTalkCard(said => {
      sweepEl = null;
      chat.items.push({ who: 'note', text: `총정리 일정을 정했어요(두 모드 같이): ${said}`, t: Date.now() });
      chat.items.push({ who: 'app', text: `학생이 에이전트 화면의 총정리 일정 카드에서 '이렇게 할게요'를 누름: ${said}`, t: Date.now(), hide: true });
      saveChat(chat);
      mood = 'happy';
      draw();
      toast('총정리 일정을 정했어요', 2500);
    });
    saveChat(chat);
  };
  if (sweepTalkPending()) openSweepTalk();
  else openMainAsk();
  offerMarks();
  $('#cc-name').textContent = coachTitle();
  $('#cc-sub').textContent = `${aiCoachName()} · 예문·단어 같이 · ${sync.enabled ? '기기끼리 맞춤' : '이 기기에만 저장'}`;
  $('#cc-mem-info').textContent = `${sync.enabled ? '동기화를 켜 둬서 다른 기기에서도 이어져요.' : '이 기기에만 저장돼요. 다른 기기로 옮겨지지 않아요.'} 에이전트의 AI는 ${aiCoachName()}예요.`;
  $('#cc-menu').hidden = false;
  $('#cc-ask').hidden = false;
  $('#cc-noai').hidden = true;
  $('#cc-chips').hidden = false;
  const dayLabel = t => { const x = dateStr(t); return x === today ? '오늘' : x === addDays(today, -1) ? '어제' : fmtDay(x); };
  // AI에게 넘길 앞선 이야기 (실패 안내와 '기억해 둘게요' 줄은 뺌)
  // t는 AI에 보내지 않고, 다음 번에도 같은 이야기부터 넘기려고(캐시) 씀
  const forAi = (items = chat.items) => items.filter(m => !m.err && m.who !== 'note').map(m => ({ who: m.who, text: m.text, day: fmtDay(dateStr(m.t)), t: m.t }));
  const cardBox = (c, liveCard) => {
    const box = el('div', 'chat-plan');
    box.appendChild(el('div', 'cp-title', c.title));
    for (const l of c.lines) box.appendChild(el('div', 'cp-line', l));
    if (!liveCard) return box;
    let pick = c.ok || null;
    const okBtn = el('button', 'btn small cp-ok', '이렇게 할게요');
    okBtn.type = 'button';
    if (c.choices) {
      const row = el('div', 'cp-choices');
      for (const o of c.choices) {
        const b = el('button', 'cp-choice');
        b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        b.append(el('b', null, o.label), el('span', null, o.sub));
        b.addEventListener('click', () => {
          pick = o.pick;
          row.querySelectorAll('.cp-choice').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
          okBtn.disabled = false;
        });
        row.appendChild(b);
      }
      box.appendChild(row);
      okBtn.disabled = true;
    }
    if (c.alt) {
      const b = el('button', 'btn small secondary cp-alt', c.alt[0]);
      b.type = 'button';
      b.addEventListener('click', () => { if (!busy) showCard(c.alt[1]); });
      box.appendChild(b);
    }
    if (c.ok || c.choices) {
      okBtn.addEventListener('click', () => {
        if (!pick) return;
        const said = applyProposal(pick);
        card = null;
        chat.items.push({ who: 'note', text: `일정을 바꿨어요(${pick.rest && !pick.fix && !pick.review && pick.today == null ? '두 모드 같이' : MODE_NAME}): ${said}`, t: Date.now() });
        chat.items.push({ who: 'app', text: `학생이 '이렇게 할게요'를 눌러 ${MODE_NAME} 일정을 바꿈: ${said}. ${planNowText()}`, t: Date.now(), hide: true });
        saveChat(chat);
        mood = 'happy';
        draw();
        toast(said, 3000);
      });
      box.appendChild(okBtn);
    }
    return box;
  };
  const draw = () => {
    if (!dropOn()) $('#cc-char').innerHTML = coachSvg(mood);
    drawCoachToday();
    renderSched(); // 에이전트 말로 일정을 바꾸거나 되돌리면 열린 일정표도 같이
    log.innerHTML = '';
    let day = '';
    for (const m of chat.items.slice(-80)) {
      if (m.hide) continue;
      const dl = dayLabel(m.t);
      if (dl !== day) { day = dl; log.appendChild(el('div', 'chat-day', dl)); }
      if (m.who === 'note') {
        const n = el('div', 'chat-note', m.text);
        // 에이전트 안을 적용한 줄: 되돌리기 (한 번만)
        if ((m.undo || m.undoSet) && !m.undone) {
          const u = el('button', 'note-undo', '되돌리기');
          u.type = 'button';
          u.addEventListener('click', () => {
            if (busy) return;
            if (m.undoSet && (Array.isArray(m.undoSet) ? m.undoSet : m.undoSet.s || []).some(x => CTRL_BY[x.k] && CTRL_BY[x.k].canUndo && !CTRL_BY[x.k].canUndo(x.id))) { toast('되돌릴 기록이 이 기기에 없어요. 지운 기기에서 30일 안에 되돌릴 수 있어요', 4000); return; }
            m.undone = true;
            if (m.undoSet) {
              const d = Array.isArray(m.undoSet) ? { s: m.undoSet } : m.undoSet; // 예전(설정만)은 배열
              undoSets(d.s || []);
              undoMarks(d.k || []);
              undoAdds(d.a);
              const said = [...(d.s || []).map(x => CTRL_BY[x.k] && CTRL_BY[x.k].once ? (CTRL_BY[x.k].back ? CTRL_BY[x.k].back(x.v) : CTRL_BY[x.k].name) : `${CTRL_BY[x.k] ? CTRL_BY[x.k].name : x.k} ${ctrlValName(x.k, x.from)}`), ...((d.k || []).length ? ['형광펜'] : []), ...(d.a && d.a.words.length ? [`내 단어 ${d.a.words.join(', ')} 뺌`] : [])].join(' · ');
              chat.items.push({ who: 'note', text: `원래대로 돌렸어요: ${said}`, t: Date.now() });
              chat.items.push({ who: 'app', text: `학생이 방금 에이전트가 한 것을 되돌림: ${said}`, t: Date.now(), hide: true });
              saveChat(chat);
              draw();
              toast('원래대로 돌렸어요', 2500);
              return;
            }
            undoOption(m.undo);
            chat.items.push({ who: 'note', text: '일정을 원래대로 돌렸어요', t: Date.now() });
            chat.items.push({ who: 'app', text: `학생이 방금 적용한 일정을 되돌림. 지금 달력:\n${calendarText()}`, t: Date.now(), hide: true });
            saveChat(chat);
            draw();
            toast('원래대로 돌렸어요', 2500);
          });
          n.appendChild(u);
        }
        log.appendChild(n);
        continue;
      }
      if (m.who === 'app' && m.kind === 'opts') { log.appendChild(optionsCard(m, m === lastOpts() && !m.done && dateStr(m.t) === today, (o, extra) => applyOpts(m, o, extra))); continue; }
      if (m.who === 'app' && m.kind === 'quiz') { log.appendChild(quizCard(m.quiz)); continue; }
      if (m.who === 'app' && m.kind === 'go') { log.appendChild(goCard(m.go)); continue; }
      if (m.who === 'app' && m.kind === 'set') { log.appendChild(setCard(m, m === lastSet() && !m.done && dateStr(m.t) === today)); continue; }
      if (m.who === 'app') { log.appendChild(card && card.item === m ? cardBox(card.data, true) : cardBox(m.card || { title: '에이전트 계산', lines: m.text.split('\n') }, false)); continue; }
      const b = el('div', `chat-msg ${m.who === 'me' ? 'me' : 'bot'}` + (m.err ? ' err' : ''), m.text);
      if (m.who === 'me') b.dataset.t = m.t; // 방울이 올라앉을 칸을 찾게
      if (m.err && m.retry) {
        const r = el('button', 'chat-retry');
        r.type = 'button';
        r.innerHTML = ICON.retry;
        r.setAttribute('aria-label', '다시 보내기');
        r.title = '다시 보내기';
        r.addEventListener('click', () => { if (busy || coachTalking) return; chat.items.splice(chat.items.indexOf(m), 1); talk(m.retry, true); });
        b.appendChild(r);
      }
      log.appendChild(b);
    }
    if (sweepEl) log.appendChild(sweepEl); // 총정리 상의 카드 (고르던 것은 그대로)
    if (mainEl) log.appendChild(mainEl); // 주 단어장 묻기 카드
    if (!chat.who) log.appendChild(nameCard()); // 처음 만남: 뭐라고 부를지
    live.el = null;
    if (busy && live.target) { live.el = el('div', 'chat-msg bot live', live.target.slice(0, live.n)); log.appendChild(live.el); }
    else if (busy) { const t = el('div', 'chat-msg bot typing'); t.setAttribute('aria-label', '에이전트가 생각하고 있어요'); t.append(el('i'), el('i'), el('i')); log.appendChild(t); }
    log.scrollTop = log.scrollHeight;
    send.disabled = busy || !inp.value.trim();
    drop()?.drawn();
  };
  // 한 화면(1/60초)마다 남은 글의 1/14쯤, 적어도 2글자씩. 밀린 글이 많으면 빨리, 따라잡으면 받는 속도대로
  const liveTick = () => {
    live.raf = 0;
    const t = live.target;
    if (live.n < t.length) live.n = Math.min(t.length, live.n + Math.max(2, Math.ceil((t.length - live.n) / 14)));
    if (!open) live.n = t.length;
    if (open && (!live.el || !live.el.isConnected)) draw();
    else if (open) {
      const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 60; // 위로 올려 읽는 중이면 안 끌어내림
      live.el.textContent = t.slice(0, live.n);
      if (atEnd) log.scrollTop = log.scrollHeight;
      drop()?.drawn();
    }
    if (live.n < t.length) live.raf = requestAnimationFrame(liveTick);
    else if (live.done) { const f = live.done; live.done = null; f(); }
  };
  const liveSet = t => {
    // 앞에 보여 준 글과 이어지지 않으면(다른 모델로 다시 받음, 다 받고 고친 말) 같은 데까지만 남기고 거기서부터
    const old = live.target;
    let k = 0;
    while (k < old.length && k < t.length && old[k] === t[k]) k++;
    if (live.n > k) live.n = k;
    live.target = t;
    if (!live.raf) live.raf = requestAnimationFrame(liveTick);
  };
  // 다 받은 말까지 마저 보여 주고 끝냄 (창을 닫았거나 화면이 꺼져 있으면 바로)
  const liveEnd = t => new Promise(done => {
    if (!open || document.hidden || !live.target) { cancelAnimationFrame(live.raf); Object.assign(live, { target: '', n: 0, raf: 0, el: null, done: null }); return done(); }
    live.done = () => { Object.assign(live, { target: '', n: 0, el: null }); done(); };
    liveSet(t);
  });
  // 처음 만났을 때: '뭐라고 부를까요?' (적거나 '괜찮아요'를 누를 때까지 이야기 맨 아래에)
  const nameCard = () => {
    const box = el('div', 'chat-plan name-card');
    box.appendChild(el('div', 'cp-title', '처음 만났네요! 뭐라고 부를까요?'));
    const row = el('div', 'nc-row');
    const inp = el('input', 'type-input');
    Object.assign(inp, { type: 'text', maxLength: 12, placeholder: '이름이나 별명', autocomplete: 'off', enterKeyHint: 'done' });
    inp.setAttribute('aria-label', '에이전트가 부를 이름');
    const ok = el('button', 'btn small cp-ok', '좋아요');
    ok.type = 'button';
    const done = name => {
      chat.who = { name: name.slice(0, 12), at: Date.now(), ...(name ? {} : { skip: 1 }) };
      if (name) chat.items.push({ who: 'coach', text: `반가워요, ${name}! 앞으로 이렇게 부를게요.`, t: Date.now(), mood: 'happy' });
      saveChat(chat);
      sync.soon();
      mood = name ? 'happy' : 'normal';
      draw();
    };
    ok.addEventListener('click', () => { const v = inp.value.trim(); if (!v) { inp.focus(); return; } done(v); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); ok.click(); } });
    const skip = el('button', 'btn small secondary', '괜찮아요');
    skip.type = 'button';
    skip.addEventListener('click', () => done(''));
    row.append(inp, ok);
    box.append(row, skip);
    return box;
  };
  // 에이전트 안 비교 카드: 가장 최근 것만 누를 수 있음
  const lastOpts = () => [...chat.items].reverse().find(m => m.who === 'app' && m.kind === 'opts');
  // auto: 학생이 분명히 시켜서 에이전트가 바로 적용한 것 (누르지 않아도 바뀌고, 아래 줄에서 되돌리기)
  const applyOpts = (m, o, extra, auto = false) => {
    if (busy) return;
    const rows = optionChanges(o, extra);
    const changes = rows.map(([k, v]) => `${k} ${v}`).join(' · ');
    const before = applyOption(o, extra);
    Object.assign(m, { done: auto ? '말한 대로 바꿨어요' : `'${o.label}'(으)로 했어요`, extra, pick: m.opts.indexOf(o), changes: rows });
    const sh = shortText(forecastWith().days);
    chat.items.push({ who: 'note', text: `일정을 바꿨어요: ${changes}${sh ? ` · 정한 개수대로면 시험 전까지 ${sh}가 남아요` : ''}`, t: Date.now(), undo: before });
    chat.items.push({ who: 'app', text: `${auto ? `학생이 시킨 대로 에이전트가 바로 바꿈` : `학생이 안 '${o.label}'을 골라 '이렇게 할게요'를 누름`} (${changes}). 바뀐 달력:\n${calendarText()}`, t: Date.now(), hide: true });
    saveChat(chat);
    mood = 'happy';
    draw();
    toast('일정을 바꿨어요', 2500);
  };
  // 설정 바꾸기 카드 (에이전트가 권하거나 학생이 분명히 고르지 않았을 때). 가장 최근 것만 누를 수 있음
  const lastSet = () => [...chat.items].reverse().find(m => m.who === 'app' && m.kind === 'set');
  const setCard = (m, liveCard) => {
    const box = el('div', 'chat-plan');
    const ch = m.done && m.changed ? (Array.isArray(m.changed) ? { s: m.changed } : m.changed) : null;
    box.appendChild(el('div', 'cp-title', m.done ? m.done : ((m.marks || []).length || (m.adds || []).length) && !(m.sets || []).length ? '단어장' : (m.sets || []).every(x => x.k === 'reset' || x.k === 'resetDay') ? '진도 초기화' : '설정 바꾸기'));
    const lines = ch ? [...(ch.s || []).map(setLine), ...bookLines(ch)] : setItemLines(m);
    for (const l of lines) box.appendChild(el('div', 'cp-line', l));
    if (liveCard) {
      const ok = el('button', 'btn small cp-ok', '이렇게 할게요');
      ok.type = 'button';
      ok.addEventListener('click', () => applySetItem(m));
      box.appendChild(ok);
    }
    return box;
  };
  // auto: 학생이 분명히 시켜서 에이전트가 바로 바꾼 것 (아래 줄에서 되돌리기)
  const applySetItem = (m, auto = false) => {
    if (busy && !auto) return;
    const done = { s: applySets(m.sets || []), k: applyMarks(m.marks || []), a: applyAdds(m.adds || []) };
    const any = done.s.length || done.k.length || (done.a && done.a.words.length);
    m.done = any ? (auto ? '말한 대로 했어요' : '했어요') : '이미 그렇게 되어 있어요';
    m.changed = done;
    if (auto) m.hide = true; // 바로 한 건 카드 없이 '…했어요 · 되돌리기' 줄만 (AI에겐 그대로 넘어감)
    if (any) {
      const only = done.s.length && !done.k.length && !done.a && done.s.every(x => x.k === done.s[0].k) && (CTRL_BY[done.s[0].k] || {}).what; // '초기화했어요: 예문 모드'
      const said = [...done.s.map(x => (only ? ctrlValName(x.k, x.v) : setLine(x))), ...bookLines(done)].join(' · ');
      const what = !done.s.length ? '' : done.k.length || done.a ? '바꿨어요' : done.s.every(x => x.k === 'sweepDone') ? '진도를 맞췄어요' : only || '설정을 바꿨어요'; // 단어장 일만이면 '형광펜 칠함: …' 그대로
      chat.items.push({ who: 'note', text: what ? `${what}: ${said}` : said, t: Date.now(), undoSet: done });
      chat.items.push({ who: 'app', text: `${auto ? '학생이 시킨 대로 에이전트가 바로 함' : "학생이 카드에서 '이렇게 할게요'를 누름"}: ${only ? `${CTRL_BY[done.s[0].k].name} ` : ''}${said}`, t: Date.now(), hide: true });
      mood = 'happy';
      toast(only ? `${only} · '되돌리기'로 살릴 수 있어요` : done.s.length ? '설정을 바꿨어요' : '단어장에 했어요', 2500);
    }
    saveChat(chat);
    if (!auto) draw();
  };
  // AI가 읽을 안 요약: 안마다 바뀌는 것과 앱이 계산한 날짜별 양
  const optsText = opts => opts.map((o, i) => {
    const fc = forecastWith(o);
    const days = stripRange(fc, o, {}).filter(x => x.kind !== 'after').map(x => `${+x.day.slice(5, 7)}/${+x.day.slice(8)}(${weekday(x.day)}) ${x.kind === 'exam' ? '시험' : x.kind === 'rest' ? '쉼' : x.kind === 'pause' ? '단어책 쉼' : `${dayCellText(x)}${dayCellUnit(x) === '문제' ? '문제' : '개'}`}`).join(', ');
    return `[앱 계산] 안 ${String.fromCharCode(65 + i)} '${o.label}': ${optionChanges(o).map(([k, v]) => `${k} ${v}`).join(' · ')} → ${days}`;
  }).join('\n');
  // 앱이 계산한 카드를 이야기에 붙임 (가장 최근 카드만 누를 수 있음)
  const showCard = ch => {
    const data = modeProposal(ch);
    if (!data) return;
    const text = [data.title, ...data.lines, ...(data.choices || []).map(o => `선택지 [${o.label}] ${o.sub}`)].join('\n');
    const item = { who: 'app', text, t: Date.now(), card: { title: data.title, lines: [...data.lines, ...(data.choices || []).map(o => `${o.label}: ${o.sub}`)] } };
    chat.items.push(item);
    card = { item, data };
    saveChat(chat);
    draw();
  };
  // 토큰 아끼기: 앞선 이야기는 최근 것만 넘기고, 이번에 창 밖으로 밀려나는 이야기는 AI가 짧은 메모로 줄여 둠.
  // 넘칠 때만(이야기 일고여덟 번에 한 번) AI를 한 번 더 부름. 실패하면 10분 동안은 다시 안 해 봄(요약 없이 그대로 이야기)
  const catchUp = async history => {
    const upTo = (chat.sum && chat.sum.upTo) || 0;
    const drop = history.slice(0, chatStart(history)).filter(h => (h.t || 0) > upTo);
    if (!drop.length || Date.now() - (chat.sumFail || 0) < 600000) return;
    const text = await aiCoachSummary({ summary: chat.sum ? chat.sum.text : '', history: drop });
    if (!text) { chat.sumFail = Date.now(); saveChat(chat); return; }
    chat.sum = { text, upTo: drop[drop.length - 1].t || Date.now(), at: Date.now() };
    chat.sumFail = 0;
    saveChat(chat);
  };
  // tries: 앱을 나가 있는 동안 끊겨서 다시 보낸 횟수
  const talk = async (msg, again = false, tries = 0) => {
    msg = String(msg || '').trim();
    if (!msg || busy || (coachTalking && !tries)) return;
    busy = coachTalking = true;
    let mine = again ? [...chat.items].reverse().find(m => m.who === 'me' && m.text === msg) : null;
    if (!mine) chat.items.push(mine = { who: 'me', text: msg, t: Date.now() });
    save(PENDING_KEY, { t: mine.t, text: msg }); // 앱이 꺼져 답을 못 받으면 다시 열 때 이어 받게
    // 앱을 나가면(화면 꺼짐·다른 앱) 폰이 연결을 끊을 수 있음 → 그동안 실패했으면 돌아왔을 때 한 번 더 보냄
    let away = document.hidden;
    const onVis = () => { if (document.hidden) away = true; };
    document.addEventListener('visibilitychange', onVis);
    saveChat(chat);
    mood = 'normal';
    drop()?.think();
    draw();
    // 다른 기기에서 방금 한 학습·이야기까지 알고 답하게, 보내기 전에 한 번 받아 옴 (늦으면 4초까지만 기다림)
    if (sync.enabled) await Promise.race([sync.now(), new Promise(r => setTimeout(r, 4000))]);
    const before = chat.items.filter(m => m !== mine && (m.t || 0) <= mine.t);
    const history = forAi(before);
    await catchUp(history);
    // 학생 말과 바로 앞 에이전트 말에 나온 단어를 찾아 그 자료를 같이 (퀴즈를 내고 학생이 답할 때도 그 단어를 알게)
    const prevCoach = [...history].reverse().find(h => h.who === 'coach');
    const prevMe = [...before].reverse().find(m => m.who === 'me');
    const said = aiCoachName() !== 'Groq' ? null : /^(응|ㅇ|네|넵|예|그래|좋아|그걸로|그렇게|그거|맞아)/.test(msg) && prevCoach ? `${msg} ${prevCoach.text}` : msg; // '응 그걸로'면 바로 앞 에이전트 말까지
    const res = await aiCoachChat({ char: coachChar(), facts: coachFacts(true), calendar: settings.exam ? calendarText() : '', controls: controlsText(ctrlTable(said)), resetMode: CTRL_BY.reset.when() ? (WORD ? 'word' : 'ex') : '', data: coachData(), lookup: coachLookup([msg, prevCoach ? prevCoach.text : '']), recent: recentText(prevMe ? prevMe.t : 0), weak: weakText(), notes: chat.notes.map(n => n.text), summary: chat.sum ? chat.sum.text : '', history, message: msg, day: nowLabel(today), today, onText: (t, m) => { if (m && t) drop()?.speak(m, msg, mine.t); liveSet(t); } }).catch(e => { console.error(e); return null; }); // 멈추면 받다 만 말이 저장 안 된 채 남고 '답하는 중'에서 못 벗어났음
    document.removeEventListener('visibilitychange', onVis);
    if (res && res.text) drop()?.speak(res.mood, msg, mine.t); // 받는 도중에 기분을 못 읽었으면 지금
    // 받은 말을 끝까지 보여 준 뒤에 이야기에 넣음 (실패면 받다 만 말은 지움)
    await liveEnd(res ? res.text : '');
    if (!res && away && tries < 2 && navigator.onLine !== false) {
      // 앱으로 돌아올 때까지 '생각하는 중'으로 기다렸다가 다시 보냄
      if (open) draw();
      await whenSeen();
      busy = false;
      return talk(msg, true, tries + 1);
    }
    busy = coachTalking = false;
    save(PENDING_KEY, null);
    if (!res) {
      chat.items.push({ who: 'coach', text: coachErrorText(), t: Date.now(), err: true, retry: msg });
      mood = 'worry';
    } else {
      mood = res.mood;
      if (res.text) chat.items.push({ who: 'coach', text: res.text, t: Date.now(), mood: res.mood });
      if (res.remember && !chat.notes.some(n => n.text === res.remember)) {
        chat.notes.push({ text: res.remember, t: Date.now() });
        chat.items.push({ who: 'note', text: `기억해 둘게요: ${res.remember}`, t: Date.now() });
      }
      if (res.plan) { saveChat(chat); if (open) showCard(res.plan); else { const data = modeProposal(res.plan); if (data) chat.items.push({ who: 'app', text: [data.title, ...data.lines].join('\n'), t: Date.now() }); } }
      const opts = resolveBookOpts(res.options);
      if (opts.length) {
        const m = { who: 'app', kind: 'opts', opts, pick: 0, text: optsText(opts), t: Date.now() };
        chat.items.push(m);
        // 주 단어장·복습 간격은 말로 시켜도 늘 카드에서 눌러야 바뀜 (사용자와 정함)
        if (res.apply && !opts[0].mainPlan && !opts[0].restX) applyOpts(m, opts[0], {}, true);
      }
      if (res.quiz) chat.items.push({ who: 'app', kind: 'quiz', quiz: res.quiz, text: `[앱] 바로 풀기 카드: ${res.quiz.what}${res.quiz.words.length ? ` (${res.quiz.words.join(', ')})` : ''} ${res.quiz.n}개`, t: Date.now() });
      // 설정 바꾸기: 앱의 설정 표로 거름(없는 설정·고를 수 없는 값·지금과 같은 값은 버림). 분명히 시켰으면 바로 바꾸고 되돌리기
      // 형광펜·내 단어도 같은 카드로: 단어장에서 찾고(없는 단어·단어책 단어는 알려 줌) 같은 규칙으로 바로 하거나 카드
      // 권·주차 범위는 학생 말에서 앱이 읽음 (무료 모델이 값을 가끔 틀리게 써서)
      const ur = (res.set || []).some(x => x.k === 'unitRange' || x.k === 'range') && CTRL_BY.unitRange.when() ? unitRangeFromText(unitCodes(mainBook()), msg) : null;
      if (ur) res.set = [...res.set.filter(x => x.k !== 'unitRange' && x.k !== 'range'), { k: 'unitRange', v: ur }];
      const sets = pickSets(res.set, ctrlTable(said));
      const { marks: mk, miss } = pickMarks(res.mark);
      const { adds, info } = pickAdds(res.add);
      const notes = [...(miss.length ? [`단어장에 없어서 형광펜을 못 칠했어요: ${miss.join(', ')}`] : []), ...info];
      if (sets.length || mk.length || adds.length) {
        const m = { who: 'app', kind: 'set', sets, marks: mk, adds, t: Date.now() };
        m.text = `[앱] 바꾸기 카드: ${setItemLines(m).join(' · ')}`;
        chat.items.push(m);
        if (res.setNow) applySetItem(m, true);
        if (res.setNow && sets.some(x => CTRL_BY[x.k].what && !m.changed.s.some(y => y.k === x.k))) notes.push(resetWhy); // 못 했으면 까닭을
      }
      // 에이전트가 바꾸자고 낸 게 다 걸러졌으면(지금은 없는 설정·이미 그 값) 바뀐 게 없다고 (에이전트가 '바꿨어요'라고 했어도)
      const noDay = (res.set || []).find(x => x.k === 'resetDay' && !sets.some(y => y.k === x.k));
      if (noDay) notes.push(`단어장에 없는 DAY라 지우지 않았어요 (DAY ${days[0]}~${days[days.length - 1]})`);
      else if (!sets.length && !mk.length && !adds.length && (res.set || []).length && !res.options.length) notes.push('바뀐 건 없어요 (지금은 바꿀 수 없거나 이미 그렇게 되어 있어요)');
      if (notes.length) chat.items.push({ who: 'note', text: notes.join('\n'), t: Date.now() });
      const gi = res.go && goInfo(res.go);
      if (gi) chat.items.push({ who: 'app', kind: 'go', go: res.go, text: `[앱] 바로 가기 카드: ${gi[0]} [${gi[1]}]${res.goNow ? ' (학생이 분명히 시켜서 바로 감)' : ''}`, t: Date.now() });
      // "시작하자", "오답 단어장 열어 줘"처럼 분명히 시켰으면 버튼 없이 바로 (에이전트 말을 읽을 틈을 잠깐 두고). 카드는 이야기에 남아서 다시 누를 수 있음
      // 파일 내보내기는 늘 버튼으로 (눌러서 받아야 폰 브라우저가 막지 않음)
      if (gi && res.goNow) setTimeout(() => { if (current === 'coach') runGo(res.go); }, 900);
    }
    saveChat(chat);
    sync.soon();
    if (open) { draw(); drop()?.finish(mood); }
    // 답을 받는 동안 미룬 새 버전: 앱을 나가 있으면 지금 (답은 저장됨), 아니면 홈으로 갈 때
    if (document.hidden && canReload()) location.reload();
  };
  // 이 기기에서 보낸 말에 답을 못 받고 앱이 꺼졌으면(새로고침·폰이 앱을 닫음) 다시 열 때 이어 받음
  const resumePending = () => {
    const p = load(PENDING_KEY, null);
    if (!p || coachTalking) return;
    const mine = chat.items.find(m => m.who === 'me' && m.t === p.t && m.text === p.text);
    if (!mine || Date.now() - p.t > PENDING_MS || chat.items.some(m => m.who === 'coach' && m.t > p.t && m.t < opened)) { save(PENDING_KEY, null); return; }
    talk(p.text, true, 1);
  };
  // 자주 하는 말
  const quick = ['약한 단어 짚어 줘', '오늘 뭐부터 할까?', ...(canPlanNow() ? ['일정을 바꾸고 싶어'] : []), '퀴즈 내 줘'];
  chips.innerHTML = '';
  for (const [label, fn] of coachSay().acts.filter(a => a[1] !== talkCoach)) {
    const b = el('button', 'chip', label);
    b.type = 'button';
    b.addEventListener('click', fn);
    chips.appendChild(b);
  }
  for (const q of quick) {
    const b = el('button', 'chip', q);
    b.type = 'button';
    b.addEventListener('click', () => talk(q));
    chips.appendChild(b);
  }
  if (canTalkSweep()) {
    const b = el('button', 'chip', '총정리 일정 상의하기');
    b.type = 'button';
    b.addEventListener('click', () => { if (!busy) { openSweepTalk(); draw(); } });
    chips.prepend(b);
  }
  if (canPlanNow() && coachOptions().length > 1) {
    const b = el('button', 'chip', '선택지에서 고르기');
    b.type = 'button';
    b.addEventListener('click', () => pickSchedule());
    chips.appendChild(b);
  }
  // 기억: 에이전트가 기억해 둔 것 보기·지우기
  const drawMem = () => {
    const list = $('#cc-mem-list');
    list.innerHTML = '';
    if (!chat.notes.length) list.appendChild(el('p', 'muted', '아직 기억해 둔 게 없어요. 이야기하다가 알아 두면 좋은 사정(예: 수요일은 학원)이 나오면 에이전트가 적어 둬요.'));
    chat.notes.forEach((n, i) => {
      const row = el('div', 'mem-row');
      row.appendChild(el('span', null, n.text));
      const x = el('button', 'mem-del');
      x.type = 'button';
      x.innerHTML = ICON.trash;
      x.setAttribute('aria-label', '지우기');
      x.title = '지우기';
      x.addEventListener('click', () => { const [gone] = chat.notes.splice(i, 1); chat.gone = { ...chat.gone, [gone.text]: Date.now() }; saveChat(chat); drawMem(); });
      row.appendChild(x);
      list.appendChild(row);
    });
    if (chat.sum && chat.sum.text) {
      list.appendChild(el('div', 'mem-sum-head', '지난 이야기 요약'));
      const row = el('div', 'mem-row mem-sum');
      row.appendChild(el('span', null, chat.sum.text));
      const x = el('button', 'mem-del');
      x.type = 'button';
      x.innerHTML = ICON.trash;
      x.setAttribute('aria-label', '지우기');
      x.title = '지우기';
      x.addEventListener('click', () => { chat.sum = { text: '', upTo: chat.sum.upTo, at: Date.now() }; saveChat(chat); drawMem(); }); // 줄인 데까지는 그대로 둬서 지운 이야기가 다시 요약되지 않게
      row.appendChild(x);
      list.appendChild(row);
    }
    const wipe = $('#cc-wipe');
    wipe.textContent = '이야기와 기억 모두 지우기';
    wipe.dataset.sure = '';
  };
  $('#cc-menu').onclick = () => { mem.hidden = !mem.hidden; if (!mem.hidden) { drop()?.away(); drawMem(); } };
  $('#cc-mem-close').onclick = () => { mem.hidden = true; };
  $('#cc-wipe').onclick = e => {
    const b = e.currentTarget;
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = '한 번 더 누르면 지워요'; return; }
    const now = Date.now();
    chat.items = [{ who: 'coach', text: '다 지웠어요. 처음부터 다시 이야기해요.', t: now }];
    chat.notes = [];
    chat.sum = { text: '', upTo: now, at: now };
    chat.wiped = now; // 다른 기기의 예전 이야기도 다시 안 들어오게
    card = null;
    saveChat(chat);
    mem.hidden = true;
    draw();
  };
  mem.hidden = true;
  inp.value = '';
  // 높이 = 글 높이 + 테두리 (scrollHeight엔 테두리가 빠져 있어서 그대로 쓰면 몇 px 모자라 스크롤 막대가 생김)
  const grow = () => {
    inp.style.height = 'auto';
    const h = inp.scrollHeight + inp.offsetHeight - inp.clientHeight;
    inp.style.height = Math.min(h, 120) + 'px';
    inp.style.overflowY = h > 120 ? 'auto' : 'hidden';
    send.disabled = busy || !inp.value.trim();
  };
  inp.oninput = grow;
  const submit = () => { const v = inp.value; inp.value = ''; grow(); talk(v); };
  send.onclick = () => { submit(); if (DESK) inp.focus(); };
  // 폰에서 키보드가 올라오면 보이는 높이에 맞춤
  const vv = window.visualViewport;
  const fit = () => {
    if (!vv) return;
    d.style.height = vv.height + 'px'; d.style.top = vv.offsetTop + 'px';
    document.body.classList.toggle('kb-up', vv.height < window.innerHeight - 120); // 폰 키보드가 올라오면 아래 탭은 숨김
    log.scrollTop = log.scrollHeight;
  };
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit(); }
  saveChat(chat);
  draw();
  grow();
  openDrop(mood);
  // 동기화로 다른 기기의 이야기가 오면 합쳐서 다시 그림 (받는 중이면 그리기만 미룸)
  liveChat = () => { saveChat(chat); if (open && !busy) draw(); };
  // '내 일정표'에서 바꾸면 에이전트도 알게 이야기에 숨은 줄로 (다음 말에 같이 넘어감)
  schedHook = text => { chat.items.push({ who: 'app', text, t: Date.now(), hide: true }); saveChat(chat); if (open && !busy) draw(); };
  sync.now();
  if (DESK) setTimeout(() => inp.focus(), 50); // 폰은 키보드가 바로 올라오지 않게
  const key = e => {
    if (e.key === 'Escape' && !mem.hidden) { e.preventDefault(); e.stopPropagation(); mem.hidden = true; }
    else if (e.target === inp && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.stopPropagation(); submit(); }
  };
  // 다른 탭으로 가면 (show가 부름): 받는 중인 말은 마저 받아 저장만 하고 화면은 그만 그림
  const leave = () => {
    open = false;
    schedHook = null;
    d.style.height = d.style.top = '';
    document.body.classList.remove('kb-up');
    document.removeEventListener('keydown', key, true);
    if (vv) { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); }
  };
  coachLeave = leave;
  // 답하는 중에 에이전트 탭으로 돌아오면 이 화면을 그대로 다시 엶: 받던 말이 이어서 보이고 끝나면 이야기에 들어감
  coachBack = () => {
    if (!busy) return false;
    open = true;
    coachLeave = leave;
    liveChat = () => { saveChat(chat); if (open && !busy) draw(); };
    schedHook = text => { chat.items.push({ who: 'app', text, t: Date.now(), hide: true }); saveChat(chat); if (open && !busy) draw(); };
    document.addEventListener('keydown', key, true);
    if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit(); }
    draw();
    openDrop('normal');
    return true;
  };
  document.addEventListener('keydown', key, true);
  resumePending();
}

// ---------- 에이전트 + AI ----------
// AI가 켜져 있으면(설정 > AI) 에이전트의 말을 AI가 캐릭터 말투로 지음. 일정·개수는 앱이 계산한 걸 사실(facts)로 넘기고,
// AI가 사실에 없는 숫자를 말하면 버림(js/ai.js numbersOk). 안 되면 위의 기본 말 그대로
const WEEKDAY = '일월화수목금토';
const weekday = d => WEEKDAY[new Date(`${d}T00:00:00Z`).getUTCDay()];
// 에이전트에게 넘기는 '지금': 앱의 오늘 + 시계 시각. 자정~새벽 4시면 시계 날짜가 앱의 오늘과 달라서 같이 적음
function nowLabel(today = dateStr(), t = new Date()) {
  const h = t.getHours(), m = String(t.getMinutes()).padStart(2, '0');
  const clock = `${h < 12 ? (h < 6 ? '새벽' : '오전') : '오후'} ${h % 12 || 12}:${m}`;
  const cal = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  return `오늘 ${fmtDay(today)} ${weekday(today)}요일, 시계는 ${cal === today ? '' : `${fmtDay(cal)} `}${clock}${cal === today ? '' : ` (새벽 ${DAY_START_HOUR}시 전이라 아직 ${fmtDay(today)}로 셈)`}`;
}
function coachFacts(both = false) {
  const today = dateStr(), ex = settings.exam, rw = rangeWords();
  const from = Math.min(settings.from, settings.to), to = Math.max(settings.from, settings.to);
  const lines = [`오늘: ${fmtDay(today)} ${weekday(today)}요일 (앱의 하루는 새벽 ${DAY_START_HOUR}시에 바뀜)`];
  const nm = coachName();
  if (nm) lines.push(`학생 이름: ${nm} (에이전트가 처음 만났을 때 물어서 학생이 알려 준 이름이에요. 가끔 '${nm}'라고 불러 줘요. 너무 자주는 말고)`);
  if (both) {
    lines.push(`지금 보는 화면: ${WORD ? '단어 모드(영단어를 보고 뜻 맞히기)' : '예문 모드(두 예문의 빈칸에 들어갈 영단어 맞히기)'}. 에이전트는 예문·단어 모드가 하나예요.`);
    lines.push(`두 모드는 진도·학습 범위·하루 새 단어 일정이 따로이고, 시험일·쉬는 요일은 같이 써요. 아래 진도와 일정은 ${MODE_NAME} 것이고, ${OTHER_NAME} 것은 맨 아래에 따로 있어요. 일정 카드로 바꾸는 하루 개수·복습 날 수는 지금 보는 ${MODE_NAME}에만, 쉬는 요일은 두 모드에 같이 적용돼요.`);
  }
  const learned = rw.filter(w => stats[w.id]).length;
  lines.push(`학습 범위: DAY ${from}~${to}, ${rw.length}단어 (배운 단어 ${learned}개, 아직 안 배운 새 단어 ${rw.length - learned}개)`);
  if (scopeBook() !== BOOK_CSV) {
    const sw = scopeWords(), r = rangeOfBook(scopeBook());
    lines.push(`위 학습 범위는 단어책 것(총정리에 씀). 지금 주 단어장 '${bookName(scopeBook())}'의 범위: ${scopeLabel()}, ${sw.length}단어 중 ${sw.filter(w => stats[w.id]).length}개 배움. ${r ? '이 범위는 학생이 학습 계획 화면에서 고르고, 범위 밖 단어는 범위에 넣을 때까지 안 나와요' : '매일 올리는 단어장이라 범위 없이 전부 나와요'}`);
  }
  // 단어장 (책 · 내 단어장)과 주 단어장: 에이전트가 주 단어장·복습 간격을 안으로 낼 때 이 이름을 그대로 씀
  {
    const mb = myBookList();
    const od = otherDue();
    lines.push(`단어장: 책 '${csvBookName()}'(DAY ${days[0]}~${days[days.length - 1]}, ${words.length}단어)` + (mb.length ? `, 내 단어장 ${mb.map(b => `'${b.name}'(${myBookSum(b.id).n}단어)`).join(', ')}` : ', 내 단어장은 아직 없음(단어장 화면의 +로 모른 단어를 올리면 만들어요)'));
    const spanTxt = mainSpanText();
    if (mb.length && spanTxt) lines.push(`주 단어장 기간(학생이 정함): ${spanTxt}. 주 단어장이 내 단어장인 날엔 단어책 새 단어를 쉬어요(<calendar>에 '단어책 새 단어 쉼'). 기간을 바꾸려면 안의 main·mainFrom·mainUntil로`);
    if (mb.length) lines.push(`주 단어장: '${bookName(mainBook())}'. 오늘의 학습·복습은 주 단어장 것만 나와요. ${mainIsCsv() ? '내 단어장에 올린 단어는 올린 날 바로 배워요' : `책 새 단어는 쉬고, 내 단어장에 올린 단어는 올린 날 바로 배워요`}. 다른 단어장 복습은 '더\u00a0하기'에서 골라서 하고, 간격을 ${restX()}배로 늘려 덜 나와요` + (od.length ? ` (오늘 복습일 된 것: ${od.map(x => `${bookName(x.id)} ${x.words.length}개`).join(', ')})` : ''));
  }
  if (!ex) lines.push('시험일: 아직 안 정함 (그래서 목표일도 없음. 학습 계획 화면에서 시험일을 정하면 에이전트가 목표일과 하루 새 단어 수를 정함)');
  else if (ex === today) lines.push('오늘이 시험 날');
  else if (ex < today) lines.push('시험이 끝남');
  else {
    const g = settings.coachGoal, f = flowState();
    // 목표일과 시험일을 헷갈리지 않게 이름을 붙여 따로 적음. 목표일 = 새 단어를 보는 마지막 날(coachGoal 전날), 홈의 '목표 D-n'과 같은 셈
    const dEx = daysBetween(today, ex);
    lines.push(`시험일(시험 보는 날): ${fmtDay(ex)} ${weekday(ex)}요일, 시험까지 ${dEx}일`);
    // 총정리 일정 (두 모드 같이): 첫날, 1바퀴(전체)·2바퀴(약한 단어만) 날 나누기, 오늘 몫
    const swg = sweepGoal();
    if (swg) {
      const until = sweepUntil(), early = until < ex;
      const lap1 = cleanSweepKind(settings.sweepKind).lap1, D = Math.max(1, studyDays(swg, until, restNow())), L1 = lapOneDays(D, lap1), l2 = lapTwoStart(swg, until, restNow(), lap1);
      const sp = inSweep() ? sweepPick() : null;
      lines.push(`총정리(범위 전체 훑기): ${fmtDay(swg)}부터 ${early ? `${fmtDay(addDays(until, -1))} ${weekday(addDays(until, -1))}요일까지` : '시험 전날까지'} ${D}일, ` + (L1 === D ? '전체 한 바퀴(2바퀴 없음)' : `1바퀴(전체) ${L1}일 + 2바퀴(약한 단어만) ${D - L1}일, 2바퀴는 ${fmtDay(l2)} ${weekday(l2)}요일부터`) + (lap1 ? ' (학생이 정한 나누기)' : ' (앱 추천: 앞 70%쯤이 1바퀴)') + ` (단어마다 단어 문제·예문 문제. 1바퀴·2바퀴 나누기는 options의 lap1·lap2로, 총정리 끝은 sweepEnd로 바꿀 수 있음)` + (sp && !sp.keep ? `. 오늘은 ${sp.lap}바퀴째, 하루 ${sp.size}단어` : ''));
      lines.push(early
        ? `시험 주간 · 감 유지(총정리와 다름): ${fmtDay(until)}~${fmtDay(addDays(ex, -1))}. 범위를 훑지 않고 복습일 된 문제 + 약한 단어 하루 ${KEEP_SIZE}개쯤만 가볍게. 그날 공부량을 가볍게·쉬기로 바꾸면 더 줄어듦`
        : `시험 주간 · 감 유지: 없음 (시험 전날까지 총정리). 학생이 총정리를 더 일찍 끝내고 시험 주간엔 가볍게 감만 유지하고 싶다고 하면 options의 sweepEnd로 총정리 끝나는 날을 정할 수 있음`);
    }
    if (g && today >= g) {
      lines.push(inKeep() ? `목표일과 총정리는 지남. 지금은 시험 주간 · 감 유지: 복습일 된 문제와 약한 단어 하루 ${KEEP_SIZE}개쯤만 가볍게 풀어요`
        : '목표일(새 단어를 다 배우는 날)은 지남. 지금은 총정리 기간: 새 단어는 다 봤고, 총정리 끝까지 범위 전체를 날마다 나눠 단어마다 단어 문제·예문 문제를 한 학습에서 같이 풀어요');
      lines.push(`홈 위쪽 표시: '시험 D-${dEx}'`);
    } else if (g) {
      const last = lastLearnDay(), dg = daysBetween(today, last);
      const rd = daysBetween(g, ex), base = settings.coachBase || 0, need = coachDaily(), target = todayNewTarget();
      lines.push(`목표일(새 단어를 다 배우는 마지막 날, 시험일과 다름): ${fmtDay(last)} ${weekday(last)}요일, ` + (dg > 0 ? `목표일까지 ${dg}일` : '오늘이 목표일'));
      lines.push(`홈 위쪽 표시: ${dg > 0 ? `'목표 D-${dg}'` : "'목표 D-day'"} (목표일이 지나면 '시험 D-n'으로 바뀜)`);
      lines.push(`일정: ${fmtDay(last)}까지 새 단어, ${fmtDay(g)}부터 시험 전날까지 ${rd}일 총정리 (${settings.coachFix ? `학생이 하루 새 단어를 ${settings.coachFix}개로 고정함` : settings.coachReview ? '복습 날 수는 학생이 정함' : '에이전트가 추천한 일정'})`);
      lines.push(`처음 계획은 하루 새 단어 ${base}개, 에이전트 계산으로 오늘 필요한 건 ${need}개` + (base && need > base * 1.25 + 2 ? ' (밀려서 늘어남)' : base && need < base ? ' (앞서 있어서 줄어듦)' : ' (계획대로)'));
      if (newTargetMine() && target !== need) lines.push(`학생이 오늘만 새 단어 목표를 ${target}개로 직접 정함 (${target > need ? '계획보다 많이 하려는 것, 밀린 게 아님' : '오늘은 덜 하려는 것'})`);
    }
    const fresh = f.plan.fresh.length, rv = f.rv.left.length, mine = f.plan.mine.length;
    lines.push(!f.learnLeft && f.rv.done ? '오늘 몫(새 단어·복습)을 다 끝냄' : `오늘 남은 할 일: 새 단어 ${fresh}개, ${mine ? `내 단어(독해 노트에서 올린 단어) ${mine}개, ` : ''}복습 ${rv}개`);
    if (myWords.length) lines.push(`내 단어: 영어 문제를 풀다 모르는 단어를 노트에 적어 올린 것 ${myWords.length}개 (졸업 ${myWords.filter(w => stats[w.id] && stats[w.id].g).length}개)`);
    lines.push(`오늘 배운 새 단어 ${newToday()}개`);
  }
  let wrong = 0, mastered = 0, last = 0;
  for (const w of rw) {
    const st = stats[w.id];
    if (!st) continue;
    if (isWrongNote(st)) wrong++;
    if (isMastered(st)) mastered++;
    if (st.s > last) last = st.s;
  }
  lines.push(`다시 볼 단어(마지막에 틀린 단어) ${wrong}개, 암기 완료 ${mastered}개`);
  if (last) { const n = daysBetween(dateStr(last), today); lines.push(n ? `마지막으로 공부한 날: ${n}일 전` : '오늘 이미 공부함'); }
  else lines.push('아직 공부한 적 없음');
  if (coachActive()) {
    const rest = restNow();
    lines.push(rest.length ? `쉬는 요일: ${restLabel(rest)} (그날은 새 단어·총정리 몫 없이 쉼)` : '쉬는 요일: 없음 (매일 공부)');
    if (isRestDay(today, rest)) lines.push('오늘은 쉬는 날');
  }
  if (coachMoved) lines.push('목표일이 지났는데 새 단어가 남아서 일정을 방금 다시 짬');
  if (both) lines.push(...otherFacts());
  return lines.join('\n');
}
// 다른 모드 진도 요약 (그 모드 설정·기록을 읽기만 함)
function otherFacts() {
  const today = dateStr(), o = load(OTHER_P + 'settings.v1', {}), st = load(OTHER_P + 'stats.v1', {});
  const lo = o.from != null && o.to != null ? Math.min(o.from, o.to) : days[0], hi = o.from != null && o.to != null ? Math.max(o.from, o.to) : days[days.length - 1];
  const rw = words.filter(w => w.day >= lo && w.day <= hi);
  let learned = 0, wrong = 0, mastered = 0, last = 0;
  for (const w of rw) {
    const s = st[w.id];
    if (!s || s.del) continue;
    learned++;
    if (s.st === 0 && s.r !== today) wrong++;
    if (isMastered(s)) mastered++;
    if ((s.s || 0) > last) last = s.s;
  }
  const fresh = Object.values(st).filter(s => s && !s.del && s.f === today).length;
  const out = [`[${OTHER_NAME}] 학습 범위: DAY ${lo}~${hi}, ${rw.length}단어 (배운 단어 ${learned}개, 아직 안 배운 새 단어 ${rw.length - learned}개), 다시 볼 단어 ${wrong}개, 암기 완료 ${mastered}개, 오늘 배운 새 단어 ${fresh}개`];
  if (last) { const n = daysBetween(dateStr(last), today); out.push(`[${OTHER_NAME}] ${n ? `마지막으로 공부한 날: ${n}일 전` : '오늘 공부함'}`); }
  else out.push(`[${OTHER_NAME}] 아직 공부한 적 없음`);
  if (o.coach && o.coachGoal && ex() && today < o.coachGoal) out.push(`[${OTHER_NAME}] 일정: ${fmtDay(addDays(o.coachGoal, -1))}까지 새 단어${o.coachFix ? ` (학생이 하루 ${o.coachFix}개로 고정함)` : o.coachBase ? ` (처음 계획 하루 ${o.coachBase}개)` : ''}, 그 뒤 시험 전날까지 총정리`);
  return out;
  function ex() { return settings.exam && settings.exam > today; }
}
// 에이전트와 이야기할 때 넘기는 자세한 자료: 앱이 아는 진도·기록·설정을 에이전트도 다 알게 (홈 말풍선엔 안 넘김. 길어서)
// 모양: '- 이름: 값' 줄들. 숫자는 앱이 센 그대로라 에이전트가 그대로 써도 됨
const md = d => { const [, m, dd] = String(d || '').split('-'); return m ? `${+m}/${+dd}` : ''; };
function wordState(s) {
  if (!s) return '안 배움';
  if (isWrongNote(s)) return '다시 볼 단어';
  if (isMastered(s)) return '암기 완료';
  return `외우는 중 ${s.st || 0}단계`;
}
function coachData() {
  const today = dateStr(), rw = rangeWords(), os = load(OTHER_P + 'stats.v1', {}), lines = [];
  // 단어장 전체와 범위 밖
  const learnedAll = words.filter(w => stats[w.id]).length;
  lines.push(`- 단어장 전체: DAY ${days[0]}~${days[days.length - 1]}, ${words.length}단어. ${MODE_NAME}에서 배운 단어는 전체 ${learnedAll}개 (학습 범위 밖 포함)`);
  // DAY별 진도 (학습 범위)
  // 아직 하나도 안 배운 DAY가 이어지면 한 덩어리로 (길이 줄이기)
  const per = [];
  let gap = null;
  const flush = () => { if (gap) per.push(gap[0] === gap[1] ? `DAY ${gap[0]} 아직 안 배움` : `DAY ${gap[0]}~${gap[1]} 아직 안 배움`); gap = null; };
  for (const d of [...new Set(rw.map(w => w.day))]) {
    const dw = dayWords(d);
    let l = 0, m = 0, x = 0;
    for (const w of dw) { const s = stats[w.id]; if (!s) continue; l++; if (isMastered(s)) m++; if (isWrongNote(s)) x++; }
    if (!l) { gap = gap ? [gap[0], d] : [d, d]; continue; }
    flush();
    per.push(`DAY ${d} ${l}/${dw.length}·${m}·${x}`);
  }
  flush();
  lines.push(`- DAY별 진도 (배운 단어/전체·암기 완료·다시 볼 단어): ${per.join(', ')}`);
  // 정답 기록
  let c = 0, w = 0, h = 0;
  for (const x of rw) { const s = stats[x.id]; if (s) { c += s.c || 0; w += s.w || 0; h += s.h || 0; } }
  if (c + w) lines.push(`- 학습 범위에서 지금까지 맞힘 ${c}번(그중 힌트 쓰고 맞힘 ${h}번), 틀림 ${w}번, 정답률 ${Math.round(100 * c / (c + w))}%`);
  // 최근 2주 동안 새 단어를 배운 날 (복습만 한 날은 기록이 남지 않아 모름)
  const byF = new Map();
  for (const s of Object.values(stats)) if (s && s.f && s.f > addDays(today, -14)) byF.set(s.f, (byF.get(s.f) || 0) + 1);
  const fl = [...byF].sort((a, b) => a[0].localeCompare(b[0])).map(([d, n]) => `${md(d)} ${n}개`);
  lines.push(`- 최근 2주 새 단어를 배운 날: ${fl.length ? fl.join(', ') : '없음'} (복습만 한 날은 기록에 안 남음)`);
  // 앞으로 7일 복습 예정
  const due = new Map();
  let late = 0;
  for (const x of rw) { const s = stats[x.id]; if (!s || !s.due) continue; if (s.due < today) late++; else if (s.due <= addDays(today, 7)) due.set(s.due, (due.get(s.due) || 0) + 1); }
  const dl = [...due].sort((a, b) => a[0].localeCompare(b[0])).map(([d, n]) => `${md(d)} ${n}개`);
  lines.push(`- 복습일 예정(앞으로 7일, 주기 복습 기준): ${dl.length ? dl.join(', ') : '없음'}${late ? `. 복습일이 지났는데 아직 안 본 단어 ${late}개` : ''}`);
  // 오늘 할 단어
  const f = flowState();
  if (f.plan.fresh.length) lines.push(`- 오늘 배울 새 단어: ${f.plan.fresh.slice(0, 30).map(x => x.word).join(', ')}${f.plan.fresh.length > 30 ? ' …' : ''}`);
  if (f.rv.left.length) lines.push(`- 오늘 남은 복습 단어: ${f.rv.left.slice(0, 30).map(id => (byId.get(id) || {}).word).filter(Boolean).join(', ')}${f.rv.left.length > 30 ? ' …' : ''}`);
  const sess = load(KEY.session, null);
  if (sess && sess.queue && sess.date === today) lines.push(`- 중간에 멈춘 학습: '${sess.label || '학습'}' ${sess.total}문제 중 ${sess.pos}문제 품 (홈의 '이어서 학습하기')`);
  // 형광펜 (두 모드 공용)
  const hl = words.filter(x => isUnknown(x.id));
  lines.push(`- 형광펜 친 단어 ${hl.length}개${hl.length ? `: ${hl.slice(0, 20).map(x => x.word).join(', ')}${hl.length > 20 ? ' …' : ''}` : ''}`);
  // 설정
  const ag = cleanAgain(settings.again), agName = sameAgain(ag, AGAIN_REC) ? '추천' : sameAgain(ag, AGAIN_OLD) ? '가볍게' : sameAgain(ag, AGAIN_FULL) ? '꼼꼼하게' : '직접 고름';
  lines.push(`- 설정: 문제 방식 ${settings.kind === 'type' ? '직접 입력' : '4지선다'}${settings.reviewMix ? '(복습은 외운 단어만 4지선다)' : ''}` +
    `, 하루 새 단어 수 ${coachActive() ? '에이전트가 정함' : `${settings.newPerDay}개`}, 오늘의 복습은 복습일이 된 단어 전부` +
    `, 복습 주기 ${PRESET_LABEL[settings.srsPreset] || '보통'}(${(PRESETS[settings.srsPreset] || PRESETS.m).join('·')}일 간격)` +
    (!coachActive() && sweepOn() ? `, 학생이 정한 목표일 ${fmtDay(addDays(goalDate(), -1))}(그다음 날부터 시험 전날까지 총정리)` : '') +
    `, 틀린 단어 다시 나오기 ${agName}` + (WORD ? `, 직접 입력 채점 ${{ easy: '너그럽게', mid: '보통', hard: '엄격하게' }[settings.strict] || '보통'}` : `, 예문 해석 ${settings.showKo ? '보이기' : '가리기'}`) +
    `, 발음 ${settings.accent === 'en-GB' ? '영국식' : '미국식'}${settings.autoSpeak ? '(자동 읽기)' : ''}, 동기화 ${sync.enabled ? '켜짐' : '꺼짐'}, 에이전트에 쓰는 AI ${aiCoachName()}`);
  // 일정 선택지 (앱 계산). 학생이 '어떤 일정이 좋아?'라고 물으면 이걸로 비교
  if (canPlanNow()) {
    const opts = coachOptions();
    if (opts.length) lines.push(`- 일정 선택지(앱 계산, 복습 날 수별): ${opts.map(o => `${o.name}${o.rec && !o.name.includes('추천') ? '(추천)' : ''} 복습 ${o.r}일 → ${fmtDay(addDays(o.p.goal, -1))}까지 하루 ${o.p.perDay}개`).join(' / ')}`);
  }
  // 다른 모드에서 다시 볼 단어
  const ow = rw.filter(x => os[x.id] && !os[x.id].del && os[x.id].st === 0 && os[x.id].r !== today).slice(0, 15);
  if (ow.length) lines.push(`- [${OTHER_NAME}] 다시 볼 단어: ${ow.map(x => x.word).join(', ')}`);
  return lines.join('\n');
}
// 학생 말(과 바로 앞 에이전트 말)에 나온 단어·DAY의 자세한 자료: 단어장에 있는 뜻·유의어·반의어·파생어·예문과 두 모드의 기록
function coachLookup(texts) {
  const { words: hit, days: dl } = findMentioned(words, texts);
  if (!hit.length && !dl.length) return '';
  const os = load(OTHER_P + 'stats.v1', {});
  const rec = s => (s && !s.del ? `${wordState(s)}, 맞힘 ${s.c || 0}번 · 틀림 ${s.w || 0}번${s.h ? ` · 힌트 ${s.h}번` : ''}${s.f ? `, 처음 배운 날 ${md(s.f)}` : ''}${s.s ? `, 마지막으로 본 날 ${md(dateStr(s.s))}` : ''}${s.due ? `, 다음 복습일 ${md(s.due)}` : ''}` : '안 배움');
  const out = hit.map(w => [
    `[${w.word}] DAY ${w.day}${rangeWords().includes(w) ? '' : ' (학습 범위 밖)'}${isUnknown(w.id) ? ', 형광펜' : ''}`,
    `뜻: ${w.meaning}`,
    ...(w.extras || []).map(([k, v]) => `${k}: ${v}`),
    w.ex1 ? `예문: ${w.ex1}${w.ex1ko ? ` (${w.ex1ko})` : ''}` : '',
    w.ex2 ? `예문2: ${w.ex2}${w.ex2ko ? ` (${w.ex2ko})` : ''}` : '',
    `${MODE_NAME} 기록: ${rec(stats[w.id])}`,
    `${OTHER_NAME} 기록: ${rec(os[w.id])}`,
  ].filter(Boolean).join('\n'));
  for (const d of dl) {
    const dw = dayWords(d);
    out.push(`[DAY ${d}] ${dw.length}단어${rangeWords().some(w => w.day === d) ? '' : ' (학습 범위 밖)'}: ` + dw.map(w => `${w.word}(${shortMeaning(w.meaning).replace(/\s*\/\s*$/, '')}${stats[w.id] ? `, ${wordState(stats[w.id])}` : ''})`).join(', '));
  }
  return out.join('\n\n');
}
// 홈 말은 상황이 바뀔 때만 새로 지음 (날짜, 할 일 단계, 일정, 캐릭터, 기본 말의 표정). 실패하면 10분 뒤에 다시
const SAY_KEY = P + 'coachsay.v1';
let sayPending = '';
function coachSayKey(say) {
  const f = flowState();
  return [dateStr(), f.stage, !f.learnLeft && f.rv.done, todayNewTarget(), restNow().join(''), settings.coachFix || 0, settings.coachGoal, settings.exam, settings.from, settings.to, coachChar(), say.mood, coachMoved].join('|');
}
function aiSayFor(say) {
  if (!aiCoachOnline() || !settings.coach) return null;
  const key = coachSayKey(say), c = load(SAY_KEY, {});
  if (c.key === key && c.text) return c;
  if ((c.key === key && Date.now() - (c.at || 0) < 600000) || sayPending === key) return null;
  sayPending = key;
  aiCoachSay({ char: coachChar(), facts: coachFacts(), fallback: say.text }).then(r => {
    sayPending = '';
    save(SAY_KEY, r ? { key, mood: r.mood, text: r.text } : { key, at: Date.now() });
    if (r && current === 'coach' && !aiCoachOnline()) drawCoachPlain();
  });
  return null;
}

// 에이전트: 홈 대신 아래 '에이전트' 탭에서 말함. 탭이 보일지(에이전트를 켰는지)와, 에이전트 탭을 보고 있으면 오늘 말을 새로
function renderCoach() {
  renderTabs();
  if (current === 'coach' && !aiCoachOnline()) drawCoachPlain();
}
// 에이전트 탭 열기: AI를 켰으면 주고받는 채팅, 아니면 오늘 에이전트 말 + 할 일 버튼 (같은 채팅 모양)
function openCoach() {
  if (coachLeave) { const f = coachLeave; coachLeave = null; f(); }
  show('coach');
  schedHook = null;
  if (aiCoachOnline()) { if (!(coachBack && coachBack())) openCoachChat(); } else drawCoachPlain();
  syncSchedBtns();
}
// ---------- 내 일정표 (홈 위 달력 단추 · 에이전트 화면 위 단추, docs/기능기록서.md '내 일정표') ----------
// 시험까지 날마다 할 양을 달력으로. 새 단어 · 총정리 · 시험 주간(감 유지)을 색으로 나누고, 날을 누르면 공부량(쉬기·가볍게·보통·몰아서)이나
// 개수를 바로 바꿈. 에이전트에게 말로 바꾼 것도 여기 그대로 보이고, 에이전트 화면이 열려 있으면 여기서 바꾼 것도 에이전트가 앎(schedHook으로 이야기에 숨은 줄)
let schedEdit = null, schedHook = null, schedOpen = false;
const schedReady = () => !!(settings.exam && settings.exam > dateStr() && words.length);
function syncSchedBtns() { const ok = schedReady(); $('#btn-sched').hidden = !ok; $('#cc-sched-btn').hidden = !ok; }
function openSched() {
  if (!schedReady() || schedOpen) return;
  const d = $('#sched'), prev = document.activeElement;
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); } };
  const close = () => {
    d.hidden = true;
    schedOpen = false;
    d.onclick = $('#sched-close').onclick = null;
    document.removeEventListener('keydown', key, true);
    if (prev && prev.focus) prev.focus();
  };
  const done = () => { close(); modalDone(() => {}); };
  schedEdit = null;
  schedOpen = true;
  d.hidden = false;
  modalOpen(close);
  $('#sched-close').onclick = done;
  d.onclick = e => { if (e.target === d) done(); };
  document.addEventListener('keydown', key, true);
  renderSched();
  $('#sched-close').focus();
}
// 그날이 어느 때인지: 새 단어 · 총정리(1·2바퀴) · 시험 주간 감 유지 (색과 이름)
const PHASE = { learn: ['p-learn', '새 단어'], sweep: ['p-sweep', '총정리'], lap2: ['p-sweep', '2바퀴'], keep: ['p-keep', '감 유지'], pause: ['p-pause', '단어책'] };
function renderSched() {
  if (!schedOpen) return;
  const body = $('#sched-body'), line = $('#sched-line');
  const today = dateStr(), ex = settings.exam;
  if (!schedReady()) { $('#sched-close').click(); return; }
  const fc = forecastWith();
  const days = fc.days.filter(x => x.kind !== 'after');
  const sum = days.reduce((n, x) => n + x.problems, 0);
  const sh = shortText(fc.days);
  line.replaceChildren(document.createTextNode(`시험 ${fmtDay(ex)}(${weekday(ex)}) · D-${daysBetween(today, ex)} · 남은 ${sum.toLocaleString('ko-KR')}문제`));
  if (sh) line.appendChild(el('span', 'sched-warn', ` · ${sh} 남음`));
  // 때마다 언제부터 언제까지 (쉬는 날은 앞뒤 때에 붙여 셈)
  const spans = [];
  let cur = null;
  for (const x of days) {
    const k = x.kind === 'lap2' ? 'sweep' : x.kind;
    if (!PHASE[k]) continue;
    if (cur && cur.k === k) cur.to = x.day; else spans.push(cur = { k, from: x.day, to: x.day });
  }
  const leg = el('div', 'sched-legend');
  const names = { learn: '새 단어', sweep: '총정리', keep: '시험 주간 · 감 유지' };
  for (const sp of spans) {
    const it = el('span', `sl-item ${PHASE[sp.k][0]}`);
    // 단어책을 쉬는 때: 그때의 주 단어장 이름으로 ('주 단어장 내신 11/29~12/18')
    it.append(el('i', 'sl-dot'), el('b', null, sp.k === 'pause' ? `주 단어장 ${bookName(mainAt(sp.from))}` : names[sp.k]), el('span', null, sp.from === sp.to ? md(sp.from) : `${md(sp.from)}~${md(sp.to)}`));
    leg.appendChild(it);
  }
  const ex1 = el('span', 'sl-item p-exam');
  ex1.append(el('i', 'sl-dot'), el('b', null, '시험'), el('span', null, md(ex)));
  leg.appendChild(ex1);
  // 한 주를 일요일부터 또는 월요일부터 (설정 > 화면 · 소리 '일정표 첫 요일', ui.weekStart · 이 기기만)
  const sun = ui.weekStart === 'sun';
  const grid = el('div', 'sched-grid');
  for (const w of sun ? '일월화수목금토' : '월화수목금토일') grid.appendChild(el('span', 'sd-wd', w));
  for (let i = 0; i < (sun ? weekdayIdx(today) : (weekdayIdx(today) + 6) % 7); i++) grid.appendChild(el('span', 'sd-blank'));
  const L = loadsNow(), max = Math.max(1, ...days.map(x => x.problems));
  for (const x of days) {
    const v = L[x.day], pin = v != null && typeof v === 'object';
    const ph = PHASE[x.kind] || PHASE[kindOn(x.day, fc)] || ['', ''];
    const c = el('button', `sd-day k-${x.kind} ${ph[0]}` + (pin ? ' pinned' : '') + (x.day === today ? ' is-today' : '') + (schedEdit === x.day ? ' editing' : ''));
    c.type = 'button';
    c.dataset.lvl = x.kind === 'exam' || x.kind === 'rest' || x.kind === 'pause' ? 0 : Math.min(3, Math.ceil(3 * x.problems / max));
    const dd = +x.day.slice(8);
    const tag = pin ? '정함' : v === LOADS.light ? '가볍게' : v === LOADS.heavy ? '몰아서' : '';
    const label = x.kind === 'exam' ? '' : x.kind === 'rest' ? '' : tag || ph[1];
    c.append(el('span', 'sd-date', x.day === today ? '오늘' : dd === 1 || x === days[0] ? md(x.day) : String(dd)), el('b', 'sd-n', dayCellText(x)), el('small', 'sd-unit', label));
    c.setAttribute('aria-label', `${fmtDay(x.day)} ${weekday(x.day)}요일: ${x.kind === 'exam' ? '시험' : x.kind === 'rest' ? '쉼' : x.kind === 'pause' ? `단어책 쉼 (주 단어장 ${bookName(mainAt(x.day))})` : `${ph[1]} ${dayCellText(x)} ${dayCellUnit(x)}`}${tag ? ` (${tag})` : ''}`);
    c.disabled = x.kind === 'exam';
    c.addEventListener('click', () => { schedEdit = schedEdit === x.day ? null : x.day; renderSched(); });
    grid.appendChild(c);
  }
  body.replaceChildren(leg, grid);
  const x = schedEdit && days.find(y => y.day === schedEdit);
  if (x && x.kind === 'pause') {
    // 단어책을 쉬는 날은 공부량을 고쳐도 소용없으니, 주 단어장 기간을 바꾸는 곳을 알려 줌
    body.appendChild(el('p', 'sched-note sched-pause', `${fmtDay(x.day)}은 주 단어장이 '${bookName(mainAt(x.day))}'이라 단어책 새 단어는 쉬어요. 학습 계획의 '주 단어장'에서 기간을 바꾸거나, 에이전트에게 "○일부터 책으로"처럼 말해요.`));
  } else if (x && x.kind !== 'exam') {
    const cur = L[x.day] ?? dayWeight(x.day, restNow());
    body.appendChild(dayEditor(x.day, kindOn(x.day, fc), cur, x.kind === 'learn' ? x.words : x.problems, v => setSchedDay(x.day, v), { clear: L[x.day] != null }));
  } else body.appendChild(el('p', 'sched-note', '숫자는 그날 할 새 단어나 문제 수예요(복습일 된 단어는 따로 더해져요). 날을 눌러 바꿔요. 개수를 정한 날(테두리)은 그 개수만 하고, 나머지 날이 남은 양을 나눠 맡아요. 에이전트에게 말로 해도 돼요.'));
}
function setSchedDay(day, v) {
  const fc = forecastWith(), kind = kindOn(day, fc);
  setLoads({ [day]: v });
  if (coachActive()) planCoach(true);
  schedEdit = null;
  const said = v == null ? '정한 것을 지움(앱이 알아서)' : loadText(v, kind);
  toast(`${fmtDay(day)}(${weekday(day)}) ${v == null ? '앱이 알아서 해요' : said}`, 2500);
  if (current === 'home') renderHome();
  if (schedHook) schedHook(`학생이 '내 일정표'에서 ${fmtDay(day)}(${weekday(day)})을 바꿈: ${said}. 바뀐 달력:\n${calendarText()}`);
  renderSched();
}
// 에이전트 화면 머리(새 배치): 시험까지 남은 날 · 오늘 남은 몫. 숫자는 홈의 오늘 카드와 같은 셈(flowState)
function drawCoachToday() {
  const box = $('#cc-today'), today = dateStr(), ex = settings.exam, n = ex && ex >= today ? daysBetween(today, ex) : -1;
  box.replaceChildren();
  if (n >= 0) box.append(el('b', null, n ? `D-${n}` : 'D-day'));
  // 방울 디자인: D와 숫자 사이가 방울 자리. 시험일이 없으면 방울 자리만
  const dd = $('#dday'), [d, num] = dd.querySelectorAll('b');
  d.textContent = n >= 0 ? 'D' : ''; num.textContent = n > 0 ? n : n === 0 ? 'DAY' : '';
  dd.dataset.len = num.textContent.length;
  dd.setAttribute('aria-label', n > 0 ? `시험까지 ${n}일` : n === 0 ? '오늘 시험' : '시험일을 아직 안 정했어요');
  if (!words.length || n <= 0) return;
  const f = flowState(), rv = f.rv.left.length;
  const todo = [f.plan.fresh.length ? `새 단어 ${f.plan.fresh.length}` : '', f.plan.mine.length ? `내 단어 ${f.plan.mine.length}` : '', rv ? `복습 ${rv}` : ''].filter(Boolean);
  box.append(el('span', null, todo.length ? `오늘 ${todo.join(', ')}` : '오늘 몫 끝'));
}
// 에이전트 탭을 열 때 방울도 (이야기를 다 그린 다음 장면에). '빈칸'이 아니면 아무것도 안 함
function openDrop(mood = 'normal') {
  $('#cc-who').disabled = dropOn();
  if (!dropOn()) { if (dropMod) dropMod.close(); return; }
  $('#dday-pic').innerHTML = dropSvg(mood);
  loadDrop().then(m => { if (m && current === 'coach' && dropOn()) m.open(mood); else if (!m) document.documentElement.classList.add('drop-flat'); });
}
function drawCoachPlain() {
  coachBack = null; // 이야기 화면을 지웠으니 답하는 중이던 화면은 다시 열지 않음 (답은 저장됨)
  const say = coachSay();
  if (!dropOn()) $('#cc-char').innerHTML = coachSvg(say.mood);
  openDrop(say.mood);
  $('#cc-name').textContent = coachTitle();
  $('#cc-sub').textContent = '';
  drawCoachToday();
  $('#cc-menu').hidden = true;
  $('#cc-mem').hidden = true;
  $('#cc-ask').hidden = true;
  $('#cc-noai').hidden = false;
  const log = $('#cc-log');
  log.innerHTML = '';
  log.append(el('div', 'chat-day', '오늘'), el('div', 'chat-msg bot', say.text));
  // 총정리 상의 (AI가 꺼져 있어도 카드로)
  const talkSweep = () => {
    log.append(el('div', 'chat-msg bot', sweepTalkSay()), sweepTalkCard(said => {
      if (dropOn()) drop()?.mood('happy'); else $('#cc-char').innerHTML = coachSvg('happy');
      log.lastChild.remove();
      log.append(el('div', 'chat-note', `총정리 일정을 정했어요(두 모드 같이): ${said}`));
      log.scrollTop = log.scrollHeight;
      toast('총정리 일정을 정했어요', 2500);
    }));
    log.scrollTop = log.scrollHeight;
  };
  if (sweepTalkPending()) talkSweep();
  else {
    const a = mainAskNow();
    if (a) log.append(el('div', 'chat-msg bot', a.say), mainAskCard(a, (id, same) => {
      if (dropOn()) drop()?.mood('happy'); else $('#cc-char').innerHTML = coachSvg('happy');
      log.lastChild.remove();
      log.append(el('div', 'chat-note', mainAskSaid(id, same)));
      log.scrollTop = log.scrollHeight;
    }));
  }
  const chips = $('#cc-chips');
  chips.innerHTML = '';
  const acts = [...(canTalkSweep() ? [['총정리 일정 상의하기', () => { if (!log.querySelector('.sweep-talk')) talkSweep(); }]] : []), ...say.acts];
  for (const [label, fn] of acts) {
    const b = el('button', 'chip', label);
    b.type = 'button';
    b.addEventListener('click', fn);
    chips.appendChild(b);
  }
  chips.hidden = !acts.length;
}

// 홈의 오늘 카드: 오늘의 학습(시험 대비 → 새 단어) → 오늘의 복습 → 더 하기 순서로 한 카드 안에서 바뀜
let viewStage = null; // 학습 › 복습 › 더 하기를 눌러 직접 본 단계 (세션을 시작하면 다시 자동)
function renderPlan() {
  ensureCoachPlan();
  const { plan, learnLeft, rv, stage: regular } = flowState();
  // 눌러서 갈 수 있는 단계: 학습·복습은 언제나(복습을 먼저 해도 됨), 더 하기는 둘 다 끝냈으면
  const can = { learn: true, review: true, due: true, extra: !learnLeft && rv.done };
  if (viewStage && !can[viewStage]) viewStage = null;
  // 총정리 기간의 예문·단어 모드 홈: 오늘 몫은 총정리 홈에만 있으니, 오늘 카드는 그 모드를 더 하고 싶을 때 쓰는 '더 하기'로 (2026-11-28 사용자와 정함)
  const modeView = inSweep() && modeHome; // data-view는 applyView가 나중에 바꾸니 modeHome으로 봄
  const stage = soloDay != null && days.includes(soloDay) ? 'day' : modeView ? 'extra' : viewStage === 'review' && regular === 'due' ? 'due' : viewStage || regular;
  // items: [숫자, 이름, 누르면 할 일(있으면 눌러서 직접 정하기)]
  const fill = (box, items) => {
    box.innerHTML = '';
    for (const [n, l, onEdit] of items) {
      const d = el(onEdit ? 'button' : 'div', onEdit ? 'editable' : null);
      d.append(el('b', null, n), l);
      if (onEdit) { d.title = '눌러서 개수 정하기'; { const ic = el('i', 'edit-ic'); ic.innerHTML = ICON.edit; d.appendChild(ic); } d.addEventListener('click', onEdit); }
      box.appendChild(d);
    }
  };
  const order = ['learn', 'review', 'extra'];
  // 총정리: 학습 단계(내 단어)가 아니면 카드가 총정리 모양으로 (남은 날 칸 · 두 모드 문제 수 · 한 바퀴 막대)
  const sw = rv.both && !modeView && stage !== 'day' && stage !== 'learn';
  const keep = rv.both && inKeep(); // 시험 주간 · 감 유지 (총정리는 끝남)
  $('#today-title').textContent = sw ? (keep ? { review: '시험 주간 · 감 유지', due: '감 유지 · 복습', extra: '오늘 감 유지 끝' } : { review: '총정리', due: '오늘 총정리 끝', extra: '오늘 총정리 끝' })[stage] : { learn: '오늘의 학습', review: '오늘의 복습', extra: '더\u00a0하기', day: `DAY ${soloDay} 학습` }[stage];
  $('#today-flow').hidden = stage === 'day' || modeView;
  // 단계 줄: 평소엔 학습 › 복습 › 더 하기, 총정리엔 (내 단어가 있으면 학습 ›) 총정리 › 복습 › 더 하기 (복습할 게 없으면 복습은 뺌)
  const steps = rv.both ? [...(learnLeft ? [['learn', '학습']] : []), ['review', keep ? '감 유지' : '총정리'], ['extra', '더\u00a0하기']] // 남은 복습은 '더\u00a0하기' 안에
    : [['learn', '학습'], ['review', '복습'], ['extra', '더\u00a0하기']];
  const flowBox = $('#today-flow');
  flowBox.innerHTML = '';
  steps.forEach(([k, l], i) => { if (i) flowBox.appendChild(el('i', null, '›')); const sp = el('span', null, l); sp.dataset.s = k; flowBox.appendChild(sp); });
  renderSweep(sw, rv);
  $('#card-today').dataset.stage = stage;
  $('#btn-solo-close').hidden = stage !== 'day';
  $('#stage-day').hidden = stage !== 'day';
  $('#card-today').classList.toggle('solo-mode', stage === 'day'); // DAY 단독 학습: 고른 DAY 박스와 같은 주황으로
  // DAY만 학습할 땐 정규 학습용(학습 범위, 하루 새 단어 수, 시험일, 범위 연습 버튼)은 회색으로. 문제 방식만 그대로
  for (const sel of ['#card-range', '#regular-opts', '#range-practice']) {
    const box = $(sel);
    box.classList.toggle('dim', stage === 'day');
    box.querySelectorAll('select, button, input').forEach(x => {
      if (stage === 'day') x.disabled = true;
      else if (x.id !== 'btn-wrong') x.disabled = false; // 다시 볼 단어는 renderHome이 개수로 정함
    });
  }
  // 홈의 학습 계획 요약은 흐리게만 (문제 방식은 DAY 단독 학습에서도 바꿀 수 있어서 눌러 들어갈 수는 있음)
  $('#plan-sum-card').classList.toggle('faded', stage === 'day');
  const finished = rv.both ? { learn: !learnLeft, review: !rv.sweepLeft.length, due: !rv.dueLeft.length, extra: false } : { learn: !learnLeft, review: !learnLeft && rv.done, extra: false };
  document.querySelectorAll('#today-flow span').forEach(sp => {
    const k = sp.dataset.s;
    sp.className = [finished[k] ? 'done' : '', k === stage ? 'on' : '', can[k] && k !== stage ? 'link' : ''].filter(Boolean).join(' ');
  });
  for (const k of order) $(`#stage-${k}`).hidden = k !== (stage === 'due' ? 'review' : stage); // 총정리 복습도 같은 칸에
  const dd = $('#exam-dday');
  // 목표일이 있으면 그 전엔 목표 D-n, 그 뒤엔 시험 D-n.
  // 'O월 O일까지 새 단어'로 새 단어를 보는 마지막 날(총정리 시작 전날)을 보여 주니, D-n도 그날로 셈 (D-11과 27일까지가 하루 어긋나 보이지 않게)
  const toGoal = sweepOn() && dateStr() < goalDate();
  const goalEnd = addDays(goalDate(), -1);
  const left = toGoal ? daysBetween(dateStr(), goalEnd) : settings.exam ? daysBetween(dateStr(), settings.exam) : null;
  dd.hidden = left == null || left < 0 || stage === 'day';
  if (!dd.hidden) { dd.textContent = left === 0 ? (toGoal ? '목표 D-day' : 'D-day') : `${toGoal ? '목표' : '시험'} D-${left}`; dd.className = 'tag' + (left <= 3 ? ' dday' : ''); }
  if (sw) dd.hidden = true; // 총정리는 카드 안에 크게
  // 에이전트와 정한 오늘 공부량 (보통이 아닐 때만): 오늘 몫이 그만큼 줄거나 늘어 있음
  const lw = (loadsNow()[dateStr()]);
  const lt = $('#load-tag');
  lt.hidden = lw == null || lw === LOADS.normal || stage === 'day';
  const lpin = lw != null && typeof lw === 'object';
  if (!lt.hidden) lt.textContent = lw === LOADS.rest || (lpin && !lw.n) ? '오늘은 쉬는 날' : lpin ? `오늘은 ${loadText(lw, inSweep() ? 'sweep' : 'learn')}로 정함` : `오늘은 ${LOAD_NAME[lw]}`;
  let note = '';

  if (stage === 'day') {
    const dw = dayWords(soloDay);
    const seen = dw.filter(w => stats[w.id]).length;
    fill($('#day-info'), [[dw.length, `DAY ${soloDay} 단어`]]);
    $('#btn-day').textContent = `DAY ${soloDay} 학습 시작`;
    $('#btn-day-reset').hidden = !dayHasRecords(soloDay);
    note = `${dw.length}단어 중 ${seen}개 배움 · 정규 학습과 기록이 같이 쌓여요`;
  }

  if (stage === 'learn') {
    const items = [[plan.fresh.length, !mainIsCsv() ? '단어책' : '새 단어', editNewToday]];
    // 주 단어장이 내 단어장이면 내 단어를 앞에 (단어책은 쉬어서 '0'이 먼저 크게 보이면 할 게 없어 보임. 숫자를 눌러 더하는 건 그대로)
    if (plan.mine.length) items[mainIsCsv() ? 'push' : 'unshift']([plan.mine.length, '내 단어']);
    if (plan.examInfo && plan.examInfo.finalDay) items.unshift([plan.final.length, `시험 대비 ${plan.examInfo.finalDay}/3`]);
    fill($('#plan-info'), items);
    $('#btn-start').textContent = learnLeft ? '오늘 학습 시작' : '오늘 학습 완료 ✓';
    $('#btn-start').disabled = !learnLeft;
    const waiting = rv.started ? rv.left.length : plan.review.length;
    note = !learnLeft ? rangeDoneNote() || (!mainIsCsv() ? `주 단어장이 '${bookName(mainBook())}'이라 단어책 새 단어는 쉬어요. 여유 있으면 '단어책' 숫자를 눌러 오늘만 더 배워요.` : '숫자를 누르면 오늘 더 배울 수 있어요.')
      : waiting ? `복습할 단어 ${waiting}개가 기다려요 · 위의 '복습'을 누르면 먼저 할 수 있어요.` : '';
    if (!rv.both) note = withOtherDue(note);
  } else if (stage === 'review' || stage === 'due') {
    // 복습일이 된 단어 전부 · 총정리 기간엔 몫(총정리)과 몫과 안 겹치는 복습(복습)을 따로
    let shown = rv.left.length;
    if (sw) {
      // 총정리: 남은 문제 수를 크게, 그 아래 단어 문제·예문 문제
      const isDueStage = stage === 'due';
      const list = isDueStage ? rv.dueLeft : rv.sweepLeft, all = isDueStage ? rv.dueTotal : rv.sweepTotal;
      shown = list.length;
      const wN = list.filter(k => itemOf(k).m === 'w').length;
      const box = $('#review-info');
      fill(box, [[shown, isDueStage ? '남은 복습' : rv.started && shown < all ? `남은 문제 · 오늘 ${all}` : '오늘 문제', isDueStage ? null : editReviewToday]]);
      const split = el('div', 'sw-split');
      const chips = [el('span', 'kw', `단어 ${wN}`), el('span', 'ke', `예문 ${shown - wN}`)];
      split.append(...(sweepFirst() === 'w' ? chips : chips.reverse())); // 먼저 푸는 문제를 앞에
      box.appendChild(split);
      $('#btn-review').textContent = isDueStage ? (shown ? '복습 시작' : '오늘 복습 완료 ✓') : keep ? (shown ? '감 유지 시작' : '오늘 감 유지 완료 ✓') : shown ? '총정리 시작' : '오늘 총정리 몫 완료 ✓';
      const sp = sweepPick();
      // 카드는 단순하게: 맨 아래 설명 글은 쉬는 날일 때만 (몫 나누기 설명은 총정리 계획 카드에 있음. 2026-11-29 사용자와 정함)
      note = !isDueStage && sp && sp.rest ? `오늘은 쉬는 날이라 ${keep ? '약한 단어' : '총정리'} 몫이 없어요. 복습일 된 문제만 있어요.` : '';
    } else {
      const dueIn = rv.left.filter(k => isDue(statsOf(itemOf(k).m)[itemOf(k).id], dateStr())).length;
      fill($('#review-info'), [[shown, '복습', editReviewToday], [dueIn, '복습일 된 단어']]);
      $('#btn-review').textContent = shown ? '오늘 복습 시작' : '오늘 복습 완료 ✓';
      const sp = reviewPick();
      if (sp.phase === 'final') note = `목표일부터 시험 전까지 학습 범위 ${rangeWords().length}단어를 ${sp.days}일에 나눠 전부 복습해요 (하루 ${sp.size}개쯤).`;
      const pace = paceNote();
      if (pace) note = pace;
    }
    if (!sw) note = withOtherDue(note);
    $('#btn-review').disabled = !shown;
  } else if (stage === 'extra') {
    const n = settings.extraN;
    setSeg('#seg-extra', String(n)); // 5·10·20·40이 아니면(슬라이더로 고른 값) 아무것도 안 켜짐
    $('#extra-range').value = n;
    $('#extra-n').textContent = `${n}개`;
    const nNew = extraNew(n).length, nRev = extraReview(n).length;
    const bn = $('#btn-extra-new'), br = $('#btn-extra-review');
    bn.textContent = nNew ? '추가 학습' : '새 단어 없음';
    br.textContent = nRev ? '추가 복습' : '복습할 단어 없음';
    bn.disabled = !nNew;
    br.disabled = !nRev;
    renderOtherDue();
    note = sw ? `${keep ? '오늘 감 유지 끝' : '오늘 몫을 다 했어요'} 👏 ${sweepCheer()}` : modeView ? `${inKeep() ? '감 유지' : '총정리'}와 따로, ${WORD ? '단어' : '예문'} 모드만 더 하고 싶을 때 개수를 골라요.`
      : rangeDoneNote() ? `오늘 할 건 다 했어요 👏 ${rangeDoneNote()}` : nNew ? '오늘 할 건 다 했어요 👏 더 하고 싶으면 개수를 골라요.' : '이 범위의 새 단어를 다 배웠어요. 학습 범위를 넓히면 더 할 수 있어요.';
  }
  $('#today-note').textContent = note;
  // 시작할 게 있으면 카드 전체가 시작 버튼 (인디고로 칠함). 다 했거나 '더 하기'면 흰 카드
  const go = { day: true, learn: !!learnLeft, review: !!(rv.both ? rv.sweepLeft : rv.left).length, due: !!rv.dueLeft.length, extra: false }[stage];
  $('#card-today').classList.toggle('go', go);
  // 에이전트가 켜져 있으면 하루 새 단어 수는 에이전트가 정함 (버튼은 흐리게)
  const ca = coachActive(), vac = !mainIsCsv();
  $('#seg-new').classList.toggle('dim', ca || vac);
  $('#coach-new-note').hidden = !ca && !vac;
  if (vac) { const to = mainSpansNow()[0].to; $('#coach-new-note').textContent = `주 단어장이 '${bookName(mainBook())}'이라 ${to ? `${shortDay(to)}까지 ` : ''}단어책은 쉬어요`; }
  else if (ca) $('#coach-new-note').textContent = `에이전트가 남은 날에 맞춰 정해요 · 오늘 ${todayNewTarget()}개`;
  renderMainBook();
  $('#opt-coach-plan').checked = !!settings.coach;
  renderCoachPlan();
  renderMySettings();
  renderCoach(stage);
  renderResume();
}

// ---------- 총정리 카드 ----------
// 시험까지 남은 날에 따라 카드 색이 달아오름: 8일 넘게 calm(강조색) · 4~7일 near(보라) · 2~3일 hot(주황→빨강) · 시험 전날 last(빨강)
const sweepHeat = left => (left <= 1 ? 'last' : left <= 3 ? 'hot' : left <= 7 ? 'near' : 'calm');
const examLeft = () => daysBetween(dateStr(), settings.exam);
function sweepCheer() {
  const L = examLeft();
  return L <= 1 ? '내일이 시험이에요. 오늘 본 단어를 한 번 더 떠올리고 푹 자요.'
    : inKeep() ? `시험까지 ${L}일. 날마다 조금씩만 보면 감이 이어져요.`
    : L <= 3 ? `시험까지 ${L}일. 마지막 바퀴는 약한 단어가 시험에 가까이 나와요.`
      : `시험까지 ${L}일 남았어요.`;
}
function renderSweep(on, rv) {
  const card = $('#card-today'), box = $('#sweep-box'), round = $('#sweep-round');
  card.classList.toggle('sweep-mode', on);
  box.hidden = round.hidden = !on;
  if (!on) { delete card.dataset.heat; return; }
  const today = dateStr(), ex = settings.exam, g = sweepGoal(), rest = restNow();
  const L = daysBetween(today, ex), until = sweepUntil();
  card.dataset.heat = inKeep() ? 'keep' : sweepHeat(L);
  // 시험까지 n일: 숫자를 크게
  const lb = $('#sweep-left');
  lb.innerHTML = '';
  lb.append(el('span', 'sl-pre', '시험까지'), el('b', 'sl-num', String(L)), el('span', 'sl-unit', L === 1 ? '일 · 내일 시험' : '일'));
  // 남은 날 칸: 총정리 첫날부터 시험날까지. 지난 날 · 오늘 · 남은 날 · 쉬는 날 · 시험
  const strip = $('#sweep-strip');
  strip.innerHTML = '';
  const n = daysBetween(g, ex);
  const sp = sweepPick();
  const lap2 = sp ? sp.lap2Start : '';
  // 날이 많으면(2주 넘게) 오늘 앞쪽 지난 날은 줄여서 한 칸으로
  let from = 0;
  if (n > 14) from = Math.max(0, Math.min(daysBetween(g, today), n - 14));
  if (from > 0) { const c = el('span', 'sd past more'); c.append(el('i', null, `+${from}`), el('small', null, '')); strip.appendChild(c); }
  for (let i = from; i <= n; i++) {
    const d = addDays(g, i), isExam = d === ex;
    const kind = isExam ? 'exam' : d < today ? 'past' : d === today ? 'now' : 'next';
    // 2바퀴(약한 단어만) 날은 점선 칸, 시험 주간 · 감 유지 날은 차분한 색 칸
    const kp = !isExam && d >= until;
    const c = el('span', `sd ${kind}` + (!isExam && isRestDay(d, rest) ? ' rest' : '') + (kp ? ' keep' : !isExam && lap2 && d >= lap2 ? ' lap2' : '') + (d === lap2 && !kp ? ' lap2-first' : '') + (d === until && kp ? ' keep-first' : ''));
    const dot = el('i');
    if (isExam) dot.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>';
    else if (kind === 'past') dot.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 12.5 4 4 8-9"/></svg>';
    c.append(dot, el('small', null, isExam ? '시험' : d === today ? '오늘' : weekday(d)));
    strip.appendChild(c);
  }
  strip.style.setProperty('--n', strip.children.length);
  strip.classList.toggle('dense', strip.children.length > 10);
  strip.setAttribute('aria-label', `총정리 ${n}일 중 ${Math.max(0, daysBetween(g, today))}일 지남, 시험까지 ${L}일`);
  // 이번 바퀴: 끝낸 단어(오늘 본 것 포함) + 오늘 몫이 끝나면 닿을 곳. 1바퀴 = 전체를 두 모드로, 2바퀴 = 약한 단어의 약한 쪽 문제
  if (!sp) { round.hidden = true; return; }
  const total = Math.max(1, sp.total);
  const goalNow = sp.keep ? Math.min(sp.total, sp.done + new Set(sp.items.filter(x => !x.due).map(x => x.id)).size) : Math.min(sp.total, sp.size * (sp.idx + 1));
  const end = sp.lap === 1 && lap2 ? fmtDay(addDays(lap2, -1)) : '';
  $('#sr-label').textContent = sp.keep ? '시험 주간 · 약한 단어 다시 본 것' : sp.lap === 1 ? (lap2 ? `1바퀴 · 전체 단어 · ${end}까지` : '범위 한 바퀴 · 두 모드로 다 본 단어') : '2바퀴 · 약한 단어만 한 번 더';
  $('#sr-num').textContent = `${sp.done.toLocaleString('ko-KR')} / ${sp.total.toLocaleString('ko-KR')}`;
  const rDone = Math.min(sp.done, total) / total, rToday = Math.min(total, Math.max(sp.done, goalNow)) / total;
  fillTo($('#sr-fill'), rDone, `${rDone * 100}%`);
  fillTo($('#sr-today'), rToday, `${rToday * 100}%`);
}

// 총정리 끝 고르기 (학습 계획 · 총정리 홈의 총정리 계획): 시험 전날까지 / 며칠 일찍 끝내고 시험 주간은 감 유지
function renderSweepEnd() {
  const sel = $('#sel-sweep-end'), g = sweepGoal(), ex = settings.exam, today = dateStr();
  sel.innerHTML = '';
  if (!g || !ex || today >= ex) return;
  const until = sweepUntil();
  const ends = [...new Set([ex, until, ...[1, 2, 3, 4, 5].map(k => addDays(ex, -k))])].filter(u => u === ex || u === until || (u > addDays(g, 1) && u > today && u < ex)).sort().reverse();
  for (const u of ends) {
    const last = addDays(u, -1), o = document.createElement('option');
    o.value = u;
    o.textContent = u === ex ? '시험 전날까지' : `${fmtDay(last)}(${weekday(last)})까지`;
    o.selected = u === until;
    sel.appendChild(o);
  }
  sel.disabled = today >= until && until < ex; // 이미 감 유지 중이면 못 바꿈
}
// ---------- 총정리 진도 맞추기 (총정리 계획 카드 · docs/기능기록서.md '총정리 진도 맞추기') ----------
// 기록이 날아갔거나(기기를 바꿈·지움·오류), 일정이 바뀌어 바퀴 첫날이 옮겨져서 한 게 안 쳐졌을 때 이번 바퀴 진도를 맞춤.
// 단어 기록(맞힌 횟수·단계·복습일)은 안 바꾸고, 이번 바퀴에 '한 걸로'만 셈 (sweepKind.credit, 두 모드·기기가 같이 씀)
//  기록에서 찾기(1바퀴만): 바퀴 첫날 전 7일 안에 예문·단어를 둘 다 푼 범위 단어. 학생이 '총정리를 실제로 시작한 날'을 골라 그날부터의 단어를 한 걸로
//  개수로 맞추기: '이번 바퀴에서 한 단어 N개' → 앱이 내는 순서대로 앞의 단어를 한 걸로
function sweepFound(start) {
  const W = statsOf('w'), E = statsOf('e');
  const dayOf = s => { const t = normalizeStat(s); return t && t.s ? dateStr(t.s) : ''; };
  const from = addDays(start, -7), rows = [];
  const firsts = [];
  for (const w of rangeWords()) {
    const a = dayOf(W[w.id]), b = dayOf(E[w.id]);
    if (!a || !b || a >= start || b >= start || a < from || b < from) continue; // 두 모드 다 바퀴 첫날 전 7일 안에
    firsts.push({ id: w.id, d: a < b ? a : b });
  }
  for (let d = addDays(start, -1); d >= from; d = addDays(d, -1)) {
    const ids = firsts.filter(x => x.d >= d).map(x => x.id);
    if (ids.length && (!rows.length || ids.length > rows[rows.length - 1].ids.length)) rows.push({ d, ids });
  }
  return rows;
}
function openSweepFix() {
  const sp = sweepPick();
  if (!sp || sp.phase !== 'final') return;
  const d = $('#sfix'), body = $('#sfix-body'), prev = document.activeElement;
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); } };
  const close = () => { d.hidden = true; d.onclick = $('#sfix-close').onclick = null; document.removeEventListener('keydown', key, true); if (prev && prev.focus) prev.focus(); };
  const done = () => { close(); modalDone(() => {}); };
  // 창 안에서 고른 것(pend)은 '저장하기'를 눌러야 바뀜. 닫기(X · 바깥 · Esc)는 저장 안 하고 나감
  const start = sp.start, c0 = sweepCredit(), mine0 = c0 && c0.start === start ? c0 : null;
  const pend = { ids: mine0 ? [...mine0.ids] : [], n: mine0 ? mine0.n : 0 };
  const credOf = (ids, n) => (ids.length || n ? { start, exam: settings.exam, ids, n } : null);
  const plain = sweepPick(null); // 맞춘 것 없이 실제 기록만으로
  const lapEnd = sp.lap === 1 && sp.lap2Start ? sp.lap2Start : sp.end;
  const rows = sp.lap === 1 ? sweepFound(start) : [];
  let preview = null;
  const doneWith = (ids, n) => sweepPick(credOf(ids, n)).done;
  const showPreview = () => { if (preview) preview.textContent = `${doneWith(pend.ids, pend.n).toLocaleString('ko-KR')} / ${sp.total.toLocaleString('ko-KR')}`; };
  const draw = () => {
    body.replaceChildren();
    body.appendChild(el('p', 'sfix-lead', '기록이 날아갔거나 일정이 바뀌어서 한 게 안 쳐졌으면 여기서 맞추고 \'저장하기\'를 눌러요. 단어마다의 기록(맞힌 횟수 · 단계 · 복습일)은 그대로 두고, 이번 바퀴에 한 걸로만 쳐요.'));
    const now = el('div', 'opt-rows');
    preview = el('b', null, '');
    for (const [k, v] of [['이번 바퀴', `${sp.lap === 1 ? '1바퀴(전체)' : '2바퀴(약한 단어)'} · ${fmtDay(start)} ~ ${fmtDay(addDays(lapEnd, -1))}`], ['기록으로 한 단어', `${plain.done.toLocaleString('ko-KR')}`], ['저장하면', preview]]) {
      const r = el('div', 'opt-row');
      r.append(el('span', null, k), typeof v === 'string' ? el('b', null, v) : v);
      now.appendChild(r);
    }
    body.appendChild(now);
    showPreview();
    // 기록에서 찾기 (1바퀴만: 바퀴 첫날 전에 두 모드를 다 푼 단어). 다시 누르면 고른 것을 뺌
    if (sp.lap === 1) {
      body.appendChild(el('div', 'label mt', '기록에서 찾기'));
      if (!rows.length) body.appendChild(el('p', 'sfix-note', `총정리 첫날(${fmtDay(start)}) 전 7일 안에 예문 · 단어를 둘 다 푼 단어가 없어요. 기록이 없으면 아래에서 개수로 맞춰요.`));
      else {
        body.appendChild(el('p', 'sfix-note', `총정리 첫날이 ${fmtDay(start)}로 잡혀 있어서 그 전에 푼 건 안 쳐졌어요. 실제로 총정리를 시작한 날을 고르면 그날부터 예문 · 단어를 둘 다 푼 단어를 한 걸로 쳐요.`));
        const list = el('div', 'sfix-list');
        for (const r of rows) {
          const on = pend.ids.length === r.ids.length && r.ids.every(id => pend.ids.includes(id));
          const b = el('button', 'sfix-pick' + (on ? ' on' : ''));
          b.type = 'button';
          b.setAttribute('aria-pressed', on);
          b.append(el('b', null, `${fmtDay(r.d)}(${weekday(r.d)})부터`), el('span', null, `${r.ids.length.toLocaleString('ko-KR')}단어`));
          b.addEventListener('click', () => { pend.ids = on ? [] : [...r.ids]; pend.n = 0; draw(); });
          list.appendChild(b);
        }
        body.appendChild(list);
      }
    }
    // 개수로 맞추기: 이번 바퀴에서 한 단어 N개 → 모자란 만큼 앞의 단어를 한 걸로 (적는 대로 '저장하면'이 바뀜)
    body.appendChild(el('div', 'label mt', '개수로 맞추기'));
    body.appendChild(el('p', 'sfix-note', '이번 바퀴에서 한 단어가 모두 몇 개인지 적어요. 모자란 만큼 앱이 내는 순서대로 앞의 단어를 한 걸로 쳐요. 실제로 푼 기록보다 줄일 수는 없어요.'));
    const base = doneWith(pend.ids, 0);
    const row = el('div', 'day-count');
    const inp = el('input', 'type-input dc-input');
    Object.assign(inp, { type: 'number', inputMode: 'numeric', min: base, max: sp.total, value: String(doneWith(pend.ids, pend.n)) });
    inp.setAttribute('aria-label', '이번 바퀴에서 한 단어 수');
    inp.addEventListener('input', () => { pend.n = Math.max(0, Math.min(sp.total, Math.round(Number(inp.value) || 0)) - base); showPreview(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveFix(); } });
    row.append(inp, el('span', 'dc-unit', `/ ${sp.total.toLocaleString('ko-KR')}단어`));
    body.appendChild(row);
    // 아래: 맞춘 것 지우기 · 저장하기
    const btns = el('div', 'sfix-btns');
    const clr = el('button', 'btn secondary', '맞춘 것 지우기');
    clr.type = 'button';
    clr.disabled = !pend.ids.length && !pend.n;
    clr.addEventListener('click', () => { pend.ids = []; pend.n = 0; draw(); });
    const ok = el('button', 'btn primary', '저장하기');
    ok.type = 'button';
    ok.addEventListener('click', saveFix);
    btns.append(clr, ok);
    body.appendChild(btns);
  };
  const saveFix = () => {
    const next = credOf(pend.ids, pend.n);
    const same = JSON.stringify(next && { i: next.ids, n: next.n }) === JSON.stringify(mine0 && { i: mine0.ids, n: mine0.n });
    if (!same) setSweep({ credit: next });
    done();
    toast(same ? '바뀐 게 없어요' : next ? '진도를 맞췄어요' : '맞춘 것을 지웠어요', 2200);
  };
  d.hidden = false;
  modalOpen(close);
  $('#sfix-close').onclick = done;
  d.onclick = e => { if (e.target === d) done(); };
  document.addEventListener('keydown', key, true);
  draw();
  $('#sfix-close').focus();
}
function setSweepEnd(u) {
  const ex = settings.exam;
  if (!ex) return;
  setSweep(u && u < ex ? { end: addDays(u, -1), endExam: ex } : { end: '', endExam: '' });
}

// ---------- 에이전트가 주 단어장을 먼저 묻기 ----------
// 때: 내 단어장이 처음 생겼을 때(first) · 앱 시험일 다음 날부터 사흘(examEnd, 주 단어장이 책일 때) · 총정리 사흘 전부터(preSweep, 주 단어장이 책이 아닐 때).
// 에이전트 탭에 빨간 느낌표, 에이전트 화면에 묻는 말과 단어장 카드. 하나를 눌러야 바뀌고(지금 것을 누르면 그대로), 그 일로는 다시 안 물음(ui.mainAsked)
function coachAskMain() {
  ui.booksNotice = true; save(UI_KEY, ui);
  renderTabs();
  if (!settings.coach) toast('학습 계획에서 주 단어장을 고를 수 있어요 · 오늘의 학습·복습은 주 단어장 것만 나와요', 3600);
}
function mainAskNow() {
  const list = myBookList();
  if (!list.length || !words.length) return null;
  const asked = ui.mainAsked || {}, today = dateStr(), ex = settings.exam, g = sweepGoal();
  const mine = list.find(b => b.id === ui.addBook) || list[list.length - 1];
  // 처음: 내 단어장이 생겼거나(새로 만듦), 업데이트 전부터 내 단어가 있던 학생에게 한 번
  if (!asked.first) return { kind: 'first', key: 'first', rec: '', say: `단어장이 ${list.length + 1}개가 됐어요. 지금은 어느 쪽에 집중할까요? 주 단어장 것만 오늘의 학습·복습에 나오고, 다른 단어장 복습은 '더\u00a0하기'에서 해요. 내 단어장에 올린 단어는 어느 쪽이든 올린 날 바로 배워요.` };
  if (mainIsCsv() && ex && today > ex && daysBetween(ex, today) <= 3 && asked.examEnd !== ex) return { kind: 'examEnd', key: ex, rec: mine.id, say: `시험 끝났어요, 수고 많았어요! 이제 주 단어장을 '${mine.name}'(으)로 바꿔서 실전에서 모른 단어에 집중할까요? ${csvBookName()}는 '더\u00a0하기'에서 가끔 복습하면 돼요.` };
  if (!mainIsCsv() && g && ex && today < g && daysBetween(today, g) <= 3 && asked.preSweep !== g) return { kind: 'preSweep', key: g, rec: BOOK_CSV, say: `${fmtDay(g)}부터 ${csvBookName()} 총정리예요. 시험 전까지 주 단어장을 ${csvBookName()}(으)로 바꿀까요?` };
  return null;
}
// 묻는 카드: 단어장마다 한 줄 (추천에 '에이전트 추천'). 누르면 바로 주 단어장이 되고 onDone(고른 단어장 id)
function mainAskCard(a, onDone) {
  const box = el('div', 'chat-plan main-ask');
  for (const id of [BOOK_CSV, ...myBookList().map(b => b.id)]) {
    const now = id === mainBook();
    const b = el('button', 'cp-choice' + (id === a.rec ? ' on' : ''));
    b.type = 'button';
    // 지금 주 단어장은 다른 곳(단어장 고르기·학습 계획)과 같은 ★ 표
    const nm = el('b', null, bookName(id) + (id === a.rec ? ' · 에이전트 추천' : ''));
    if (now) nm.appendChild(el('span', 'main-badge', '★ 주 단어장'));
    b.append(nm, el('span', null, id === BOOK_CSV ? '책 · 하루 정한 개수씩 DAY 순서로' : '내 단어장 · 올린 날 다 배우기'));
    b.addEventListener('click', () => {
      ui.mainAsked = { ...(ui.mainAsked || {}), [a.kind]: a.key };
      save(UI_KEY, ui);
      if (!now) setMainBook(id, { quiet: true });
      renderTabs();
      onDone(id, now);
    });
    box.appendChild(b);
  }
  box.appendChild(el('p', 'muted cp-note', '학습 계획에서도 언제든 바꿀 수 있어요.'));
  return box;
}
const mainAskSaid = (id, same) => (same ? `주 단어장은 '${bookName(id)}' 그대로 둬요` : `주 단어장을 '${bookName(id)}'(으)로 바꿨어요`);

// ---------- 에이전트와 총정리 일정 상의 ----------
// 총정리 전날부터 상의를 마칠 때까지(talked = 그 총정리 첫날) 에이전트 탭에 느낌표. 에이전트 화면에 '총정리 일정을 상의합시다'와 카드:
// 총정리 첫날(시작 전에만) · 1바퀴/2바퀴 날 나누기 · 문제 방식과 먼저 풀 문제. '이렇게 할게요'를 누르면 바뀌고 느낌표가 꺼짐
function sweepTalkPending() {
  const g = sweepGoal(), ex = settings.exam, today = dateStr();
  if (!g || !ex || today >= ex || today < addDays(g, -1)) return false;
  return cleanSweepKind(settings.sweepKind).talked !== g;
}
const canTalkSweep = () => { const g = sweepGoal(), ex = settings.exam; return !!(g && ex && dateStr() < ex && dateStr() >= addDays(g, -7)); };
// 총정리 첫날 옮기기: 이 모드 목표일(에이전트면 총정리 날 수)을 맞추고, 두 모드·기기가 같이 쓰는 첫날(start)로 적어 둠
function pinSweepStart() {
  const g = sweepGoal(), ex = settings.exam, sk = cleanSweepKind(settings.sweepKind);
  if (g && ex && g <= dateStr() && (sk.start !== g || sk.startExam !== ex)) setSweep({ start: g, startExam: ex }, { quiet: true });
}
function moveSweepStart(d) {
  const ex = settings.exam;
  if (coachActive()) {
    Object.assign(settings, { coachReview: Math.max(1, daysBetween(d, planEnd())), coachFix: 0, coachTail: '' });
    planCoach(true);
    coachMoved = false;
  } else {
    settings.goal = d;
    settings.prefsAt = Date.now();
    saveSettings();
  }
}
// 에이전트 추천: 시작일 · 1바퀴 날 수 · 문제 방식과 그 까닭 (카드의 '에이전트 추천' 줄과 '추천대로 고르기')
const HEAVY_NEW = 40;      // 새 단어가 하루 이만큼 넘으면 벅참 (에이전트 일정의 'busy'와 같은 기준)
const HEAVY_SWEEP = 300;   // 1바퀴 하루 문제가 이만큼 넘으면 벅참
// keep: 시작일은 g0 그대로 두고 그날에 맞춘 1바퀴·문제 추천만 (카드에서 시작일을 고른 뒤)
function sweepRec(g0 = sweepGoal(), keep = false, until = sweepUntil()) {
  const today = dateStr(), ex = settings.exam, rest = restNow(), n = rangeWords().length;
  if (!until || until <= g0 || until > ex) until = ex;
  const left = leftNew() + newToday();
  const perNew = d => Math.ceil(left / Math.max(1, studyDays(today, d, rest)));
  const ok = d => d > today && d <= addDays(ex, -2);
  // 1) 시작일: 새 단어를 다 배웠으면 하루 당겨 총정리를 하루 더, 새 단어가 벅차면 하루 미룸, 아니면 그대로
  let g = g0, start = '지금 일정이 알맞아요. 그대로 가요.';
  if (today < g0 && !keep) {
    const early = addDays(g0, -1), late = addDays(g0, 1);
    if (!left && ok(early)) { g = early; start = `새 단어를 다 배웠으니 하루 당겨서 총정리를 하루 더 하는 걸 추천해요.`; }
    else if (left && perNew(g0) > HEAVY_NEW && ok(late)) { g = late; start = `새 단어가 하루 ${perNew(g0)}개라 벅차요. 하루 미루면 ${perNew(late)}개로 줄어요. 대신 총정리가 하루 줄어요.`; }
    else if (left) start = `남은 새 단어 ${left}개를 하루 ${perNew(g0)}개씩이면 돼요. 그대로 가요.`;
  }
  // 2) 1바퀴 날 수: 앞 70%쯤에 전체 한 바퀴, 남은 날은 약한 단어만. 하루 문제가 너무 많으면 1바퀴를 하루 늘림 (총정리 끝까지의 날로)
  const D = Math.max(1, studyDays(g, until > g ? until : ex, rest));
  let L1 = lapOneDays(D), lap = '';
  if (D <= 3) lap = `총정리가 ${D}일이라 날을 쪼개지 말고 전체 한 바퀴에 집중하는 게 나아요.`;
  else {
    if (Math.ceil(n / L1) * 2 > HEAVY_SWEEP && L1 < D - 1) L1++;
    lap = `범위를 한 번 다 보고, 남은 ${D - L1}일은 틀렸거나 헷갈리는 단어에 몰아요. 이미 잘 아는 단어를 또 보는 것보다 기억에 오래 남아요.`
      + (L1 !== lapOneDays(D) ? ` 하루 문제가 많아서 전체 한 바퀴를 하루 늘렸어요.` : '')
      + (Math.ceil(n / L1) * 2 > HEAVY_SWEEP ? ` 그래도 하루 ${Math.ceil(n / L1) * 2}문제는 많으니 벅차면 위쪽(전체 날이 긴 것)을 골라요.` : '');
  }
  // 3) 문제: 예문으로 먼저 떠올리고, 나중에 단어만 보고 뜻을 직접 써서 확인. 예문은 4지선다로 시간을 아낌
  const kind = '예문 빈칸을 먼저 4지선다로 빠르게 풀고, 단어 → 뜻은 직접 입력으로 단어만 보고 바로 떠오르는지 확인해요. 보기를 보면 아는 것 같아도 막상 안 떠오르는 단어를 걸러 내요.';
  return { g, lap1: L1 === lapOneDays(D) ? 0 : L1, L1, D, first: 'e', w: 'type', e: 'choice', why: { start, lap, kind } };
}
function sweepTalkSay() {
  const g = sweepGoal(), today = dateStr(), L = daysBetween(today, settings.exam), r = sweepRec(g);
  const when = today < g ? (addDays(today, 1) === g ? '내일부터' : `${fmtDay(g)}부터`) : '지금';
  const recTxt = `제 추천은 ${r.g !== g ? `${fmtDay(r.g)}부터 시작해서 ` : ''}${r.L1 === r.D ? `${r.D}일 동안 전체 한 바퀴` : `전체 ${r.L1}일 + 약한 단어 ${r.D - r.L1}일`}, 예문 빈칸 먼저(4지선다) · 단어 → 뜻은 직접 입력이에요.`;
  return (today < g ? `${when} 총정리예요! 시험까지 ${L}일 남았어요. 총정리 일정을 상의합시다.` : `총정리 중이에요. 시험까지 ${L}일, 총정리 일정을 상의합시다.`) + ' ' + recTxt;
}
// 상의 카드 (onDone(요약 글)): 고를 때마다 하루 몫을 다시 계산해 보여 줌
function sweepTalkCard(onDone) {
  const today = dateStr(), ex = settings.exam, rest = restNow(), n = rangeWords().length;
  const g0 = sweepGoal(), sk = cleanSweepKind(settings.sweepKind);
  const left = leftNew() + newToday();
  let g = g0, lap = sk.lap1, kinds = { w: sk.w, e: sk.e, first: sk.first };
  // 총정리 끝(그다음 날 = until, 시험일이면 시험 전날까지). 그 뒤 시험 전날까지는 시험 주간 · 감 유지
  let until = sweepUntil();
  const fitUntil = () => { if (until <= addDays(g, 1) || until > ex) until = ex; };
  const rec0 = sweepRec(g0);
  const recLine = t => { const p = el('div', 'st-rec'); p.append(el('b', null, '에이전트 추천'), el('span', null, t)); return p; };
  const box = el('div', 'chat-plan sweep-talk');
  const opt = (label, sub, on, fn, extra = '') => {
    const b = el('button', 'cp-choice' + (on ? ' on' : '') + extra);
    b.type = 'button';
    b.setAttribute('aria-pressed', on);
    b.append(el('b', null, label), el('span', null, sub));
    b.addEventListener('click', fn);
    return b;
  };
  const seg = (name, key, list) => {
    const row = el('div', 'st-row');
    row.appendChild(el('span', 'st-name', name));
    const sg = el('div', 'seg');
    for (const [v, l] of list) {
      const b = el('button', kinds[key] === v ? 'on' : '', l);
      b.type = 'button';
      b.addEventListener('click', () => { kinds[key] = v; draw(); });
      sg.appendChild(b);
    }
    row.appendChild(sg);
    return row;
  };
  const draw = () => {
    box.innerHTML = '';
    box.appendChild(el('div', 'cp-title', '총정리 일정'));
    // 1) 총정리 첫날 (시작 전에만): 하루 당기기 · 그대로 · 하루 · 이틀 미루기 (총정리는 적어도 이틀)
    if (today < g0) {
      box.appendChild(el('div', 'st-label', '총정리 시작'));
      const row = el('div', 'cp-choices');
      for (const k of [-1, 0, 1, 2]) {
        const d = addDays(g0, k);
        if (d <= today || d > addDays(ex, -2)) continue;
        const ld = Math.max(1, studyDays(today, d, rest));
        const sub = k === 0 ? '지금대로' : left ? `새 단어 하루 ${Math.ceil(left / ld)}개` : '새 단어는 다 배움';
        row.appendChild(opt(`${fmtDay(d)}(${weekday(d)})부터` + (d === rec0.g ? ' · 추천' : ''), `${sub} · 총정리 ${studyDays(d, ex, rest)}일`, d === g, () => { g = d; draw(); }));
      }
      box.append(row, recLine(rec0.why.start));
    }
    // 2) 총정리 끝: 시험 전날까지 / 며칠 일찍 끝내고 시험 주간은 감 유지 (2026-11-29 사용자 요청)
    fitUntil();
    box.appendChild(el('div', 'st-label', '총정리 끝'));
    const rowE = el('div', 'cp-choices');
    const ends = [...new Set([ex, until, ...[1, 2, 3, 4].map(k => addDays(ex, -k))])].filter(u => u === ex || u === until || (u > addDays(g, 1) && u > today && u < ex)).sort().reverse();
    for (const u of ends) {
      const last = addDays(u, -1), kd = daysBetween(u, ex);
      rowE.appendChild(opt(u === ex ? `시험 전날(${fmtDay(last)})까지` : `${fmtDay(last)}(${weekday(last)})까지`,
        u === ex ? '시험 주간 없이 끝까지 총정리' : `총정리 ${studyDays(g, u, rest)}일 · 그 뒤 ${kd}일은 감 유지(복습 + 약한 단어 조금)`, u === until, () => { until = u; draw(); }));
    }
    box.append(rowE, recLine('시험 주간에 다른 과목 시험이 있으면 총정리를 그 전에 끝내고, 시험 주간엔 감만 놓지 않게 조금씩 보는 게 좋아요.'));
    // 3) 1바퀴(전체)와 2바퀴(약한 단어만) 날 나누기
    const rec = sweepRec(g, true, until); // 고른 시작일·끝에 맞춘 추천
    const D = Math.max(1, studyDays(g, until, rest)), auto = lapOneDays(D);
    box.appendChild(el('div', 'st-label', `${D}일을 어떻게 나눌까요`));
    const cands = [...new Set([auto, rec.L1, D, Math.round(D * 0.8), Math.round(D * 0.6), Math.round(D * 0.5)])].filter(x => x >= 1 && x <= D).sort((a, b) => b - a);
    const cur = lapOneDays(D, lap);
    const row2 = el('div', 'cp-choices');
    for (const L1 of cands) {
      const per = Math.ceil(n / L1);
      const label = L1 === D ? `전체 한 바퀴 ${D}일` : `전체 ${L1}일 + 약한 단어 ${D - L1}일`;
      row2.appendChild(opt(label + (L1 === rec.L1 ? ' · 추천' : ''), `1바퀴 하루 ${per}단어 · ${per * 2}문제`, L1 === cur, () => { lap = L1 === auto ? 0 : L1; draw(); }));
    }
    box.append(row2, recLine(rec.why.lap));
    // 4) 문제 방식과 먼저 풀 문제
    box.appendChild(el('div', 'st-label', '문제'));
    box.append(
      seg('먼저 풀 문제', 'first', [['e', '예문 빈칸'], ['w', '단어 → 뜻']]),
      seg('단어 → 뜻', 'w', [['type', '직접 입력'], ['choice', '4지선다']]),
      seg('예문 빈칸', 'e', [['choice', '4지선다'], ['type', '직접 입력']]),
      recLine(rec.why.kind),
    );
    // 추천대로 한 번에 고르기 (누른 뒤 '이렇게 할게요'로 정함)
    const same = g === rec0.g && lapOneDays(Math.max(1, studyDays(g, until, rest)), lap) === sweepRec(g, true, until).L1 && kinds.first === rec.first && kinds.w === rec.w && kinds.e === rec.e;
    const recBtn = el('button', 'btn small secondary st-rec-btn', same ? '추천대로 골랐어요 ✓' : '추천대로 고르기');
    recBtn.type = 'button';
    recBtn.disabled = same;
    recBtn.addEventListener('click', () => {
      g = rec0.g;
      fitUntil();
      const r = sweepRec(g, true, until);
      lap = r.lap1;
      kinds = { first: r.first, w: r.w, e: r.e };
      draw();
    });
    box.appendChild(recBtn);
    const ok = el('button', 'btn small cp-ok', '이렇게 할게요');
    ok.type = 'button';
    ok.addEventListener('click', () => {
      fitUntil();
      setSweep({ ...kinds, lap1: lap, talked: g, ...(g !== g0 ? { start: g, startExam: ex } : {}), ...(until < ex ? { end: addDays(until, -1), endExam: ex } : { end: '', endExam: '' }) }, { quiet: true });
      if (g !== g0) moveSweepStart(g); // 총정리 끝을 먼저 적어 둬야 에이전트 일정의 총정리 날 수가 끝에 맞음
      const L1 = lapOneDays(Math.max(1, studyDays(g, until, rest)), lap), Dn = Math.max(1, studyDays(g, until, rest));
      const kn = k => (k === 'type' ? '직접 입력' : '4지선다');
      const said = `${fmtDay(g)}부터 ${until < ex ? `${fmtDay(addDays(until, -1))}까지 ` : ''}총정리 · ` + (L1 === Dn ? `${Dn}일 동안 전체 한 바퀴` : `전체 ${L1}일 + 약한 단어 ${Dn - L1}일`)
        + (until < ex ? ` · ${fmtDay(until)}~${fmtDay(addDays(ex, -1))} 시험 주간은 감 유지` : '')
        + ` · ${kinds.first === 'w' ? '단어 → 뜻' : '예문 빈칸'} 먼저 · 단어 ${kn(kinds.w)} · 예문 ${kn(kinds.e)}`;
      renderHome();
      onDone(said);
    });
    box.appendChild(ok);
  };
  draw();
  return box;
}

// 복습이 평소보다 많이 밀렸을 때 왜 쌓이는지와 맞는 페이스를 숫자로 (새 단어 하나는 하루 복습 5개쯤으로 돌아옴)
function paceNote() {
  const N = todayNewTarget();
  const p = reviewPace(mainPool(), stats, { today: dateStr(), newPerDay: N });
  if (!p.heavy) return '';
  const head = `밀린 복습 ${p.backlog}개 · 까먹었을 가능성이 큰 것부터 나오니 할 수 있는 만큼만 해도 돼요.`;
  if (!N) return head;
  return `${head} 새 단어 1개는 하루 복습 5개쯤으로 돌아와서, 하루 ${N}개씩이면 복습은 하루 ${p.steady}개쯤까지 늘어요.`;
}

// 숫자 키패드 (앱 안): await askNumber({ title, value, extra }) → 숫자, 또는 extra를 고르면 extra.value, 취소면 null
// 폰·패드는 시스템 키보드 없이 이 키패드로, 컴퓨터는 키패드는 숨기고 실제 키보드의 숫자·Backspace·Enter·Esc로
function askNumber({ title, value, hint = '', extra = null, min = 1, max = 300 }) {
  const d = $('#numpad');
  $('#np-title').textContent = title;
  $('#np-hint').textContent = hint;
  let cur = String(value || ''), fresh = true; // 처음 누르는 숫자는 새로 쓰기
  const show = () => { $('#np-val').textContent = cur || '0'; $('#np-ok').disabled = !(+cur >= min); };
  return new Promise(resolve => {
    const close = () => { d.hidden = true; document.removeEventListener('keydown', onKey, true); };
    const done = v => { close(); modalDone(() => resolve(v)); };
    modalOpen(() => { close(); resolve(null); });
    const press = k => {
      if (k === 'back') { cur = fresh ? '' : cur.slice(0, -1); fresh = false; }
      else if (/^\d$/.test(k)) { cur = fresh ? k : (cur + k).replace(/^0+/, ''); fresh = false; if (+cur > max) cur = String(max); }
      show();
    };
    const ok = () => { if (+cur >= min) done(Math.min(max, +cur)); };
    const onKey = e => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('back');
      else if (e.key === 'Enter') ok();
      else if (e.key === 'Escape') done(null);
      else return;
      e.preventDefault(); e.stopPropagation();
    };
    const keys = $('#np-keys');
    keys.innerHTML = '';
    for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back']) {
      const b = el('button', 'np-key' + (k === 'back' ? ' fn' : ''), k === 'back' ? '⌫' : k);
      if (!k) { b.disabled = true; b.classList.add('blank-key'); }
      else b.addEventListener('click', () => press(k));
      keys.appendChild(b);
    }
    const chips = $('#np-chips');
    chips.innerHTML = '';
    for (const n of [10, 20, 30, 40]) {
      const c = el('button', 'chip', String(n));
      c.addEventListener('click', () => { cur = String(n); fresh = true; show(); });
      chips.appendChild(c);
    }
    if (extra) { const c = el('button', 'chip', extra.label); c.addEventListener('click', () => done(extra.value)); chips.appendChild(c); }
    $('#np-ok').onclick = ok;
    $('#np-cancel').onclick = () => done(null);
    d.onclick = e => { if (e.target === d) done(null); };
    document.addEventListener('keydown', onKey, true);
    show();
    d.hidden = false;
  });
}

// 맨 위 카드의 숫자를 눌러 '오늘' 남은 새 단어·복습 개수를 바꿈 (오늘만. 매일 개수는 문제 방식 카드의 버튼으로)
async function editNewToday() {
  const left = todayPlan().fresh.length;
  const n = await askNumber({ title: '오늘 더 배울 새 단어', value: left, min: 0, hint: coachActive() ? '오늘만 바뀌어요 · 내일부터는 에이전트가 남은 날에 맞춰 다시 나눠요' : '오늘만 바뀌어요 · 매일 개수는 학습 계획의 \'하루 새 단어 수\'' });
  if (n == null) return;
  const day = loadDay();
  day.newTarget = newToday() + n; // 오늘 이미 배운 수 + 더 배울 수
  save(KEY.day, day);
  viewStage = 'learn';
  renderPlan();
}
async function editReviewToday() {
  const left = reviewState().left.length;
  const n = await askNumber({
    title: '오늘 복습할 단어', value: left, min: 0,
    hint: '오늘만 바뀌어요 · 복습일이 된 단어에서 까먹었을 가능성이 큰 것부터',
    extra: { label: '전부(제한 없음)', value: -1 },
  });
  if (n == null) return;
  // 오늘 이미 복습한 단어는 두고, 남은 단어를 n개(전부면 다)로 다시 고름
  const day = loadDay();
  const both = inSweep();
  const done = reviewFixed(day) ? day.review.filter(k => byId.has(itemOf(k).id) && seenKey(k)) : [];
  const want = n < 0 ? 0 : n;
  const rest = reviewKeys(want).filter(k => !done.includes(k) && !seenKey(k));
  fixReview(day, [...done, ...(n < 0 ? rest : rest.slice(0, want))]);
  save(KEY.day, day);
  viewStage = 'review';
  renderPlan();
}

// ---------- 설정 줄: 이름(왼쪽) ─ 값(오른쪽) ----------
// 설정의 고르기 버튼(.seg)은 그대로 두고(기능 코드는 그대로) 모양만 줄로 바꿈.
// 선택지가 둘셋이고 짧으면 줄 오른쪽에 작은 버튼으로, 많거나 길면 '값 ›' → 아래 시트에서 고름(시트에서 누르면 원래 버튼이 눌림).
// 다시 나오기 표·단축키처럼 복잡한 건 '값 ›' → 시트 안으로 잠깐 옮겨서 보여 줌
function openPickSheet(title, desc, fill) {
  const d = $('#pick-sheet'), body = $('#ps-body');
  $('#ps-title').textContent = title;
  $('#ps-desc').textContent = desc || '';
  $('#ps-desc').hidden = !desc;
  body.innerHTML = '';
  let restore = null;
  const key = e => { if (e.key === 'Escape' && !document.querySelector('.key-chip.listening')) { e.preventDefault(); e.stopPropagation(); done(); } };
  const close = () => {
    d.hidden = true; d.onclick = null;
    document.removeEventListener('keydown', key, true);
    stopKeyCapture();
    if (restore) { const r = restore; restore = null; r(); }
  };
  const done = () => { close(); modalDone(() => {}); };
  restore = fill(body, done) || null;
  d.hidden = false;
  modalOpen(close);
  d.onclick = e => { if (e.target === d) done(); };
  document.addEventListener('keydown', key, true);
}
function settingsRows() {
  const txt = n => n.textContent.replace(/\s+/g, ' ').trim();
  // 값 글자가 바뀌면(설정을 다시 그리거나 다른 기기에서 맞춰질 때) 따라 바꿈
  const watch = (node, upd) => { new MutationObserver(upd).observe(node, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] }); upd(); };
  const valBtn = () => { const v = el('button', 'set-val'); v.type = 'button'; return v; };
  // 이름표에서 이름과 설명(괄호 속 흐린 글자)을 나눔
  const split = lab => {
    const m = lab.querySelector('.muted, small');
    const name = [...lab.childNodes].filter(n => n !== m).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
    return { name, desc: m ? txt(m).replace(/^\((.*)\)$/, '$1') : '' };
  };
  const nameBox = ({ name, desc }) => { const t = el('span', 't', name); if (desc) t.appendChild(el('small', 'd', desc)); return t; };
  // 1) 복잡한 덩어리 → 한 줄 + 시트
  const detail = (name, nodes, value) => {
    const row = el('div', 'set-row'), v = valBtn();
    row.append(nameBox({ name, desc: '' }), v);
    const home = nodes.map(n => [n, n.parentNode, n.nextSibling]);
    nodes[0].before(row);
    for (const n of nodes) n.classList.add('in-sheet');
    v.addEventListener('click', () => openPickSheet(name, '', body => {
      for (const n of nodes) body.appendChild(n);
      return () => { for (const [n, p, next] of home) p.insertBefore(n, next && next.parentNode === p ? next : null); };
    }));
    watch(nodes[0], () => { const x = value(); if (v.textContent !== x) v.textContent = x; });
  };
  detail('다시 나올 때', [$('#again-preset'), $('#again-rows')], () => { const on = $('#again-preset button.on'); return on ? txt(on) : '직접 고름'; });
  detail('단축키 바꾸기', [$('#key-rows'), $('#btn-keys-reset')], () => '');
  // 복습 간격: 한 줄(고른 간격 이름) → 누르면 기억 유지 그래프와 다섯 간격을 시트에서
  detail('복습 간격', [$('#srs-opts')], () => { const on = $('#srs-presets .preset.on .p-name'); return on ? on.textContent : ''; });
  // 2) 이름표 + 고르기 버튼 → 한 줄
  for (const seg of document.querySelectorAll('#settings .card .seg')) {
    if (seg.closest('.in-sheet') || seg.id === 'again-preset') continue;
    const opt = seg.parentElement.classList.contains('opt-row') ? seg.parentElement : null;
    const lab = opt ? opt.firstElementChild : seg.previousElementSibling;
    if (!lab || (!opt && !lab.classList.contains('label'))) continue;
    if (!opt && lab === lab.parentElement.firstElementChild && lab.parentElement.classList.contains('card')) continue; // 카드 제목
    const info = split(lab);
    const row = el('div', 'set-row');
    const btns = [...seg.querySelectorAll('button')];
    const chars = btns.reduce((n, b) => n + txt(b).length, 0);
    if (btns.length >= 4 || chars > 11) {
      const v = valBtn();
      row.append(nameBox(info), v, seg);
      seg.classList.add('as-pick');
      watch(seg, () => { const on = seg.querySelector('button.on'), x = on ? txt(on) : '고르기'; if (v.textContent !== x) v.textContent = x; });
      v.addEventListener('click', () => openPickSheet(info.name, info.desc, (body, done) => {
        for (const b of seg.querySelectorAll('button')) {
          if (b.hidden) continue;
          const on = b.classList.contains('on');
          const o = el('button', 'ps-opt' + (on ? ' on' : ''), txt(b));
          o.type = 'button';
          o.setAttribute('aria-pressed', on);
          o.addEventListener('click', () => { b.click(); done(); });
          body.appendChild(o);
        }
      }));
    } else {
      row.append(nameBox(info), seg);
    }
    (opt || lab).replaceWith(row);
  }
}

function setSeg(sel, v) {
  let was = null, now = null;
  document.querySelectorAll(`${sel} button`).forEach(b => {
    const on = b.dataset.v === v;
    if (b.classList.contains('on')) was = b;
    if (on) now = b;
    b.classList.toggle('on', on);
  });
  slidePick(was, now);
}
function onSeg(sel, fn) {
  $(sel).addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    setSeg(sel, b.dataset.v);
    fn(b.dataset.v);
  });
}

// ---------- 학습 세션 ----------
async function startSession(mode, list, { mixed = false, label: givenLabel = '', keys = null, part = '' } = {}) {
  // 하던 학습이 있으면: 같은 학습이면 이어서, 다른 학습이면 물어보고 (말없이 덮어쓰지 않게)
  const saved = mode === 'retry' ? null : load(KEY.session, null);
  if (saved && saved.date === dateStr() && saved.pos > 0 && saved.pos < saved.queue.length) {
    if (sameScope(saved.scope) && saved.mode === mode && (mode === 'today' || (mode === 'review' && (!part || (saved.part || '') === part)))) { resumeSession(); return; }
    if (!(await ask({
      title: '하던 학습을 그만두고 새로 시작할까요?',
      body: `${saved.label} · ${saved.done.length}/${saved.total}까지 했어요.\n맞히고 틀린 기록은 그대로 남고, 이어하기만 사라져요.`,
      ok: '새로 시작',
    }))) return;
  }
  const startedFrom = current; // 단어장에서 시작했으면 그만둘 때 단어장으로
  viewStage = null;
  const rw = scopeWords();
  const range = scopeBook() === BOOK_CSV || rangeOfBook(scopeBook()) ? scopeLabel() : bookName(scopeBook());
  let ids, label, both = false;
  if (keys) {
    // 총정리에서 틀린 문제 다시 풀기: 단어 문제·예문 문제 그대로
    ids = shuffle(keys.filter(k => byId.has(itemOf(k).id)));
    if (!ids.length) return;
    both = true;
    label = '총정리 틀린 문제';
  } else if (mode === 'today') {
    const plan = todayPlan();
    // 시험 대비 → 새 단어(교재 순서) 순으로
    ids = [...shuffle(plan.final), ...plan.mine, ...plan.fresh].map(w => w.id);
    if (!ids.length) { toast('오늘 새 단어는 다 했어요'); return; }
    label = '오늘의 학습';
  } else if (mode === 'review') {
    // 처음 시작할 때 오늘의 복습 목록을 고정 → 중간에 그만둬도 남은 단어만 이어서
    const day = loadDay();
    both = inSweep();
    if (!reviewFixed(day)) fixReview(day, reviewKeys());
    // 총정리를 시작하면 그 첫날을 고정 (나중에 일정이 다시 짜여도 총정리 첫날이 밀려 한 게 안 쳐지는 일이 없게)
    if (both && !inKeep()) pinSweepStart();
    // 총정리: 오늘 몫(part 'sweep'). 몫을 다 한 뒤 '더 하기'의 '남은 복습'은 part 'due'로 그때 복습일 된 문제(몫과 안 겹침)
    const rs = reviewState();
    let left = rs.left;
    if (both && part === 'due') left = rs.dueLeft;
    else if (both && !left.length && rs.dueLeft.length && part !== 'sweep') { part = 'due'; left = rs.dueLeft; }
    ids = [];
    // 총정리: 단어 20개씩 묶어 먼저 풀 모드의 묶음 먼저, 그 묶음의 다른 모드 문제는 다음 묶음 뒤에 (core.js sweepOrder)
    if (both) ids = sweepOrder(left.map(itemOf), { first: sweepFirst() }).map(x => sweepKey(x.m, x.id));
    // '복습은 외운 단어만 4지선다'면 묶음 안에서 4지선다를 먼저 (키보드가 한 번만 올라오게)
    else for (let i = 0; i < left.length; i += 20) ids.push(...mixOrder(shuffle(left.slice(i, i + 20))));
    if (!ids.length) { toast('오늘 복습은 다 했어요'); return; }
    label = !both ? '오늘의 복습' : inKeep() ? '감 유지' : part === 'due' ? '총정리 · 남은 복습' : '총정리';
  } else if (mode === 'extraNew') {
    ids = extraNew(settings.extraN).map(w => w.id);
    if (!ids.length) { toast('배울 새 단어가 없어요'); return; }
    label = '추가 학습';
  } else if (mode === 'extraReview') {
    ids = mixOrder(shuffle(extraReview(settings.extraN)).map(w => w.id));
    if (!ids.length) { toast('복습할 단어가 없어요'); return; }
    label = '추가 복습';
  } else if (mode === 'day') {
    // 그 DAY만: 안 배운 단어는 교재 순서로 먼저, 배운 단어는 섞어서
    const dw = dayWords(soloDay);
    ids = [...dw.filter(w => !stats[w.id]), ...shuffle(dw.filter(w => stats[w.id]))].map(w => w.id);
    if (!ids.length) return;
    label = `DAY ${soloDay}`;
  } else if (mode === 'unknown') {
    ids = shuffle(bookWords().filter(w => isUnknown(w.id))).map(w => w.id);
    if (!ids.length) { toast('형광펜 친 단어가 없어요'); return; }
    label = '형광펜 단어 테스트';
  } else if (mode === 'mine' || mode === 'batch' || mode === 'other') {
    // 내 단어 전체 한 바퀴 · 그날 올린 단어 (졸업한 단어도. 연습이라 맞힌 건 일정에 영향 없고 틀리면 다시 복습으로)
    ids = shuffle(list).map(w => w.id);
    if (!ids.length) { toast('풀 단어가 없어요'); return; }
    label = givenLabel || '내 단어 한 바퀴';
  } else if (list && mode !== 'order') {
    ids = shuffle(list).map(w => w.id);
    label = '다시 볼 단어';
  } else if (mode === 'wrong') {
    ids = shuffle(rw.filter(w => isWrongNote(stats[w.id]))).map(w => w.id);
    if (!ids.length) { toast('이 범위에 다시 볼 단어가 없어요'); return; }
    label = `${range} 다시 볼 단어`;
  } else {
    ids = (list || rw).map(w => w.id);
    label = `${range} 순서대로`;
  }
  session = { label, mode, scope: scopeKey(), queue: ids, pos: 0, total: ids.length, done: [], wrong: [], hinted: [], again: {}, date: dateStr(), sid: Date.now() };
  logStart(session);
  if (startedFrom === 'list') session.from = 'list';
  if (mixed) session.mixed = true; // 복습에서 틀린 단어 다시 풀기도 복습처럼 ('복습은 외운 단어만 4지선다')
  if (both) session.both = true; // 총정리: queue가 'w:id'·'e:id' (두 모드 문제)
  if (both && part) session.part = part; // 총정리 몫(sweep) · 복습(due)
  if (mode !== 'retry') setTint(mode === 'day' ? 'study' : null); // 틀린 단어 다시 풀기는 하던 색 그대로
  saveSession();
  show('quiz');
  renderQuestion();
  railIntro();
}

// 범위 순서대로 연습: 몇 개 할지 고름. 지난번에 한 데 다음부터 이어서 (범위를 바꾸면 처음부터)
async function startOrder() {
  const rw = scopeWords(), b = scopeBook(), r = b === BOOK_CSV ? null : rangeOfBook(b);
  if (!rw.length) { toast('이 단어장엔 아직 연습할 단어가 없어요'); return; }
  const key = b === BOOK_CSV ? `${Math.min(settings.from, settings.to)}-${Math.max(settings.from, settings.to)}` : `${b}|${r ? `${r.from}~${r.to}` : ''}`;
  const op = settings.orderPos;
  const pos = op && op.key === key && op.at < rw.length ? op.at : 0;
  const n = await askNumber({
    title: '몇 개 연습할까요?', value: Math.min(40, rw.length), max: rw.length,
    hint: pos ? `지난번에 이어서 ${pos + 1}번째 단어부터 · 범위 ${rw.length}개` : `범위의 처음부터 순서대로 · 범위 ${rw.length}개`,
    extra: { label: '전부', value: -1 },
  });
  if (n == null) return;
  const list = n < 0 ? rw : rw.slice(pos, pos + n);
  await startSession('order', list);
  if (!session || session.mode !== 'order') return;
  settings.orderPos = n < 0 ? null : { key, at: pos + list.length >= rw.length ? 0 : pos + list.length };
  saveSettings();
}

function resumeSession() {
  const saved = load(KEY.session, null);
  if (!saved) return;
  if (saved.date !== dateStr()) { dropSession(); renderHome(); toast('날짜가 바뀌어서 오늘의 학습을 새로 만들었어요'); return; }
  saved.queue = saved.queue.filter(k => byId.has(itemOf(k).id));
  saved.hinted = saved.hinted || [];
  delete saved.from;
  session = saved;
  setTint(session.mode === 'day' ? 'study' : null);
  if (session.pos >= session.queue.length) { finishSession(); return; }
  show('quiz');
  renderQuestion();
  railIntro(true);
}

// ---------- 유반의어 테스트 (DAY 박스를 왼쪽으로 밀면) ----------
// 예문 모드: 예문 속 밑줄 친 단어와 뜻이 비슷한(반대인) 말 고르기 / 단어 모드: 유의어(반의어)를 보고 그 단어 고르기
// 학습 기록·복습 일정·다시 볼 단어에 영향 없음. 이어하기에도 안 남김
function startSynSession(day, list) {
  viewStage = null;
  const pool = (list || dayWords(day)).filter(Boolean);
  const ids = shuffle(pool.filter(hasSynAnt)).map(w => w.id);
  if (!ids.length) { toast(`DAY ${day}에는 유의어·반의어가 있는 단어가 없어요`); return; }
  setTint('syn');
  session = { label: `DAY ${day} 유반의어`, mode: 'syn', synDay: day, noSave: true, queue: ids, pos: 0, total: ids.length, done: [], wrong: [], hinted: [], again: {}, date: dateStr(), sid: Date.now() };
  logStart(session);
  show('quiz');
  renderQuestion();
}

const SYN_LABEL = { syn: '유의어', ant: '반의어' };
// 예문 속 그 단어에 밑줄 (빈칸 대신)
function underlineCard(b, ko, n, src, showKo) {
  const card = el('div', 'sent');
  const head = el('div', 'sent-head');
  head.appendChild(el('span', 'num', `예문 ${n}` + (src ? ` · ${src}` : '')));
  if (showKo) head.appendChild(speakBtn(speakText(b.segs)));
  card.appendChild(head);
  const en = el('div', 'en');
  for (const x of b.segs) en.appendChild(x.t === 'text' ? document.createTextNode(x.v) : el('u', 'ul', x.v));
  card.appendChild(en);
  if (showKo && ko) card.appendChild(el('div', 'ko', ko));
  return card;
}
function synCard(sq, w, answered) {
  if (sq.sentence) {
    const s = sq.sentence;
    return underlineCard(s.b, s.ko, s.n, s.n === 2 ? w.ex2src : w.ex1src, answered);
  }
  if (!sq.shown.length) return wordCard(w); // 예문 모드인데 예문의 뜻을 못 정한 단어: 단어만
  const card = el('div', 'sent word-card syn-shown');
  card.appendChild(el('div', 'qw', sq.shown.join(' · ')));
  return card;
}

let synKept = null; // 지금 자리의 유반의어 문제 (앞 문제를 보고 돌아와도 같은 문제·보기로)
function renderSynQuestion(w) {
  // 보기는 가까운 DAY 단어에서 (시험지처럼 아는 단어들로), 모자라면 전체에서
  const near = words.filter(x => Math.abs(x.day - w.day) <= 2);
  const kept = synKept && synKept.s === session && synKept.pos === session.pos && synKept.w === w ? synKept.sq : null;
  const sq = kept || makeSynQuestion(w, near, { byExample: !WORD }) || makeSynQuestion(w, words, { byExample: !WORD });
  synKept = sq ? { s: session, pos: session.pos, w, sq } : null;
  if (!sq) { // 낼 수 없는 단어는 건너뜀
    session.queue.splice(session.pos, 1);
    session.total = Math.max(0, session.total - 1);
    return session.pos < session.queue.length ? renderQuestion() : finishSession();
  }
  q = { w, syn: sq, answered: false };
  $('#feedback').hidden = true;
  $('#fb-head').hidden = true;
  const prompt = document.querySelector('.q-prompt');
  prompt.classList.remove('my-answer');
  const rel = sq.kind === 'syn' ? '가장 비슷한' : '반대인';
  prompt.textContent = sq.sentence ? `밑줄 친 부분과 의미가 ${rel} 것은?`
    : sq.shown.length ? `이 말과 의미가 ${rel} 단어는?` : `이 단어와 의미가 ${rel} 것은?`;
  quizProgress();
  $('#q-day').textContent = dayTag(w);
  $('#q-again').hidden = !session.again[w.id];
  const kt = $('#q-kind');
  kt.hidden = false;
  kt.className = `tag kind-tag ${sq.kind}`;
  kt.textContent = SYN_LABEL[sq.kind];
  const box = $('#q-sentences');
  box.className = '';
  box.innerHTML = '';
  box.appendChild(synCard(sq, w, false)); fitQw();
  // 힌트: 예문이면 해석, 아니면 단어 뜻
  const mEl = $('#q-meaning');
  mEl.textContent = sq.sentence ? sq.sentence.ko || meaningText(w) : `뜻: ${meaningText(w)}`;
  mEl.hidden = true;
  $('#btn-hint').hidden = !mEl.textContent;
  setLabel($('#btn-hint'), '힌트'); $('#btn-hint').classList.remove('say');
  $('#btn-idk').hidden = false;
  $('#btn-qreport').hidden = false;
  const actions = $('#q-actions');
  unpinChoices();
  actions.innerHTML = '';
  clearChoiceGrid(actions);
  hideCoach(); // 넓은 컴퓨터 화면에선 말풍선이 #q-actions 밖(오른쪽 칸)에 있음
  kb = null;
  $('#quiz').classList.remove('kb-mode', 'ko-kb', 'phone-choices');
  $('.quiz-body').style.paddingBottom = '';
  sq.options.forEach((o, i) => {
    const b = el('button', 'choice');
    b.append(el('span', 'n', i + 1), el('span', null, o.text));
    if (o.ok) b.dataset.ok = '1';
    b.addEventListener('click', () => {
      if (q.answered) return;
      b.classList.add(o.ok ? 'correct' : 'wrong');
      if (!o.ok) actions.querySelector('.choice[data-ok="1"]').classList.add('correct');
      actions.querySelectorAll('.choice').forEach(x => (x.disabled = true));
      q.picked = o;
      if (o.ok && q.usedHint) answer(false, null, 'hint');
      else answer(o.ok, o.ok ? null : o.text);
    });
    actions.appendChild(b);
  });
  fitChoices();
}

// 위 진행 막대 · 숫자: 문제 수로 셈 (지금까지 푼 문제 / 이번 학습에서 풀 문제 전부, 다시 나올 문제 포함).
// 예전엔 '한 번이라도 맞힌 단어 / 단어 수'라서, 틀려서 다시 나올 문제가 남았는데도 막대가 다 차고 10/10이 됐음 (2026-11-29 사용자 신고)
// 숫자는 홈 '이어서 학습하기'와 같은 '끝낸 단어 / 이번 학습 단어 수' (예전엔 다시 나온 문제까지 센 문제 수라 홈과 달랐음, 2026-11-29 사용자 신고)
// 다시 나올 문제가 잡혀 있으면 '· 다시 n'을 붙임. 틀려서 다시 잡히는 그 순간부터 (예전엔 단어를 다 끝낸 뒤에야 보여서,
// 20/20인 줄 알았는데 문제가 더 나왔음, 2026-12-01 사용자 요청). 막대는 마지막 문제를 풀어야 다 참
function quizProgress() {
  const total = Math.max(1, session.total), done = Math.min(total, session.done.length);
  const left = Math.max(0, session.queue.length - session.pos); // pos = 지금까지 답한 문제 수 (답하면 바로 늘어남)
  const fill = left ? Math.min(done, total - 0.5) / total : 1;
  barTo($('#quiz-bar'), fill);
  $('#quiz').style.setProperty('--q', fill.toFixed(4)); // 디자인이 씀
  showBackBtn();
  const again = againLeft();
  const box = $('#quiz-count');
  box.textContent = `${done}/${total}`;
  if (again) box.appendChild(el('span', 'again', ` · 다시 ${again}`));
}
// 남은 문제 중 다시 나오는 것(이번 학습에서 이미 한 번 나온 문제)의 수. 처음 보는 단어는 빼고 셈
function againLeft() {
  const seen = new Set(session.queue.slice(0, session.pos));
  return session.queue.slice(session.pos).filter(k => seen.has(k)).length;
}
// 이번 학습에서 다시 나오게 큐에 넣음 (설정의 '다시 나오기'). 반환: 정답 화면 꼬리말
function againLater(id, kind) {
  const slots = cleanAgain(settings.again)[kind];
  session.queue = requeue(session.queue, session.pos, id, slots);
  if (slots.length) session.again[id] = (session.again[id] || 0) + 1;
  // 라벨이 길어지지 않게 가장 가까운 때 하나만 알려 줌 (뒤의 때에도 그대로 다시 나옴)
  return slots.length ? `${slots[0] === 'end' ? '맨 끝에' : AGAIN_NAME[slots[0]]} 다시` : '내일 다시';
}
// 맞혔는데 이번 학습 안에 그 단어가 아직 또 잡혀 있으면(전에 틀려서 '조금 뒤·맨 끝'처럼 여러 번 잡아 둔 것) 언제쯤 또 나오는지.
// 몇 문제 뒤인지 숫자로 말하지 않고 느낌으로만: 얼마나 뒤인지에 따라 고른 말 중 하나를 그때그때 섞어 씀. 없으면 ''
const AGAIN_WHEN = {
  next: ['바로 다음에', '곧바로', '바로 이어서'],
  soon: ['곧', '금방', '머지않아', '조금만 있으면'],
  mid: ['잠시 후', '조금 이따', '좀 있다가', '이따가'],
  late: ['한참 뒤에', '나중에', '좀 더 뒤에', '꽤 있다가'],
  end: ['마지막에', '끝날 때쯤', '맨 끝에', '끝나기 전에'],
};
function comingAgain(id) {
  const rest = session.queue.slice(session.pos + 1);
  const k = rest.filter(x => x === id).length;
  if (!k) return '';
  const gap = rest.indexOf(id); // 그 사이에 나오는 문제 수
  const last = k === 1 && rest.lastIndexOf(id) === rest.length - 1;
  const kind = gap === 0 ? 'next' : gap <= 2 ? 'soon' : last ? 'end' : gap <= 6 ? 'mid' : 'late';
  const words = AGAIN_WHEN[kind];
  return `${words[Math.floor(Math.random() * words.length)]} ${k === 1 ? '한 번 더' : '몇 번 더'}`;
}
// 유반의어 채점: 기록·동기화 없이 이번 테스트 안에서만 (다시 나오기는 설정의 '틀렸을 때'·'힌트 한 번'대로)
function synAnswer(correct, given, kind) {
  q.answered = true;
  const id = q.w.id;
  const got = session.done.length;
  let label;
  if (!correct && kind !== 'hint') {
    if (!session.wrong.includes(id)) session.wrong.push(id);
    const when = againLater(id, 'wrong');
    label = `${kind === 'idk' ? '모름' : '오답'}${when === '내일 다시' ? '' : ` · ${when}`}`; // 유반의어 테스트는 기록이 없어서 '내일'은 안 씀
  } else {
    if (!session.done.includes(id)) session.done.push(id);
    if (kind === 'hint') {
      const when = againLater(id, 'hint1');
      label = `힌트 사용${when === '내일 다시' ? '' : ` · ${when}`}`;
      if (!session.hinted.includes(id)) session.hinted.push(id);
    } else { const more = comingAgain(id); label = more ? `정답! · ${more}` : '정답!'; }
  }
  session.pos++;
  logAct({ sid: sessId(session), id, o: correct ? 'ok' : kind === 'hint' ? 'hint' : 'wrong', ...(kind ? { k: kind } : {}), ...(!correct && typeof given === 'string' && given ? { g: given.slice(0, 30) } : {}) });
  showProgress();
  q.off = session.done.length > got;
  showSynFeedback(correct, given, kind, label);
}

function showSynFeedback(correct, given, kind, label) {
  const { w, syn: sq } = q;
  Object.assign(q, { fbGiven: given, fbLabel: label, fbCorrect: correct, fbKind: kind }); // 버그 신고·'AI에게 묻기'에 붙임
  const state = correct ? 'ok' : kind === 'hint' ? 'hint' : 'bad';
  if (!quietFb) answerFx(state);
  const head = $('#fb-head');
  head.hidden = false;
  head.className = 'tag fb-head ' + state + (correct && q.fire ? ' fire' : '');
  // 정답 보고 쓴 건 본인이 방금 한 일이라 화면엔 '조금 뒤 다시'만 (신고·AI에 붙는 fbLabel엔 그대로 남김)
  head.textContent = kind === 'copied' ? label.replace(/^정답 보고 씀 · /, '') : label;
  const prompt = document.querySelector('.q-prompt');
  prompt.textContent = !correct && given ? `내 답: ${given}` : ' ';
  prompt.classList.toggle('my-answer', !correct && !!given);
  const box = $('#q-sentences');
  box.innerHTML = '';
  box.className = 'answered ' + state;
  box.appendChild(synCard(sq, w, true)); fitQw();
  railOff();
  $('#btn-hint').hidden = true;
  $('#btn-idk').hidden = true;
  $('#btn-qreport').hidden = true; // 정답 시트엔 깃발이 따로 있음
  // 보기 풀이: 정답은 왜 정답인지, 다른 보기는 무슨 뜻인지
  const card = el('div', 'fb-card opts');
  card.appendChild(el('b', null, '보기 풀이'));
  const rel = SYN_LABEL[sq.kind], other = SYN_LABEL[sq.kind === 'syn' ? 'ant' : 'syn'];
  for (const o of sq.options) {
    const row = el('div', 'opt' + (o.ok ? ' ok' : '') + (q.picked === o && !o.ok ? ' picked' : ''));
    row.appendChild(el('span', 'opt-ic', o.ok ? '✓' : q.picked === o ? '✕' : '·'));
    row.appendChild(el('b', null, o.text));
    const why = o.role === 'answer' && !sq.shown.length ? `${w.word}의 ${rel}`
      : o.role === 'answer' ? `${sq.shown.join(', ')}의 ${rel === '유의어' ? '유의어' : '반의어'}`
      : o.role === 'trap' ? `${w.word}의 ${other} (함정)`
      : o.w ? `${shortMeaning(o.w.meaning) || o.w.meaning} · ${dayTag(o.w)}` : '';
    row.appendChild(el('span', 'muted', why));
    card.appendChild(row);
  }
  setFbCoach(state);
  openSheet(w, [card]);
}

let q = null; // 현재 문제 상태
// 이 문제를 4지선다로 낼지 직접 입력으로 낼지. '복습은 외운 단어만 4지선다'를 켰으면 복습(오늘의 복습 · 추가 복습, 거기서 틀린 단어 다시 풀기)에서만
// 단어 단계로: 복습에서 두 번 넘게 맞힌 단어만 4지선다, 나머지와 이번 학습에서 틀렸거나 힌트 쓴 단어는 직접 입력
const reviewSession = s => !!s && (s.mode === 'review' || s.mode === 'extraReview' || s.mode === 'other' || !!s.mixed);
// 맞히면 졸업하는 복습인지 (그 문제는 직접 입력)
const finalFor = id => willGraduate(stats[id], { grad: gradDays(id), intervals: ivFor(ME, id), today: dateStr() });
// 총정리는 문제 방식을 모드마다 따로 (학습 계획의 '총정리 문제')
const kindFor = (w, m = ME, key = w.id) => (session.both ? sweepKind(m) : questionKind(settings.kind, stats[w.id], {
  mix: !!settings.reviewMix && reviewSession(session),
  again: session.wrong.includes(key) || session.hinted.includes(key),
  final: finalFor(w.id),
}));
// 지금 문제가 단어 문제(영단어 보고 뜻)인지. 총정리에서는 문제마다 다름
const qWord = () => (q && q.m ? q.m === 'w' : WORD);
// 총정리 문제 표시 (예문 문제·단어 문제)
function showQKind(m) {
  const t = $('#q-kind');
  t.hidden = !session.both;
  if (!session.both) return;
  t.textContent = m === 'w' ? '단어 → 뜻' : '예문 빈칸';
  t.className = 'tag kind-tag sw-kind ' + (m === 'w' ? 'kw' : 'ke');
}
// 복습 묶음 순서: 4지선다로 나올 단어 먼저 ('복습은 외운 단어만 4지선다'를 켰을 때만)
const mixOrder = ids => (settings.reviewMix ? choicesFirst(ids, id => questionKind(settings.kind, stats[id], { mix: true, final: finalFor(id) })) : ids);

function renderQuestion() {
  if (backFrom) endBack();
  const key = session.queue[session.pos];
  const { id, m } = itemOf(key);
  const w = byId.get(id);
  if (!w) { session.pos++; return session.pos < session.queue.length ? renderQuestion() : finishSession(); }
  $('#q-kind').hidden = true;
  if (session.mode === 'syn') return renderSynQuestion(w);
  showQKind(m);
  if (m === 'w') return renderWordQuestion(w, key);
  $('#btn-idk').hidden = true;
  $('#btn-qreport').hidden = false;
  const b1 = w.ex1 ? makeBlanks(w.ex1, w.blank, w.word) : null;
  const b2 = w.ex2 ? makeBlanks(w.ex2, w.blank, w.word) : null;
  q = { w, key, m, b1, b2, kind: kindFor(w, m, key), answered: false, letterHint: false, revealed: false, usedHint: hintedId() === key };

  $('#feedback').hidden = true;
  $('#fb-head').hidden = true;
  $('#q-sentences').className = '';
  document.querySelector('.q-prompt').classList.remove('my-answer');
  quizProgress();
  $('#q-day').textContent = dayTag(w);
  $('#q-again').hidden = !session.again[key];

  const box = $('#q-sentences');
  box.innerHTML = '';
  const noBlank = !(b1 && b1.ok) && !(b2 && b2.ok);
  [[b1, w.ex1ko], [b2, w.ex2ko]].forEach(([b, ko], i) => {
    if (!b || !b.segs.length) return;
    box.appendChild(sentenceCard(b, ko, i + 1, false, false, w, i ? w.ex2src : w.ex1src));
  });
  // 빈칸 문제는 위에 질문 줄을 안 씀 (빈칸만 봐도 앎). 빈칸을 못 만든 문제만 안내
  document.querySelector('.q-prompt').textContent = noBlank ? '뜻에 맞는 말을 고르세요' : '';
  if (noBlank) box.innerHTML = ''; // 빈칸을 못 만든 예문은 정답이 보이므로 숨김

  const mEl = $('#q-meaning');
  mEl.textContent = meaningText(w);
  mEl.hidden = !(settings.showMeaning || noBlank) || !mEl.textContent;
  $('#btn-hint').hidden = false;
  setLabel($('#btn-hint'), '힌트'); $('#btn-hint').classList.remove('say');

  const actions = $('#q-actions');
  unpinChoices();
  actions.innerHTML = '';
  clearChoiceGrid(actions);
  hideCoach(); // 넓은 컴퓨터 화면에선 말풍선이 #q-actions 밖(오른쪽 칸)에 있음
  kb = null;
  $('#quiz').classList.remove('kb-mode', 'ko-kb', 'phone-choices');
  $('.quiz-body').style.paddingBottom = '';
  if (q.kind === 'type') renderTyping(actions);
  else {
    renderChoices(actions);
    if (q.usedHint) { strikeChoices(); setHintButtons(null); }
    actions.dataset.layout = ui.choiceLayout;
    // 폰·태블릿: 선지를 2×2로. 예문 바로 아래에 두되, 한 화면에 다 안 들어가면 화면 아래에 고정 (placeChoices)
    if (!DESK) {
      $('#quiz').classList.add('phone-choices');
      const row = el('div', 'pin-row');
      const grid = ui.choiceLayout === 'grid';
      if (!grid) delete actions.dataset.lean;
      const more = iconBtn('more-btn', 'down', '더 보기');
      more.type = 'button';
      more.hidden = true;
      more.setAttribute('aria-label', '아래 예문 더 보기');
      more.addEventListener('click', () => window.scrollBy({ top: Math.round(window.innerHeight * 0.5), behavior: calmMotion() ? 'auto' : 'smooth' }));
      row.append(el('div', 'pin-slot'), grid ? leanBar(actions) : el('div'), more); // 쏠림은 격자에서만
      row.dataset.lean = grid ? '1' : '';
      actions.prepend(row);
      placeChoices();
      requestAnimationFrame(placeChoices); // 글꼴이 늦게 그려져 높이가 바뀌는 때를 위해 한 번 더
    }
    fitChoices();
  }
}

// 빈칸에 들어갈 말이 모든 문장에서 같은 꼴인지 (deteriorated / deteriorate처럼 다르면 '공통으로'라고 묻지 않음)
// 'same' 여러 번 나오는데 다 같은 꼴 · 'diff' 꼴이 다름 · 'single' 한 번만 나옴
function blankForms(b1, b2, n = 0) {
  const bs = [b1, b2].filter(b => b && b.ok && b.blanks.length);
  if (!bs.length) return 'single';
  const unit = blankUnit(bs[0].blanks, n).map(x => x.toLowerCase());
  if (!bs.every(b => b.blanks.every((x, i) => x.toLowerCase() === unit[i % unit.length]))) return 'diff';
  return bs.length > 1 || bs[0].blanks.length > unit.length ? 'same' : 'single';
}

// 4지선다 '보기 풀이': 정답과 내가 고른 보기가 각각 무슨 단어·뜻인지 (틀렸거나 힌트를 썼을 때 정답 시트에)
function choiceNotes(choices, right, picked) {
  const card = el('div', 'fb-card opts');
  card.appendChild(el('b', null, '보기 풀이'));
  for (const c of choices) {
    const ok = c === right, mine = c === picked && !ok;
    const row = el('div', 'opt' + (ok ? ' ok' : '') + (mine ? ' picked' : ''));
    row.append(el('span', 'opt-ic', ok ? '✓' : mine ? '✕' : '·'), el('b', null, qWord() ? c.word : displayAnswer(c)),
      el('span', 'muted'));
    row.lastChild.append(el('span', 'opt-m', shortMeaning(c.meaning) || c.meaning), ` · ${dayTag(c)}`); // 뜻은 읽을 글이라 DAY보다 또렷하게 (style.css .opt-m)
    card.appendChild(row);
  }
  return card;
}

// 폰 4지선다: 아래 고정된 보기 높이만큼 문장 아래 여백 (힌트 버튼은 고정된 칸 위쪽 줄 안에 있음)
// 쏠림을 바꾸거나 화면을 돌려 보기 높이가 바뀌어도 다시 맞춤
function pinSpace() {
  if (!$('#quiz').classList.contains('pin-choices')) return;
  const h = $('#q-actions').offsetHeight;
  $('#quiz').style.setProperty('--pin-h', `${h}px`);
  $('.quiz-body').style.paddingBottom = `${h + 12}px`;
  moreBelow();
}
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(pinSpace).observe($('#q-actions'));

// 폰·태블릿 4지선다 자리: 예문 바로 아래에 둬서 한 화면에 다 보이면 그대로(아이패드 세로처럼 큰 화면은 보통 이쪽),
// 넘치면 화면 아래에 고정. 고정할 땐 힌트 버튼도 고정된 칸 위쪽 줄로 옮겨서 예문 글자를 가리지 않게
const qTools = $('.q-tools'), qToolsHome = qTools.parentNode, qToolsNext = qTools.nextSibling;
function unpinChoices() {
  if (qTools.parentNode !== qToolsHome) qToolsHome.insertBefore(qTools, qToolsNext);
  $('#quiz').classList.remove('pin-choices', 'low-choices');
  $('.quiz-body').style.paddingBottom = '';
}
// 읽기 중심 문제 화면: 보기를 화면 아래(엄지가 닿는 곳)에 (기본 화면은 예전처럼 예문 바로 아래).
// 그땐 힌트·신고 버튼도 보기 위 줄에 (예문 아래 멀리 떨어져 있지 않게). 다 안 들어가면 기본처럼 화면 아래에 고정
// 아이패드(700px~)는 기본 화면도 아래에: 패드를 쥔 손이 닿는 곳 (2026-12-22 디자인 '빈칸')
// '일반'·네온은 예전 배치 그대로라 읽기 중심일 때만
const oldLook = () => document.documentElement.classList.contains('lay-old');
const choicesLow = () => !DESK && (LOOK.get().quiz === 'read' || (window.innerWidth >= 700 && !oldLook()));
// 아이패드 가로: 왼쪽 예문 | 오른쪽 보기·정답 시트 (style.css '아이패드 가로 문제'와 같은 조건). 앱 키보드로 쓰는 문제는 한 기둥
const padSide = () => !DESK && !oldLook() && window.innerWidth >= 1000 && window.innerWidth > window.innerHeight && !$('#quiz').classList.contains('kb-mode');
function placeChoices() {
  const quiz = $('#quiz'), actions = $('#q-actions'), row = actions.querySelector('.pin-row');
  if (!quiz.classList.contains('phone-choices') || !row || !$('#feedback').hidden || (q && q.answered)) return;
  unpinChoices();
  const low = choicesLow();
  quiz.classList.toggle('low-choices', low);
  row.hidden = !row.dataset.lean && !low;
  if (low) row.firstChild.appendChild(qTools);
  if (padSide()) return; // 보기는 오른쪽 기둥에 늘 다 보임
  const bottom = actions.getBoundingClientRect().bottom + window.scrollY;
  if (bottom > window.innerHeight - 4) {
    quiz.classList.add('pin-choices');
    row.hidden = false;
    row.firstChild.appendChild(qTools);
    pinSpace();
  }
  moreBelow();
}
// 고정된 선지 아래에 가려진 예문이 남았으면 '더 보기' (끝까지 내리면 숨김)
function moreBelow() {
  const btn = $('#q-actions .more-btn');
  if (!btn) return;
  // 마지막 예문의 글자가 고정된 선지 칸 뒤에 가려졌을 때만 (카드 아래 여백만 가린 건 괜찮음)
  const texts = $('#q-sentences').querySelectorAll('.en, .ko');
  const last = texts[texts.length - 1];
  const hidden = last && last.getBoundingClientRect().bottom > $('#q-actions').getBoundingClientRect().top + 4;
  btn.hidden = !$('#quiz').classList.contains('pin-choices') || !hidden;
}
window.addEventListener('scroll', () => { if (current === 'quiz') moreBelow(); }, { passive: true });
// 화면을 돌리거나 창 크기가 바뀌면 다시 정함 (폰 주소창이 들어가고 나오는 작은 높이 변화는 무시)
let placeSize = [window.innerWidth, window.innerHeight];
window.addEventListener('resize', () => {
  const [w, h] = placeSize;
  if (w === window.innerWidth && Math.abs(h - window.innerHeight) < 90) { moreBelow(); return; }
  placeSize = [window.innerWidth, window.innerHeight];
  if (current === 'quiz') { fitQw(); placeChoices(); }
  if (!$('#feedback').hidden) fitFbWord();
});

// 앞 4지선다 문제의 2×2 자리(fit · data-layout)가 남으면 다음 직접 입력 문제까지 두 칸으로 갈라짐
// (입력창 | 채점 안내 / 확인 버튼, 2026-11-29 사용자 신고). 문제를 새로 그릴 때마다 지우고, 4지선다면 다시 붙임
function clearChoiceGrid(actions) {
  actions.classList.remove('fit');
  delete actions.dataset.layout;
}

// 컴퓨터: 선지가 창 아래로 넘치면(낮은 창, 긴 예문) 2×2로 줄여서 한 화면에
// 한 번 2×2로 줄였으면 그 학습이 끝날 때까지 2×2 그대로 (예전엔 문제마다 예문 길이에 따라 한 줄 ↔ 2×2로 오락가락했음, 2026-11-29 사용자 신고)
let fitSession = null;
function fitChoices() {
  if (!DESK) return;
  const actions = $('#q-actions');
  if (!actions.querySelector('.choice')) { actions.classList.remove('fit'); return; }
  if (fitSession && fitSession === session) { actions.classList.add('fit'); return; }
  actions.classList.remove('fit');
  if (actions.getBoundingClientRect().bottom > window.innerHeight - 8) { actions.classList.add('fit'); fitSession = session; }
}

// ---------- 단어 모드: 단어를 보고 뜻 맞히기 ----------
const synonymOf = w => { const e = w.extras.find(([h]) => h.replace(/\s/g, '') === '유의어'); return e ? e[1] : ''; };
const wordHint = w => (synonymOf(w) ? `유의어: ${synonymOf(w)}` : w.ex1 ? `예문: ${w.ex1}` : '');
const STRICT_DESC = {
  easy: '뜻 하나만 통하면 정답이에요. 비슷한 표현·동의어도 정답 (AI를 켜면 뜻으로 채점해요).',
  mid: '뜻 갈래(1. 2. …)마다 하나씩은 써야 정답이에요. 같은 갈래의 비슷한 말은 하나만 써도 돼요.',
  hard: '나와 있는 뜻 낱말을 전부 써야 정답이에요.',
};

function wordCard(w) {
  const card = el('div', 'sent word-card');
  card.append(speakBtn(w.word), el('div', 'qw', w.word));
  if (w.pron) card.appendChild(el('div', 'pron', w.pron));
  return card;
}

function renderWordQuestion(w, key = w.id) {
  q = { w, key, m: 'w', kind: kindFor(w, 'w', key), answered: false, usedHint: hintedId() === key };
  $('#feedback').hidden = true;
  $('#fb-head').hidden = true;
  const prompt = document.querySelector('.q-prompt');
  prompt.classList.remove('my-answer');
  prompt.textContent = ''; // 단어만 봐도 뜻 묻는 문제인 걸 앎
  quizProgress();
  $('#q-day').textContent = dayTag(w);
  $('#q-again').hidden = !session.again[key];
  const box = $('#q-sentences');
  box.className = '';
  box.innerHTML = '';
  box.appendChild(wordCard(w)); fitQw();
  const mEl = $('#q-meaning');
  mEl.textContent = wordHint(w);
  mEl.hidden = true;
  $('#btn-hint').hidden = !mEl.textContent;
  setLabel($('#btn-hint'), '힌트'); $('#btn-hint').classList.remove('say');
  $('#btn-idk').hidden = false;
  $('#btn-qreport').hidden = false;
  const actions = $('#q-actions');
  unpinChoices();
  actions.innerHTML = '';
  clearChoiceGrid(actions);
  hideCoach(); // 넓은 컴퓨터 화면에선 말풍선이 #q-actions 밖(오른쪽 칸)에 있음
  kb = null;
  $('#quiz').classList.remove('kb-mode', 'ko-kb', 'phone-choices');
  $('.quiz-body').style.paddingBottom = '';
  if (q.kind === 'type') renderMeaningTyping(actions);
  else {
    renderMeaningChoices(actions);
    // 읽기 중심: 뜻 보기도 화면 아래로, 힌트·모르겠어요·신고는 보기 바로 위 줄에 (unpinChoices가 다음 문제 때 제자리로 돌려놓음)
    if (choicesLow()) {
      $('#quiz').classList.add('low-choices');
      const row = el('div', 'pin-row');
      row.appendChild(el('div', 'pin-slot'));
      row.firstChild.appendChild(qTools);
      actions.prepend(row);
    }
    fitChoices();
  }
}

function renderMeaningChoices(actions) {
  const w = q.w;
  const pool = rangeWords().length >= 8 ? rangeWords() : words;
  const choices = keptChoices(w, () => {
    let opts = pickMeaningDistractors(w, pool, 3);
    if (opts.length < 3) opts = opts.concat(pickMeaningDistractors(w, words, 3).filter(o => !opts.some(x => x.meaning === o.meaning))).slice(0, 3);
    return shuffle([w, ...opts]);
  });
  q.choices = choices;
  choices.forEach((c, i) => {
    const b = el('button', 'choice');
    b.append(el('span', 'n', i + 1), el('span', null, c.meaning));
    if (c === w) b.dataset.ok = '1'; // '모르겠어요'를 누르면 이 보기를 정답으로 표시
    b.addEventListener('click', () => {
      if (q.answered) return;
      const ok = c === w;
      b.classList.add(ok ? 'correct' : 'wrong');
      if (!ok) actions.querySelectorAll('.choice')[choices.indexOf(w)].classList.add('correct');
      actions.querySelectorAll('.choice').forEach(x => (x.disabled = true));
      q.answered = true;
      q.picked = c;
      q.userAnswer = c.meaning; // '왜 틀렸어?'에 씀
      q.how = 'choice';
      if (ok && q.usedHint) answer(false, null, 'hint');
      else answer(ok, ok ? null : c.meaning);
    });
    actions.appendChild(b);
  });
}

// 직접 쓰기: 한글 뜻을 쓰고 확인. 채점은 설정의 느슨/보통/엄격
// 폰·패드는 앱 한글 키보드(설정 > 앱 키보드, 크롬이 입력칸 위에 '저장된 비밀번호' 줄을 띄우지 않게), 컴퓨터나 앱 키보드를 끄면 입력칸
function renderMeaningTyping(actions) {
  const level = { easy: '느슨', mid: '보통', hard: '엄격' }[gradeStrict()] || '보통';
  const grader = aiOnline() ? `${level} · 오답이면 AI 재확인` : aiEnabled() ? `${level} (오프라인)` : level;
  let busy = false, field;
  const submit = async () => {
    if (q.answered || busy) return;
    const v = field.get().trim();
    if (!v) { field.empty(); return; }
    const cur = q;
    cur.userAnswer = v; // '왜 틀렸어?'에 씀
    cur.how = 'type';
    field.done();
    // 규칙 채점으로 바로. 정답이 아닐 때만(오답·부분 정답) 인터넷이 되면 AI가 다시 봄. AI가 실패하면 규칙 결과 그대로
    const strict = gradeStrict();
    let res = gradeMeaning(v, cur.w.meaning, strict);
    let aiMissed = false; // AI를 불렀는데 못 받음(한도 429·시간 초과 등) → 규칙 채점 결과라는 걸 알려 줌
    // 오타 같은 말(maybe: 포귀하다 → 포기하다, 주위 → 주의처럼 다른 말일 수도)로 맞혔으면 AI가 될 때 AI에게 한 번 더 물음.
    // AI가 안 되면 오타로 봐줌 (core.js typoKo)
    // 로그인해 있으면 AI 키가 없어도 같이 쓰는 정답 기억(다른 사람이 Claude로 맞다고 받은 답)을 찾아봄
    if ((res.score < 2 || res.maybe) && (aiOnline() || sharedGradeOn())) {
      busy = true;
      field.lock(aiOnline() ? 'AI 확인 중…' : '확인 중…');
      const ai = await aiGradeMeaning({ word: cur.w.word, meaning: cur.w.meaning, user: v, strict, typo: res.maybe ? res.typo : [] });
      busy = false;
      if (q !== cur || cur.answered) return; // 채점 중에 다른 화면으로 나갔으면 버림
      field.lock(null);
      if (ai) res = ai; else if (!res.maybe && aiOnline()) aiMissed = true;
    }
    // 오타를 봐주고 맞힌 거면 정답 화면에 바른 철자를 보여 줌
    cur.spell = res.score === 2 && res.typo ? res.typo : null;
    const { score, missing, note = '' } = res;
    const tail = (note ? ` · ${note}` : score === 1 ? ` · ${missing}개 뜻이 빠졌어요` : '') + (aiMissed ? ' · AI 확인 못 함(규칙으로만 채점)' : '');
    if (score === 2) answer(!cur.usedHint, null, cur.usedHint ? 'hint' : undefined);
    else if (score === 1) answer(false, v + tail, 'partial');
    else answer(false, v + tail);
  };
  if (settings.appKeyboard && !DESK) { field = renderKoKeyboard(actions, `채점: ${grader}`, submit); return; }

  const input = el('input', 'type-input');
  Object.assign(input, { type: 'text', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' });
  input.placeholder = KO_PLACEHOLDER;
  const ok = el('button', 'btn primary', '확인');
  actions.append(input, el('div', 'type-help', `채점: ${grader}`), ok);
  field = {
    get: () => input.value,
    empty: () => { toast('뜻을 먼저 써 주세요'); input.focus(); },
    done: () => input.blur(),
    lock: label => { input.disabled = ok.disabled = !!label; ok.textContent = label || '확인'; },
  };
  ok.addEventListener('click', submit);
  input.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return; // 한글 조합 중 Enter는 무시
    e.preventDefault();
    e.stopPropagation();
    submit();
  });
  setTimeout(() => input.focus(), 50);
}
const KO_PLACEHOLDER = '뜻 입력 (여러 뜻은 쉼표로)';

// ---------- 앱 한글 키보드 (단어 모드 직접 입력, js/hangul.js) ----------
// 두벌식: 쌍자음·ㅒㅖ는 ⇧(한 번 누르면 한 글자, 두 번 빨리 누르면 고정) 또는 꾹 누르기
// 천지인: 같은 자음 키를 1초 안에 이어 누르면 ㄱ → ㅋ → ㄲ, 모음은 ㅣ ㆍ ㅡ
const CJI_ROWS = [['ㅣ', 'ㆍ', 'ㅡ', '⌫'], ['ㄱ', 'ㄴ', 'ㄷ', ','], ['ㅂ', 'ㅅ', 'ㅈ', ' '], ['', 'ㅇ', '확인']];
const CJI_LABEL = { 'ㄱ': 'ㄱㅋ', 'ㄴ': 'ㄴㄹ', 'ㄷ': 'ㄷㅌ', 'ㅂ': 'ㅂㅍ', 'ㅅ': 'ㅅㅎ', 'ㅈ': 'ㅈㅊ', 'ㅇ': 'ㅇㅁ' };
function renderKoKeyboard(actions, helpText, submit) {
  $('#quiz').classList.add('kb-mode', 'ko-kb');
  const cji = settings.koKb === 'cji';
  const h = hangulInput(60);
  const help = el('div', 'type-help', helpText);
  const top = el('div', 'kb-top');
  top.append(help);
  const box = el('div', 'type-input ko-field');
  const caret = el('span', 'kb-caret');
  let locked = false, shift = 0; // shift: 0 꺼짐 · 1 한 글자 · 2 고정
  const render = () => {
    box.textContent = '';
    const t = h.shown;
    if (t) box.append(document.createTextNode(t), caret);
    else box.append(caret, el('span', 'ph', KO_PLACEHOLDER));
  };
  const board = el('div', 'kb' + (cji ? ' kb-cji' : ''));
  const keyFn = new Map(), holdFn = new Map();
  const key = (label, cls, fn, hold) => {
    const b = el('button', 'key' + (cls ? ' ' + cls : ''), label);
    b.type = 'button';
    keyFn.set(b, fn);
    if (hold) holdFn.set(b, hold);
    return b;
  };
  const edit = fn => () => { if (q.answered || locked) return; hideCoach(); fn(); render(); };
  const okKey = key('확인', 'enter', () => { if (!locked) submit(); });
  const back = key('⌫', 'wide fn', edit(() => h.back()), 'repeat');
  if (cji) {
    for (const row of CJI_ROWS) {
      const r = el('div', 'kb-row');
      for (const k of row) {
        if (k === '⌫') r.appendChild(back);
        else if (k === '확인') { okKey.classList.add('wide2'); r.appendChild(okKey); }
        else if (k === ' ') r.appendChild(key('띄어쓰기', 'fn small', edit(() => h.type(' '))));
        else if (k === ',') r.appendChild(key(',', 'fn', edit(() => h.type(','))));
        else if (!k) r.appendChild(el('span', 'key-gap'));
        else r.appendChild(key(CJI_LABEL[k] || k, k in CJI_LABEL ? 'pair' : k === 'ㆍ' ? 'dot' : '', edit(() => h.cji(k))));
      }
      board.appendChild(r);
    }
  } else {
    const letters = [];
    const shiftKey = key('⇧', 'wide fn shift', () => {
      const now = Date.now();
      shift = shift ? (shift === 1 && now - (shiftKey.at || 0) < 350 ? 2 : 0) : 1;
      shiftKey.at = now;
      paint();
    });
    const paint = () => {
      shiftKey.classList.toggle('on', shift > 0);
      shiftKey.classList.toggle('lock', shift === 2);
      for (const b of letters) b.textContent = shift ? DUBEOL_SHIFT[b.dataset.j] || b.dataset.j : b.dataset.j;
    };
    DUBEOL_ROWS.forEach((row, i) => {
      const r = el('div', 'kb-row');
      if (i === 2) r.appendChild(shiftKey);
      for (const j of row) {
        const b = key(j, '', edit(() => {
          h.type(shift ? DUBEOL_SHIFT[j] || j : j);
          if (shift === 1) { shift = 0; paint(); }
        }), DUBEOL_SHIFT[j] ? edit(() => h.swap(DUBEOL_SHIFT[j])) : null); // 꾹 누르면 쌍자음 (갤럭시처럼)
        b.dataset.j = j;
        letters.push(b);
        r.appendChild(b);
      }
      if (i === 2) r.appendChild(back);
      board.appendChild(r);
    });
    const last = el('div', 'kb-row');
    last.append(key(',', 'fn', edit(() => h.type(','))), key('띄어쓰기', 'space', edit(() => h.type(' '))), okKey);
    board.appendChild(last);
  }
  const down = new Map(); // pointerId → 눌린 키
  const release = id => { const b = down.get(id); if (b) { b.classList.remove('down'); down.delete(id); } };
  const stopHold = () => { clearTimeout(kb && kb.hold); clearInterval(kb && kb.repeat); };
  board.addEventListener('pointerdown', e => {
    e.preventDefault();
    const hit = e.target.closest && e.target.closest('.key');
    const b = hit && keyFn.has(hit) ? hit
      : nearestKey([...keyFn.keys()].map(el => ({ el, r: el.getBoundingClientRect() })), e.clientX, e.clientY)?.el;
    if (!b) return;
    release(e.pointerId);
    stopHold();
    b.classList.add('down');
    down.set(e.pointerId, b);
    keyFn.get(b)();
    if (LOOK.get().kbSound) tone([[1800, .012]], .025, 'square');
    if (navigator.vibrate) navigator.vibrate(8);
    const hold = holdFn.get(b);
    if (hold === 'repeat') kb.hold = setTimeout(() => { kb.repeat = setInterval(keyFn.get(b), 70); }, 400);
    else if (hold) kb.hold = setTimeout(() => { hold(); if (navigator.vibrate) navigator.vibrate(12); }, 400);
  });
  const up = e => { release(e.pointerId); stopHold(); };
  board.addEventListener('pointerup', up);
  board.addEventListener('pointercancel', up);
  board.addEventListener('pointerleave', up);
  // 실제 키보드(패드에 붙인 키보드)는 누른 자리를 두벌식으로 (전역 keydown에서 kb.key로 넘어옴)
  kb = {
    ko: true,
    key(e) {
      if (e.key === 'Enter') { if (!locked) submit(); return true; }
      const j = e.code === 'Backspace' ? 'back' : e.code === 'Space' ? ' ' : e.code === 'Comma' ? ',' : jamoOfCode(e.code, e.shiftKey);
      if (!j) return false;
      edit(() => (j === 'back' ? h.back() : h.type(j)))();
      return true;
    },
  };
  // 채점 기다리는 동안: 폰 키보드를 쓸 때처럼 키보드를 내리고 입력칸 아래에 긴 'AI 확인 중…' 버튼만 보여 줌
  const wait = el('button', 'btn primary kb-wait');
  wait.type = 'button';
  wait.disabled = true;
  wait.hidden = true;
  actions.append(top, box, board, wait);
  render();
  if (!DESK) requestAnimationFrame(() => { $('.quiz-body').style.paddingBottom = `${actions.offsetHeight + 12}px`; });
  return {
    get: () => h.value,
    empty: () => { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); },
    done: () => {},
    lock: label => {
      locked = !!label;
      board.hidden = locked;
      wait.hidden = !locked;
      wait.textContent = label || '';
      caret.style.visibility = locked ? 'hidden' : '';
    },
  };
}

// 예전 단어 모드(약한 단어 목록)에서 넘어올 때 한 번: 약한 단어를 오늘 '다시 볼 단어'로
function migrateOldWordMode() {
  if (!WORD) return;
  const old = 'voca-meaning.voca:weak';
  let weak = null;
  try { weak = JSON.parse(localStorage.getItem(old) || 'null'); } catch {}
  if (!weak || typeof weak !== 'object') return;
  const today = dateStr();
  let n = 0;
  for (const w of words) {
    if (!(w.word in weak) || stats[w.id]) continue;
    const st = applyResult(null, 'wrong', { today });
    st.due = today;
    st.f = addDays(today, -1); // 오늘의 새 단어 수에서 빠지게
    stats[w.id] = st;
    n++;
  }
  saveStats();
  localStorage.removeItem(old);
  localStorage.removeItem('voca-meaning.voca:session');
  if (n) toast(`예전 약한 단어 ${n}개를 '다시 볼 단어'로 옮겼어요`, 3500);
}

// "1. 치명적인 2. 결정적인" → 번호마다 줄바꿈
const formatMeaning = m => String(m || '').replace(/\s+(?=\d+\.\s)/g, '\n');

function meaningText(w) {
  return [w.pos, formatMeaning(w.meaning)].filter(Boolean).join(' ');
}

// 예문 한 칸에 문장이 여럿이면(" / "로 이어 적음) 문장마다 나눔. segs를 문장별 묶음으로
const SENT_SEP = /\s+\/\s+/;
function splitSegs(segs) {
  const parts = [[]];
  for (const s of segs) {
    if (s.t !== 'text') { parts[parts.length - 1].push(s); continue; }
    s.v.split(SENT_SEP).forEach((v, i) => {
      if (i) parts.push([]);
      if (v) parts[parts.length - 1].push({ t: 'text', v });
    });
  }
  return parts.filter(p => p.length);
}
// 읽어 줄 때 " / "를 '슬래시'로 읽지 않게
const speakText = segs => segs.map(s => s.v).join('').replace(/\s+\/\s+/g, '. ').replace(/\.\. /g, '. ');

function sentenceCard(b, ko, n, filled, wrongAnswer, w, src) {
  const card = el('div', 'sent');
  const head = el('div', 'sent-head');
  head.appendChild(el('span', 'num', `예문 ${n}` + (src ? ` · ${src}` : '')));
  if (filled) head.appendChild(speakBtn(speakText(b.segs)));
  card.appendChild(head);
  const enLine = segs => {
    const en = el('div', 'en');
    for (const s of segs) {
      if (s.t === 'text') en.appendChild(document.createTextNode(s.v));
      else {
        // 빈칸 폭 = 정답 단어 폭: 정답을 안 보이게 깔고(sz) 그 위에 입력/정답을 겹쳐 씀(fl)
        const span = el('span', 'blank');
        span.dataset.i = s.i;
        span.append(el('span', 'sz', s.v || '\u00a0\u00a0\u00a0'), el('span', 'fl', filled ? s.v : ''));
        if (filled) span.classList.add('filled');
        if (filled && wrongAnswer) span.classList.add('bad');
        en.appendChild(span);
      }
    }
    return en;
  };
  const koLine = text => {
    const k = el('div', 'ko' + (!filled && !settings.showKo ? ' hide' : ''));
    for (const s of highlightMeaning(text, w && w.meaning, w && w.koMark)) k.appendChild(s.t === 'mark' ? el('b', 'ko-mark', s.v) : document.createTextNode(s.v));
    if (!filled && !settings.showKo) k.addEventListener('click', () => k.classList.remove('hide'));
    return k;
  };
  const parts = splitSegs(b.segs);
  const kos = ko ? String(ko).split(SENT_SEP) : [];
  if (parts.length > 1) {
    // 해석도 같은 수로 나뉘면 문장 바로 아래에 하나씩, 아니면 맨 아래에 한꺼번에
    const paired = kos.length === parts.length;
    card.classList.add('multi');
    parts.forEach((segs, i) => {
      const part = el('div', 'sent-part');
      part.appendChild(enLine(segs));
      if (paired) part.appendChild(koLine(kos[i]));
      card.appendChild(part);
    });
    if (ko && !paired) card.appendChild(koLine(ko));
  } else {
    card.appendChild(enLine(b.segs));
    if (ko) card.appendChild(koLine(ko));
  }
  return card;
}

// 폰 4지선다: ‹ › 를 누르면 선지 칸이 그쪽으로 넓어짐 (한 손으로 누를 때). 반대쪽을 누르면 가운데로
function leanBar(actions) {
  const bar = el('div', 'lean-bar');
  const apply = () => {
    actions.dataset.lean = ui.lean;
    bar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.d === ui.lean));
  };
  for (const [d, label, aria] of [['left', '‹', '선지를 왼쪽으로'], ['right', '›', '선지를 오른쪽으로']]) {
    const b = el('button', 'lean-btn', label);
    b.type = 'button';
    b.dataset.d = d;
    b.setAttribute('aria-label', aria);
    b.addEventListener('click', () => {
      ui.lean = ui.lean === 'mid' ? d : ui.lean === d ? d : 'mid';
      save(UI_KEY, ui);
      apply();
    });
    bar.appendChild(b);
  }
  apply();
  return bar;
}

// 그만뒀다 이어해도 보기가 그대로이게: 지금 문제의 보기를 진행 기록(session)에 남겨 둠. 답하면 지움 (answer)
function keptChoices(w, pick) {
  const okey = (q && q.key) || w.id;
  const kept = session && session.opts && session.opts.id === okey ? session.opts.ids.map(id => byId.get(id)) : null;
  if (kept && kept.every(Boolean) && kept.includes(w) && new Set(kept).size === kept.length) return kept;
  const choices = pick();
  if (session && !session.noSave) { session.opts = { id: okey, ids: choices.map(c => c.id) }; saveSession(); }
  return choices;
}

function renderChoices(actions) {
  const w = q.w;
  const pool = rangeWords().length >= 8 ? rangeWords() : words;
  const choices = keptChoices(w, () => {
    let opts = pickDistractors(w, pool, 3);
    if (opts.length < 3) opts = opts.concat(pickDistractors(w, words, 3).filter(o => !opts.includes(o))).slice(0, 3);
    return shuffle([w, ...opts]);
  });
  q.choices = choices;
  choices.forEach((c, i) => {
    const b = el('button', 'choice');
    b.append(el('span', 'n', i + 1), el('span', null, displayAnswer(c)));
    if (c === w) b.dataset.ok = '1';
    b.addEventListener('click', () => {
      if (q.answered) return;
      const ok = c === w;
      b.classList.add(ok ? 'correct' : 'wrong');
      if (!ok) actions.querySelectorAll('.choice')[choices.indexOf(w)].classList.add('correct');
      actions.querySelectorAll('.choice').forEach(x => (x.disabled = true));
      q.answered = true;
      q.picked = c;
      if (ok && q.usedHint) answer(false, null, 'hint');
      else answer(ok, ok ? null : displayAnswer(c));
    });
    actions.appendChild(b);
  });
}

// 오답 풀이 말풍선: 키보드 바로 위(앱 키보드) 또는 입력칸 위(폰 키보드).
// 컴퓨터는 예문 박스를 가리지 않게: 넓은 화면은 오른쪽 빈 칸(정답 풀이 자리), 좁은 화면은 안내 줄 아래
// 문제 푸는 걸 막지 않게: 잠깐(글 길이에 따라 2.5~6초, 앞 글자를 알려 주는 초록은 4~9초) 보였다가 저절로 사라지고, 다시 쓰기 시작해도 바로 사라짐. 눌러도 아래가 그대로 눌림
const COACH_ICON = { spell: '✏️', near: '🌱', off: '🤔', wait: '💭' }; // off(빨강)는 AI 풀이일 때만
function showCoach(actions, f, { stay = false } = {}) {
  hideCoach();
  const box = el('div', `coach ${f.kind}`);
  box.setAttribute('role', 'status');
  const msg = el('div', 'coach-msg');
  if (f.diff) {
    const d = el('span', 'coach-diff');
    for (const seg of f.diff) d.appendChild(seg.t === 'ok' ? document.createTextNode(seg.v) : el('b', seg.t, seg.v));
    msg.append(d, ` · ${f.text}`);
  } else msg.textContent = f.text;
  box.append(el('span', 'coach-ic', COACH_ICON[f.kind] || '💬'), msg);
  if (wideDesk()) $('#quiz').appendChild(box);
  else if (DESK) actions.appendChild(box);
  else actions.prepend(box);
  if (stay) return; // 'AI가 살펴보는 중…'은 결과가 올 때까지
  const near = f.kind === 'near';
  const ms = Math.min(near ? 9000 : 6000, (near ? 4000 : 2500) + f.text.length * 35);
  hideCoach.timer = setTimeout(() => { box.classList.add('out'); setTimeout(() => box.remove(), 300); }, ms);
}
function hideCoach() { clearTimeout(hideCoach.timer); document.querySelectorAll('.coach').forEach(c => c.remove()); }

const coachCache = new Map(), coachBusy = new Set(); // AI 풀이: 같은 단어·같은 답은 한 번만 물어봄

const PAUSE_ACCEPT_MS = 800;
const COACH_IDLE_MS = 1200; // 정답에서 벗어난 채로 이만큼 멈추면 말풍선 // 원형까지 쓰고 이만큼 멈추면 정답

function renderTyping(actions) {
  // 빈칸 수: 숙어는 단어마다 한 칸 (반복된 숙어는 한 번 분량)
  const parts = blankUnit((q.b1 && q.b1.blanks.length ? q.b1 : q.b2 || { blanks: [] }).blanks, answerWordCount(q.w.blank)).length || answerParts(q.w.blank).length;
  const placeholder = parts > 1 ? `빈칸 ${parts}곳을 순서대로 입력` : '빈칸에 들어갈 말';
  const helpText = parts > 1 ? '칸을 다 채우면 다음 칸으로 넘어가요 (띄어쓰기로도 넘어가요)' : '';
  // 정답: 단어 원형(abound)도, 예문 속 형태(abounds)도 인정 — 단어를 외우는 게 우선
  const cands = [...new Set([
    q.w.word, // 단어장에 적힌 그대로 (convince A of B도)
    answerParts(q.w.blank).join(' '),
    typingHintTarget(q.w, q.b1 && q.b1.blanks, null),
    typingHintTarget(q.w, q.b2 && q.b2.blanks, null),
  ].map(normalizeAnswer).filter(Boolean))];
  const isRight = value => cands.includes(normalizeAnswer(value));
  // 칸을 다 채우면 다음 칸으로: 지금 칸에 쓴 단어가 그 칸의 정답 단어이고, 그걸로 시작하는 더 긴 정답 단어가 없을 때
  const candWords = cands.map(c => c.split(' '));
  const fillsSlot = value => {
    const ws = value.toLowerCase().replace(/[’‘]/g, "'").split(' ');
    const i = ws.length - 1, cur = ws[i], prev = ws.slice(0, i).join(' ');
    if (!cur) return false;
    const same = candWords.filter(cw => cw.length > i && cw.slice(0, i).join(' ') === prev);
    return same.some(cw => cw.length > i + 1 && cw[i] === cur) && !same.some(cw => cw[i] !== cur && cw[i].startsWith(cur));
  };
  // 더 이어질 정답이 없으면(outlawed, fatal) 쓰는 순간 넘어감.
  // 원형이 예문 형태의 앞부분이면(outlaw → outlawed): 설정에 따라 0.8초 멈추면(또는 확인) 넘어가거나 바로 넘어감
  const isFinal = value => {
    const n = normalizeAnswer(value);
    return cands.includes(n) && !cands.some(c => c !== n && c.startsWith(n));
  };
  // 직접 입력엔 오답이 없음: 정답이 될 때까지 계속 씀.
  // 힌트를 쓴 단어는 외운 걸로 치지 않고 잠시 후 한 번 더 나옴
  const check = value => {
    if (q.answered || !isRight(value)) return false;
    if (q.usedHint) answer(false, null, q.revealed ? 'copied' : 'hint');
    else answer(true, null);
    return true;
  };
  const thisQ = q;
  let pause = null;
  // 확인 버튼을 빛나게(정답 상태) — 0.8초 동안 버튼이 차오르고 다 차면 넘어감
  // 확인 버튼과 예문 박스 테두리에 0.8초 게이지 (컴퓨터처럼 확인 버튼이 안 보여도 언제 넘어가는지 보이게)
  const setReady = on => document.querySelectorAll('#q-actions .key.enter, #q-actions .btn.primary, #q-sentences .sent').forEach(b => {
    b.classList.remove('ready');
    b.classList.toggle('hinted', !!(on && q && q.usedHint)); // 힌트를 썼으면 노랑 게이지 (외운 걸로 안 침)
    if (on) { void b.offsetWidth; b.style.setProperty('--pause', `${PAUSE_ACCEPT_MS}ms`); b.classList.add('ready'); }
  });
  let coachIdle = null;
  const autoCheck = value => {
    clearTimeout(pause);
    clearTimeout(coachIdle);
    const right = isRight(value);
    // 정답에서 벗어난 채로 잠깐 멈추면 확인을 안 눌러도 말풍선이 자동으로 (정답 쪽으로 쓰는 중이면 안 나옴)
    const n = normalizeAnswer(value);
    if (n && !right && !q.revealed && !cands.some(c => c.startsWith(n))) {
      coachIdle = setTimeout(() => {
        if (q !== thisQ || q.answered || !q.typing || normalizeAnswer(q.typing.get()) !== n) return;
        notYet(value, true);
      }, COACH_IDLE_MS);
    }
    if (right && (settings.baseAccept === 'instant' || isFinal(value))) return check(value);
    setReady(right);
    if (right) {
      pause = setTimeout(() => {
        if (q !== thisQ || q.answered || !q.typing || normalizeAnswer(q.typing.get()) !== normalizeAnswer(value)) return;
        if (check(value) && document.activeElement && document.activeElement.blur) document.activeElement.blur();
      }, PAUSE_ACCEPT_MS);
    }
    return false;
  };
  // 틀린 답이 아깝거나 비슷하면 말풍선으로 (철자·형태 노랑 · 뜻이 통하는 말 초록). 상관없는 말엔 안 띄움
  // AI가 켜져 있으면: 철자 실수·빈칸 덜 채움은 바로 규칙 말풍선, 그 밖엔 AI가 두 예문을 보고 풀이 (실패하면 규칙 말풍선)
  // 초록(뜻은 통함)이면 앱이 앞 글자를 붙임 (AI는 글자를 말하지 않음). 힌트로 치지 않음.
  // 짧은 단어 1글자 · 긴 단어 2글자, 다른 비슷한 말을 또 쓰면 한 글자씩 더
  const nearSeen = new Set();
  const withLetters = (f, n) => {
    if (!f || f.kind !== 'near') return f;
    nearSeen.add(n);
    const h = nearLetters(typingHintTarget(q.w, q.b1 && q.b1.blanks, q.b2 && q.b2.blanks), nearSeen.size);
    return h ? { ...f, text: `${f.text} ${h.text}` } : f;
  };
  const notYet = async (value, auto) => {
    clearTimeout(coachIdle);
    const n = normalizeAnswer(value);
    const f = coachFeedback(value, q.w, { cands, find: t => findWord(t, q.w.id) });
    const plain = () => { if (f) showCoach(actions, withLetters(f, n)); else if (!auto) toast('아직 정답이 아니에요. 모르면 힌트를 눌러보세요'); };
    if (!aiOnline() || n.length < 2 || q.revealed || (f && f.kind === 'spell')) return plain();
    const key = `${q.w.id}|${n}`;
    let r = coachCache.get(key);
    if (r === undefined) {
      if (coachBusy.has(key)) return; // 같은 답으로 이미 물어보는 중
      coachBusy.add(key);
      showCoach(actions, { kind: 'wait', text: 'AI가 살펴보는 중…' }, { stay: true });
      const blankText = b => (b && b.segs.length ? b.segs.map(x => (x.t === 'blank' ? '___' : x.v)).join('') : '');
      r = await aiHint({
        word: q.w.word, meaning: q.w.meaning, user: value.trim(),
        sentences: [blankText(q.b1), blankText(q.b2)].filter(Boolean),
        answers: [...new Set([q.w.word, ...cands])],
      });
      coachBusy.delete(key);
      coachCache.set(key, r); // 실패(null)도 기억해서 같은 답으로 또 안 부름
    }
    // 그 사이 다음 문제로 넘어갔거나 다시 쓰기 시작했으면 안 보여 줌
    if (q !== thisQ || q.answered || !q.typing || normalizeAnswer(q.typing.get()) !== n) return;
    if (r) showCoach(actions, withLetters(r, n)); else { hideCoach(); plain(); }
  };
  if (settings.appKeyboard || DESK) {
    const kbHelp = DESK ? `${parts > 1 ? `빈칸 ${parts}곳 · ` : ''}키보드로 바로 치세요 · Enter 확인 · Shift 힌트`
      : parts > 1 ? `빈칸 ${parts}곳 · 다 채우면 다음 칸으로` : '';
    return renderAppKeyboard(actions, kbHelp, check, autoCheck, notYet, fillsSlot);
  }

  const input = el('input', 'type-input');
  Object.assign(input, { type: 'text', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' });
  input.setAttribute('autocapitalize', 'off');
  input.setAttribute('autocorrect', 'off');
  input.placeholder = placeholder;
  const ok = el('button', 'btn primary', '확인');
  actions.append(input, el('div', 'type-help', helpText), ok);
  q.typing = {
    get: () => input.value,
    set: v => { input.value = v; input.focus(); },
    reveal: (target, keep) => {
      // 문장 빈칸에 정답을 회색으로 보여주고, 입력칸에 따라 쓰게 함
      document.querySelectorAll('#q-sentences .blank').forEach(sp => sp.classList.add('ghost-full'));
      input.value = keep;
      input.placeholder = target;
      input.focus();
    },
  };
  const submit = () => {
    if (!check(input.value)) { if (input.value.trim()) notYet(input.value); input.focus(); return; }
    input.blur();
  };
  ok.addEventListener('click', submit);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
  input.addEventListener('input', e => {
    hideCoach();
    // 칸을 다 채우면 띄어쓰기를 넣어 다음 칸으로 (끝에 이어 쓸 때만)
    if (e.inputType && e.inputType.startsWith('insert') && input.selectionStart === input.value.length && fillsSlot(input.value)) input.value += ' ';
    if (autoCheck(input.value)) input.blur();
  });
  setTimeout(() => input.focus(), 50);
}

// ---------- 앱 자체 영어 키보드 (폰 키보드 대신) ----------
// 입력값을 문장의 빈칸들에 나눠 넣기. 같은 단어가 반복된 빈칸(cues … cues)은 모두 같은 값
function fillBlanks(value, targets) {
  // 같은 말이 반복된 빈칸(give up … give up)은 한 번 분량에 나눠 넣고 반복되는 칸에도 똑같이
  const unit = blankUnit(targets, q && q.w ? answerWordCount(q.w.blank) : 0);
  const words = value.split(' ');
  const uf = [];
  let wi = 0, active = 0;
  unit.forEach((t, i) => {
    const n = i === unit.length - 1 ? Infinity : t.trim().split(/\s+/).length;
    const take = words.slice(wi, wi + n);
    if (take.length) active = i;
    wi += take.length;
    uf.push(take.join(' '));
  });
  return { fill: targets.map((_, i) => uf[i % unit.length] || ''), active };
}
const KB_ROWS = ['qwertyuiop', 'asdfghjkl', "'zxcvbnm⌫"];
let kb = null; // 현재 키보드 상태 { value, type(key), submit() }
// 컴퓨터 단축키 (설정 > 단축키, js/keys.js)
let keymap = cleanKeys(load(KEYS_KEY, {}));
let keyCapture = null; // 지금 키를 기다리는 { action, stop() }

function renderAppKeyboard(actions, helpText, check, autoCheck, notYet, fillsSlot = () => false) {
  $('#quiz').classList.add('kb-mode');
  const top = el('div', 'kb-top');
  const hintBtn = iconBtn('btn ghost small kb-hint', 'bulb', '힌트');
  // 힌트는 힌트 버튼에서 누르기 시작한 탭만 (바로 아래 키보드 틈을 누른 탭이 힌트로 잡히지 않게)
  // (크롬은 버튼 바로 옆 빈 곳을 누른 탭을 버튼으로 옮김 → 실제 터치 위치가 힌트 버튼 아래면 키보드 입력으로 넘김)
  let hintArmed = false;
  hintBtn.addEventListener('pointerdown', e => {
    hintArmed = e.clientY <= hintBtn.getBoundingClientRect().bottom;
    if (!hintArmed) press(e);
  });
  hintBtn.addEventListener('click', e => {
    if (!hintArmed && e.detail !== 0) return;
    hintArmed = false;
    useHint();
  });
  const help = el('div', 'type-help', helpText);
  top.append(help, hintBtn);

  // 입력한 글자는 문장 속 빈칸에 바로 써짐. 갈라진 숙어는 띄어쓰기 기준으로 다음 빈칸으로 넘어감
  const cards = [...document.querySelectorAll('#q-sentences .sent')];
  const targets = [q.b1, q.b2].filter(b => b && b.segs.length).map(b => b.blanks);
  const caret = el('span', 'kb-caret');
  let ghostText = '', ghostLen = 0;
  const render = () => {
    cards.forEach((card, ci) => {
      const spans = [...card.querySelectorAll('.blank')];
      const { fill, active } = fillBlanks(kb.value, targets[ci] || []);
      // 정답 보고 쓰기: 아직 안 쓴 부분을 회색으로
      const ghostFill = ci === 0 && ghostLen ? fillBlanks(ghostText.slice(0, ghostLen), targets[0]).fill : [];
      spans.forEach((sp, i) => {
        sp.classList.add('typing');
        sp.classList.toggle('active', i === active);
        const typed = fill[i] || '';
        const want = (targets[ci] || [])[i] || '';
        const ghost = want.slice(0, ci === 0 ? (ghostFill[i] || '').length : q.revealed ? want.length : 0);
        const onTrack = want.toLowerCase().startsWith(typed.toLowerCase());
        const fl = sp.querySelector('.fl');
        fl.textContent = '';
        // 정답 보고 쓰기에서 다르게 쓴 글자는 빨갛게(첫 문장 기준)
        if (q.revealed && !onTrack && ci === 0) fl.appendChild(el('span', 'typo', typed));
        else fl.appendChild(document.createTextNode(typed));
        if (ci === 0 && i === active) fl.appendChild(caret);
        if (onTrack && ghost.length > typed.length) fl.appendChild(el('span', 'ghost', ghost.slice(typed.length)));
      });
    });
  };
  const board = el('div', 'kb');
  kb = {
    value: '',
    type(key) {
      if (q.answered) return;
      hideCoach(); // 다시 쓰기 시작하면 말풍선은 닫힘
      if (key === 'back') kb.value = kb.value.slice(0, -1);
      else if (key === ' ') { if (kb.value && !kb.value.endsWith(' ')) kb.value += ' '; }
      else if (kb.value.length < 60) {
        kb.value += key;
        if (fillsSlot(kb.value)) kb.value += ' '; // 칸을 다 채우면 다음 칸으로
      }
      render();
      autoCheck(kb.value);
    },
    submit() {
      if (q.answered) return;
      const shake = () => { const c = cards[0] || top; c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); };
      if (!kb.value.trim()) { shake(); return; }
      if (!check(kb.value)) { shake(); notYet(kb.value); }
    },
  };
  // 키마다 따로 듣지 않고 키보드 전체에서 받음: 키 사이 틈·가장자리를 눌러도 가장 가까운 키가 눌림
  const keyFn = new Map();
  const key = (label, cls, fn) => {
    const b = el('button', 'key' + (cls ? ' ' + cls : ''), label);
    b.type = 'button';
    keyFn.set(b, fn);
    return b;
  };
  for (const row of KB_ROWS) {
    const r = el('div', 'kb-row');
    for (const ch of row) {
      if (ch === '⌫') r.appendChild(key('⌫', 'wide fn', () => kb.type('back')));
      else if (ch === "'") r.appendChild(key("'", 'fn', () => kb.type("'")));
      else r.appendChild(key(ch, '', () => kb.type(ch)));
    }
    board.appendChild(r);
  }
  const last = el('div', 'kb-row');
  last.append(
    key('-', 'fn', () => kb.type('-')),
    key('띄어쓰기', 'space', () => kb.type(' ')),
    key('확인', 'enter', () => kb.submit()),
  );
  board.appendChild(last);
  const down = new Map(); // pointerId → 눌린 키 (누른 모양 표시)
  const release = id => { const b = down.get(id); if (b) { b.classList.remove('down'); down.delete(id); } };
  // pointerdown으로 바로 반응 (터치 지연 없음), 지우기는 길게 누르면 연속 삭제
  const press = e => {
    e.preventDefault();
    const hit = e.target.closest && e.target.closest('.key');
    const b = hit && keyFn.has(hit) ? hit
      : nearestKey([...keyFn.keys()].map(el => ({ el, r: el.getBoundingClientRect() })), e.clientX, e.clientY)?.el;
    if (!b) return;
    const fn = keyFn.get(b);
    release(e.pointerId);
    b.classList.add('down');
    down.set(e.pointerId, b);
    fn();
    if (LOOK.get().kbSound) tone([[1800, .012]], .025, 'square');
    if (b.textContent === '⌫') {
      clearInterval(kb.repeat);
      kb.hold = setTimeout(() => { kb.repeat = setInterval(fn, 70); }, 400);
    }
    if (navigator.vibrate) navigator.vibrate(8);
  };
  board.addEventListener('pointerdown', press);
  const stopRepeat = e => { release(e.pointerId); clearTimeout(kb && kb.hold); clearInterval(kb && kb.repeat); };
  board.addEventListener('pointerup', stopRepeat);
  board.addEventListener('pointercancel', stopRepeat);
  board.addEventListener('pointerleave', stopRepeat);
  hintBtn.addEventListener('pointerup', stopRepeat); // 힌트 버튼 쪽에서 넘어온 키 입력의 손 뗌
  hintBtn.addEventListener('pointercancel', stopRepeat);
  actions.append(top, board);
  render();
  q.typing = {
    get: () => kb.value,
    set: v => { kb.value = v; render(); },
    // 정답 보고 쓰기: keep까지는 입력으로 남기고 나머지 정답을 회색으로 보여줌
    reveal: (target, keep) => {
      kb.value = keep;
      ghostText = target;
      ghostLen = Infinity;
      help.textContent = '회색 글자를 따라 써보세요';
      render();
    },
  };
  // 고정된 키보드에 문장이 가리지 않게 아래 여백 확보
  if (!DESK) requestAnimationFrame(() => { $('.quiz-body').style.paddingBottom = `${actions.offsetHeight + 12}px`; });
}

function useHint() {
  if (!q || q.answered) return;
  q.usedHint = true;
  if (session && !session.noSave && hintedId() !== (q.key || q.w.id)) { const d = loadDay(); d.hint = q.key || q.w.id; save(KEY.day, d); }
  if (qWord() || q.syn) { $('#q-meaning').hidden = false; setHintButtons(null); return; }
  if (q.typing) {
    if (q.revealed) return;
    hideCoach(); // 힌트로 글자가 바뀌니 앞의 말풍선(… 한 글자 달라요)은 치움
    const target = typingHintTarget(q.w, q.b1 && q.b1.blanks, q.b2 && q.b2.blanks);
    const cur = q.typing.get();
    let k = 0;
    const low = cur.toLowerCase();
    while (k < low.length && low[k] === target[k]) k++;
    const keep = target.slice(0, k); // 맞게 쓴 데까지만 남김
    // 첫 번째: 맞게 쓴 데까지 살리고 그다음 2글자를 채워줌
    if (!q.letterHint) {
      const next = nextLetterHint(cur, target);
      q.letterHint = true;
      if (next != null) {
        q.typing.set(next);
        setHintButtons('정답 보고 쓰기');
        return;
      }
    }
    // 두 번째: 전체 정답을 회색으로 보여주고 따라 쓰게 함 (틀린 것으로 기록, 곧 다시 나옴)
    q.revealed = true;
    q.typing.reveal(target, keep);
    setHintButtons(null);
    return;
  }
  // 객관식: 틀린 보기 두 개를 지움 (첫 글자를 보여 주면 보기 첫 글자가 대개 달라서 답이 그대로 드러남)
  strikeChoices();
  setHintButtons(null);
}

function strikeChoices() {
  const wrong = shuffle([...document.querySelectorAll('#q-actions .choice:not([data-ok])')]).slice(0, 2);
  for (const b of wrong) { b.classList.add('gone'); b.disabled = true; }
}

function setHintButtons(label) {
  for (const b of [$('#btn-hint'), document.querySelector('.kb-hint')]) {
    if (!b) continue;
    b.hidden = label == null;
    if (label) setLabel(b, label);
    b.classList.toggle('say', !!label && label !== '힌트'); // '힌트'는 아이콘만, 다른 말(정답 보고 쓰기)은 글자도
  }
}

// 진행 막대·개수: 문제를 그릴 때와 답한 바로 그때
function showProgress() {
  quizProgress();
}

function answer(correct, given, kind) {
  if (session.mode === 'syn') return synAnswer(correct, given, kind);
  hideCoach();
  q.answered = true;
  const w = q.w;
  const id = w.id;
  const key = q.key || id, m = q.m || ME; // 총정리는 문제마다 모드가 다름 (그 모드 진도에 적음)
  const S = statsOf(m);
  const today = dateStr();
  // 힌트 없이 맞힘 / 힌트 쓰고 맞힘 / 틀림(정답 보고 따라 쓴 것 포함)
  const outcome = correct ? 'ok' : kind === 'hint' || kind === 'partial' ? 'hint' : 'wrong';
  const before = S[id];
  // 일정에 반영: 오늘의 학습이거나, 새 단어이거나, 복습일이 된 단어. 이번 학습에서 이미 틀렸던 단어는 맞혀도 내일 다시
  // 힌트를 썼던 단어가 다시 나와서 맞힌 것도 연습으로 (복습 단계는 첫 결과대로)
  const retry = session.wrong.includes(key) || session.hinted.includes(key);
  // 목표일부터 범위 전체를 훑는 오늘의 복습도 일정에 반영: 훑으며 맞힌 단어가 며칠 뒤 복습일에 또 나오지 않게
  const scheduled = !retry && (session.mode === 'today' || !before || isDue(before, today) || (session.mode === 'review' && inSweep(today)));
  // 총정리에서 그 모드로는 처음 보는 단어를 한 번에 맞히면, 다른 모드에서 쌓은 단계를 이어받음
  // (예문으로 다 아는 단어를 단어 문제로 처음 맞혔는데 내일 또 나오면 복습만 늘어서). 틀리면 처음부터
  let base = before;
  if (session.both && !before && outcome === 'ok') {
    const o = normalizeStat(statsOf(m === 'w' ? 'e' : 'w')[id]);
    if (o && o.st > 0 && !o.g) base = { st: o.st - 1, c: 0, w: 0, due: '' };
  }
  const st = applyResult(base, outcome, { today, exam: settings.exam, scheduled, intervals: ivFor(m, id), load: dueLoadOf(m), rest: restNow(), kind: q.kind || '', retry, grad: gradDays(id) });
  const graduated = !!st.g && !(before && before.g);
  // 다시 볼 단어(또는 틀린 단어 다시 풀기)에서 힌트 없이 맞히면 오늘은 목록에서 뺌
  const cleared = outcome === 'ok' && !retry && !scheduled && isWrongRaw(before) && (session.mode === 'wrong' || session.mode === 'retry');
  if (cleared) st.r = today; else delete st.r;
  putStat(m, id, st); // 지운 DAY 단어를 다시 풀면 새 기록으로
  if (hintedId() === key) { const d = loadDay(); delete d.hint; save(KEY.day, d); }
  if (session.opts && session.opts.id === key) delete session.opts; // 다음에 또 나오면 보기를 새로 뽑음

  let label;
  // 총정리: 맞힌 단어의 다음 복습일(외운 단어는 간격이 두 배씩이라 '31일 뒤'처럼 나옴)은 시험 앞에선 쓸모없어서,
  // 대신 주황 불꽃 표시로 기운을 북돋움 (일정에는 그대로 반영). 연속으로 맞힌 수를 셈
  const got = session.done.length;
  session.streak = outcome === 'ok' ? (session.streak || 0) + 1 : 0;
  q.fire = !!session.both && outcome === 'ok' && !graduated;
  if (outcome === 'wrong') {
    if (!session.wrong.includes(key)) session.wrong.push(key);
    const when = againLater(key, kind === 'copied' ? 'hint2' : 'wrong');
    label = `${kind === 'copied' ? '정답 보고 씀' : kind === 'idk' ? '모름' : '오답'} · ${when}`;
  } else {
    if (!session.done.includes(key)) session.done.push(key);
    const when = outcome === 'hint' ? againLater(key, 'hint1') : '';
    if (outcome === 'hint' && !session.hinted.includes(key)) session.hinted.push(key);
    const n = st.due ? daysBetween(today, st.due) : 0;
    label = kind === 'partial' ? `부분 정답 · ${when}`
      : outcome === 'hint' ? `힌트 사용 · ${when}`
      : q.fire ? fireLabel(session.streak, retry ? comingAgain(key) : '')
      : retry ? `정답! · ${comingAgain(key) || '내일 다시'}`
        : graduated ? '정답! · 졸업했어요 🎓'
        : scheduled && n > 0 ? `정답! · ${n === 1 ? '내일' : `${n}일 뒤`} 복습`
          : cleared ? '정답! · 다시 볼 단어에서 뺐어요' : '정답!';
  }
  session.pos++;
  logAct({ sid: sessId(session), id, m, o: outcome, ...(kind ? { k: kind } : {}), ...(outcome !== 'ok' && typeof given === 'string' && given ? { g: given.slice(0, 30) } : {}) });
  showProgress();
  sync.soon();
  saveSession();
  q.off = session.done.length > got; // 이번에 처음 맞힘 = 디자인 '승강장'에서 한 명 내림 (railOff)
  showFeedback(correct, given, kind, label);
}

// 총정리에서 맞혔을 때의 표시: 연속 3개부터는 몇 연속인지, 그 전엔 짧은 응원 (again = 이번 학습에 또 나올 때)
const FIRE_CHEER = ['화이팅', '좋아요', '이대로', '계속 가요', '뜨거워요'];
function fireLabel(streak, again = '') {
  const tail = streak >= 3 ? `${streak}연속` : FIRE_CHEER[Math.floor(Math.random() * FIRE_CHEER.length)];
  return `정답! 🔥 ${tail}` + (again ? ` · ${again}` : '');
}

// 단어 모드 '모르겠어요': 틀린 걸로 치고 정답을 보여 줌 (같은 학습 중 3~5문제 뒤 + 내일 다시)
function giveUp() {
  if (!q || q.answered || current !== 'quiz' || (!qWord() && !q.syn)) return;
  const right = document.querySelector('#q-actions .choice[data-ok="1"]');
  if (right) right.classList.add('correct');
  document.querySelectorAll('#q-actions .choice, #q-actions input, #q-actions button').forEach(x => (x.disabled = true));
  $('#btn-idk').hidden = true;
  answer(false, null, 'idk');
}

let quietFb = false; // 앞 문제 다시 보기로 정답 시트를 다시 그리는 중 (소리·자동 발음 없이)
function showFeedback(correct, given, kind, label) {
  const w = q.w;
  Object.assign(q, { fbGiven: given, fbLabel: label, fbKind: kind }); // 버그 신고에 붙임 (fbKind는 앞 문제 다시 보기에)
  const state = correct ? 'ok' : kind === 'partial' ? 'hint' : kind === 'idk' ? 'bad' : kind || 'bad';
  if (!quietFb) answerFx(state);
  if (settings.autoSpeak && !quietFb) speak(w.word); // 시트를 다 그리기 전에 먼저 (그리는 동안 기다리지 않게)
  // 카드 위 상태 표시
  const head = $('#fb-head');
  head.hidden = false;
  head.className = 'tag fb-head ' + state + (correct && q.fire ? ' fire' : '');
  head.textContent = label;
  const prompt = document.querySelector('.q-prompt');
  // 오타를 봐주고 맞혔으면 바른 철자를 (명학한 → 명확한)
  const spell = correct && q.spell ? q.spell.map(([u, a]) => `${u} → ${a}`).join(', ') : '';
  prompt.textContent = !correct && given ? `내 답: ${given}` : spell ? `철자: ${spell}` : ''; // 비면 줄을 숨김 (style.css .q-prompt:empty)
  prompt.classList.toggle('my-answer', !correct && !!given);
  prompt.classList.toggle('spell-note', !!spell);
  // 문장 카드에 정답 채우기
  const box = $('#q-sentences');
  box.innerHTML = '';
  box.className = 'answered ' + state;
  if (qWord()) { box.appendChild(wordCard(w)); fitQw(); }
  else {
    [[q.b1, w.ex1ko], [q.b2, w.ex2ko]].forEach(([b, ko], i) => {
      if (b && b.segs.length) box.appendChild(sentenceCard(b, ko, i + 1, true, state === 'bad', w, i ? w.ex2src : w.ex1src));
    });
  }
  railOff();
  $('#btn-hint').hidden = true;
  $('#btn-idk').hidden = true;
  $('#btn-qreport').hidden = true; // 정답 시트엔 깃발이 따로 있음
  if (q.kind === 'type') {
    unpinChoices();
    $('#q-actions').innerHTML = '';
    $('#quiz').classList.remove('kb-mode', 'ko-kb', 'phone-choices');
  } else if ($('#quiz').classList.contains('pin-choices')) {
    unpinChoices(); // 정답 시트가 아래를 덮으니 고정은 풂 (선지는 2×2 그대로 예문 아래에)
    const more = $('#q-actions .more-btn');
    if (more) more.hidden = true;
  }

  setFbCoach(state);
  const more = [];
  if (q.choices && !correct) more.push(choiceNotes(q.choices, w, q.picked));
  Object.assign(q, { fbCorrect: correct, fbWhy: qWord() && !correct && kind !== 'hint' && !!q.userAnswer }); // 'AI에게 묻기'에 씀
  openSheet(w, more);
}

// 아래 정답 시트: 단어, 발음, 뜻/예문 탭. more = 뜻 카드 바로 아래에 넣을 카드
function openSheet(w, more = []) {
  $('#fb-word').textContent = w.word;
  $('#fb-pron').textContent = w.pron || '';
  $('#fb-speak').onclick = () => speak(w.word);
  const fm = $('#fb-mark');
  fm.classList.toggle('on', isUnknown(w.id));
  fm.classList.remove('swipe', 'wipe');
  fm.onclick = () => {
    const on = fm.classList.toggle('on', toggleUnknown(w.id));
    // 칠하면 형광펜이 쓱 지나가고, 지우면 빠지듯 (다시 누르면 처음부터)
    fm.classList.remove('swipe', 'wipe'); void fm.offsetWidth;
    fm.classList.add(on ? 'swipe' : 'wipe');
  };
  $('#fb-report').onclick = () => openReport(reportCtx());

  const mean = $('#fb-mean');
  mean.innerHTML = '';
  const card = el('div', 'fb-card');
  // DAY는 시트 위 문제 머리(#q-day)에 이미 있어서 시트엔 다시 안 붙임 (2026-12-16, 두 번 나와서)
  if (w.pos) { const tags = el('div', 'fb-tags'); tags.appendChild(el('span', 'tag', w.pos)); card.appendChild(tags); }
  card.appendChild(el('div', 'fb-meaning', formatMeaning(w.meaning)));
  if (!qWord() && !(q && q.syn) && answerParts(w.blank).length > 1) card.appendChild(el('div', 'muted', `빈칸: ${displayAnswer(w)}`));
  mean.appendChild(card);
  for (const m of more) mean.appendChild(m);
  if (w.extras.length) {
    const ex = el('div', 'fb-card extras');
    for (const [k, v] of w.extras) {
      const d = el('div');
      d.append(el('b', null, k), v);
      ex.appendChild(d);
    }
    mean.appendChild(ex);
  }

  const exPane = $('#fb-ex');
  exPane.innerHTML = '';
  [[w.ex1, w.ex1ko, w.ex1src], [w.ex2, w.ex2ko, w.ex2src]].forEach(([en, ko, src], i) => {
    if (en) exPane.appendChild(sentenceCard(makeBlanks(en, w.blank, w.word), ko, i + 1, true, false, w, src));
  });
  // AI 탭: AI가 켜져 있고 인터넷이 될 때만
  const aiPane = $('#fb-ai');
  aiPane.innerHTML = '';
  $('#feedback').classList.remove('chatting');
  const canAsk = aiCoachOnline() && !!q && q.w === w;
  $('#fb-tab-ai').hidden = !canAsk;
  if (canAsk) aiPane.appendChild(askBox(q));
  setFbTab('mean');
  $('#feedback').classList.remove('peek'); // 새 문제의 시트는 접힌 채로 시작하지 않음
  // 폰에서 맞힌 문제는 낮게: 단어와 뜻만 보여서 뒤의 예문 · 해석이 가리지 않음. 틀리면 보기 풀이까지 펼침 (2026-12-23 사용자와 정함)
  const low = lowSheet();
  $('#feedback').classList.toggle('low', low);
  $('#fb-more').textContent = `${w.extras.slice(0, 2).map(([k]) => k).join(' · ') || '예문'} 더 보기`;
  $('#fb-grab').setAttribute('aria-expanded', String(!low));

  $('#feedback').hidden = false;
  fitFbWord();
  // 시트에 가리지 않게 문장 아래 여백
  // 넓은 컴퓨터 화면에선 정답 시트가 오른쪽 칸이라 여백 필요 없음
  requestAnimationFrame(sheetPad);
  $('#fb-mean').scrollTop = 0;
}

// ---------- 버그 신고 ----------
// 지금 정답 시트에 뜬 문제를 신고 내용으로 (해석은 앱이 굵게 강조한 데를 **로 표시)
function reportCtx() {
  if (!q || !q.w) return null;
  const w = q.w;
  const bold = ko => (ko ? highlightMeaning(ko, w.meaning, w.koMark).map(x => (x.t === 'mark' ? `**${x.v}**` : x.v)).join('') : '');
  const mode = q.syn ? 'syn' : qWord() ? 'word' : 'ex';
  const how = q.syn ? 'choice' : q.kind;
  const opts = q.syn ? q.syn.options : q.choices;
  const text = o => (q.syn ? o.text : qWord() ? o.meaning : displayAnswer(o));
  const ctx = {
    word: w.word, id: w.id, day: w.day, mode, how, label: q.answered ? q.fbLabel : '답하기 전 (푸는 중에 신고)', given: q.fbGiven || q.userAnswer || '',
    pending: !q.answered,
    strict: mode === 'word' && how === 'type' ? `채점 ${{ easy: '느슨', mid: '보통', hard: '엄격' }[gradeStrict()] || '보통'}` : '',
    meaning: w.meaning, ex1: w.ex1, ex1ko: bold(w.ex1ko), ex2: w.ex2, ex2ko: bold(w.ex2ko), marked: w.koMark || '',
  };
  if (opts && opts.length) {
    ctx.choices = opts.map(text);
    ctx.picked = opts.indexOf(q.picked);
    ctx.right = q.syn ? opts.findIndex(o => o.ok) : opts.indexOf(w);
  }
  if (q.syn && q.syn.sentence) ctx.ex1 = q.syn.sentence.en || ctx.ex1;
  return ctx;
}
function reportApp() {
  const ua = navigator.userAgent || '';
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return {
    version: APP_VERSION,
    ai: aiSwitch() && aiHasKey() ? aiName() : '',
    device: `${ua} · ${innerWidth}×${innerHeight}${standalone ? ' · 홈 화면 앱' : ''}${navigator.onLine === false ? ' · 오프라인' : ''}`,
  };
}
// 로그인 없이 보내는 신고: 먼저 이 기기에 쌓아 두고(voca.reports.v1) Google 설문지로 보냄. 인터넷이 안 되면 다음에 앱을 열 때·인터넷이 돌아올 때 다시
const REPORT_Q = 'voca.reports.v1';
let reportFlush = null;
function flushReports() {
  if (!formReady() || reportFlush) return reportFlush || Promise.resolve(load(REPORT_Q, []).length);
  // 비어 있으면 기다릴 게 없어 곧바로 끝나므로, '보내는 중' 표시는 꼭 끝난 뒤에(finally) 지움
  reportFlush = (async () => {
    let list = load(REPORT_Q, []);
    while (list.length && navigator.onLine !== false) {
      const item = list[0], r = formRequest(REPORT_FORM, item.text);
      try { await fetch(r.url, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(r.body) }); } catch { break; }
      list = load(REPORT_Q, []).filter(x => x.id !== item.id); // 보내는 사이에 새로 쌓인 것도 남김
      save(REPORT_Q, list);
    }
    return list.length;
  })().finally(() => { reportFlush = null; });
  return reportFlush;
}
// 신고 창: 이유(여러 개) + 메모 → 설문지로 보냄(로그인 없음). 설문지를 아직 안 정했으면 GitHub 새 이슈 화면을 채워서 엶. 복사도 됨. ctx가 없으면 앱 전체 신고(설정에서)
function openReport(ctx) {
  const d = $('#report'), box = $('#rp-reasons'), note = $('#rp-note'), pre = $('#rp-preview');
  const picked = new Set();
  const build = () => reportText({ reasons: [...picked], note: note.value, ctx, app: reportApp(), errors: load(ERR_KEY, []) });
  const refresh = () => { const r = build(); pre.textContent = `${r.title}\n\n${r.body}`; };
  $('#rp-title').textContent = ctx ? '이 문제 신고하기' : '이상한 점 알려 주기';
  // 예문 문제를 푸는 중이면 단어가 곧 정답이라 창 위에 쓰지 않음
  const where = ctx ? [ctx.pending && ctx.mode === 'ex' ? '' : ctx.word, ctx.day ? `DAY ${ctx.day}` : '내 단어'].filter(Boolean).join(' · ') : '';
  $('#rp-sub').textContent = ctx ? `${where} — 무엇이 이상했나요?` : '무엇이 이상했나요? 학습 기록과 키는 보내지 않아요.';
  box.innerHTML = '';
  for (const r of reportReasons(ctx)) {
    const b = el('button', 'chip', r);
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      if (picked.has(r)) picked.delete(r); else picked.add(r);
      b.classList.toggle('on', picked.has(r));
      b.setAttribute('aria-pressed', picked.has(r));
      refresh();
    });
    box.appendChild(b);
  }
  note.value = '';
  note.oninput = refresh;
  $('#report .rp-peek').open = false;
  refresh();
  const prev = document.activeElement;
  d.hidden = false;
  // 창이 열린 동안엔 퀴즈 단축키(스페이스·Enter로 다음 등)가 먹지 않게. 글자는 그대로 써짐
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); done(); } e.stopPropagation(); };
  const close = () => { d.hidden = true; d.onclick = null; document.removeEventListener('keydown', key, true); if (prev && prev.focus) prev.focus(); };
  const done = () => { close(); modalDone(() => {}); };
  modalOpen(close);
  document.addEventListener('keydown', key, true);
  d.onclick = e => { if (e.target === d) done(); };
  $('#rp-cancel').onclick = done;
  $('#rp-copy').onclick = async () => {
    const r = build();
    try { await navigator.clipboard.writeText(`${r.title}\n\n${r.body}`); toast('복사했어요. 메신저나 메일에 붙여 넣어 보내 주세요', 3000); }
    catch { $('#report .rp-peek').open = true; toast('복사가 안 돼요. 같이 보내는 내용을 길게 눌러 복사해 주세요', 3500); }
  };
  $('#rp-send').textContent = formReady() ? '보내기' : 'GitHub에 올리기';
  $('#rp-send').onclick = async () => {
    if (!picked.size && !note.value.trim()) { toast('무엇이 이상했는지 하나 골라 주세요'); return; }
    const r = build();
    if (formReady()) {
      const t = Date.now();
      save(REPORT_Q, queueReport(load(REPORT_Q, []), { id: `${t}-${Math.random().toString(36).slice(2, 6)}`, t, text: `${r.title}\n\n${r.body}` }));
      done();
      const left = await flushReports();
      toast(left ? '지금은 못 보냈어요. 인터넷이 되면 알아서 보낼게요' : '보냈어요. 알려 줘서 고마워요!', 3000);
      return;
    }
    const url = issueUrl(reportRepo(location), r.title, r.body);
    done();
    window.open(url, '_blank', 'noopener');
    toast('GitHub에서 아래 초록 버튼(Create)을 누르면 접수돼요', 4000);
  };
}

// 정답 시트 'AI에게 묻기': 모든 문제에서 그 단어를 두고 물어봄. 누르고 보낼 때만 AI를 부름 (AI가 켜져 있고 인터넷이 될 때만 보임)
// 이야기는 그 문제(q.ask)에만 남고 다음 문제로 넘어가면 사라짐. 에이전트용 키가 있으면 그 키로
const ASK_QUICK = ['외우는 요령', '비슷한 단어와 차이', '어원 알려 줘', '다른 예문 보여 줘'];
function askProblemOf(cur) {
  const w = cur.w;
  const ex = [[w.ex1, w.ex1ko], [w.ex2, w.ex2ko]].filter(([en]) => en).map(([en, ko]) => ({ en, ko }));
  const pick = cur.kind !== 'type';
  const mode = cur.syn ? '유의어·반의어 고르기' : (cur.m ? cur.m === 'w' : WORD) ? `영단어 보고 한글 뜻 ${pick ? '고르기(4지선다)' : '쓰기'}` : `예문 빈칸에 들어갈 영단어 ${pick ? '고르기(4지선다)' : '쓰기'}`;
  return { word: w.word, pos: w.pos, meaning: w.meaning, mode, examples: ex, extras: w.extras, user: cur.fbGiven || '', result: cur.fbLabel || (cur.fbCorrect ? '정답' : '오답') };
}
function askBox(cur) {
  const box = el('div', 'ask');
  cur.ask = cur.ask || [];
  // 에이전트 탭처럼 위에서부터: 주고받은 이야기 → 빠른 질문 → 입력칸 (입력칸이 맨 아래)
  const chips = el('div', 'chips ask-chips');
  const form = el('form', 'ask-form');
  const inp = el('input');
  Object.assign(inp, { type: 'text', placeholder: `${cur.w.word}에 대해 물어보기`, maxLength: 300, enterKeyHint: 'send', autocomplete: 'off' });
  const send = el('button', 'chat-send');
  send.type = 'submit';
  send.innerHTML = ICON.send;
  send.setAttribute('aria-label', '보내기');
  send.title = '보내기';
  form.append(inp, send);
  const log = el('div', 'ask-log');
  box.append(log, chips, form);
  let busy = false;
  // 받는 중인 답: 받은 글(target)을 한 번에 붙이지 않고 몇 글자씩 늘려 보여 줌 (에이전트 탭 liveTick과 같은 셈)
  const live = { target: '', n: 0, raf: 0, el: null, done: null };
  // 아직 아무것도 안 물었으면 낮게, 이야기가 생기면 대화창처럼 높게 (style.css .ask.chatting)
  const setChat = () => {
    const on = cur.ask.length > 0 || busy;
    if (on === box.classList.contains('chatting')) return;
    const flip = () => { box.classList.toggle('chatting', on); $('#feedback').classList.toggle('chatting', on); };
    if (box.isConnected && !$('#fb-ai').hidden) slideSheet(flip); else flip();
  };
  const draw = () => {
    setChat();
    log.innerHTML = '';
    for (const m of cur.ask) log.appendChild(el('div', 'ask-msg ' + m.who + (m.err ? ' err' : ''), m.text));
    live.el = null;
    if (busy && live.target) { live.el = el('div', 'ask-msg ai live', live.target.slice(0, live.n)); log.appendChild(live.el); }
    else if (busy) { const t = el('div', 'ask-msg ai typing'); t.setAttribute('aria-label', 'AI가 답 쓰는 중'); t.append(el('i'), el('i'), el('i')); log.appendChild(t); }
    const asked = new Set(cur.ask.filter(m => m.who === 'me').map(m => m.text));
    chips.innerHTML = '';
    for (const t of [...(!cur.fbCorrect ? ['왜 틀렸어?'] : []), ...ASK_QUICK]) {
      if (asked.has(t)) continue; // 이미 물은 건 뺌
      const c = el('button', 'chip', t);
      c.type = 'button';
      c.disabled = busy;
      c.addEventListener('click', () => submit(t));
      chips.appendChild(c);
    }
    chips.hidden = !chips.children.length;
    send.disabled = busy || !inp.value.trim(); // 칸은 받는 중에도 그대로 둠 (막으면 폰 키보드가 내려감)
  };
  const toEnd = () => { log.scrollTop = log.scrollHeight; };
  inp.addEventListener('input', () => { send.disabled = busy || !inp.value.trim(); });
  // 한 화면(1/60초)마다 남은 글의 1/14쯤, 적어도 2글자씩. 위로 올려 읽는 중이면 안 끌어내림
  const liveTick = () => {
    live.raf = 0;
    const t = live.target;
    if (live.n < t.length) live.n = Math.min(t.length, live.n + Math.max(2, Math.ceil((t.length - live.n) / 14)));
    if (!live.el || !live.el.isConnected) draw();
    if (live.el) {
      const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
      live.el.textContent = t.slice(0, live.n);
      if (atEnd) toEnd();
    }
    if (live.n < t.length) live.raf = requestAnimationFrame(liveTick);
    else if (live.done) { const f = live.done; live.done = null; f(); }
  };
  const liveSet = t => {
    if (q !== cur) return;
    // 앞에 보여 준 글과 이어지지 않으면(다른 모델로 다시 받음) 같은 데까지만 남기고 거기서부터
    const old = live.target;
    let k = 0;
    while (k < old.length && k < t.length && old[k] === t[k]) k++;
    if (live.n > k) live.n = k;
    live.target = t;
    if (!live.raf) live.raf = requestAnimationFrame(liveTick);
  };
  // 다 받은 답까지 마저 보여 주고 끝냄 (한 번에 온 답도 타자 치듯. 화면이 꺼져 있거나 다음 문제로 갔으면 바로)
  const liveEnd = t => new Promise(done => {
    const reset = () => Object.assign(live, { target: '', n: 0, raf: 0, el: null, done: null });
    if (!t || document.hidden || q !== cur || !box.isConnected) { cancelAnimationFrame(live.raf); reset(); return done(); }
    live.done = () => { reset(); done(); };
    liveSet(t);
  });
  async function submit(text) {
    text = String(text || '').trim();
    if (!text || busy || q !== cur) return;
    cur.ask = cur.ask.filter(m => !m.err); // 지난번 못 받은 알림은 지움
    const history = cur.ask.slice();
    cur.ask.push({ who: 'me', text });
    inp.value = '';
    busy = true; draw(); toEnd();
    let t = null;
    // 단어 모드 오답의 '왜 틀렸어?'는 예전처럼 설명용으로 (같은 답이면 지난번 설명을 기억해 둔 걸로)
    if (text === '왜 틀렸어?' && cur.fbWhy && !history.length) {
      t = await aiExplainWrong({ word: cur.w.word, meaning: cur.w.meaning, user: cur.userAnswer, how: cur.how, extra: synonymOf(cur.w) ? `유의어 ${synonymOf(cur.w)}` : '' });
    }
    logAct({ ev: 'ask', id: cur.w.id, q: text.slice(0, 80) });
    if (!t) t = await aiAskWord({ problem: askProblemOf(cur), history, message: text, onText: liveSet });
    await liveEnd(t);
    busy = false;
    if (q !== cur) return; // 그새 다음 문제로 넘어감
    cur.ask.push(t ? { who: 'ai', text: t } : { who: 'ai', text: coachErrorText(), err: true });
    if (!t) { inp.value = text; cur.ask.splice(-2, 1); } // 못 받았으면 물은 말을 칸에 돌려놓아 다시 보내게
    const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
    draw();
    if (atEnd) toEnd();
  }
  form.addEventListener('submit', e => { e.preventDefault(); submit(inp.value); });
  // 칸에 쓰는 동안 퀴즈 단축키(Enter 계속하기, Space 형광펜, Shift 등)가 눌리지 않게
  const keep = e => {
    e.stopPropagation();
    if (e.type === 'keydown' && e.key === 'Escape') inp.blur();
  };
  inp.addEventListener('keydown', keep);
  inp.addEventListener('keyup', keep);
  // 폰에서 칸을 누르면 키보드가 올라옴: 시트를 키보드 바로 위로 올리고 보이는 만큼 채움, 아래 버튼 줄은 잠깐 숨김
  const vv = window.visualViewport;
  const sheet = $('#feedback'), inner = sheet.querySelector('.sheet-inner');
  const lift = () => {
    if (!vv || !sheet.classList.contains('typing')) return;
    const under = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    sheet.style.bottom = `${under}px`;
    inner.style.height = inner.style.maxHeight = `${Math.max(240, vv.height - 8)}px`;
  };
  const drop = () => {
    sheet.classList.remove('typing');
    sheet.style.bottom = inner.style.height = inner.style.maxHeight = '';
    if (vv) { vv.removeEventListener('resize', lift); vv.removeEventListener('scroll', lift); }
    sheetPad();
  };
  if (!DESK) {
    inp.addEventListener('focus', () => {
      sheet.classList.add('typing');
      if (vv) { vv.addEventListener('resize', lift); vv.addEventListener('scroll', lift); }
      lift();
    });
    inp.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== inp) drop(); }, 120));
  }
  draw();
  return box;
}

// 정답 시트 머리의 단어: 길면 한 줄에 들어갈 때까지 글자를 줄임(30px → 18px). 그래도 넘치면 머리의 에이전트 캐릭터를 빼고
// 다시 맞춤. 그래도 넘치면(아주 긴 숙어) 줄바꿈
function fitFbWord() {
  const w = $('#fb-word'), head = w.closest('.fb-word');
  head.classList.remove('tight');
  w.style.whiteSpace = 'nowrap';
  // 글자 폭은 소수점까지 재서 비교 (반올림한 scrollWidth로 재면 1px 모자란 것도 맞는 걸로 보고 줄이 바뀜)
  const range = document.createRange();
  range.selectNodeContents(w);
  // 단어 칸은 글자만큼만 넓은 칸(안쪽 여백 · 테두리 있음)이라, 부모 폭에서 그 여백을 뺀 만큼이 쓸 수 있는 폭
  const cs = getComputedStyle(w), pad = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((n, k) => n + (parseFloat(cs[k]) || 0), 0);
  const over = () => range.getBoundingClientRect().width > w.parentElement.getBoundingClientRect().width - pad - 1;
  const shrink = () => {
    let size = 30;
    w.style.removeProperty('--w-fit');
    while (over() && size > 18) { size -= 2; w.style.setProperty('--w-fit', `${size}px`); }
    return !over();
  };
  if (!shrink() && !$('#fb-coach').hidden) { head.classList.add('tight'); shrink(); }
  w.style.whiteSpace = '';
}
// 단어 모드 문제 단어: 낱말 하나가 칸보다 길면 'alongsid / e'처럼 끊기지 않게 글자를 줄임 (띄어쓰기에서는 그대로 줄이 바뀜)
function fitQw() {
  for (const w of document.querySelectorAll('#q-sentences .word-card .qw')) {
    const s = w.style;
    s.cssText = 'width: 100%';
    const room = w.offsetWidth; // 이 디자인에서 쓸 수 있는 폭 (최대 폭 · 안쪽 여백까지 든 값)
    s.cssText = 'width: min-content; max-width: none; word-break: normal; overflow-wrap: normal';
    const need = w.offsetWidth, size = parseFloat(getComputedStyle(w).fontSize);
    s.cssText = need > room && room > 0 ? `font-size: ${Math.max(18, Math.floor(size * room / need) - 1)}px` : '';
  }
}
document.fonts?.addEventListener?.('loadingdone', () => { if (current === 'quiz') fitQw(); }); // 디자인 글꼴이 늦게 오면 폭이 달라짐
// 정답 시트 탭: 탭마다 시트 크기·모양이 다름 (style.css #feedback[data-tab]).
// 뜻 = 내용만큼 낮게, 예문 = 조금 더 높게, AI = 대화창처럼 높게(빠른 질문·입력칸은 위에 고정, 이야기만 스크롤)
// 바꿀 때 높이가 툭 바뀌지 않게 지금 높이에서 새 높이로 미끄러지듯 (높이 대신 위치(transform)를 움직임: 매 장면 배치를 다시 하지 않게)
const calmMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function sheetPad() {
  if (wideDesk() || padSide() || $('#feedback').hidden) return;
  $('.quiz-body').style.paddingBottom = `${$('#feedback .sheet-inner').offsetHeight + 16}px`;
}
// change()로 시트 안을 바꾸고, 높이가 바뀌었으면 위 가장자리가 전 자리에서 새 자리로 미끄러지듯.
// 커질 때: 새 높이로 바꾼 뒤 늘어난 만큼 아래로 내려 둔 데서 제자리로.
// 작아질 때: 줄어든 만큼 아래 여백을 잠깐 붙여 전 높이를 지킨 채 그만큼 내려가고, 끝나면 여백과 위치를 같이 되돌림(보이는 건 그대로).
// 끌다 놓은 자리(접기)에서도 그 자리부터 이어서 움직임 (style.css .sheet-inner:not(.dragging)의 transform 전환)
function slideSheet(change) {
  const fb = $('#feedback'), inner = fb.querySelector('.sheet-inner');
  const from = fb.hidden ? 0 : inner.offsetHeight;
  const tf = from ? getComputedStyle(inner).transform : 'none';
  const cur = tf && tf !== 'none' ? new DOMMatrix(tf).m42 : 0; // 끌던 자리
  inner.style.transition = 'none';
  inner.style.transform = inner.style.paddingBottom = '';
  delete inner.dataset.slide;
  change();
  const to = inner.offsetHeight;
  const still = () => { inner.style.transition = ''; sheetPad(); };
  if (!from || (Math.abs(to - from) < 3 && Math.abs(cur) < 1) || mv().reduce || wideDesk() || fb.classList.contains('typing')) { void inner.offsetHeight; still(); return; }
  const d = from - to; // 작아지면 +
  if (d > 0) inner.style.paddingBottom = `${parseFloat(getComputedStyle(inner).paddingBottom) + d}px`;
  inner.style.transform = `translateY(${d > 0 ? cur : cur - d}px)`;
  void inner.offsetHeight;
  inner.style.transition = '';
  inner.style.transform = d > 0 ? `translateY(${d}px)` : '';
  const mark = inner.dataset.slide = String(Date.now() + Math.random());
  const end = e => {
    if (e && (e.target !== inner || e.propertyName !== 'transform')) return;
    inner.removeEventListener('transitionend', end);
    if (inner.dataset.slide !== mark) return; // 그새 또 바뀜
    delete inner.dataset.slide;
    inner.style.transition = 'none';
    inner.style.transform = inner.style.paddingBottom = '';
    void inner.offsetHeight;
    still();
  };
  inner.addEventListener('transitionend', end);
  setTimeout(end, mv().move + 120); // transitionend가 안 오는 때도 있어서
}
// 정답 시트 접기: 위쪽 회색 막대(또는 단어 줄)를 아래로 끌면 단어 줄과 '계속하기'만 남기고 접혀서 예문이 다시 보임.
// 위로 끌거나 막대·단어 줄을 누르면 다시 펼침. 예전엔 막대가 모양뿐이라 끌면 브라우저의 '당겨서 새로고침'이 돼 홈으로 갔음
// (퀴즈 중엔 그것도 막음: show()의 no-ptr). 넓은 컴퓨터 화면은 시트가 오른쪽 칸이라 접지 않음
const lowSheet = () => !!(q && q.fbCorrect) && !oldLook() && !DESK && window.innerWidth < 700;
// 낮은 시트를 다 펼침 ('더 보기' · 막대를 누르거나 위로 끌면)
function openLow() {
  const fb = $('#feedback');
  if (fb.hidden || !fb.classList.contains('low')) return;
  slideSheet(() => fb.classList.remove('low'));
  $('#fb-grab').setAttribute('aria-expanded', 'true');
}
function setPeek(on) {
  const fb = $('#feedback');
  if (fb.hidden || fb.classList.contains('peek') === on) return;
  slideSheet(() => fb.classList.toggle('peek', on));
  $('#fb-grab').setAttribute('aria-expanded', String(!on));
}
function setupSheetDrag() {
  const fb = $('#feedback'), inner = fb.querySelector('.sheet-inner'), grab = $('#fb-grab');
  let on = false, moved = false, id = null, y0 = 0, t0 = 0, dy = 0, swallow = false;
  const can = () => !wideDesk() && !fb.hidden && !fb.classList.contains('typing');
  inner.addEventListener('pointerdown', e => {
    if (!can() || !e.target.closest('.grab, .fb-word') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    on = true; moved = false; id = e.pointerId; y0 = e.clientY; t0 = e.timeStamp; dy = 0;
  });
  inner.addEventListener('pointermove', e => {
    if (!on || e.pointerId !== id) return;
    dy = e.clientY - y0;
    if (!moved && Math.abs(dy) < 8) return;
    if (!moved) { moved = true; try { inner.setPointerCapture(id); } catch {} inner.classList.add('dragging'); }
    const peek = fb.classList.contains('peek'), low = fb.classList.contains('low');
    // 펼친 채로는 아래로 손가락을 따라오고, 접힌 채로는 위로 조금만 (반대쪽은 안 움직임). 낮은 시트는 둘 다
    inner.style.transform = `translateY(${peek || (low && dy < 0) ? Math.min(0, dy) * 0.25 : Math.max(0, dy)}px)`;
  });
  const end = e => {
    if (!on || e.pointerId !== id) return;
    on = false;
    inner.classList.remove('dragging');
    inner.style.transform = '';
    if (!moved) return;
    swallow = true; setTimeout(() => (swallow = false), 0); // 끌고 난 뒤의 click은 버튼 누름으로 치지 않음
    const v = dy / Math.max(1, e.timeStamp - t0); // 빠르게 튕기면 조금만 끌어도
    const peek = fb.classList.contains('peek');
    if (!peek && (dy > 70 || v > 0.5)) setPeek(true);
    else if (!peek && fb.classList.contains('low') && (dy < -24 || v < -0.4)) openLow();
    else if (peek && (dy < -24 || v < -0.4)) setPeek(false);
  };
  inner.addEventListener('pointerup', end);
  inner.addEventListener('pointercancel', end);
  inner.addEventListener('click', e => {
    if (swallow) { e.stopPropagation(); e.preventDefault(); return; }
    // 접혀 있을 때 단어 줄(버튼 말고)을 누르면 펼침
    if (fb.classList.contains('peek') && e.target.closest('.fb-word') && !e.target.closest('button')) setPeek(false);
  }, true);
  grab.addEventListener('click', () => {
    if (!can()) return;
    if (fb.classList.contains('low') && !fb.classList.contains('peek')) openLow();
    else setPeek(!fb.classList.contains('peek'));
  });
  $('#fb-more').addEventListener('click', openLow);
}
function setFbTab(t) {
  const fb = $('#feedback');
  if (fb.dataset.tab === t && !fb.hidden) return;
  slideSheet(() => {
    const was = $('#fb-tabs button.on'), now = $(`#fb-tabs [data-t="${t}"]`);
    document.querySelectorAll('#fb-tabs button').forEach(b => b.classList.toggle('on', b === now));
    if (!fb.hidden) slidePick(was, now);
    $('#fb-mean').hidden = t !== 'mean';
    $('#fb-ex').hidden = t !== 'ex';
    $('#fb-ai').hidden = t !== 'ai';
    fb.dataset.tab = t;
  });
  if (t === 'ai') { const log = $('#fb-ai .ask-log'); if (log) log.scrollTop = log.scrollHeight; } // 마지막 이야기부터
  else $(t === 'ex' ? '#fb-ex' : '#fb-mean').scrollTop = 0;
}

// 그만하기: 진행 상황은 저장되어 있어 홈에서 이어하기 가능. 단어장에서 시작한 학습이면 단어장으로
function quitQuiz() {
  if (window.speechSynthesis) speechSynthesis.cancel();
  const toList = session && session.from === 'list' && history.state && history.state.s === 'list';
  if (session && session.pos) logAct({ ev: 'quit', sid: sessId(session), label: session.label, total: session.total, pos: session.pos });
  session = null;
  if (toList) { show('list', false); renderList(); } else goHome();
}

function next() {
  if (!session) return;
  if (backFrom && backFrom.s === session) { backToNow(); return; }
  const fromAns = !!(q && q.answered), was = fromAns ? rideFrom() : null;
  if (fromAns) prevQ = { s: session, q: keepView(q) };
  if (session.pos >= session.queue.length) finishSession();
  else { renderQuestion(); if (fromAns) enterQuestion(false, was); }
}
// 다음 문제: 정답 시트가 내려가는 동안 새 문제가 오른쪽에서 이어서 들어옴 (내용이 뚝 바뀌지 않게). 앞 문제를 다시 볼 땐 왼쪽에서
function enterQuestion(back = false, was = null) {
  if (current !== 'quiz') return;
  const m = mv(), o = { x: back ? -m.shift : m.shift, dur: m.move };
  if (was) {
    for (const k of $('.quiz-body').children) if (k.id !== 'q-sentences') enterAnim(k, o);
    enterAnim($('#q-actions'), o);
    ride(was, back ? -1 : 1);
    return;
  }
  enterAnim($('.quiz-body'), o);
  enterAnim($('#q-actions'), o);
}

// 디자인 '노선도' · '승강장'의 다음 문제 (2026-12-24 사용자 요청): 뚝 바뀌지 않고 전철이 다음 역으로 가듯 지나감.
// 단어 모드는 선이 그대로 있고 앞 단어(역)가 빠지는 만큼 다음 단어가 들어옴. 예문 모드는 선이 없어서 예문이 통째로 이어서 지나감.
// 보기는 바로 누를 수 있게 다른 디자인처럼 짧게 들어옴. 새 문제를 그리기 전에 rideFrom으로 앞 문제를 떠 두고, 그린 뒤 ride
let riding = null;
function endRide() {
  if (!riding) return;
  const r = riding;
  riding = null;
  for (const a of r.anims) a.cancel();
  r.ghost.remove();
  $('.quiz-body').classList.remove('riding');
  $('.quiz-body').style.removeProperty('--ride-gut');
}
const midY = e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; };
function rideFrom() {
  endRide();
  endRailGo();
  const box = $('#q-sentences');
  if (!['route', 'station'].includes(document.documentElement.dataset.design) || current !== 'quiz' || mv().reduce || !canAnimate(box)) return null;
  const at = box.getBoundingClientRect(), card = box.querySelector('.word-card'), qw = card && card.querySelector('.qw');
  if (!at.width || !at.height) return null;
  const ghost = box.cloneNode(true); // 같은 id라 같은 CSS를 받음. 원본 뒤에 넣어서 $()는 원본을 먼저 찾음
  ghost.classList.add('q-ride');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  Object.assign(ghost.style, { left: at.left + 'px', top: at.top + 'px', width: at.width + 'px' });
  return { ghost, line: qw ? midY(qw) : null, x: qw ? qw.getBoundingClientRect().left + qw.offsetWidth / 2 : 0, half: qw ? qw.offsetWidth / 2 : 0, key: railOn() ? railStop() : null };
}
function ride(was, dir) {
  if (was.key && railRide(was)) return; // 디자인 '노선도'의 단어 문제
  const { ghost, line, half } = was;
  const m = mv(), body = $('.quiz-body'), box = $('#q-sentences'), card = box.querySelector('.word-card'), qw = card && card.querySelector('.qw');
  // 선이 보이는 데까지만 지나감: 보통은 화면 끝(--gut)까지, 아이패드 가로는 글 칸 안에서만 스크롤돼 그 칸까지
  const inner = getComputedStyle(body).overflowX !== 'visible';
  const gut = inner ? 0 : parseFloat(getComputedStyle($('#quiz')).getPropertyValue('--gut')) || 0, w = body.clientWidth + gut * 2;
  body.style.setProperty('--ride-gut', gut + 'px');
  const onLine = line !== null && !!qw, dy = onLine ? midY(qw) - line : 0; // 채점 줄이 없어지며 선이 조금 올라가는 만큼 같이 움직임
  const o = { duration: m.ride, easing: m.easeRide }, from = (x, y) => [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }];
  const anims = [];
  if (onLine) {
    const gap = w - half - qw.offsetWidth / 2; // 두 역 사이 선의 길이. 좁으면 작은 역은 뺌
    if (gap > 90) {
      const stop = el('i', 'ride-stop');
      stop.style.transform = `translateX(${dir * (half + gap / 2)}px)`;
      ghost.querySelector('.word-card').append(stop);
    }
    if (dy) anims.push(card.animate(from(0, -dy), o));
    for (const k of card.children) if (!k.matches('.speak')) anims.push(k.animate(from(dir * w, 0), o));
  } else anims.push(box.animate(from(dir * w, 0), o));
  body.append(ghost);
  body.classList.add('riding');
  const out = ghost.animate([{ transform: 'none' }, { transform: `translate(${-dir * w}px, ${dy}px)` }], { ...o, fill: 'forwards' });
  anims.push(out);
  const me = (riding = { ghost, anims });
  out.onfinish = () => { if (riding === me) endRide(); };
  anims.forEach(playNext);
}

// ---------- 디자인 '승강장'의 정차 (2026-12-24 사용자와 정함, docs/기능기록서.md '정차') ----------
// 단어를 처음 맞힐 때마다 그 역에서 한 명 내려 섬. 틀리면 못 내리고 지나갔다가, 다시 맞히면 그때 내림. 다 풀면 내린 사람들이 결과판에 모여 서 있음
// 안내판의 사람 그림: 동그란 머리와 둥근 몸. 옷 색만 사람마다 조금씩 다름 (designs/station.css --man-*)
const MAN = '<svg viewBox="0 0 20 44" aria-hidden="true"><circle cx="10" cy="6.2" r="6"/><rect x="1.2" y="14" width="17.6" height="17" rx="5.6"/><rect x="2" y="25.6" width="7.4" height="18.4" rx="3.2"/><rect x="10.6" y="25.6" width="7.4" height="18.4" rx="3.2"/></svg>';
const manOn = () => document.documentElement.dataset.design === 'station';
function railMan(i) {
  const man = el('i', 'rail-man');
  man.innerHTML = MAN;
  man.style.color = `var(--man-${1 + i % 5})`;
  return man;
}
const manCalm = () => mv().reduce || LOOK.get().react === 'calm';
const STEP_OFF = [{ opacity: 0, transform: 'translateY(-60%)' }, { opacity: 1, transform: 'translateY(-34%)', offset: .4 }, { opacity: 1, transform: 'none' }];
// 이번에 처음 맞힌 단어면 한 명 내려 섬. 다음 문제로 가면 역과 함께 지나감. 넘어가는 걸 기다리게 하지 않음
function railOff() {
  if (!manOn() || !q || !q.off || current !== 'quiz') return;
  const man = railMan(session ? session.done.indexOf(q.key || q.w.id) + 1 : 0), m = mv();
  // 서는 자리는 designs/station.css: 단어 문제는 이름판 아래 승강장 가운데, 예문 문제는 첫 예문 위 승강장의 오른쪽 끝
  ($('#q-sentences .word-card') || $('#q-sentences')).append(man);
  if (quietFb || !canAnimate(man)) return;
  man.animate(manCalm() ? [{ opacity: 0 }, { opacity: 1 }] : STEP_OFF, { duration: m.move, easing: m.ease, fill: 'backwards' });
}
// 결과판의 점자블록 위에 이번에 내린 사람들이 차례로 모여 섬
const CROWD_MAX = 60;
function railCrowd(n) {
  const old = $('.res-cheer .rail-crowd');
  if (old) old.remove();
  if (!manOn() || !n) return;
  const box = el('div', 'rail-crowd'), m = mv();
  box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < Math.min(n, CROWD_MAX); i++) box.append(railMan(i + 1));
  $('.res-cheer').append(box);
  const gap = Math.min(45, 900 / box.children.length);
  [...box.children].forEach((x, i) => { if (canAnimate(x)) x.animate(manCalm() ? [{ opacity: 0 }, { opacity: 1 }] : STEP_OFF, { duration: m.move, delay: m.move * .5 + (m.reduce ? 0 : i * gap), easing: m.ease, fill: 'backwards' }); });
}

// ---------- 디자인 '노선도'의 지도 (2026-12-24 사용자와 정함, docs/기능기록서.md '노선도의 지도 · 노선 카드') ----------
// 시작하면 이번에 풀 단어가 역 이름으로 적힌 노선도 전체를 보여 주고, 그 지도 안의 첫 역으로 그대로 다가감 → 다음 단어로 갈 때 같은 지도의 선을 따라감
// → 다 풀면 물러나며 지도가 카드 한 장이 되고, 진도 탭 '노선 카드'에 모임. 자리 계산은 js/rail.js, 카메라는 js/rail-cam.js
const RAIL_KEY = 'voca.railcards.v1'; // 두 모드가 같이 씀. 학습 기록(LOG_KEY)은 14일치라 따로 둠
const railCards = () => cleanCards(load(RAIL_KEY, []));
const railOn = () => document.documentElement.dataset.design === 'route';
const railMode = () => (WORD ? 'w' : 'e');
function keepRailCard(s) {
  if (!railOn() || s.noSave || s.mode === 'syn') return null;
  const c = railCard(s, railMode(), Date.now());
  if (c) save(RAIL_KEY, cleanCards([c, ...railCards()]));
  return c;
}

// 역 이름판의 글꼴 · 크기 · 색: 문제 화면의 .qw가 받는 값 그대로 (글자 크기 · 글꼴 설정, 밝기, 모드를 따름)
let railRuler = null;
function railLook() {
  const card = el('div', 'sent word-card'), qw = el('div', 'qw', 'a');
  card.style.cssText = 'position: absolute; visibility: hidden';
  card.append(qw);
  $('#quiz').append(card);
  const cs = getComputedStyle(qw), F = parseFloat(cs.fontSize) || 44, font = { family: cs.fontFamily, weight: cs.fontWeight, ls: (parseFloat(cs.letterSpacing) || 0) / F };
  const D = { padX: (parseFloat(cs.paddingLeft) || 0) / F, padY: (parseFloat(cs.paddingTop) || 0) / F, border: parseFloat(cs.borderTopWidth) || 0, line: parseFloat(getComputedStyle(card, '::before').height) || 26, lead: (parseFloat(cs.lineHeight) || F * 1.1) / F };
  card.remove();
  const id = JSON.stringify(font), v = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  if (!railRuler || railRuler.id !== id) railRuler = { id, em: measurer(font) };
  return { F, D, C: { font, em: railRuler.em, line: v('--route'), again: v('--again'), on: v('--on-primary'), text: v('--text'), bg: v('--bg'), card: v('--card') } };
}
// 역 이름: 예문 문제는 이름이 곧 정답이라, 아직 못 맞힌 역은 빈칸으로 둠
const railName = (k, hide) => { const p = parseSweepKey(k), w = byId.get(p.id); return !w || (hide && (p.m || railMode()) === 'e') ? '' : w.word; };
function railView(keys, st, { open = false, maxW = 0, box, rest, kMax }) {
  const { F, D, C } = railLook(), pills = keys.map((k, i) => railPill(railName(k, !open && !(+st[i] === 1 || +st[i] === 2)), F, maxW || F * 7.6, C.em, D));
  return { M: railMap(pills, box, rest, kMax, D), st, C };
}
// 지금 문제의 역이 화면 어디에 어떤 크기로 있는지. 단어 문제는 이름판 자리, 예문 문제는 화면이 역의 빈칸 '속'이라 아주 크게
const railStop = () => (q && current === 'quiz' && session && session.mode !== 'syn' ? q.key || q.w.id : null);
function railAim(p) {
  const card = $('#q-sentences .word-card'), qw = card && card.querySelector('.qw');
  if (!qw) return { x: innerWidth / 2, y: innerHeight / 2, s: Math.max(innerHeight * 1.25 / p.h, innerWidth * 1.05 / (p.w - p.h)) };
  const r = qw.getBoundingClientRect();
  Object.assign(p, { w: r.width, h: r.height }); // 계산한 폭과 화면이 1px쯤 다를 수 있어서 화면 것으로
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: 1 };
}
const railWide = () => { const c = $('#q-sentences .word-card'); return c ? c.clientWidth - 24 : Math.min(innerWidth, 760) - 48; };

// 카메라가 덮고 있는 동안엔 그 화면이 옆에서 들어오는 움직임이 필요 없고, 자리도 다 들어온 데서 재야 함
const railSettle = sel => $(sel).getAnimations && $(sel).getAnimations({ subtree: true }).forEach(a => a.cancel());
let railZoom = null, railGo = null; // 화면 전체 카메라(시작 · 끝), 역에서 역으로 가는 중
function endRailZoom() {
  endRailGo();
  if (!railZoom) return;
  const z = railZoom;
  railZoom = null;
  z.film.stop();
  z.box.remove();
  if (z.key) document.removeEventListener('keydown', z.key, true);
  $('#res-rail').classList.remove('landing');
}
function endRailGo() { if (railGo) { const g = railGo; railGo = null; g.film.stop(); g.cv.remove(); g.card.classList.remove('moving'); } }
// 시작: 노선도 전체 → 첫 역(이어하기면 지금 역). 화면을 누르거나 자판을 누르면 바로 건너뜀(그 누름은 문제로 안 감)
function railIntro(short = false) {
  const m = mv(), key = railStop();
  if (!railOn() || !key || m.reduce || !document.body.animate) return;
  endRailZoom();
  railSettle('#quiz');
  const { keys, st } = railStops(session), i = Math.max(0, keys.indexOf(key));
  const w = innerWidth, h = innerHeight, box = el('div', 'rail-zoom'), cv = el('canvas'), head = el('div', 'rz-head');
  head.append(el('b', null, session.label), el('span', null, short ? `${session.done.length}/${session.total} 역` : `${session.total}개 역`));
  box.append(cv, head);
  document.body.append(box);
  const top = head.getBoundingClientRect().bottom + 24, pad = w < 700 ? 8 : 40, low = w < 700 ? 28 : 48;
  const view = railView(keys, st, { maxW: railWide(), box: { w: w - pad * 2, h: h - top - low }, rest: { w, h: ($('#q-sentences .word-card') || box).offsetHeight }, kMax: w < 700 ? .62 : .7 });
  const aim = railAim(view.M.pills[i]), me = (railZoom = { box });
  const over = () => { if (railZoom === me) endRailZoom(); };
  me.key = e => { if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); over(); };
  document.addEventListener('keydown', me.key, true);
  box.addEventListener('click', over);
  me.film = flyIn(cv, view, i, {
    aim, w, h, mapAt: [w / 2, top + (h - top - low) / 2], hold: short ? m.move : m.railHold, dur: m.railZoom, fade: m.out, ease: curve(m.easeRide), end: over,
    onFade: (a, b) => { head.style.opacity = 1 - a; box.style.opacity = 1 - b; if (b > 0) box.style.pointerEvents = 'none'; },
  });
}
// 다음 단어로: 같은 지도의 선을 따라 그 역까지. 단어 칸 안에서만 그리고, 끝나면 화면의 이름판이 그 자리를 이어받음
function railRide({ key, line, x }) {
  const card = $('#q-sentences .word-card'), to = railStop(), m = mv();
  if (!card || !to || line === null) return false;
  const { keys, st } = railStops(session), a = keys.indexOf(key), b = keys.indexOf(to);
  if (a < 0 || b < 0) return false;
  const inner = getComputedStyle($('.quiz-body')).overflowX !== 'visible'; // 아이패드 가로: 글 칸(왼쪽 화면 끝 ~ 보기 노선) 안에서만 보임
  const r = card.getBoundingClientRect(), gut = parseFloat(getComputedStyle($('#quiz')).getPropertyValue('--gut')) || 0, z = $('.quiz-body').getBoundingClientRect();
  const left = inner ? z.left : r.left - gut, w = inner ? z.width : r.width + gut * 2, h = r.height, mid = r.left + r.width / 2 - left;
  const view = railView(keys, st, { maxW: railWide(), box: { w: innerWidth - 16, h: innerHeight - 140 }, rest: { w: Math.max(mid, w - mid) * 2, h }, kMax: innerWidth < 700 ? .62 : .7 });
  const aim = railAim(view.M.pills[b]), cv = el('canvas', 'rail-go');
  Object.assign(cv.style, { left: left - r.left + 'px', width: w + 'px', height: h + 'px' });
  card.prepend(cv);
  card.classList.add('moving');
  const me = (railGo = { cv, card });
  me.film = travel(cv, view, a, b, { x0: x - left, x1: aim.x - left, y0: line - r.top, y1: aim.y - r.top, dur: travelTime(view.M, a, b, m.ride), ease: curve(m.easeRide), w, h, end: () => { if (railGo === me) endRailGo(); } });
  return true;
}
// 끝: 마지막 역에서 물러나면 그 지도가 결과 화면 맨 위의 카드로 앉음
function railLeave() {
  const key = railStop();
  if (!railOn() || !key) return null;
  const p = { w: 200, h: 90 }, aim = railAim(p);
  return { key, aim, p };
}
function railOutro(from) {
  const real = $('#res-rail .rail-card'), svg = real && real.querySelector('.rail-svg'), m = mv();
  if (!from || !canAnimate(real) || !svg || !svg.getClientRects().length) return;
  if (m.reduce) { enterAnim(real, { dur: m.move }); return; }
  endRailZoom();
  railSettle('#result');
  const r = real.getBoundingClientRect(), g = svg.getBoundingClientRect(), v = real._view, i = Math.max(0, real._keys.indexOf(from.key));
  const M = { ...v.M, k: v.M.k * Math.min(g.width / svg.viewBox.baseVal.width, g.height / svg.viewBox.baseVal.height), near: { sx: innerWidth, sy: innerHeight * .7, e: innerWidth / 2 }, pills: v.M.pills.slice() };
  if (from.aim.s === 1) M.pills[i] = { ...M.pills[i], w: from.p.w, h: from.p.h };
  const box = el('div', 'rail-zoom out'), cv = el('canvas'), me = (railZoom = { box });
  box.setAttribute('aria-hidden', 'true');
  box.append(cv);
  document.body.append(box);
  $('#res-rail').classList.add('landing');
  me.film = flyOut(cv, { ...v, M }, i, { from: from.aim, mapAt: [g.left + g.width / 2, g.top + g.height / 2], card: { left: r.left, top: r.top, width: r.width, height: r.height, r: parseFloat(getComputedStyle(real).borderRadius) || 0 }, dur: m.railZoom, ease: curve(m.easeRide), w: innerWidth, h: innerHeight, end: () => { if (railZoom === me) endRailZoom(); } });
}

// 카드에 넣는 지도: 단어가 다 적혀 있음. 줄이 적으면 낮게
function railPicture(c, w, hMax) {
  const keys = c.k.split('\n'), v = railView(keys, c.r, { open: true, box: { w: w - 16, h: hMax - 36 }, kMax: .5 }), H = Math.max(...v.M.pills.map(p => p.h));
  const h = Math.round(Math.max(96, ((v.M.rows - 1) * v.M.far.sy + H) * v.M.k + 40));
  return { svg: railSvg(v.M, c.r, w, h), view: v, keys };
}
// 결과 화면 카드의 [폭, 지도 최대 높이]. 가로 화면은 왼쪽 칸을 다 씀 (style.css '노선 카드' .res-rail)
const railLand = () => innerWidth >= 1000 && innerWidth > innerHeight;
const railResSize = () => (railLand() ? [Math.min(innerWidth, 1240) - 56 - 24 - 400, innerHeight - 250] : [Math.min(innerWidth, 760) - (innerWidth < 700 ? 32 : 56), innerWidth < 700 ? 220 : 380]);
// 카드 한 장 (결과 화면 · 진도 탭 '노선 카드'가 같이 씀)
function railCardEl(c, w = 320, h = 220) {
  const n = c.r.length, again = c.r.split('2').length - 1;
  const b = el('button', `rail-card ${c.m}`), foot = el('span', 'rail-foot'), d = dateStr(new Date(c.t));
  b.type = 'button';
  const pic = railPicture(c, w, h);
  b.innerHTML = pic.svg;
  foot.append(el('b', null, c.l || '학습'), el('span', null, `${shortDay(d)} · ${n}역`));
  b.append(foot);
  Object.assign(b, { _view: pic.view, _keys: pic.keys });
  b.setAttribute('aria-label', `${fmtDay(d)} ${c.l} 노선 카드. 역 ${n}개, 바로 ${n - again}, 다시 ${again}. 눌러서 기록 보기`);
  b.addEventListener('click', () => openRailCard(c, b));
  return b;
}
function renderRailCards(cards) {
  const box = $('#rail-cards');
  box.hidden = !cards;
  if (!cards) { box.replaceChildren(); box._sig = ''; return; }
  const sig = cards.map(c => `${c.id}.${c.t}`).join();
  if (box._sig === sig && box.childNodes.length) return; // 그대로면 다시 안 그림 (300장까지 있음)
  box._sig = sig;
  box.replaceChildren(...(cards.length ? cards.map(c => railCardEl(c)) : [el('div', 'rail-empty', '학습을 끝내면 그날의 노선도가 카드로 모여요')]));
}
// 카드를 누르면 그 학습 기록: 노선도와, 역마다 단어. 역을 누르면 뜻과 예문
function openRailCard(c, from) {
  const d = $('#railbox'), body = $('#railbox-body'), prev = document.activeElement, day = dateStr(new Date(c.t));
  const keys = c.k.split('\n'), again = c.r.split('2').length - 1;
  $('#railbox-title').textContent = c.l || '학습';
  const map = el('div', `rail-map ${c.m}`), line = el('p', 'sched-line'), list = el('div', `rail-list ${c.m}`);
  map.innerHTML = railPicture(c, ...(railLand() ? [500, innerHeight - 260] : [340, 420])).svg;
  line.textContent = `${fmtDay(day)} · ${/^[we]:/.test(c.k) ? '단어 · 예문 문제' : c.m === 'w' ? '단어 모드' : '예문 모드'}`;
  const sum = el('div', 'rail-sum');
  sum.append(el('span', 'k1', `바로 ${keys.length - again}`), el('span', 'k2', `다시 ${again}`));
  keys.forEach((k, i) => {
    const p = parseSweepKey(k), w = byId.get(p.id), row = el('div', 'rail-row' + (c.r[i] === '2' ? ' again' : '')), b = el('button', 'rail-stop');
    b.type = 'button';
    b.append(el('b', null, w ? w.word : '지운 단어'));
    if (p.m) b.append(el('span', null, p.m === 'w' ? '단어 문제' : '예문 문제'));
    if (c.r[i] === '2') b.append(el('span', 'tag2', '다시'));
    row.append(b);
    if (w) {
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', () => {
        let more = row.querySelector('.rail-more');
        if (!more) {
          more = el('div', 'rail-more');
          more.hidden = true;
          more.append(el('div', 'rail-mean', formatMeaning(w.meaning)));
          for (const [en, ko] of [[w.ex1, w.ex1ko], [w.ex2, w.ex2ko]]) if (en) { more.append(el('p', 'en', en)); if (ko) more.append(el('p', 'ko', ko)); }
          row.append(more);
        }
        more.hidden = !more.hidden;
        b.setAttribute('aria-expanded', String(!more.hidden));
        if (!more.hidden) enterAnim(more, { y: -mv().rise });
      });
    } else b.disabled = true;
    list.append(row);
  });
  body.replaceChildren(map, line, sum, list);
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); } };
  const close = () => { d.hidden = true; d.onclick = $('#railbox-close').onclick = null; document.removeEventListener('keydown', key, true); if (prev && prev.focus) prev.focus({ preventScroll: true }); };
  const done = () => { close(); modalDone(() => {}); };
  d.hidden = false;
  modalOpen(close);
  $('#railbox-close').onclick = done;
  d.onclick = e => { if (e.target === d) done(); };
  document.addEventListener('keydown', key, true);
  $('#railbox-close').focus({ preventScroll: true });
  // 누른 카드가 그대로 커지는 것처럼: 창을 그 카드 자리·크기에서 시작
  const card = d.firstElementChild, m = mv();
  card.scrollTop = 0;
  if (from && !m.reduce && canAnimate(card)) {
    const a = from.getBoundingClientRect(), z = card.getBoundingClientRect(), k = a.width / z.width;
    card.animate([{ transform: `translate(${a.left - z.left}px, ${a.top - z.top}px) scale(${k})`, transformOrigin: '0 0', opacity: .4 }, { opacity: 1, offset: .4 }, { transform: 'none', transformOrigin: '0 0', opacity: 1 }], { duration: m.move, easing: m.ease });
  }
}

// ---------- 앞 문제 다시 보기 (← 키, 설정 > 단축키) ----------
// 습관처럼 Enter를 눌러 넘어갔을 때 바로 앞 문제의 정답 시트를 다시 봄 (2026-11-30 사용자 요청).
// 한 문제 앞까지만, 보기만: 다시 풀거나 채점·기록이 바뀌지 않음. Enter·→·계속하기를 누르면 보던 문제로 돌아감
let prevQ = null; // { s: 학습, q: 바로 앞에 푼 문제 }
let backFrom = null; // 앞 문제를 보는 중이면 { s: 학습, q: 돌아갈 문제 }
// 답한 문제의 선지 모습(누른 보기·정답 표시, 폰 2×2)을 그대로 남김. 예문·정답 시트는 q로 다시 그림
function keepView(x) {
  const actions = $('#q-actions');
  x.view = { kids: [...actions.childNodes], cls: actions.className, data: { ...actions.dataset }, phone: $('#quiz').classList.contains('phone-choices') };
  return x;
}
// 화면의 '앞 문제' 버튼 (← 키가 없는 폰·태블릿용, 2026-12-02 사용자 요청): 문제를 푸는 중이고 앞 문제가 있을 때만.
// 문제를 그리거나 답할 때마다 부르는 quizProgress에서 같이 정함
function showBackBtn() {
  $('#btn-qback').hidden = !(session && q && !q.answered && !backFrom && prevQ && prevQ.s === session && prevQ.q !== q);
}
function goBack() {
  if (!session || current !== 'quiz' || !q || (backFrom && backFrom.s === session)) return false;
  if (!prevQ || prevQ.s !== session || prevQ.q === q) return false;
  // 푸는 중이던 문제는 돌아올 때 새로 그리므로, 힌트를 봤거나 답을 쓰던 중이면 안 감 (쓴 것·힌트가 없어지지 않게)
  if (!q.answered && (q.usedHint || q.letterHint || (q.typing && q.typing.get && q.typing.get()))) { toast('푸는 중엔 앞 문제로 못 가요'); return true; }
  if (window.speechSynthesis) speechSynthesis.cancel();
  const cur = q.answered ? keepView(q) : q;
  const was = rideFrom();
  backFrom = { s: session, q: cur };
  drawAnswered(prevQ.q);
  $('#quiz').classList.add('looking-back');
  $('#q-back').hidden = false;
  $('#btn-next').textContent = '지금 문제로';
  window.scrollTo(0, 0);
  enterQuestion(true, was);
  return true;
}
function endBack() {
  backFrom = null;
  $('#quiz').classList.remove('looking-back');
  $('#q-back').hidden = true;
  $('#btn-next').textContent = '계속하기';
}
function backToNow() {
  const cur = backFrom && backFrom.q, was = rideFrom();
  endBack();
  if (window.speechSynthesis) speechSynthesis.cancel();
  // 답하기 전이던 문제는 처음 모습으로 (4지선다 보기는 session.opts, 유반의어 문제는 synKept로 같게)
  if (cur && cur.answered) drawAnswered(cur); else renderQuestion();
  window.scrollTo(0, 0);
  enterQuestion(false, was);
}
// 답한 문제를 답한 직후 모습으로 다시 그림 (소리·진동·자동 발음 없이)
function drawAnswered(x) {
  q = x;
  kb = null;
  const w = x.w, actions = $('#q-actions'), quiz = $('#quiz');
  unpinChoices();
  hideCoach();
  quiz.classList.remove('kb-mode', 'ko-kb', 'phone-choices');
  quizProgress();
  $('#q-day').textContent = dayTag(w);
  $('#q-again').hidden = true;
  const mEl = $('#q-meaning');
  mEl.hidden = true;
  if (x.syn) {
    const kt = $('#q-kind');
    kt.hidden = false;
    kt.className = `tag kind-tag ${x.syn.kind}`;
    kt.textContent = SYN_LABEL[x.syn.kind];
  } else {
    showQKind(x.m);
    // 예문 문제에서 뜻을 늘 보이게 했으면 그대로 (renderQuestion과 같게)
    const noBlank = !(x.b1 && x.b1.ok) && !(x.b2 && x.b2.ok);
    if (!qWord() && (settings.showMeaning || noBlank)) { mEl.textContent = meaningText(w); mEl.hidden = !mEl.textContent; }
  }
  const v = x.view || { kids: [], cls: 'quiz-actions', data: {}, phone: false };
  actions.replaceChildren(...v.kids);
  actions.className = v.cls;
  for (const k of Object.keys(actions.dataset)) delete actions.dataset[k];
  Object.assign(actions.dataset, v.data);
  if (v.phone) quiz.classList.add('phone-choices');
  quietFb = true;
  try {
    if (x.syn) showSynFeedback(x.fbCorrect, x.fbGiven, x.fbKind, x.fbLabel);
    else showFeedback(x.fbCorrect, x.fbGiven, x.fbKind, x.fbLabel);
  } finally { quietFb = false; }
}

// 학습을 끝내면 AI 에이전트가 결과를 보고 한마디 (틀린 단어가 있으면 하나 골라 외우는 요령). AI가 꺼져 있으면 안 보임
// 다 맞혔으면 짚어 줄 단어가 없어서 AI를 부르지 않고 캐릭터 말투의 칭찬을 앱이 씀 (토큰 아끼기)
const ALL_RIGHT = {
  cat: '하나도 안 틀렸네요. …뭐, 이 정도는 해야죠. 잘했어요.',
  hamster: '전부 맞혔어요! 오늘 씨앗 주머니가 꽉 찼어요!',
  owl: '모두 맞혔군요. 이렇게 떠오르는 단어는 복습 때도 잘 남아요.',
  slime: '다 맞혔어요~ 말랑말랑 기분 좋아요. 이대로 천천히 가요.',
  drop: '하나도 안 틀렸어요! 와, 이건 튀어야 해요.',
};
let resultSeq = 0;
function resultComment(s, wrong) {
  const box = $('#res-say');
  box.hidden = true;
  box.classList.remove('wait');
  const seq = ++resultSeq;
  if (!settings.coach || !aiCoachOnline() || s.mode === 'syn') return;
  if (!wrong.length) {
    box.textContent = ALL_RIGHT[coachChar()] || ALL_RIGHT.cat;
    box.hidden = false;
    return;
  }
  const lines = [`방금 한 학습: ${s.label}, ${s.total}단어`];
  if (wrong.length) {
    lines.push(`틀렸거나 힌트를 본 단어 ${wrong.length}개:`);
    for (const id of wrong.slice(0, 6)) { const w = byId.get(id); lines.push(`- ${w.word}: ${w.meaning}`); }
  } else lines.push('하나도 안 틀리고 다 맞힘');
  const f = flowState();
  lines.push(f.stage === 'review' ? `다음 할 일: 오늘의 복습 ${f.rv.left.length}개` : f.stage === 'learn' ? `다음 할 일: 새 단어 ${f.plan.fresh.length}개` : '오늘 몫(새 단어·복습)을 다 끝냄');
  if (settings.exam > dateStr()) lines.push(`시험까지 ${daysBetween(dateStr(), settings.exam)}일`);
  box.textContent = '…';
  box.classList.add('wait');
  box.hidden = false;
  aiCoachResult({ char: coachChar(), facts: lines.join('\n') }).then(r => {
    if (seq !== resultSeq || current !== 'result') return;
    box.classList.remove('wait');
    if (!r) { box.hidden = true; return; }
    box.textContent = r.text;
    putCoach($('#res-buddy'), r.mood);
  });
}

function finishSession() {
  const s = session;
  const from = railLeave(), card = keepRailCard(s);
  logAct({ ev: 'end', sid: sessId(s), label: s.label, total: s.total });
  sync.now();
  session = null;
  if (!s.noSave) saveSession();
  $('#feedback').hidden = true;
  // 총정리는 문제('w:id'·'e:id')로 세고, 틀린 단어 목록은 단어로 (단어 문제·예문 문제를 둘 다 틀려도 한 번)
  const wrongKeys = [...new Set([...s.wrong, ...(s.hinted || [])])].filter(k => byId.has(itemOf(k).id));
  const wrong = [...new Set(wrongKeys.map(k => itemOf(k).id))];
  // 에이전트가 먼저 제안: 다음에 에이전트 화면을 열면 '틀린 N개 형광펜 칠해 둘까요?' (유반의어·형광펜 테스트는 빼고, 두 개부터)
  if (settings.coach && !['syn', 'unknown'].includes(s.mode) && wrong.filter(id => !isUnknown(id)).length >= 2) save(OFFER_KEY, { t: Date.now(), ids: wrong.slice(0, 30), label: s.label });
  $('#res-title').textContent = `${s.label} 끝`;
  const railBox = $('#res-rail');
  railBox.hidden = !card;
  railBox.replaceChildren(...(card ? [railCardEl(card, ...railResSize())] : []));
  $('#res-detail').textContent = '';
  if (s.both && s.mode === 'review') {
    const wn = wrongKeys.filter(k => itemOf(k).m === 'w').length;
    $('#res-detail').textContent = `단어 문제 ${wn}개 · 예문 문제 ${wrongKeys.length - wn}개를 틀렸거나 힌트를 봤어요.` + (inSweep() && settings.exam ? ` 시험까지 ${daysBetween(dateStr(), settings.exam)}일!` : '');
    if (!wrongKeys.length) $('#res-detail').textContent = inSweep() && settings.exam ? `시험까지 ${daysBetween(dateStr(), settings.exam)}일!` : '';
  }
  $('#res-total').textContent = s.total;
  $('#res-ok').textContent = Math.max(0, s.total - wrongKeys.length);
  $('#res-bad').textContent = wrongKeys.length;
  const rk = $('#res-buddy');
  rk.hidden = !settings.coach;
  if (settings.coach) putCoach(rk, wrong.length ? 'normal' : 'cheer', wrong.length ? '' : 'hops');
  resultComment(s, wrong);
  $('#res-wrong-label').textContent = wrong.length ? '한 번씩만 더 보고 가요' : '';
  const list = $('#res-wrong');
  list.innerHTML = '';
  if (!wrong.length) list.appendChild(el('div', 'card center muted', '틀린 단어 없이 다 맞혔어요 👏'));
  const view = bookView();
  // 단어장처럼 카드 하나에 줄로 (누르면 예문이 펼쳐짐)
  const group = el('div', 'day-group');
  for (const id of wrong) group.appendChild(wordItem(byId.get(id), view));
  if (wrong.length) list.appendChild(group);
  // 틀린 게 있으면 그 단어만 한 번 더, 없으면 다음 할 일(오늘의 복습 · 더 하기)로
  const again = $('#btn-res-again');
  const f = flowState();
  const nextStep = f.stage === 'review' ? [f.rv.both ? '총정리 이어서 하기' : '오늘의 복습 하기', () => startSession('review', null, { part: f.rv.both ? 'sweep' : '' })]
    : f.stage === 'due' ? [`복습 ${f.rv.dueLeft.length}개 하기`, () => startSession('review', null, { part: 'due' })] : null;
  if (s.mode === 'syn') {
    // 유반의어: 틀린 단어만 다시, 다 맞혔으면 같은 DAY를 새 문제로 한 번 더 (기록엔 영향 없음)
    $('#res-detail').textContent = `${s.total}단어를 다 풀었어요. 학습 기록에는 남지 않아요.`;
    again.textContent = wrong.length ? '틀린 단어 다시 풀기' : '한 번 더';
    again.onclick = () => startSynSession(s.synDay, wrong.length ? wrong.map(id => byId.get(id)) : null);
  } else if (wrong.length && s.both) {
    again.textContent = '틀린 문제 다시 풀기';
    again.onclick = () => startSession('retry', null, { keys: wrongKeys });
  } else if (wrong.length) {
    again.textContent = '틀린 단어 다시 풀기';
    again.onclick = () => startSession('retry', wrong.map(id => byId.get(id)), { mixed: reviewSession(s) });
  } else if (nextStep) {
    [again.textContent, again.onclick] = nextStep;
  } else {
    again.textContent = '홈으로';
    again.onclick = () => goHome();
  }
  $('#btn-res-home').hidden = again.textContent === '홈으로'; // 같은 버튼이 두 개 나오지 않게
  show('result', false);
  if (card) railOutro(from);
  railCrowd(s.done.length);
}

// ---------- 단어장 ----------
let listFilter = 'all';
let bookQuery = ''; // 단어장 검색어 (있으면 고른 DAY와 상관없이 전체에서 찾음)
// 단어장 기록은 예문·단어 두 모드를 합쳐서: 틀린 횟수는 더하고, 단계는 더 높은 쪽, 마지막에 틀렸으면(어느 모드든) 오답
function bookView() {
  const o = otherProgress().stats;
  return id => {
    const a = stats[id], b = o[id] && !o[id].del ? normalizeStat(o[id]) : null;
    return {
      seen: !!(a || b),
      w: ((a && a.w) || 0) + ((b && b.w) || 0),
      st: Math.max((a && a.st) || 0, (b && b.st) || 0),
      wrong: isWrongRaw(a) || isWrongRaw(b),
      g: !!((a && a.g) || (b && b.g)), // 졸업 (어느 모드든)
    };
  };
}

function markBtn(id, onChange) {
  const b = el('button', 'mark-btn' + (isUnknown(id) ? ' on' : ''));
  b.innerHTML = ICON.mark;
  b.setAttribute('aria-label', '형광펜');
  b.setAttribute('aria-pressed', isUnknown(id));
  b.addEventListener('click', e => {
    e.stopPropagation();
    const on = toggleUnknown(id);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
    const item = b.closest('.item');
    if (item) item.classList.toggle('hl', on);
    if (onChange) onChange(on);
  });
  return b;
}

// book: 단어장에서 그릴 때 그 단어장(BOOK_CSV 또는 내 단어장 id), date: 내 단어장에서 이 줄의 날짜, dates: 그 단어장에 올린 날들
//  unit: 권·주차·DAY 단어장에서 이 줄의 자리 ('1-2-3'). 짝 DAY(1·2) 안에서 어느 DAY인지 작게
function wordItem(w, view = bookView(), onMark, { book = '', date = '', dates = null, unit = '' } = {}) {
  const s = view(w.id);
  const { syn, ant, rest } = synAnt(w.extras);
  const item = el('div', 'item' + (isUnknown(w.id) ? ' hl' : ''));
  const head = el('div', 'item-head');
  const main = el('div', 'item-main');
  const top = el('div');
  top.appendChild(el('span', 'w', w.word));
  // 작은 표시: 내 단어(단어장 밖에서 볼 때) · 독해에서 막힌 횟수(책에선 마지막 날도) · 단어책 단어의 파생어 · 지난 바퀴에 틀린 횟수
  //  내 단어장 안: 책에도 있는 단어는 'DAY n', 이 단어장의 다른 날에도 올렸으면 '처음 12/5' · '12/7에 또'
  const h = hitOf(w.id), n = w.my ? w.n : h ? h.n : 0, pw = !w.my && myStore.round && myStore.round.w && myStore.round.w[w.id];
  const of = w.of && byId.get(w.of);
  const inMine = !!book && book !== BOOK_CSV;
  const again = inMine && date && dates && dates.length > 1
    ? (dates[0] < date ? `처음 ${shortDay(dates[0])}` : `${shortDay(dates.find(d => d > date))}에 또`) : '';
  const tags = inMine
    ? [unit ? `DAY ${unitParts(unit).d}` : '', !w.my ? (unit ? `${csvBookName()} DAY ${w.day}` : `DAY ${w.day}`) : '', again, of ? `${of.word}의 파생어` : '']
    : w.my
      ? ['내 단어', n > 1 ? `독해 ×${n}` : '', of ? `${of.word}의 파생어` : '']
      : [n ? `${n > 1 ? `독해 ×${n}` : '독해'}${book && h.d ? ` · ${shortDay(h.d)}` : ''}` : '', pw ? `지난 바퀴 ${pw}번 틀림` : ''];
  for (const t of tags.filter(Boolean)) top.appendChild(el('span', 'w-tag', t));
  main.append(top, el('div', 'm', [w.pos, w.meaning].filter(Boolean).join(' ')));
  // 유의어(초록) · 반의어(빨강)
  if (syn || ant) {
    const rel = el('div', 'rel');
    if (syn) { const x = el('span', 'syn'); x.append(el('b', null, '유'), syn); rel.appendChild(x); }
    if (ant) { const x = el('span', 'ant'); x.append(el('b', null, '반'), ant); rel.appendChild(x); }
    main.appendChild(rel);
  }
  // 상태: 새 단어 · 틀림 n(다시 볼 단어) · 암기 완료 · n단계 (예전의 점 네 개 대신 글자로)
  const [stTxt, stCls] = !s.seen ? [w.my && w.note ? '노트에만' : '새 단어', ''] : s.wrong ? [`틀림 ${s.w || 1}`, 'bad'] : s.g ? ['졸업', 'ok'] : s.st >= maxStage() ? ['암기 완료', 'ok'] : [`${s.st}단계`, ''];
  const stEl = el('span', 'w-state' + (stCls ? ' ' + stCls : ''), stTxt);
  stEl.style.setProperty('--v', s.seen ? Math.min(1, (s.g ? 1 : s.st / maxStage()) || 0).toFixed(3) : 0); // 디자인 '사전'의 작은 반원
  if (s.seen) stEl.title = `복습 단계 ${s.st}/${maxStage()}` + (s.w ? ` · 틀린 횟수 ${s.w}` : '');
  head.append(main, stEl, markBtn(w.id, onMark), speakBtn(w.word));
  item.appendChild(head);
  item.addEventListener('click', () => {
    if (item.classList.toggle('open')) {
      const det = el('div', 'detail');
      [[w.ex1, w.ex1ko], [w.ex2, w.ex2ko]].forEach(([en, ko], i) => {
        if (!en) return;
        const b = makeBlanks(en, w.blank, w.word);
        det.appendChild(sentenceCard(b, ko, i + 1, true, false, w, i ? w.ex2src : w.ex1src));
      });
      for (const [k, v] of rest) {
        const d = el('div', 'muted');
        d.textContent = `${k}: ${v}`;
        det.appendChild(d);
      }
      if (w.my) det.appendChild(myItemActs(w, inMine ? book : ''));
      else if (inMine) det.appendChild(hitItemActs(w, book));
      item.appendChild(det);
    } else { const d = item.querySelector('.detail'); if (d) d.remove(); }
  });
  return item;
}

// 내 단어장에서 펼친 책 단어(독해): 이 단어장에서 빼기 (책 카드와 진도는 그대로, 다른 데 없으면 '독해' 표시와 지문 예문이 빠짐)
function hitItemActs(w, book) {
  const box = el('div', 'row my-acts');
  const out = el('button', 'btn ghost small', '이 단어장에서 빼기');
  out.addEventListener('click', async e => {
    e.stopPropagation();
    if (!(await ask({ title: `${w.word}을(를) '${bookName(book)}'에서 뺄까요?`, body: `${csvBookName()} DAY ${w.day}의 카드와 진도는 그대로예요.`, ok: '빼기' }))) return;
    saveMy(removeFromBook(myStore, { bookId: w.id }, book).store);
    renderList();
    toast(`${w.word}을(를) 이 단어장에서 뺐어요`);
  });
  box.appendChild(out);
  return box;
}
// 내 단어 펼친 곳: (아직 안 배운 것) 먼저 배우기 · 노트에만 ↔ 카드로 / 뜻 고치기 · 지우기 (기기끼리 맞춰짐)
//  book: 내 단어장 안에서 펼쳤으면 그 단어장. 다른 단어장에도 있으면 '지우기' 대신 '이 단어장에서 빼기'(카드·진도는 그대로)
function myItemActs(w, book = '') {
  const wrap = el('div');
  if (!stats[w.id]) {
    const q = el('div', 'row two my-acts');
    const first = el('button', 'btn ghost small', '먼저 배우기'), card = el('button', 'btn ghost small', w.note ? '카드로 만들기' : '노트에만 두기');
    first.addEventListener('click', e => {
      e.stopPropagation();
      saveMy(editMy(myStore, w.key, { pr: Date.now(), nc: 0 }));
      renderList();
      toast(`${w.word}을(를) 다음 학습에 먼저 배워요`);
    });
    card.addEventListener('click', e => {
      e.stopPropagation();
      saveMy(editMy(myStore, w.key, { nc: w.note ? 0 : 1 }));
      renderList();
      toast(w.note ? `${w.word}을(를) 카드로 만들었어요 · 오늘의 학습에 나와요` : `${w.word}은(는) 노트에만 둬요 · 학습·복습엔 안 나와요`);
    });
    q.append(first, card);
    wrap.appendChild(q);
  }
  const box = el('div', 'row two my-acts');
  wrap.appendChild(box);
  const edit = el('button', 'btn ghost small', '뜻 고치기'), del = el('button', 'btn ghost small danger-text', '지우기');
  edit.addEventListener('click', e => {
    e.stopPropagation();
    const v = window.prompt(`${w.word}의 뜻`, w.meaning);
    if (v == null || !v.trim() || v.trim() === w.meaning) return;
    saveMy(editMy(myStore, w.key, { m: v.trim() }));
    renderList();
  });
  const shared = book && Object.keys(w.books || {}).filter(b => b !== book).length > 0;
  if (shared) del.textContent = '이 단어장에서 빼기';
  del.addEventListener('click', async e => {
    e.stopPropagation();
    if (shared) {
      const others = Object.keys(w.books).filter(b => b !== book).map(bookName).join(', ');
      if (!(await ask({ title: `${w.word}을(를) '${bookName(book)}'에서 뺄까요?`, body: `${others}에도 있어서 카드와 진도는 그대로예요.`, ok: '빼기' }))) return;
      saveMy(removeFromBook(myStore, { key: w.key }, book).store);
      renderList();
      toast(`${w.word}을(를) 이 단어장에서 뺐어요`);
      return;
    }
    if (!(await ask({ title: `${w.word}을(를) 내 단어에서 지울까요?`, body: '예문·단어 모드의 이 단어 진도도 같이 지워져요.' + (sync.enabled ? ' 동기화된 다른 기기에서도 지워져요.' : ''), ok: '지우기', danger: true }))) return;
    const now = Date.now();
    delete stats[w.id]; tombs[w.id] = { del: 1, s: now }; saveStats();
    const os = load(OTHER_P + 'stats.v1', {});
    if (os[w.id]) { os[w.id] = { del: 1, s: now }; save(OTHER_P + 'stats.v1', os); }
    saveMy(deleteMy(myStore, w.key, now));
    renderList();
    toast(`${w.word}을(를) 지웠어요`);
  });
  box.append(edit, del);
  return wrap;
}

// 그 DAY 단어들의 학습 기록(이 모드)을 지움. 동기화돼도 되살아나지 않게 지운 표시를 남김. 형광펜은 그대로
// 그 DAY에 기록이 있는지 (예문·단어 모드 어느 쪽이든)
function dayHasRecords(d) {
  const o = otherProgress().stats;
  return dayWords(d).some(w => stats[w.id] || (o[w.id] && !o[w.id].del));
}
// 그 DAY 단어들의 학습 기록을 예문·단어 두 모드 모두 지움. 동기화돼도 되살아나지 않게 지운 표시를 남김. 형광펜은 그대로
// 단어 기록을 지움 (두 모드, 다른 기기에서도 지워지게 지운 표시를 남김)
function wipeIds(mine, theirs, now) {
  for (const id of mine) { delete stats[id]; tombs[id] = { del: 1, s: now }; }
  saveStats();
  if (theirs.length) {
    const os = load(OTHER_P + 'stats.v1', {});
    for (const id of theirs) os[id] = { del: 1, s: now };
    save(OTHER_P + 'stats.v1', os);
    dropOtherMemo();
  }
  // 오늘의 복습 목록에서도 빼기
  const day = loadDay();
  if (Array.isArray(day.review)) { day.review = day.review.filter(id => !mine.includes(id)); save(KEY.day, day); }
  sync.soon();
}
async function deleteDayRecords(d) {
  const dw = dayWords(d);
  const o = otherProgress().stats;
  const mine = dw.filter(w => stats[w.id]).map(w => w.id);
  const theirs = dw.filter(w => o[w.id] && !o[w.id].del).map(w => w.id);
  const n = new Set([...mine, ...theirs]).size;
  if (!n) { toast(`DAY ${d}에는 지울 기록이 없어요`); return; }
  if (!(await ask({
    title: `DAY ${d} 기록을 지울까요?`,
    body: `예문·단어 모드에서 DAY ${d} 단어 ${n}개의 학습 기록(맞힌·틀린 횟수, 복습 일정)이 지워져요.` + (sync.enabled ? ' 동기화된 다른 기기에서도 지워져요.' : '') + '\n형광펜 표시는 그대로예요. 지운 기록은 되돌릴 수 없어요.',
    ok: '지우기', danger: true,
  }))) return;
  wipeIds(mine, theirs, Date.now());
  if (current === 'list') renderList(); else renderHome();
  toast(`DAY ${d} 기록을 지웠어요`);
}

// ---------- 단어장 고르기 (책 · 내 단어장) ----------
// 'csv' = GitHub에 올린 책(능률보카 수능 고난도 등, DAY별로 봄) · 그 밖엔 학생이 만든 내 단어장 id(올린 날짜별로 봄).
// 마지막으로 본 단어장은 기기마다 기억(ui.book). 같은 단어는 카드 하나라 여러 단어장에 보여도 진도는 하나
const curBook = () => (ui.book && ui.book !== BOOK_CSV && myBookList().some(b => b.id === ui.book) ? ui.book : BOOK_CSV);
const inMyBook = () => curBook() !== BOOK_CSV;
function setBook(id, { keepQuery = false, dates = null, vols = null } = {}) {
  ui.book = id;
  if (dates && id !== BOOK_CSV) ui.bookSel = { ...(ui.bookSel || {}), [id]: dates };
  if (vols && id !== BOOK_CSV) ui.bookVol = { ...(ui.bookVol || {}), [id]: vols };
  save(UI_KEY, ui);
  bookOnly = null;
  if (!keepQuery) { bookQuery = ''; $('#book-search').value = ''; }
  renderList(true);
}
// 내 단어장 안의 단어와 그 단어장에 올린 날들: 새로 만든 내 단어 + 또 적은 단어책 단어(독해. 카드는 단어책 카드 그대로)
//  units: 권·주차·DAY로 나눠 보는 단어장이면 그 단어가 든 곳 ['1-2-3', …] (없으면 [])
function myBookItems(id) {
  const out = [];
  for (const w of myWords) { const ds = (w.books || {})[id]; if (ds && ds.length) out.push({ w, dates: ds, units: (w.units || {})[id] || [] }); }
  for (const [bid, h] of Object.entries(myStore.hit || {})) {
    const ds = bookDates(h)[id], w = byId.get(bid);
    if (ds && ds.length && w && !w.my) out.push({ w, dates: ds, units: bookUnits(h)[id] || [] });
  }
  return out;
}
// ---------- 권 · 주차 · DAY로 보는 내 단어장 (단어책 페이지를 올린 단어장. 예: 이명학 수능루틴) ----------
// 권·주차·DAY가 든 단어가 하나라도 있으면 날짜 대신 권 칩으로 고르고, 목록은 주차마다 얇은 선 · DAY 1·2처럼 둘씩 묶어 보여 줌
// 권 없이(날짜로) 올린 단어는 '그 밖'(0)에
const isUnitBook = (id = curBook()) => !!id && id !== BOOK_CSV && myBookItems(id).some(x => x.units.length);
const volOf = u => (u ? unitParts(u).v : 0);
const itemVols = x => (x.units.length ? [...new Set(x.units.map(volOf))] : [0]);
const myBookVols = id => [...new Set(myBookItems(id).flatMap(itemVols))].sort((a, b) => (a || 999) - (b || 999));
const volLabel = v => (v ? `${v}권` : '그 밖');
function bookVolSel(id = curBook()) {
  const all = myBookVols(id), saved = ui.bookVol && ui.bookVol[id];
  return new Set(Array.isArray(saved) ? saved.filter(v => all.includes(v)) : all);
}
function setBookVols(set) {
  const id = curBook(), all = myBookVols(id);
  ui.bookVol = { ...(ui.bookVol || {}), [id]: set.size === all.length ? null : all.filter(v => set.has(v)) };
  save(UI_KEY, ui);
  renderList();
}
function bookVolLabel(sel, all) {
  const list = all.filter(v => sel.has(v));
  if (!list.length) return '권 고르기';
  if (list.length === all.length && all.length > 1) return '전체 권';
  return list.length === 1 ? volLabel(list[0]) : `${list.length}권 골라 봄`;
}
// 이 단어장에 마지막으로 넣은 권·주차 (올리기 확인 화면의 처음 값): 이 기기에서 마지막으로 고른 것 → 단어장에서 가장 뒤의 자리
function lastUnit(id) {
  const saved = ui.unitLast && ui.unitLast[id];
  if (saved && saved.v && saved.w) return { v: saved.v, w: saved.w, d: saved.d || 0 };
  const all = myBookItems(id).flatMap(x => x.units).sort(unitCmp);
  return all.length ? unitParts(all[all.length - 1]) : null;
}
const myBookDates = id => [...new Set(myBookItems(id).flatMap(x => x.dates))].sort().reverse(); // 새것부터
// 내 단어장에서 볼 날짜 (여러 개 고르기, 기기마다). 고른 적이 없으면 전부 (새로 올린 날도 저절로 들어옴)
function bookDateSel(id = curBook()) {
  const all = myBookDates(id);
  const saved = ui.bookSel && ui.bookSel[id];
  return new Set(Array.isArray(saved) ? saved.filter(d => all.includes(d)) : all);
}
function setBookDates(set) {
  const id = curBook(), all = myBookDates(id);
  ui.bookSel = { ...(ui.bookSel || {}), [id]: set.size === all.length ? null : all.filter(d => set.has(d)) };
  save(UI_KEY, ui);
  renderList();
}
// 내 단어장 하나의 요약: 단어 수 · 올린 날 처음~마지막
function myBookSum(id) {
  const items = myBookItems(id), ds = myBookDates(id);
  const vols = isUnitBook(id) ? myBookVols(id).filter(Boolean) : [];
  const span = vols.length ? (vols.length === 1 ? `${vols[0]}권` : `${vols[0]}~${vols[vols.length - 1]}권`)
    : !ds.length ? '' : ds.length === 1 ? shortDay(ds[0]) : `${shortDay(ds[ds.length - 1])}~${shortDay(ds[0])}`;
  return { n: items.length, span };
}

// 단어장에서 볼 DAY (여러 개 고르기). 정규 학습 범위와 따로, 처음엔 학습 범위
function bookDays() {
  if (bookOnly != null && days.includes(bookOnly)) return new Set([bookOnly]);
  const saved = (settings.bookDays || []).filter(d => days.includes(d));
  if (saved.length || settings.bookDays) return new Set(saved);
  const from = Math.min(settings.from, settings.to), to = Math.max(settings.from, settings.to);
  return new Set(days.filter(d => d >= from && d <= to));
}
// 지금 단어장에서 보이는 단어 (고른 DAY·날짜 안). 형광펜 테스트도 이 안에서
function bookWords() {
  if (inMyBook() && isUnitBook()) {
    const sel = bookVolSel(), seen = new Set();
    return myBookItems(curBook()).filter(x => itemVols(x).some(v => sel.has(v)) && !seen.has(x.w.id) && seen.add(x.w.id)).map(x => x.w);
  }
  if (inMyBook()) {
    const sel = bookDateSel(), seen = new Set();
    return myBookItems(curBook()).filter(x => x.dates.some(d => sel.has(d)) && !seen.has(x.w.id) && seen.add(x.w.id)).map(x => x.w);
  }
  const sel = bookDays();
  return words.filter(w => sel.has(w.day));
}
function setBookDays(set) {
  bookOnly = null;
  settings.bookDays = days.filter(d => set.has(d));
  saveSettings();
  renderList();
}
// 'DAY ▾' 버튼 글자: 전체 · DAY 26 · DAY 26~37(이어진 범위) · DAY 3개 / 내 단어장은 전체 날짜 · 12/28 · 날짜 3개
function bookDayLabel(sel) {
  const list = days.filter(d => sel.has(d));
  if (!list.length) return 'DAY 고르기';
  if (list.length === days.length && days.length > 1) return '전체 DAY';
  if (list.length === 1) return `DAY ${list[0]}`;
  const i0 = days.indexOf(list[0]);
  return list.every((d, k) => days[i0 + k] === d) ? `DAY ${list[0]}~${list[list.length - 1]}` : `DAY ${list.length}개`;
}
function bookDateLabel(sel, all) {
  const list = all.filter(d => sel.has(d));
  if (!list.length) return '날짜 고르기';
  if (list.length === all.length && all.length > 1) return '전체 날짜';
  return list.length === 1 ? shortDay(list[0]) : `날짜 ${list.length}개`;
}
function openBookDays() {
  const box = $('#book-days'), home = [box.parentNode, box.nextSibling];
  openPickSheet(inMyBook() ? (isUnitBook() ? '볼 권' : '볼 날짜') : '볼 DAY', '여러 개 고를 수 있어요', body => {
    body.appendChild(box);
    return () => home[0].insertBefore(box, home[1]);
  });
}
function renderBookDays(scrollToSel) {
  const box = $('#book-days');
  const keep = box.scrollLeft;
  box.innerHTML = '';
  const units = inMyBook() && isUnitBook();
  box.classList.toggle('dates', inMyBook() && !units);
  // 같은 줄 누르기 규칙: 전부 켜져 있을 때 하나를 누르면 그것만 (하나만 보려고 나머지를 다 끌 필요 없게). 그 밖엔 켜고 끄기
  const chips = (all, sel, label, set, aria) => {
    const a = el('button', 'dp all' + (sel.size === all.length ? ' on' : ''), '전체');
    a.addEventListener('click', () => set(sel.size === all.length ? new Set() : new Set(all)));
    box.appendChild(a);
    let month = '';
    for (const d of all) {
      // 날짜는 고르기 창에서 달마다 묶어 보여 줌 (줄에서는 숨김)
      if (typeof d === 'string' && d.slice(0, 7) !== month) { month = d.slice(0, 7); box.appendChild(el('span', 'dp-month', `${d.slice(0, 4)}년 ${+d.slice(5, 7)}월`)); }
      const b = el('button', 'dp' + (sel.has(d) ? ' on' : ''), label(d));
      b.setAttribute('aria-label', aria(d));
      b.addEventListener('click', () => {
        if (sel.size === all.length && all.length > 1) { set(new Set([d])); return; }
        const n = new Set(sel); n.has(d) ? n.delete(d) : n.add(d); set(n);
      });
      box.appendChild(b);
    }
  };
  if (units) {
    const all = myBookVols(curBook()), sel = bookVolSel();
    $('#book-day-btn').textContent = bookVolLabel(sel, all);
    $('#book-day-btn').hidden = box.hidden = false;
    chips(all, sel, volLabel, setBookVols, v => (v ? `${v}권` : '권 없이 올린 단어'));
  } else if (inMyBook()) {
    const all = myBookDates(curBook()), sel = bookDateSel();
    $('#book-day-btn').textContent = bookDateLabel(sel, all);
    $('#book-day-btn').hidden = box.hidden = !all.length;
    if (all.length) chips(all, sel, shortDay, setBookDates, d => fmtDay(d));
  } else {
    const sel = bookDays();
    $('#book-day-btn').textContent = bookDayLabel(sel);
    $('#book-day-btn').hidden = box.hidden = false;
    chips(days, sel, String, setBookDays, d => `DAY ${d}`);
  }
  if (scrollToSel) {
    const first = box.querySelector('.dp.on:not(.all)');
    box.scrollLeft = first ? Math.max(0, first.offsetLeft - box.offsetLeft - 60) : 0;
  } else box.scrollLeft = keep;
}

// 단어장 고르기 창: 책 · 내 단어장들 (★ 주 단어장) · 새 단어장 만들기. 내 단어장은 ⋯로 이름 바꾸기·지우기
// 단어장 하나를 고르는 줄 (단어장 고르기 · 넣을 단어장 · 주 단어장 창이 같은 모양): 왼쪽 동그라미 · 이름(주 단어장이면 ★) · 아래 설명 줄 · 내 단어장은 ⋯
//  on: 지금 고른 것, onPick: 눌렀을 때, onMore: 있으면 ⋯ 버튼(이름 바꾸기·지우기)
function bookRow(id, { on = false, onPick, onMore = null } = {}) {
  const name = bookName(id);
  const r = el('div', 'book-row' + (on ? ' on' : ''));
  const pick = el('button', 'book-pick-row');
  pick.type = 'button';
  const t = el('span', 'bp-text');
  const nm = el('b', null, name);
  if (id === mainBook()) nm.appendChild(el('span', 'main-badge', '★ 주 단어장'));
  t.append(nm, el('small', null, bookSub(id)));
  pick.append(el('i', 'bp-dot'), t);
  pick.addEventListener('click', onPick);
  r.appendChild(pick);
  if (onMore) {
    const more = el('button', 'icon-btn bp-more', '⋯');
    more.type = 'button';
    more.setAttribute('aria-label', `${name} 이름 바꾸기·지우기`);
    more.addEventListener('click', onMore);
    r.appendChild(more);
  }
  return r;
}
// 단어장 설명 줄: 책 · DAY 26~50 · 1,000단어 / 내 단어장 · 11/20~11/27 · 2단어
function bookSub(id) {
  const n = num => num.toLocaleString('ko-KR');
  if (id === BOOK_CSV) return ['책', days.length ? (days.length > 1 ? `DAY ${days[0]}~${days[days.length - 1]}` : `DAY ${days[0]}`) : '', `${n(words.length)}단어`].filter(Boolean).join(' · ');
  const m = myBookSum(id);
  return ['내 단어장', m.span, `${n(m.n)}단어`].filter(Boolean).join(' · ');
}
function openBookPicker() {
  openPickSheet('단어장', '', (body, done) => {
    const list = el('div', 'book-list');
    for (const id of [BOOK_CSV, ...myBookList().map(b => b.id)]) {
      list.appendChild(bookRow(id, { on: id === curBook(), onPick: () => { done(); setBook(id); }, onMore: id === BOOK_CSV ? null : () => { done(); bookMenu(id); } }));
    }
    const add = el('button', 'btn ghost stretch book-add', '+ 새 단어장 만들기');
    add.type = 'button';
    add.addEventListener('click', async () => { done(); const id = await newMyBook(); if (id) setBook(id); });
    const tip = el('p', 'muted book-tip', '주 단어장은 학습 계획에서 바꿔요. 오늘의 학습·복습은 주 단어장 것만 나와요.');
    body.append(list, add, tip);
  });
}
// 이름 묻기 (새 단어장 · 이름 바꾸기). 비우거나 닫으면 ''
async function askName({ title, value = '', ok = '만들기', desc = '' }) {
  await modalSettled();
  return new Promise(resolve => {
    let out = '';
    openPickSheet(title, desc, (body, done) => {
      const inp = el('input', 'type-input book-name-input');
      Object.assign(inp, { type: 'text', value, maxLength: BOOK_NAME_MAX, placeholder: '예: 방학 모의고사', autocomplete: 'off' });
      const b = el('button', 'btn primary stretch', ok);
      const go = () => { out = cleanBookName(inp.value); if (out) done(); else inp.focus(); };
      b.addEventListener('click', go);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      body.append(inp, b);
      setTimeout(() => inp.focus(), 50);
      return () => resolve(out);
    });
  });
}
// 새 내 단어장 → 새 id (그만두면 ''). 처음 만들면 에이전트가 주 단어장을 물어봄
async function newMyBook(desc = '문제를 풀다 모른 단어를 모을 곳이에요. 이름은 나중에 바꿀 수 있어요.') {
  const name = await askName({ title: '새 단어장', desc });
  if (!name) return '';
  if (myBookList().some(b => b.name === name)) { toast(`'${name}' 단어장이 벌써 있어요`); return ''; }
  const first = !myBookList().length;
  const r = createBook(myStore, name);
  saveMy(r.store);
  toast(`'${name}' 단어장을 만들었어요`);
  if (first) coachAskMain();
  return r.id;
}
async function bookMenu(id) {
  await modalSettled();
  const name = bookName(id);
  const pick = await new Promise(resolve => {
    let v = '';
    openPickSheet(name, '', (body, done) => {
      const rn = el('button', 'btn secondary stretch', '이름 바꾸기'), del = el('button', 'btn ghost stretch danger-text', '단어장 지우기');
      rn.addEventListener('click', () => { v = 'rename'; done(); });
      del.addEventListener('click', () => { v = 'delete'; done(); });
      body.append(rn, del);
      return () => resolve(v);
    });
  });
  if (pick === 'rename') {
    const n = await askName({ title: '이름 바꾸기', value: name, ok: '바꾸기' });
    if (!n || n === name) return;
    if (myBookList().some(b => b.id !== id && b.name === n)) { toast(`'${n}' 단어장이 벌써 있어요`); return; }
    saveMy(renameBook(myStore, id, n));
    if (current === 'list') renderList();
    toast(`'${n}'(으)로 바꿨어요`);
  } else if (pick === 'delete') await deleteMyBook(id);
}
// 내 단어장 지우기: 그 단어장에만 있던 단어는 진도와 같이 지우고, 다른 단어장에도 있는 단어는 거기서만 뺌
async function deleteMyBook(id) {
  await modalSettled();
  const name = bookName(id);
  const preview = deleteBook(myStore, id).gone;
  const mine = preview.filter(isMyId).length, back = preview.length - mine;
  const body = [
    mine ? `이 단어장에만 있는 내 단어 ${mine}개와 그 진도가 지워져요.` : '',
    back ? `${csvBookName()}에도 있는 단어 ${back}개는 ${csvBookName()}에 그대로 남고 '독해' 표시만 빠져요.` : '',
    '다른 단어장에도 넣은 단어는 그 단어장에 남아요.',
    id === mainBook() ? `주 단어장이라 지우면 주 단어장이 ${csvBookName()}(으)로 바뀌어요.` : '',
    sync.enabled ? '다른 기기에서도 지워져요.' : '',
  ].filter(Boolean).join('\n');
  if (!(await ask({ title: `'${name}' 단어장을 지울까요?`, body, ok: '지우기', danger: true }))) return;
  const now = Date.now(), wasMain = id === mainBook();
  const r = deleteBook(myStore, id, now);
  dropStats(r.gone.filter(isMyId), now);
  saveMy(r.store);
  if (ui.book === id) { ui.book = BOOK_CSV; save(UI_KEY, ui); }
  if (current === 'list') renderList(true); else if (current === 'home' || current === 'plan') renderHome();
  toast(`'${name}' 단어장을 지웠어요`);
  if (wasMain) askBacklog(); // 주 단어장이 책으로 돌아감
}
// 단어 진도를 두 모드 모두 지움 (동기화돼도 되살아나지 않게 지운 표시)
function dropStats(ids, now = Date.now()) {
  if (!ids.length) return;
  for (const id of ids) { delete stats[id]; tombs[id] = { del: 1, s: now }; }
  saveStats();
  const os = load(OTHER_P + 'stats.v1', {});
  let ch = false;
  for (const id of ids) if (os[id] && !os[id].del) { os[id] = { del: 1, s: now }; ch = true; }
  if (ch) save(OTHER_P + 'stats.v1', os);
}

// 단어장 목록은 길어서(1000단어) 처음 몇 십 개만 바로 그리고 나머지는 화면이 멈추지 않게 조금씩 이어 그림
let listRun = 0;
const LIST_STEP = 60, LIST_MS = 6; // 나머지 줄은 한 번에 6ms어치만 (더 길면 움직임·스크롤이 끊김)
const listFirst = () => Math.ceil(innerHeight / 60) * (innerWidth >= 700 ? 2 : 1); // 첫 화면을 채울 만큼 (패드는 두 줄로 서는 디자인이 있음)
const qyHit = (w, qy) => w.word.toLowerCase().includes(qy) || w.meaning.toLowerCase().includes(qy) || w.extras.some(([, v]) => String(v).toLowerCase().includes(qy))
  || [w.ex1, w.ex2].some(x => String(x || '').toLowerCase().includes(qy));
function renderList(scrollToSel) {
  const book = curBook(), myb = book !== BOOK_CSV, unitb = myb && isUnitBook(book);
  $('#book-name').textContent = bookName(book);
  $('#book-main').hidden = book !== mainBook();
  $('#btn-book-pick').setAttribute('aria-label', `단어장: ${bookName(book)} · 다른 단어장 고르기`);
  $('#book-search').placeholder = `단어·뜻 검색 (${unitb ? '이 단어장 전체' : myb ? '이 단어장의 모든 날짜' : '전체 DAY'}에서)`;
  renderBookDays(scrollToSel);
  setSeg('#seg-filter', listFilter);
  const run = ++listRun; // 다시 그리기 시작하면 앞에서 이어 그리던 건 그만
  const box = $('#word-list');
  box.innerHTML = '';
  const view = bookView();
  const qy = bookQuery.trim().toLowerCase();
  $('#book-days').classList.toggle('dim', !!qy);
  $('#book-day-btn').classList.toggle('dim', !!qy);
  // 보여 줄 줄: { w, d } (내 단어장은 올린 날마다 한 줄씩. 다른 날 또 올린 단어는 그날마다 보여요)
  //  권·주차·DAY 단어장은 든 자리마다 한 줄 { w, u: '1-2-3' 또는 ''(권 없이 올림) }, 권 → 주차 → DAY 순 (같은 DAY 안은 올린 순서 = 책 순서)
  let rows;
  if (unitb) {
    const items = myBookItems(book), sel = bookVolSel();
    rows = qy
      ? items.filter(x => qyHit(x.w, qy)).map(x => ({ w: x.w, u: x.units[0] || '', d: '', all: null }))
      : items.flatMap(x => (x.units.length ? x.units : ['']).filter(u => sel.has(volOf(u))).map(u => ({ w: x.w, u, d: u ? '' : x.dates[x.dates.length - 1], all: null })));
    const order = r => (r.w.my ? r.w.t || 0 : (hitOf(r.w.id) || {}).t || 0);
    rows.sort((a, b) => (!a.u - !b.u) || (a.u && b.u ? unitCmp(a.u, b.u) : b.d.localeCompare(a.d)) || order(a) - order(b));
  } else if (myb) {
    const items = myBookItems(book), sel = bookDateSel();
    rows = qy
      ? items.filter(x => qyHit(x.w, qy)).map(x => ({ w: x.w, d: x.dates[x.dates.length - 1], all: x.dates }))
      : items.flatMap(x => x.dates.filter(d => sel.has(d)).map(d => ({ w: x.w, d, all: x.dates })));
    rows.sort((a, b) => b.d.localeCompare(a.d) || (b.w.t || 0) - (a.w.t || 0));
  } else {
    const sel = bookDays();
    rows = (qy ? words.filter(w => qyHit(w, qy)) : words.filter(w => sel.has(w.day))).map(w => ({ w, d: '' }));
  }
  const keepRow = ({ w }) => {
    const s = view(w.id);
    if (listFilter === 'wrong') return s.wrong;
    if (listFilter === 'new') return !s.seen;
    if (listFilter === 'done') return s.st >= maxStage() && !s.g;
    if (listFilter === 'unknown') return isUnknown(w.id);
    if (listFilter === 'read') return myb ? !w.my : !!hitOf(w.id); // 독해 = 책과 내가 올린 단어가 겹치는 것
    if (listFilter === 'grad') return s.g;
    return true;
  };
  const filtered = rows.filter(keepRow);
  // 검색: 다른 단어장에서도 찾아서 '○○에 n개'로 알려 줌 (누르면 그 단어장으로 넘어가 같은 검색)
  const other = $('#book-other');
  other.innerHTML = '';
  if (qy) {
    const hits = [];
    if (myb) { const n = words.filter(w => qyHit(w, qy)).length; if (n) hits.push([BOOK_CSV, n]); }
    for (const b of myBookList()) if (b.id !== book) { const n = myBookItems(b.id).filter(x => qyHit(x.w, qy)).length; if (n) hits.push([b.id, n]); }
    for (const [id, n] of hits) {
      const b = el('button', 'chip book-other-hit', `${bookName(id)}에 ${n}개 ›`);
      b.addEventListener('click', () => setBook(id, { keepQuery: true }));
      other.appendChild(b);
    }
  }
  other.hidden = !other.children.length;
  const noDates = myb && !myBookDates(book).length;
  // 권·주차·DAY 단어장: 주차가 바뀔 때 얇은 선 (권을 여러 개 보고 있으면 '2권 · 1주차')
  const manyVols = unitb && new Set(filtered.map(r => volOf(r.u))).size > 1;
  if (qy && !filtered.length) box.appendChild(el('div', 'card center muted', `'${bookQuery.trim()}'에 맞는 단어가 이 단어장에 없어요`));
  else if (qy) { /* 검색 결과 */ }
  else if (noDates) box.appendChild(el('div', 'card center muted', '문제를 풀다 모르는 단어를 위의 +로 올리면 여기 날짜별로 모여요'));
  else if (!rows.length) box.appendChild(el('div', 'card center muted', unitb ? '위에서 볼 권을 골라 주세요' : myb ? '위에서 볼 날짜를 골라 주세요' : '위에서 볼 DAY를 골라 주세요'));
  else if (!filtered.length) box.appendChild(el('div', 'card center muted', listFilter === 'unknown' ? '단어 옆 형광펜을 누르면 여기 모여요'
    : listFilter === 'read' ? (myb ? `${csvBookName()}에도 있는 단어를 올리면 여기 모여요` : '문제를 풀다 모른 단어를 +로 올렸는데 이 책에 있는 단어면 여기 모여요')
      : listFilter === 'grad' ? '충분히 외운 단어는 졸업해서 여기 모여요 (복습에 더 안 나와요)' : '해당하는 단어가 없어요'));
  const acts = $('#day-acts'), batch = $('#btn-book-batch');
  acts.hidden = myb || bookOnly == null;
  if (!acts.hidden) {
    $('#btn-day-study').textContent = `DAY ${bookOnly} 학습`;
    $('#btn-day-syn').disabled = !bookWords().some(hasSynAnt);
  }
  // 내 단어장: 고른 날짜의 단어 풀기 (연습이라 맞힌 건 일정에 영향 없고, 틀리면 다시 복습으로)
  const pool = myb && !qy ? bookWords() : [];
  batch.hidden = !pool.length;
  if (pool.length && unitb) {
    const all = myBookVols(book), sel = all.filter(v => bookVolSel().has(v));
    const label = sel.length === 1 ? `${volLabel(sel[0])} 단어 풀기` : sel.length === all.length ? '전체 한 바퀴' : '고른 권 단어 풀기';
    batch.textContent = `${label} (${pool.length})`;
    batch.onclick = () => startSession('batch', bookWords(), { label: `${bookName(book)} ${label.replace(' 단어 풀기', '')}` });
  } else if (pool.length) {
    const sel = [...bookDateSel()];
    const label = sel.length === 1 ? `${shortDay(sel[0])} 단어 풀기` : sel.length === myBookDates(book).length ? '전체 한 바퀴' : `고른 날짜 단어 풀기`;
    batch.textContent = `${label} (${pool.length})`;
    batch.onclick = () => startSession('batch', bookWords(), { label: sel.length === 1 ? `${fmtDay(sel[0])} 올린 단어` : `${bookName(book)} ${label}` });
  }
  const updateTest = () => {
    const n = bookWords().filter(w => isUnknown(w.id)).length;
    const b = $('#btn-unknown-test');
    // 형광펜 친 단어가 없으면 버튼을 숨겨 목록 자리를 넓힘 (형광펜 탭에서는 안내로 남김)
    b.hidden = !n && listFilter !== 'unknown';
    b.disabled = !n;
    b.textContent = n ? `형광펜 친 단어만 테스트 (${n})` : '형광펜 친 단어가 없어요';
    b.closest('.sticky-bottom').hidden = b.hidden && acts.hidden && batch.hidden;
  };
  // 책: DAY마다 제목(단어 수). 기록이 있는 DAY에만 '기록 지우기' / 내 단어장: 올린 날마다 제목(단어 수)
  const gkey = r => (unitb ? (r.u ? (({ v, w, d }) => `${v}-${w}-${d % 2 ? d : d - 1}`)(unitParts(r.u)) : `0|${r.d}`) : myb ? r.d : r.w.day);
  const count = {};
  for (const r of filtered) count[gkey(r)] = (count[gkey(r)] || 0) + 1;
  const hasRec = myb ? null : new Set(words.filter(w => view(w.id).seen).map(w => w.day));
  let lastKey = null, group = null, lastWeek = null;
  const add = r => {
    const k = gkey(r);
    if (unitb && !qy) {
      const p = r.u ? unitParts(r.u) : null, wk = p ? `${p.v}-${p.w}` : '0';
      if (wk !== lastWeek) {
        const line = el('div', 'week-head');
        line.appendChild(el('span', null, p ? (manyVols ? `${p.v}권 · ${p.w}주차` : `${p.w}주차`) : '권 없이 올린 단어'));
        box.appendChild(line);
        lastWeek = wk;
      }
    }
    if (k !== lastKey && !(myb && qy)) {
      const h = el('div', 'day-head');
      if (!myb) h.dataset.guide = guideWords(filtered.filter(x => gkey(x) === k).map(x => x.w));
      if (unitb) h.append(el('b', null, r.u ? dayPairLabel(unitParts(r.u).d) : fmtDay(r.d) || '날짜 없음'), el('span', null, `${count[k]}단어`));
      else if (myb) h.append(el('b', null, fmtDay(k) || '날짜 없음'), el('span', null, `${count[k]}단어`));
      else {
        h.append(el('b', null, `DAY ${k}`), el('span', null, `${count[k]}단어`));
        if (hasRec.has(k)) {
          const del = el('button', 'day-del', '기록 지우기');
          del.addEventListener('click', () => deleteDayRecords(k));
          h.appendChild(del);
        }
      }
      group = el('div', 'day-group');
      box.append(h, group);
      lastKey = k;
    } else if (!group) { group = el('div', 'day-group'); box.appendChild(group); }
    group.appendChild(wordItem(r.w, view, updateTest, { book, date: myb && !qy && !unitb ? r.d : '', dates: r.all || null, unit: unitb ? r.u : '' }));
  };
  let i = 0;
  const step = (n, first) => {
    if (run !== listRun) return;
    const t0 = performance.now();
    for (const end = Math.min(filtered.length, i + n); i < end && (first || performance.now() - t0 < LIST_MS); i++) add(filtered[i]);
    if (i < filtered.length) setTimeout(() => step(LIST_STEP), late());
  };
  // 화면이 들어오는 동안엔 나머지 줄을 그리지 않고 기다림: 같이 하면 갤럭시에서 움직임이 끊김 (첫 화면 몫은 listFirst로 이미 그림)
  const calmAt = performance.now() + (scrollToSel ? mv().move + 60 : 0);
  const late = () => Math.max(0, calmAt - performance.now());
  step(listFirst(), true);
  updateTest();
}

// ---------- 설정 ----------
// ---------- 계정 (아이디·비밀번호로 로그인해서 진도 맞추기, js/account.js · server/worker.js) ----------
// 이 기기에 마지막으로 로그인했던 계정. 다른 계정으로 로그인하면 이 기기 진도를 그 계정에 합칠지 물어봄(친구 폰에서 로그인했을 때 섞이지 않게)
const OWNER_KEY = 'voca.account.owner';
// 계정을 바꿀 때 지우지 않는 것: AI 키·화면 꾸미기·키보드·단어 캐시·오류 기록·서버 주소
const KEEP_LOCAL = /^voca\.(ai\.|look\.|ui\.|keys\.|csvcache\.|highlights\.|errlog\.|reports\.|account\.)/;
function hasLocalProgress() {
  const n = k => { try { return Object.keys(JSON.parse(localStorage.getItem(k) || '{}')).length; } catch { return 0; } };
  return n('voca.stats.v1') + n('voca.word.stats.v1') > 0;
}
function clearLocalProgress() {
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('voca.') && !KEEP_LOCAL.test(k)) keys.push(k); }
  keys.forEach(k => localStorage.removeItem(k));
}
// 로그인·가입·복구가 끝나서 토큰을 받았을 때: 다른 계정 진도가 이 기기에 있으면 물어보고 연결
const ALIVE_KEY = 'voca.account.alive'; // '로그인 상태 유지'를 껐을 때: 이 창(탭)이 열려 있는 동안만 (sessionStorage)
const SKIP_KEY = 'voca.account.skip';   // 처음 화면에서 '로그인 없이 쓰기'를 고름
async function useAccount(r, keep = true) {
  if (!keep) { try { sessionStorage.setItem(ALIVE_KEY, '1'); } catch {} }
  const prev = load(OWNER_KEY, '');
  if (prev && prev !== r.user.id && hasLocalProgress()) {
    const wipe = await ask({ title: '이 기기의 진도를 어떻게 할까요?', body: `이 기기에는 다른 계정(${prev})의 진도가 있어요.\n지우면 ${r.user.id} 계정의 진도를 받아 와요. 합치면 이 기기 진도가 ${r.user.id} 계정에 더해져요.`, ok: '지우고 받아 오기', cancel: '합치기' });
    if (wipe) {
      clearLocalProgress();
      save(OWNER_KEY, r.user.id);
      localStorage.setItem('voca.sync.v1', JSON.stringify({ kind: 'account', token: r.token, login: r.user.id, name: r.user.name || '', server: accountApi(), last: 0, ...(keep ? {} : { temp: true }) }));
      location.reload();
      return;
    }
  }
  save(OWNER_KEY, r.user.id);
  try { localStorage.removeItem(SKIP_KEY); } catch {}
  await sync.connectAccount({ token: r.token, user: r.user, server: accountApi(), temp: !keep });
  renderSyncStatus();
  if (current === 'account') renderAdmin();
  if (current === 'account' && accountGate) { accountGate = false; goHome(false); } // 처음 화면에서 로그인했으면 바로 홈으로
  else if (current === 'home') renderHome();
}
// ---------- 계정 화면 (홈 위 사람 단추 · 설정 > 연결 · 처음 열 때) ----------
let accountGate = false, accountFrom = null;
// 계정 화면 모양: 로그인 안 했으면 환영 화면(가운데 로고 · 아래에 버튼), 처음 화면(gate)엔 예전 GitHub 연결을 안 보임.
// 계정 화면에서 로그인·로그아웃·GitHub 연결을 하면 renderSyncStatus가 다시 불러서 바로 바뀜
function paintAccountLook() {
  const off = !sync.enabled;
  $('#acct-welcome').hidden = !off;
  $('#acct-skip-wrap').hidden = !(accountGate && off);
  $('#account').classList.toggle('welcome', off);
  $('#account').classList.toggle('gate', accountGate && off);
}
// 관리자 카드: 계정 화면을 열 때 서버에 가입한 사람 목록을 물어봄. 관리자가 아니면(403) 이번 로그인 동안 다시 안 물음
let adminNo = '';
async function renderAdmin() {
  const card = $('#admin-card');
  if (sync.kind !== 'account' || !sync.enabled || adminNo === sync.token) { card.hidden = true; return; }
  let r;
  try { r = await acctAdminUsers(sync.token); } catch (e) { if (e.status === 403) adminNo = sync.token; card.hidden = true; return; }
  const list = $('#admin-list');
  list.innerHTML = '';
  const ago = t => { if (!t) return '아직 안 씀'; const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? '오늘 씀' : `${d}일 전에 씀`; };
  for (const u of r.users || []) {
    const row = el('div', 'admin-row');
    const who = el('div', 'admin-who');
    who.append(el('b', null, u.name || u.id), el('span', 'muted', `${u.id} · ${u.admin ? '관리자 · ' : ''}${ago(u.seen)}`));
    const b = el('button', 'btn secondary small', '초기화 코드');
    b.type = 'button';
    b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        const x = await acctAdminReset(sync.token, u.id);
        openAccount('code', { code: x.code, who: `${x.name}(${x.id})` });
      } catch (e) { toast(e.message || '잘 안 됐어요. 잠시 뒤에 다시 해 주세요'); }
      b.disabled = false;
    });
    row.append(who, b);
    list.appendChild(row);
  }
  $('#admin-sum').textContent = `가입한 사람 ${(r.users || []).length}명 / 최대 ${r.max}명 · 비밀번호를 잊은 친구에게 초기화 코드를 만들어 보내 주세요`;
  card.hidden = false;
}
function openAccountScreen({ gate = false, from = null } = {}) {
  accountGate = gate;
  accountFrom = from;
  $('#btn-account-back').hidden = gate; // 처음 화면은 '로그인 없이 쓰기'로만 나감
  paintAccountLook();
  renderSyncStatus();
  show('account', !gate);
  renderAdmin();
}
// 처음 열 때: 계정 서버가 있고, 로그인도 GitHub 연결도 안 했고, '로그인 없이 쓰기'를 고른 적이 없으면 로그인 화면부터
// '로그인 상태 유지'를 끄고 로그인했으면, 앱(창)을 새로 열 때 로그아웃하고 다시 물어봄
let accountChecked = false;
function accountOnStart() {
  if (accountChecked) return;
  accountChecked = true;
  if (sync.kind === 'account' && sync.temp) {
    let alive = false;
    try { alive = sessionStorage.getItem(ALIVE_KEY) === '1'; } catch {}
    if (!alive) { acctLogout(sync.token); sync.disconnect(); }
  }
  if (!sync.enabled && accountReady() && !load(SKIP_KEY, false)) openAccountScreen({ gate: true });
}
// 계정 창. mode: login | signup | recover(초기화 코드로 새 비밀번호) | password | delete | code(관리자가 만든 초기화 코드 보여 주기)
function openAccount(mode, extra = {}) {
  const d = $('#acct'), f = $('#ac-form'), err = $('#ac-err'), ok = $('#ac-ok');
  const T = {
    login: ['로그인', '로그인'], signup: ['회원가입', '가입하기'], recover: ['비밀번호 찾기', '새 비밀번호로'],
    password: ['비밀번호 바꾸기', '바꾸기'], delete: ['계정 지우기', '지우기'], code: ['초기화 코드', '닫기'],
  }[mode];
  const fields = { login: ['id', 'pw'], signup: ['id', 'name', 'pw', 'pw2', 'invite'], recover: ['id', 'rec', 'pw', 'pw2'], password: ['old', 'pw', 'pw2'], delete: ['pw'], code: [] }[mode];
  $('#ac-title').textContent = T[0];
  ok.textContent = T[1];
  ok.classList.toggle('danger', mode === 'delete');
  const sub = {
    signup: '친구에게 받은 초대 코드가 있어야 가입돼요. 이름은 에이전트와 친구들이 보는 이름이에요.',
    recover: '비밀번호를 잊었으면 관리자에게 초기화 코드를 받아서 새 비밀번호를 만들어요.',
    password: '바꾸면 다른 기기는 로그아웃돼요.',
    delete: '이 계정과 서버에 저장된 진도를 모두 지워요. 이 기기의 진도는 남아요. 되돌릴 수 없어요.',
    // 관리자가 친구의 초기화 코드를 만들었을 때
    code: `${extra.who || '친구'}에게 이 코드를 보내 주세요. 앱의 '비밀번호 찾기'에 아이디와 이 코드를 넣으면 새 비밀번호를 만들 수 있어요. 새로 만들기 전까진 원래 비밀번호도 그대로 돼요.`,
  }[mode] || '';
  $('#ac-sub').textContent = sub;
  $('#ac-sub').hidden = !sub;
  d.querySelectorAll('.ac-field').forEach(x => { x.hidden = !fields.includes(x.dataset.f); });
  $('#ac-pw-label').textContent = mode === 'login' || mode === 'delete' ? '비밀번호' : '새 비밀번호';
  $('#ac-pw').autocomplete = mode === 'login' || mode === 'delete' ? 'current-password' : 'new-password';
  $('#ac-pw').placeholder = mode === 'login' || mode === 'delete' ? '' : '6자 이상';
  ['#ac-name', '#ac-old', '#ac-rec', '#ac-pw', '#ac-pw2', '#ac-invite'].forEach(q => { $(q).value = ''; });
  if (mode !== 'login' && mode !== 'signup' && mode !== 'recover') $('#ac-id').value = '';
  const code = $('#ac-code');
  code.hidden = mode !== 'code';
  code.textContent = extra.code || '';
  $('#ac-copy').hidden = mode !== 'code';
  $('#ac-copy').onclick = async () => { try { await navigator.clipboard.writeText(extra.code || ''); toast('복사했어요. 친구에게 보내 주세요'); } catch { toast('길게 눌러 복사해 주세요'); } };
  $('#ac-cancel').hidden = mode === 'code'; // 코드 창은 '닫기' 하나 (뒤로도 닫힘)
  $('#ac-keep-row').hidden = !['login', 'signup', 'recover'].includes(mode);
  $('#ac-keep').checked = true;
  if (mode === 'login' && !$('#ac-id').value) $('#ac-id').value = load(OWNER_KEY, '') || ''; // 이 기기에서 마지막으로 쓴 아이디
  $('#ac-to-recover').hidden = mode !== 'login';
  $('#ac-to-signup').hidden = mode !== 'login';
  $('#ac-to-login').hidden = mode !== 'signup' && mode !== 'recover';
  err.hidden = true;
  const showErr = m => { err.textContent = m; err.hidden = false; };
  const prevFocus = document.activeElement;
  d.hidden = false;
  const first = [...d.querySelectorAll('.ac-field:not([hidden]) input')].find(x => !x.value);
  setTimeout(() => (first || ok).focus(), 30);
  let busy = false;
  const close = () => {
    d.hidden = true;
    f.onsubmit = null;
    $('#ac-cancel').onclick = $('#ac-back').onclick = $('#ac-to-recover').onclick = $('#ac-to-signup').onclick = $('#ac-to-login').onclick = d.onclick = null;
    document.removeEventListener('keydown', key, true);
    if (prevFocus && prevFocus.focus) prevFocus.focus();
  };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); modalDone(() => {}); } };
  // 뒤로 가기로 닫아도: 코드 창에 다음 일이 있으면 마저 함
  modalOpen(() => { close(); if (mode === 'code' && extra.then) extra.then(); });
  document.addEventListener('keydown', key, true);
  $('#ac-cancel').onclick = $('#ac-back').onclick = () => { close(); modalDone(() => {}); };
  const go = m => { close(); modalDone(() => openAccount(m)); };
  $('#ac-to-recover').onclick = () => go('recover');
  $('#ac-to-signup').onclick = () => go('signup');
  $('#ac-to-login').onclick = () => go('login');
  f.onsubmit = async e => {
    e.preventDefault();
    if (busy) return;
    if (mode === 'code') { close(); modalDone(() => extra.then && extra.then()); return; }
    const id = acctId($('#ac-id').value), pw = $('#ac-pw').value, pw2 = $('#ac-pw2').value;
    // 앱에서 먼저 확인 (서버는 비밀번호 원문을 모름)
    if (fields.includes('id') && !ACCT_ID_RE.test(id)) return showErr('아이디는 영어 소문자·숫자·_로 3~20자예요');
    if (mode === 'signup' && !$('#ac-name').value.trim()) return showErr('이름을 적어 주세요');
    if (mode === 'recover' && !$('#ac-rec').value.trim()) return showErr('관리자에게 받은 초기화 코드를 적어 주세요');
    if (mode === 'password' && !$('#ac-old').value) return showErr('지금 비밀번호를 적어 주세요');
    if (!pw) return showErr('비밀번호를 적어 주세요');
    if (fields.includes('pw2')) {
      const p = passwordProblem(mode === 'password' ? sync.login : id, pw);
      if (p) return showErr(p);
      if (pw !== pw2) return showErr('비밀번호 확인이 달라요');
    }
    if (mode === 'signup' && !$('#ac-invite').value.trim()) return showErr('초대 코드를 적어 주세요');
    busy = true;
    ok.disabled = true;
    const label = ok.textContent;
    ok.textContent = '잠깐만요…';
    err.hidden = true;
    try {
      if (mode === 'login') {
        const r = await acctLogin({ id, password: pw });
        const keep = $('#ac-keep').checked;
        close(); modalDone(() => {});
        await useAccount(r, keep);
        toast(`${r.user.name || r.user.id}님, 반가워요. 진도를 맞췄어요`, 3000);
      } else if (mode === 'signup' || mode === 'recover') {
        const r = mode === 'signup'
          ? await acctSignup({ id, name: $('#ac-name').value, password: pw, invite: $('#ac-invite').value })
          : await acctRecover({ id, recovery: $('#ac-rec').value, password: pw });
        const keep = $('#ac-keep').checked;
        close();
        // 예전엔 복구 코드를 보여 줬음. 이제 비밀번호를 잊으면 관리자가 초기화 코드를 만들어 줌 (서버는 예전 앱을 위해 recovery를 그대로 돌려줌)
        modalDone(async () => { await useAccount(r, keep); toast(mode === 'signup' ? '가입했어요. 이제 다른 기기에서도 로그인하면 진도가 맞춰져요' : '새 비밀번호로 바꿨어요', 3500); });
      } else if (mode === 'password') {
        const r = await acctChangePw({ token: sync.token, id: sync.login, old: $('#ac-old').value, password: pw });
        close();
        modalDone(() => toast('비밀번호를 바꿨어요. 다른 기기에선 새 비밀번호로 다시 로그인해 주세요', 3500));
      } else if (mode === 'delete') {
        await acctDelete({ token: sync.token, id: sync.login, password: pw });
        close(); modalDone(() => {});
        sync.disconnect();
        localStorage.removeItem(OWNER_KEY);
        renderSyncStatus();
        toast('계정을 지웠어요. 이 기기의 진도는 그대로예요', 3500);
      }
    } catch (x) {
      showErr(x.message || '잘 안 됐어요. 잠시 뒤에 다시 해 주세요');
    } finally {
      busy = false;
      ok.disabled = false;
      ok.textContent = label;
    }
  };
}

// ---------- 새 주소 안내 ----------
// 앱이 GitHub Pages(…github.io)에서 Cloudflare Pages로 옮김. 옛 주소에서 열면 홈·계정 화면 위에 안내.
// 진도는 주소(사이트)마다 따로 저장돼서, 로그인해 둬야 새 주소에서 이어짐 → 로그인 상태에 맞춰 말을 바꿈
const MOVED_TO = 'https://lexioative.pages.dev/';
const onOldHost = /\.github\.io$/i.test(location.hostname);
function renderMoved() {
  if (!onOldHost) return;
  const acct = sync.enabled && sync.kind === 'account';
  const sub = acct ? `새 주소에서도 ${sync.name ? `'${sync.name}' 계정으로` : '같은 아이디로'} 로그인하면 진도가 그대로 이어져요`
    : sync.enabled ? '새 주소에선 계정으로 로그인해야 진도가 이어져요. 여기서 먼저 \'계정으로 옮기기\'를 해 주세요'
    : '진도는 주소마다 따로 저장돼요. 여기서 먼저 로그인(또는 회원가입)해 두면 새 주소에서 그대로 이어져요';
  for (const box of document.querySelectorAll('.moved-card')) {
    const text = el('div', 'mv-text');
    text.append(el('b', null, '앱 주소가 바뀌었어요'), el('small', null, sub));
    const go = el('a', 'btn small mv-go', '새 주소로 가기');
    go.href = MOVED_TO + (WORD ? '?m=word' : '');
    const row = el('div', 'mv-row');
    row.append(go, el('span', 'mv-url', MOVED_TO.replace(/^https:\/\/|\/$/g, '')));
    box.replaceChildren(text, row);
    box.hidden = false;
  }
}
function renderSyncStatus() {
  renderMoved();
  const badge = $('#sync-badge');
  badge.hidden = !sync.enabled;
  badge.className = 'sync-badge ' + sync.status;
  // 헤더에선 조용하게 점 하나 (글자는 누르거나 마우스를 올리면 · 화면 읽기)
  const said = { syncing: '동기화 중', ok: '동기화됨', error: '동기화 오류', wait: '잠시 뒤 동기화', idle: '동기화' }[sync.status] || '';
  badge.textContent = said;
  badge.title = said;
  badge.setAttribute('role', 'img');
  badge.setAttribute('aria-label', said);
  $('#sync-off').hidden = sync.enabled;
  $('#sync-on').hidden = !sync.enabled;
  // 홈 위 사람 단추: 로그인했으면 이름 첫 글자
  const ini = $('#acct-initial'), nm = sync.kind === 'account' ? (sync.name || sync.login) : '';
  ini.hidden = !nm;
  ini.textContent = nm ? [...nm][0].toUpperCase() : '';
  $('#btn-account').classList.toggle('on', !!nm);
  $('#btn-account').setAttribute('aria-label', nm ? `계정: ${nm}` : '계정');
  $('#set-acct-sum').textContent = sync.kind === 'account' ? `${nm}(${sync.login})로 로그인됨` : sync.kind === 'gist' ? `GitHub ${sync.login}에 연결됨` : '로그인하면 기기끼리 진도가 맞춰져요';
  if (current === 'account') paintAccountLook();
  $('#acct-ready').hidden = !accountReady();
  $('#acct-wait').hidden = accountReady();
  const kind = sync.kind;
  document.querySelectorAll('#set-sync [data-only-kind]').forEach(x => { x.hidden = x.dataset.onlyKind !== kind; });
  $('#btn-acct-move').hidden = kind !== 'gist' || !accountReady();
  $('#btn-sync-off').textContent = kind === 'account' ? '로그아웃' : '연결 끊기';
  if (sync.enabled) {
    const t = sync.last ? new Date(sync.last).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '아직 없음';
    const who = kind === 'account' ? `${sync.name ? `${sync.name}(${sync.login})` : sync.login} 계정으로 로그인됨` : `GitHub 계정 ${sync.login}에 연결됨`;
    $('#sync-info').textContent = `${who}\n마지막 동기화: ${t}` + (sync.status === 'error' || sync.status === 'wait' ? `\n⚠︎ ${sync.error}` : sync.status === 'syncing' ? '\n동기화 중…' : '');
  }
}

// 목표일 칸 (학습 계획 화면, 시험일 위): 새 단어를 보는 마지막 날을 고름. 저장은 그다음 날(총정리를 시작하는 날)로.
// 에이전트가 켜져 있으면 에이전트 일정의 목표일을 보여 주고, 바꾸면 그날에 맞춰 총정리 날 수를 정해 다시 짬(하루 개수 고정은 풀림). 비우면 에이전트가 다시 정함
const goalShown = () => { const g = goalDate(); return g ? addDays(g, -1) : ''; };
function fillGoalInput(input) {
  input.value = goalShown();
  input.min = dateStr();
  input.max = settings.exam && settings.exam > dateStr() ? addDays(settings.exam, -2) : '';
}
function goalNote() {
  if (coachActive()) return settings.coachFix ? `하루 ${settings.coachFix}개 고정으로` : settings.coachReview ? '직접 정함' : '에이전트가 정함 · 바꿔도 돼요';
  const g = settings.goal, ex = settings.exam;
  if (!g) return '새 단어를 다 배울 날';
  if (!ex || ex <= dateStr()) return '시험일도 정해야 총정리';
  if (g >= ex) return '시험일보다 앞이어야 해요';
  return '다음 날부터 총정리';
}
function setGoal(input) {
  const v = input.value, ex = settings.exam;
  if (cleanSweepKind(settings.sweepKind).start) setSweep({ start: '', startExam: '' }, { quiet: true }); // 목표일을 직접 바꾸면 에이전트와 정한 총정리 첫날은 버림
  const bad = v && v < dateStr() ? '지난 날짜는 목표일로 정할 수 없어요'
    : v && ex && ex > dateStr() && addDays(v, 1) >= ex ? '목표일은 시험 전전날까지예요 (시험 전에 총정리할 날이 하루는 있어야 해요)' : '';
  if (bad) { toast(bad); fillGoalInput(input); return; }
  if (coachActive()) {
    Object.assign(settings, { coachReview: v ? daysBetween(addDays(v, 1), ex) : 0, coachFix: 0, coachTail: '' });
    planCoach(true);
    coachMoved = false;
    toast(v ? `${fmtDay(lastLearnDay())}까지 새 단어를 다 보게 다시 짰어요` : '목표일은 다시 에이전트가 정해요');
  } else {
    settings.goal = v ? addDays(v, 1) : '';
    settings.prefsAt = Date.now();
    saveSettings();
    sync.soon();
  }
  if (current === 'settings') renderSrs();
  renderHome();
}

// 학습 계획의 에이전트 부분: 지금 일정 한 줄 · 상의하기 · 다시 짜기 · 쉬는 요일 (예전엔 설정 > 복습에 똑같은 게 또 있었음)
function renderCoachPlan() {
  const g = settings.goal, ex = settings.exam;
  const coach = !!settings.coach;
  const cp = $('#coach-plan');
  cp.hidden = !coach;
  $('#btn-coach-replan').hidden = !coachActive();
  // 쉬는 요일: 누를 때마다 켜고 끔. 그날은 새 단어·총정리 몫 없이 쉬고, 나머지 날에 나눔
  const rb = $('#coach-rest');
  $('#coach-rest-row').hidden = rb.hidden = !coach;
  rb.innerHTML = '';
  if (coach) {
    const rest = cleanRest(settings.coachRest);
    [1, 2, 3, 4, 5, 6, 0].forEach(i => {
      const b = el('button', 'chip rest-chip' + (rest.includes(i) ? ' on' : ''), WEEKDAY[i]);
      b.type = 'button';
      b.setAttribute('aria-pressed', rest.includes(i));
      b.addEventListener('click', () => {
        const next = rest.includes(i) ? rest.filter(x => x !== i) : [...rest, i];
        if (cleanRest(next).length !== next.length) { toast('일주일 내내 쉴 수는 없어요'); return; }
        setRest(next);
        if (coachActive()) planCoach(true); else { settings.prefsAt = Date.now(); saveSettings(); sync.soon(); }
        toast(settings.coachRest.length ? `${restLabel(settings.coachRest)}은 쉬어요` : '쉬는 요일 없이 매일 해요');
        renderHome();
      });
      rb.appendChild(b);
    });
  }
  $('#btn-coach-talk').hidden = aiCoachOnline() ? !coach : !coachActive() || dateStr() >= settings.coachGoal || !leftNew();
  $('#btn-coach-talk').textContent = aiCoachOnline() ? '에이전트와 이야기하기' : '일정 상의하기';
  if (coach) {
    const today = dateStr();
    if (!ex) cp.textContent = '시험일을 정하면 에이전트가 목표일과 하루 새 단어 수를 정해 줘요.';
    else if (ex <= today) cp.textContent = '시험일이 지났어요. 다음 시험일을 정하면 일정을 다시 짜요. 그때까지는 기본 방식으로 해요.';
    else {
      const gd = settings.coachGoal, rd = daysBetween(gd, ex);
      cp.textContent = today >= gd ? `새 단어는 끝났어요. 시험 전날까지 ${daysBetween(today, ex)}일 동안 범위 전체를 나눠 복습해요.`
        : `시험까지 ${daysBetween(today, ex)}일 · 새 단어는 ${fmtDay(lastLearnDay())}까지(오늘 ${todayNewTarget()}개) · ` + (rd > 0 ? `마지막 ${rd === 1 ? '하루' : `${rd}일`}는 범위 총정리`.replace('일는', '일은') : '시험 전날까지 새 단어')
          + (settings.coachFix ? ` (하루 ${settings.coachFix}개로 고정)` : settings.coachReview ? ' (복습 날 수는 직접 정함)' : '') + (restNow().length ? ` · ${restLabel(restNow())}은 쉼` : '');
    }
  }
  const warn = $('#srs-warn');
  const msg = coach || !g ? ''
    : !ex || ex <= dateStr() ? '시험일도 정해야 목표일 다음 날부터 시험 전날까지 범위 전체를 복습해요.'
      : g >= ex ? '목표일은 시험 전전날까지여야 해요.' : '';
  warn.hidden = !msg;
  warn.textContent = msg;
}

// 설정의 복습 카드: 기억 유지 그래프, 복습 주기
const PRESET_LABEL = { xs: '매우 짧게', s: '짧게', m: '보통', l: '길게', xl: '매우 길게' };
function renderSrs() {
  // 복습 주기 목록
  const box = $('#srs-presets');
  box.innerHTML = '';
  for (const k of Object.keys(PRESETS)) {
    const b = el('button', 'preset' + (settings.srsPreset === k ? ' on' : ''));
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', settings.srsPreset === k);
    b.append(el('span', 'p-name', PRESET_LABEL[k]), el('span', 'p-days', PRESETS[k].join(' · ') + '일'));
    if (k === 'm') b.appendChild(el('span', 'p-tag', '추천'));
    b.appendChild(el('i', 'p-radio'));
    b.addEventListener('click', () => { settings.srsPreset = k; settings.prefsAt = Date.now(); saveSettings(); sync.soon(); renderSrs(); });
    box.appendChild(b);
  }
  renderSrsGraph(PRESETS[settings.srsPreset] || PRESETS.m);
}

// 기억 유지 그래프 (0~30일): 고른 주기대로 복습했을 때(초록) / 안 했을 때(회색). 간단한 망각 곡선 모형
function renderSrsGraph(iv) {
  const W = 320, H = 170, L = 34, R = 14, T = 22, B = 24;
  const x = d => L + (d / 30) * (W - L - R), y = v => T + (1 - v) * (H - T - B);
  const c = retentionCurve(iv, 30);
  const path = pts => pts.map(([d, v], i) => `${i ? 'L' : 'M'}${x(d).toFixed(1)},${y(v).toFixed(1)}`).join('');
  // 복습 순간은 떨어진 값 → 100%로 수직선
  const seq = [];
  let j = 0;
  for (const [d, v] of c.pts) {
    while (j < c.reviews.length && c.reviews[j] <= d + 1e-9) { seq.push([c.reviews[j], c.before[j][1]], [c.reviews[j], 1]); j++; }
    if (!c.reviews.some(r => Math.abs(r - d) < 1e-9)) seq.push([d, v]);
  }
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="기억 유지 그래프">`;
  for (const v of [0, 0.25, 0.5, 0.75, 1]) svg += `<line class="g-grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="g-ax" x="${L - 5}" y="${y(v) + 3.5}" text-anchor="end">${v * 100}%</text>`;
  for (const d of [0, 7, 14, 21, 30]) svg += `<text class="g-ax" x="${x(d)}" y="${H - 6}" text-anchor="${d === 30 ? 'end' : 'middle'}">${d}일</text>`;
  svg += `<path class="g-none" d="${path(c.none)}"/><path class="g-rev" d="${path([[0, 1], ...seq])}"/>`;
  svg += `<circle class="g-dot" cx="${x(0)}" cy="${y(1)}" r="3"/>` + c.reviews.map(r => `<circle class="g-dot" cx="${x(r)}" cy="${y(1)}" r="3"/>`).join('');
  svg += `<g class="g-leg"><circle class="g-dot" cx="${W - 150}" cy="10" r="3.5"/><text x="${W - 143}" y="13.5">복습 했을 때</text><circle class="g-off" cx="${W - 70}" cy="10" r="3.5"/><text x="${W - 63}" y="13.5">안 했을 때</text></g>`;
  $('#srs-graph').innerHTML = svg + '</svg>';
}

// ---------- 꾸미기 (js/look.js가 <head>에서 먼저 불러 둠) ----------
const HOME_PART = { plan: '학습 계획 · 암기 진도', practice: '다시 볼 단어 · 범위 연습' }; // 에이전트·단어장·DAY별 진도는 아래 탭으로 옮김
// 짧은 소리 (파일 없이 Web Audio로): tone([[주파수, 길이초], …], 크기, 파형)
// 소리 낼 때 처음 켜면 스피커·이어폰이 깨어나는 동안 늦게 들려서, 화면을 처음 누를 때 미리 켜 둠 (warmAudio)
let audioCtx = null;
function audio() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const s = audioCtx.createBufferSource(); // 아이폰: 누를 때 소리 없는 소리를 한 번 내야 열림
      s.buffer = audioCtx.createBuffer(1, 1, 22050);
      s.connect(audioCtx.destination); s.start(0);
    }
    if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
  } catch { audioCtx = null; }
  return audioCtx;
}
function warmAudio() { const lk = LOOK.get(); if (lk.sound || lk.kbSound) audio(); }
function tone(notes, vol = .06, type = 'sine') {
  const ctx = audio();
  if (!ctx) return;
  const play = () => {
    try {
      let t = ctx.currentTime + .005;
      for (const [f, d] of notes) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + .02);
        t += d * .8;
      }
    } catch { /* 소리를 못 내는 브라우저 */ }
  };
  // 잠들어 있었으면 깨어난 다음에 (멈춘 시계에 맞춰 놓으면 깨어날 때 한꺼번에 밀려서 남)
  if (ctx.state === 'running') play(); else ctx.resume().then(play, () => {});
}
// 정답 반응: 맞히면 효과음, 틀리면 진동 (설정 > 화면 · 소리). test = 스위치를 켤 때 한 번 들려 주기
function answerFx(state, test = false) {
  const lk = LOOK.get();
  if (state === 'ok' && (lk.sound || test)) tone([[880, .09], [1320, .16]], .07);
  if (state === 'bad' && (lk.buzz || test) && navigator.vibrate) navigator.vibrate([40, 50, 40]);
}
// 정답 반응을 고르면 설정 화면에서 바로 한 번 보여 줌 (정답 시트의 '정답!' 표시처럼)
function previewReact() {
  const t = $('#react-demo');
  t.hidden = true; void t.offsetWidth; t.hidden = false;
}
function renderLook() {
  const lk = LOOK.get(), neon = lk.skin === 'neon';
  // 디자인 (js/look.js PICKS): 디자인들 + 네온 · 글라스를 한 칸에서 고름
  const dp = $('#design-pick');
  if (!dp.children.length) for (const [id, name] of LOOK.PICKS) {
    const b = el('button', null), t = el('span', (LOOK.DESIGNS[id] ? 'design-thumb ' : 'skin-thumb ') + id);
    b.type = 'button'; b.dataset.v = id; b.setAttribute('role', 'radio');
    t.setAttribute('aria-hidden', 'true');
    t.append(el('i'), el('i'), el('i'));
    b.append(t, name);
    b.addEventListener('click', () => { LOOK.choose(id); renderLook(); });
    dp.appendChild(b);
  }
  for (const b of dp.children) { const on = b.dataset.v === LOOK.current(); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }
  // 네온은 늘 어두워서 밝기 줄이 없음
  const themeRow = $('#seg-theme').closest('.set-row, .opt-row');
  if (themeRow) themeRow.hidden = neon;
  setSeg('#seg-theme', lk.theme); setSeg('#seg-size', lk.size); setSeg('#seg-font', lk.font); setSeg('#seg-react', lk.react); setSeg('#seg-kb', lk.kb); setSeg('#seg-quiz', lk.quiz);
  $('#opt-look-share').checked = lk.share;
  $('#opt-fx-sound').checked = lk.sound; $('#opt-fx-buzz').checked = lk.buzz; $('#opt-kb-sound').checked = lk.kbSound;
  $('#row-fx-buzz').hidden = !navigator.vibrate; // 아이폰 사파리는 웹 진동이 안 됨
  const parts = $('#home-parts');
  parts.innerHTML = '';
  for (const k of LOOK.HIDE.filter(x => HOME_PART[x])) {
    const row = el('label', 'switch-row');
    const box = el('input', 'switch');
    Object.assign(box, { type: 'checkbox', checked: !lk.hide.includes(k) });
    box.setAttribute('role', 'switch');
    box.addEventListener('change', () => {
      const hide = LOOK.get().hide.filter(x => x !== k);
      if (!box.checked) hide.push(k);
      LOOK.set({ hide });
    });
    row.append(el('span', null, HOME_PART[k]), box);
    parts.appendChild(row);
  }
}

// 내 단어장 저장 공간: 단어가 있을 때만. 70%가 넘으면 알려 줌 (그땐 파일을 나눠 저장하게 고쳐야 함, docs/기능기록서.md '단어장')
function renderMyUsage() {
  const p = $('#my-usage'), u = myUsage(myStore), n = myWords.length + Object.values(myStore.hit || {}).filter(h => h && !h.del).length;
  p.hidden = !n;
  if (!n) return;
  const pct = Math.max(1, Math.round(u * 100));
  p.textContent = `내 단어장 저장 공간 ${pct}% 사용 (단어 ${n.toLocaleString('ko-KR')}개)` + (u >= 0.7 ? ' · 거의 찼어요. 이상한 점 알려 주기로 알려 주세요' : '');
  p.classList.toggle('warn', u >= 0.7);
}
function renderSettings() {
  renderMyUsage();
  renderLook();
  renderKeys();
  renderVersion();
  renderSrs();
  setSeg('#seg-accent', settings.accent);
  $('#rate').value = settings.rate;
  $('#rate-val').textContent = `${settings.rate}x`;
  $('#opt-autospeak').checked = settings.autoSpeak;
  $('#opt-meaning').checked = settings.showMeaning;
  $('#opt-appkb').checked = settings.appKeyboard;
  $('#opt-simplehome').checked = ui.simpleHome;
  setSeg('#seg-base', settings.baseAccept);
  setSeg('#seg-layout', ui.choiceLayout);
  setSeg('#seg-week', ui.weekStart);
  setSeg('#seg-strict', settings.strict);
  setSeg('#seg-kokb', settings.koKb);
  $('#strict-desc').textContent = STRICT_DESC[settings.strict] || '';
  renderAgain();
  renderMySettings();
  renderAiStatus();
  $('#data-info').textContent = `단어 ${words.length}개 · DAY ${days.length ? days[0] : '-'}~${days.length ? days[days.length - 1] : '-'}\n${dataInfo}`;
  $('#data-info').style.whiteSpace = 'pre-line';
}

// 다시 나오기 설정: 상황(줄) × 때(칸) 표에서 칸을 켜고 끔. 위의 가볍게·추천·꼼꼼하게는 한 번에 맞춤
const AGAIN_ROWS = [['wrong', '틀렸을 때', '모름 포함'], ['hint2', '힌트 두 번', '정답 보고 씀'], ['hint1', '힌트 한 번', '힌트로 맞힘']];
const AGAIN_NAME = { soon: '곧', mid: '조금 뒤', late: '나중에', end: '맨 끝' };
const AGAIN_SUB = { soon: '1~2문제', mid: '3~5문제', late: '8~12문제', end: '마지막' };
const AGAIN_PRESETS = { light: AGAIN_OLD, rec: AGAIN_REC, full: AGAIN_FULL };
function renderAgain() {
  const a = cleanAgain(settings.again), box = $('#again-rows');
  const preset = Object.keys(AGAIN_PRESETS).find(k => sameAgain(a, AGAIN_PRESETS[k])) || '';
  setSeg('#again-preset', preset);
  box.innerHTML = '';
  box.appendChild(el('span'));
  for (const s of AGAIN_SLOTS) { const h = el('div', 'ag-head', AGAIN_NAME[s]); h.appendChild(el('small', null, AGAIN_SUB[s])); box.appendChild(h); }
  for (const [k, name, sub] of AGAIN_ROWS) {
    const r = el('div', 'ag-row', name);
    r.appendChild(el('small', null, sub));
    box.appendChild(r);
    for (const s of AGAIN_SLOTS) {
      const on = a[k].includes(s), b = el('button', 'again-cell' + (on ? ' on' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', `${name} · ${AGAIN_NAME[s]}`);
      b.addEventListener('click', () => { setAgain({ ...a, [k]: on ? a[k].filter(x => x !== s) : [...a[k], s] }); renderAgain(); });
      box.appendChild(b);
    }
  }
}

// AI 고급 설정(숨긴 메뉴)이 열렸는지. 이 기기에만 저장
const ADV_KEY = 'voca.ai.adv.v1';
const aiAdvOn = () => { try { return localStorage.getItem(ADV_KEY) === '1'; } catch { return false; } };
const setAiAdv = on => { try { localStorage.setItem(ADV_KEY, on ? '1' : '0'); } catch {} };

function renderAiStatus() {
  const sw = aiSwitch(), key = aiHasKey();
  $('#opt-ai').checked = sw;
  $('#ai-box').hidden = !sw;
  $('#ai-off').hidden = key;
  $('#ai-on').hidden = !key;
  if (key) $('#ai-info').textContent = navigator.onLine === false ? `${aiName()} 연결됨 · 지금은 오프라인이라 ${WORD ? '규칙대로 채점해요' : '기본 말풍선만 보여요'}`
    : `${aiName()} 연결됨 · ` + (WORD ? '규칙 채점에서 오답이 나오면 AI가 다시 확인해요' : '직접 입력에서 틀리면 AI가 왜 안 맞는지 말풍선으로 알려줘요');
  // 에이전트 AI: 따로 키를 넣으면 에이전트 말만 그 AI가 지음 (채점은 위의 AI 그대로). 숨겨 둔 'AI 고급 설정'에서만 보임
  const ck = aiHasKey('coach');
  $('#ai-adv').hidden = !aiAdvOn();
  if (key && ck) $('#ai-info').textContent += ` · 에이전트 말은 ${aiName('coach')}`;
  $('#ai-coach-off').hidden = ck;
  $('#btn-ai-coach-off').hidden = !ck;
  $('#ai-coach-info').textContent = ck ? `${aiName('coach')} 연결됨 · 단어 에이전트의 말은 이 AI가 지어요 (채점은 ${key ? aiName() : '규칙대로'})`
    : key ? `지금은 채점과 같은 AI(${aiName()})가 에이전트 말도 지어요. 다른 키를 넣으면 에이전트 말만 그 AI가 지어요.`
      : '키를 넣으면 단어 에이전트의 말을 AI가 지어요. 일정 계산은 언제나 앱이 해요.';
}

// 백업 파일 하나에 예문·단어 두 모드의 진도·학습 설정과 형광펜을 모두 담음 (예전 파일은 한 모드만 들어 있음)
function exportProgress() {
  const mine = { stats: allStats(), settings };
  const other = { stats: load(OTHER_P + 'stats.v1', {}), settings: load(OTHER_P + 'settings.v1', {}) };
  const lk = LOOK.get().share ? { look: LOOK.shared(LOOK.get()) } : {}; // 화면 꾸미기 ('꾸미기도 동기화·백업하기'를 껐으면 뺌)
  mine.bookResetAt = bookResetAt; other.bookResetAt = load(OTHER_P + 'bookResetAt.v1', 0);
  const data = JSON.stringify({ app: 'voca-all', v: 2, at: new Date().toISOString(), ex: WORD ? other : mine, word: WORD ? mine : other, marks, mywords: myStore, cards: railCards(), ...lk }, null, 0);
  const blob = new Blob([data], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `voca-backup-${dateStr()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// 백업 파일에 든 모드별 묶음 { ex?, word? }. 새 형식(두 모드)과 예전 형식(한 모드) 모두 읽음
function backupParts(data) {
  const okPart = p => p && p.stats && typeof p.stats === 'object' && !Array.isArray(p.stats);
  const parts = {};
  if (data && data.app === 'voca-all') { for (const m of ['ex', 'word']) if (okPart(data[m])) parts[m] = data[m]; }
  else if (okPart(data)) parts[data.app === 'voca-word' ? 'word' : 'ex'] = { stats: data.stats, settings: data.settings };
  for (const p of Object.values(parts)) if (!p.bookResetAt) p.bookResetAt = 0;
  return parts;
}

async function importProgress(file) {
  try {
    const data = JSON.parse(await file.text());
    const parts = backupParts(data);
    const modes = Object.keys(parts);
    if (!modes.length) throw new Error();
    const name = m => (m === 'word' ? '단어' : '예문');
    const count = m => Object.values(parts[m].stats).filter(v => v && !v.del).length;
    const missing = ['ex', 'word'].filter(m => !parts[m]);
    const useLook = !!(data.look && typeof data.look === 'object' && LOOK.get().share);
    if (!(await ask({
      title: '백업으로 덮어쓸까요?',
      body: `${modes.map(m => `${name(m)} 모드 ${count(m)}단어`).join(' · ')}의 진도와 학습 설정이 백업 파일의 것으로 바뀌어요.`
        + (missing.length ? `\n이 파일에는 ${name(missing[0])} 모드 진도가 없어서 그쪽은 그대로 둬요.` : '')
        + (useLook ? '\n화면 꾸미기도 백업의 것으로 바뀌어요.' : '')
        + (sync.enabled ? '\n동기화된 다른 기기의 진도도 백업의 것으로 바뀌어요.' : ''),
      ok: '덮어쓰기', danger: true,
    }))) return;
    const now = Date.now();
    // 동기화 중이면 '초기화한 시각'과 기록 시각을 지금으로 맞춰서, 합칠 때 다른 기기의 기록이 아니라 백업이 남게 함
    // (그냥 두면 더 최근 기록과 섞이고, 초기화한 뒤 불러온 백업은 초기화 전 기록이라 다시 지워짐)
    const stamp = sync.enabled;
    const norm = st => Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v && v.del ? v : normalizeStat(v)])
      .filter(([, v]) => v).map(([k, v]) => [k, stamp ? { ...v, s: now } : v]));
    // 되돌린 설정이 동기화에서 예전 것으로 밀리지 않게 바꾼 시각을 지금으로
    const prefs = st => (st && typeof st === 'object' ? { ...st, prefsAt: now, examAt: now, restAt: now } : null);
    const mineKey = WORD ? 'word' : 'ex';
    for (const m of modes) {
      const p = parts[m];
      if (m === mineKey) {
        setAllStats(norm(p.stats));
        saveStats();
        if (stamp) { resetAt = now; save(KEY.resetAt, resetAt); }
        if (prefs(p.settings)) { Object.assign(settings, prefs(p.settings)); saveSettings(); }
        dropSession(); // 하던 학습은 예전 진도 기준이라 지움
      } else {
        save(OTHER_P + 'stats.v1', norm(p.stats));
        if (stamp) save(OTHER_P + 'resetAt.v1', now);
        if (prefs(p.settings)) save(OTHER_P + 'settings.v1', { ...load(OTHER_P + 'settings.v1', {}), ...prefs(p.settings) });
        localStorage.removeItem(OTHER_P + 'session.v1');
      }
    }
    if (Array.isArray(data.cards)) save(RAIL_KEY, mergeCards({ cards: railCards() }, data).cards); // 노선 카드는 지금 있는 것에 더함
    if (data.marks && typeof data.marks === 'object') { marks = mergeMarks(marks, data.marks); save(KEY.marks, marks); }
    // 내 단어: 백업의 것으로 (동기화 중이면 고친 시각을 지금으로 해서 다른 기기에도 백업이 남게)
    if (data.mywords && typeof data.mywords === 'object' && data.mywords.my) {
      const stampAll = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, stamp ? { ...v, u: now } : v]));
      const gone = Object.fromEntries(Object.keys(myStore.my || {}).filter(k => !(k in data.mywords.my)).map(k => [k, { del: 1, u: now }]));
      saveMy({ ...data.mywords, my: { ...gone, ...stampAll(data.mywords.my) }, hit: stampAll(data.mywords.hit) }, { quiet: true });
    }
    for (const m of modes) {
      const b = parts[m].bookResetAt || 0;
      if (m === mineKey) { bookResetAt = b; save(KEY.bookResetAt, bookResetAt); } else save(OTHER_P + 'bookResetAt.v1', b);
    }
    if (useLook) LOOK.adopt(data.look, true);
    sync.now();
    toast(`${modes.map(name).join('·')} 모드 진도를 불러왔어요`);
    renderSettings();
  } catch {
    toast('백업 파일을 읽을 수 없어요');
  }
}

async function importLocalCSV(files) {
  const cached = load(KEY.csv, {});
  for (const f of files) cached['local:' + f.name] = await f.text();
  if (!save(KEY.csv, cached)) toast('저장 공간이 부족해서 이번에만 사용돼요');
  const texts = Object.entries(cached).map(([name, text]) => ({ name, text }));
  setWords(rowsToWords(texts));
  await applyHighlights();
  dataInfo = texts.map(t => t.name.replace('local:', '폰: ')).join(', ');
  boot(true);
  toast(`단어 ${words.length}개를 불러왔어요`);
}

// ---------- 내 단어 올리기 (Claude가 정리해 준 글 → 확인 → 저장) ----------
let myDraft = null; // { entries, bad }
const MY_ACT = { new: '새 단어', my: '내 단어 · 처음부터', book: '단어책', deriv: '파생어', skip: '이미 올림' };
const actLabel = en => (en.act === 'book' && en.book ? `단어책 DAY ${en.book.day} ${en.book.word}` : en.act === 'deriv' && en.book ? `${en.book.word}의 파생어` : MY_ACT[en.act]);
// 올릴 내 단어장: 마지막에 올린 단어장(ui.addBook) → 지금 보고 있는 내 단어장 → 처음 만든 내 단어장. 책(GitHub 파일)에는 올리지 않음
function addBookPick() {
  const list = myBookList(), has = id => id && list.some(b => b.id === id);
  return has(ui.addBook) ? ui.addBook : has(curBook()) && inMyBook() ? curBook() : list.length ? list[0].id : '';
}
async function openMyImport() {
  // 내 단어장이 하나도 없으면 이름부터 (올린 단어를 모을 곳)
  if (!myBookList().length) {
    const id = await newMyBook('올린 단어를 모을 단어장 이름부터 정해요. 예: 방학 모의고사, 학교 내신 정리');
    if (!id) return;
    ui.addBook = id; save(UI_KEY, ui);
  }
  myDraft = null;
  $('#my-step-input').hidden = false;
  $('#my-preview').hidden = true;
  renderMyAiMode();
  renderShots();
  show('myimport');
}
// 넣은 AI 키에 따라: Claude·Gemini면 사진도, Groq뿐이면 사진 칸 없이 '단어만 쳐서', 키가 없거나 꺼져 있으면 AI 칸 없이 Claude 채팅 방법을 펼침
function renderMyAiMode() {
  const why = aiWordsReady(true), photo = !why, ai = !why || why === 'noimage';
  $('#my-photo-part').hidden = !photo;
  $('#my-typed-part').hidden = !ai;
  const off = $('#my-photo-off');
  off.hidden = photo;
  off.textContent = why === 'noimage'
    ? `사진은 Claude나 Gemini 키일 때만 앱에서 바로 읽어요. 지금 키(${aiName()})로는 아래에 단어를 쳐서 올리거나, 'Claude 채팅에서 받은 글 붙여넣기'로 사진을 올려요.`
    : `${AI_WHY[why] || ''} 키 없이도 아래 'Claude 채팅에서 받은 글 붙여넣기'로 사진·노트를 올릴 수 있어요.`;
  if (!ai) $('.my-alt').open = true;
  if (!photo && myShots.length) { myShots = []; renderShots(); }
}

// ---------- AI로 정리해서 올리기: 사진(표시한 지문·손글씨 노트) · 직접 친 목록 ----------
let myShots = []; // [{ type, data(base64), url(미리보기) }] 저장하면 비움
const MAX_SHOTS = 6;
// 폰 사진은 커서 긴 변 1800px JPEG로 줄여 보냄 (글자는 읽히고, 보내는 양·값은 줄게). 사진 방향은 브라우저가 맞춰 그림
function shrinkImage(file, max = 1800) {
  return new Promise((resolve, reject) => {
    const src = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(src);
      const url = cv.toDataURL('image/jpeg', 0.85);
      resolve({ type: 'image/jpeg', data: url.split(',')[1], url });
    };
    img.onerror = () => { URL.revokeObjectURL(src); reject(new Error('image')); };
    img.src = src;
  });
}
async function addShots(files) {
  const list = [...files].filter(f => /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
  let bad = 0;
  for (const f of list) {
    if (myShots.length >= MAX_SHOTS) { toast(`사진은 한 번에 ${MAX_SHOTS}장까지예요`); break; }
    try { myShots.push(await shrinkImage(f)); } catch { bad++; }
  }
  if (bad) toast(`사진 ${bad}장을 열지 못했어요`);
  renderShots();
}
function renderShots() {
  const box = $('#my-shots');
  box.innerHTML = '';
  box.hidden = !myShots.length;
  myShots.forEach((sh, i) => {
    const b = el('button', 'shot');
    b.type = 'button';
    b.title = '눌러서 빼기';
    b.setAttribute('aria-label', `사진 ${i + 1} 빼기`);
    const im = el('img');
    im.src = sh.url; im.alt = '';
    b.appendChild(im);
    b.addEventListener('click', () => { myShots.splice(i, 1); renderShots(); });
    box.appendChild(b);
  });
}
const AI_WHY = {
  nokey: 'AI 키가 없어요. 설정 > AI에서 키를 넣으면 돼요 (사진은 Claude나 Gemini 키)',
  off: '설정 > AI에서 \'AI 사용하기\'를 켜면 돼요',
  noimage: '지금 넣은 키로는 사진을 못 읽어요. Claude나 Gemini 키를 넣거나, 단어만 쳐서 올려요',
  offline: '인터넷이 안 돼요. 연결되면 다시 해요',
  timeout: '시간이 너무 걸렸어요. 사진을 나눠서 올려 봐요',
  cut: '답이 끝까지 오지 않았어요. 사진을 나눠서 올려 봐요',
  network: '인터넷이 끊겼어요. 다시 해 봐요',
  429: 'AI 사용 한도에 걸렸어요. 잠시 뒤에 다시 해요',
  529: 'AI 쪽에 사람이 몰렸어요. 잠시 뒤에 다시 해요',
  401: 'AI 키가 맞지 않아요. 설정 > AI에서 다시 연결해요',
};
let myAiBusy = false;
async function runMyAi() {
  if (myAiBusy) return;
  const typed = $('#my-typed').value.trim();
  if (!myShots.length && !typed) { toast('사진을 넣거나 단어를 쳐 주세요'); return; }
  const status = $('#my-ai-status'), btn = $('#btn-my-ai');
  const say = t => { status.hidden = !t; status.textContent = t; };
  const why = aiWordsReady(myShots.length > 0);
  if (why) { say(AI_WHY[why]); return; }
  myAiBusy = true;
  btn.disabled = true;
  const label = btn.textContent;
  btn.textContent = '정리하는 중…';
  say(myShots.length ? 'AI가 사진을 읽고 있어요. 30초쯤 걸려요.' : 'AI가 정리하고 있어요.');
  const { system, user } = aiAddPrompt({ images: myShots.length, typed, today: dateStr() });
  // 받는 동안 몇 단어째인지 (CSV 줄 수 − 머리글)
  const onText = t => { const n = t.split('\n').filter(l => /^\d{4}-\d{2}-\d{2},/.test(l.trim())).length; if (n) say(`정리하는 중… ${n}개`); };
  try {
    const res = await aiMakeWords({ system, user, images: myShots.map(({ type, data }) => ({ type, data })), onText });
    if (res.error) { say(AI_WHY[res.error] || `AI가 정리하지 못했어요 (${res.error}). 다시 해 봐요`); return; }
    const { rows, bad } = parseMyText(res.text, { today: dateStr() });
    const note = aiNote(res.text);
    if (!rows.length) { say(note || '단어를 찾지 못했어요. 모르는 단어에 표시가 잘 보이게 다시 찍어 봐요'); return; }
    say('');
    myDraft = { entries: matchRows(rows, words, myStore), bad, note, ai: true, book: addBookPick() };
    renderMyPreview();
  } finally {
    myAiBusy = false;
    btn.disabled = false;
    btn.textContent = label;
  }
}
async function copyPrompt() {
  try { await navigator.clipboard.writeText(CLAUDE_PROMPT); toast('부탁 문구를 복사했어요. 지문이나 노트 사진과 같이 Claude 채팅에 보내요', 3200); }
  catch { const t = $('#my-text'); t.value = CLAUDE_PROMPT; t.select(); toast('복사가 안 돼서 입력칸에 넣었어요. 길게 눌러 복사해요', 3200); }
}
function checkMyText(text) {
  const { rows, bad } = parseMyText(text, { today: dateStr() });
  if (!rows.length) { toast(bad.length ? `읽을 수 있는 줄이 없어요 (${bad[0].why})` : '붙여넣은 글이 비어 있어요', 3200); return; }
  myDraft = { entries: matchRows(rows, words, myStore), bad, book: addBookPick() };
  renderMyPreview();
}
// 확인 화면에서 '노트에만'을 고를 수 있는 줄: 새 내 단어(파생어 포함)와 이미 있는 내 단어
const canNote = en => en.act === 'new' || en.act === 'deriv' || en.act === 'my';
function renderMyPreview() {
  const { entries, bad } = myDraft;
  $('#my-step-input').hidden = true;
  $('#my-preview').hidden = false;
  const n = a => entries.filter(e => e.act === a).length;
  const parts = [n('new') + n('deriv') ? `새 내 단어 ${n('new') + n('deriv')}` : '', n('book') ? `단어책에 있음 ${n('book')}` : '', n('my') ? `이미 내 단어 ${n('my')}` : '', n('skip') ? `이미 올림 ${n('skip')}` : ''].filter(Boolean);
  $('#my-sum').textContent = parts.join(' · ') + (bad.length ? ` · 못 읽은 줄 ${bad.length}` : '');
  const box = $('#my-rows');
  box.innerHTML = '';
  // 넣을 단어장 (내 단어장만. 누르면 고르거나 새로 만들기)
  const bk = el('button', 'card my-book-pick');
  bk.type = 'button';
  bk.append(el('span', 'muted', '넣을 단어장'), el('b', null, myDraft.book ? bookName(myDraft.book) : '고르기'), el('i', 'chev', '›'));
  bk.addEventListener('click', pickDraftBook);
  box.appendChild(bk);
  unitPickCard(box);
  if (myDraft.note) { const n = el('div', 'card muted my-bad'); n.textContent = `AI: ${myDraft.note}`; box.appendChild(n); }
  // 카드로 만들 것 / 노트에만 둘 것 (새 내 단어와 이미 있는 내 단어만 고름. 단어책 단어는 이미 카드라 그대로)
  const pickable = entries.filter(canNote);
  if (pickable.length) {
    const cards = pickable.filter(e => !e.note).length;
    const c = el('div', 'card my-plan');
    // 새 단어 40초, 복습 12초로 잡은 추정 (매일 같은 수를 올리면 한 달쯤 뒤 하루 복습이 새 단어의 4배쯤)
    const mins = Math.round(cards * (40 + 4 * 12) / 60);
    c.appendChild(el('div', 'my-plan-t', `카드로 ${cards}개 · 노트에만 ${pickable.length - cards}개`));
    c.appendChild(el('div', 'muted', cards ? `매일 ${cards}개씩 카드로 만들면 한 달쯤 뒤엔 하루 복습이 ${cards * 4}개쯤, 새 단어까지 하루 ${mins}분쯤이에요.` : '노트에만 둔 단어는 단어장에만 있고 학습·복습엔 안 나와요.'));
    const row = el('div', 'row two');
    const all = el('button', 'btn ghost small', '전부 카드로'), none = el('button', 'btn ghost small', '전부 노트에만');
    all.addEventListener('click', () => { pickable.forEach(e => { e.note = false; }); renderMyPreview(); });
    none.addEventListener('click', () => { pickable.forEach(e => { e.note = true; }); renderMyPreview(); });
    row.append(all, none);
    c.appendChild(row);
    box.appendChild(c);
  }
  const group = el('div', 'day-group');
  entries.forEach(en => {
    const r = en.row, item = el('div', 'item my-row' + (en.act === 'skip' ? ' faded' : ''));
    const head = el('div', 'item-head'), main = el('div', 'item-main'), top = el('div');
    top.appendChild(el('span', 'w', r.word));
    if (r.form) top.appendChild(el('span', 'my-form', ` ← ${r.form}`));
    main.append(top, el('div', 'm', [r.pos, r.meaning].filter(Boolean).join(' ')));
    if (r.ex) main.appendChild(el('div', 'my-ex', r.ex));
    head.appendChild(main);
    if (en.opts.length > 1) {
      // 단어책 ↔ 새 단어, 파생어 ↔ 단어책 단어로 바꿀 수 있음
      const seg = el('div', 'seg my-act');
      for (const a of en.opts) {
        const b = el('button', a === en.act ? 'on' : '', a === 'new' ? '새 단어로' : a === 'book' && en.act === 'deriv' ? `${en.book.word}로` : actLabel({ ...en, act: a }));
        b.type = 'button';
        b.addEventListener('click', () => { en.act = a; renderMyPreview(); });
        seg.appendChild(b);
      }
      main.appendChild(seg);
    } else {
      // 고를 게 없는 줄: 단어 옆에 작은 표 (오른쪽 칸을 차지해 안내 글을 좁게 밀지 않게. '처음부터'는 잘못이 아니라 빨강 대신 주황 = 아래 안내 글과 같은 색)
      const tag = el('span', 'w-state my-tag' + (en.act === 'skip' ? '' : en.act === 'my' ? ' warn' : ' ok'), actLabel(en));
      top.appendChild(tag);
    }
    if (en.act === 'book' || (en.act === 'my' && !en.note)) main.appendChild(el('div', 'my-note', '아직 덜 외운 단어라 처음부터 다시 복습해요 · 독해 표시가 붙어요'));
    if (canNote(en)) {
      const seg = el('div', 'seg my-act my-card');
      for (const [v, l] of [[false, '카드로'], [true, '노트에만']]) {
        const b = el('button', !!en.note === v ? 'on' : '', l);
        b.type = 'button';
        b.addEventListener('click', () => { en.note = v; renderMyPreview(); });
        seg.appendChild(b);
      }
      main.appendChild(seg);
    }
    item.appendChild(head);
    group.appendChild(item);
  });
  box.appendChild(group);
  if (bad.length) {
    const b = el('div', 'card muted my-bad');
    b.textContent = '못 읽은 줄 — ' + bad.map(x => `${x.line ? `${x.line}번째 줄` : ''} ${x.why}`.trim()).join(' · ');
    box.appendChild(b);
  }
  const todo = entries.filter(e => e.act !== 'skip').length;
  $('#btn-my-save').disabled = !todo;
  $('#btn-my-save').textContent = todo ? `${todo}개 저장` : '바뀌는 게 없어요';
}
// 단어책 페이지를 올릴 때: 어느 권 · 주차 · DAY에 넣을지 (사진에서 읽은 DAY가 있거나, 넣을 단어장이 이미 권으로 보는 단어장일 때만 보임)
//  권·주차는 페이지에 없는 일이 많아서 학생이 고름(처음 값은 이 단어장에 마지막으로 넣은 곳). DAY는 AI가 페이지 머리에서 읽은 것, 틀리면 여기서 바꿈
//  myDraft.unit = { on, v, w, map: { 읽은 DAY(없으면 0): 넣을 DAY } }
const UNIT_MAX = { v: 12, w: 10, d: 12 };
function draftDays() { return [...new Set(myDraft.entries.filter(e => e.act !== 'skip').map(e => e.row.day || 0))].sort((a, b) => (a || 99) - (b || 99)); }
function unitPickCard(box) {
  const read = draftDays(), hasDay = read.some(Boolean);
  if (!hasDay && !isUnitBook(myDraft.book)) { myDraft.unit = null; return; }
  if (!myDraft.unit || myDraft.unit.book !== myDraft.book) {
    const last = lastUnit(myDraft.book);
    const map = {};
    // DAY를 못 읽은 줄: 읽은 DAY가 있으면 그 첫 DAY, 없으면 마지막으로 넣은 DAY 다음
    for (const d of read) map[d] = d || (hasDay ? read.find(Boolean) : last ? Math.min(UNIT_MAX.d, (last.d || 0) + 1) : 1);
    myDraft.unit = { book: myDraft.book, on: true, v: last ? last.v : 1, w: last ? last.w : 1, map };
  }
  for (const d of read) if (myDraft.unit.map[d] == null) myDraft.unit.map[d] = d || 1;
  const u = myDraft.unit;
  const c = el('div', 'card my-unit');
  const head = el('label', 'switch-row');
  const sw = el('input', 'switch');
  sw.type = 'checkbox'; sw.setAttribute('role', 'switch'); sw.checked = u.on;
  sw.addEventListener('change', () => { u.on = sw.checked; renderMyPreview(); });
  head.append(el('span', null, '권 · 주차 · DAY로 넣기'), sw);
  c.appendChild(head);
  if (!u.on) {
    c.appendChild(el('div', 'muted', '끄면 다른 내 단어처럼 오늘 날짜로 들어가요.'));
    box.appendChild(c);
    return;
  }
  const sel = (n, val, onPick, label, aria) => {
    const s = el('select', 'my-unit-sel');
    s.setAttribute('aria-label', aria);
    for (let i = 1; i <= n; i++) { const o = el('option', null, label(i)); o.value = i; if (i === val) o.selected = true; s.appendChild(o); }
    s.addEventListener('change', () => { onPick(+s.value); renderMyPreview(); });
    return s;
  };
  const row = el('div', 'my-unit-row');
  row.append(sel(UNIT_MAX.v, u.v, v => { u.v = v; }, i => `${i}권`, '권'), sel(UNIT_MAX.w, u.w, w => { u.w = w; }, i => `${i}주차`, '주차'));
  c.appendChild(row);
  const n = d => myDraft.entries.filter(e => e.act !== 'skip' && (e.row.day || 0) === d).length;
  for (const d of read) {
    const r = el('div', 'my-unit-row');
    r.appendChild(el('span', 'muted', d ? `사진의 DAY ${d} · ${n(d)}개` : `DAY를 못 읽은 단어 ${n(d)}개`));
    r.appendChild(sel(UNIT_MAX.d, u.map[d], x => { u.map[d] = x; }, i => `DAY ${i}`, d ? `사진의 DAY ${d}를 넣을 DAY` : 'DAY를 못 읽은 단어를 넣을 DAY'));
    c.appendChild(r);
  }
  c.appendChild(el('div', 'muted', '단어장에선 권을 골라 보고, 주차마다 선을 긋고 DAY 1·2처럼 둘씩 묶어 보여 줘요.'));
  box.appendChild(c);
}
// 확인 화면에서 넣을 단어장 고르기: 내 단어장들 + 새 단어장 만들기
function pickDraftBook() {
  if (!myDraft) return;
  openPickSheet('넣을 단어장', '같은 단어를 여러 단어장에 넣어도 카드는 하나예요', (body, done) => {
    const list = el('div', 'book-list in-ps');
    for (const b of myBookList()) list.appendChild(bookRow(b.id, { on: b.id === myDraft.book, onPick: () => { myDraft.book = b.id; done(); renderMyPreview(); } }));
    body.appendChild(list);
    const add = el('button', 'btn ghost stretch book-add', '+ 새 단어장 만들기');
    add.type = 'button';
    add.addEventListener('click', async () => { done(); const id = await newMyBook(); if (id && myDraft) { myDraft.book = id; renderMyPreview(); } });
    body.appendChild(add);
  });
}
// 독해에서 또 막힌 카드를 두 모드 모두 처음부터: 0단계, 내일 복습(직접 입력), 졸업·4지선다 표시는 지움. 아직 안 배운 쪽은 그대로(오늘의 학습에 먼저 나옴)
function restartCards(ids) {
  const now = Date.now(), due = addDays(dateStr(), 1);
  const reset = v => { if (!v || v.del) return null; const { k, iv, g, q, r, ...rest } = normalizeStat(v); return { ...rest, st: 0, due, s: now }; };
  const done = new Set();
  for (const id of ids) { const x = reset(stats[id]); if (x) { stats[id] = x; done.add(id); } }
  saveStats();
  const os = load(OTHER_P + 'stats.v1', {});
  let changed = false;
  for (const id of ids) { const x = reset(os[id]); if (x) { os[id] = x; changed = true; done.add(id); } }
  if (changed) save(OTHER_P + 'stats.v1', os);
  return done.size; // 실제로 처음으로 돌린 카드 수 (아직 안 배운 단어는 빼고)
}
function saveMyDraft() {
  if (!myDraft) return;
  if (!myDraft.book || !myBookList().some(b => b.id === myDraft.book)) { pickDraftBook(); return; }
  const book = myDraft.book;
  const dates = [...new Set(myDraft.entries.map(e => e.row.date).filter(Boolean))].sort().reverse();
  // 권·주차·DAY로 넣기: 줄마다 자리('1-2-3')를 정함
  const u = myDraft.unit && myDraft.unit.book === book && myDraft.unit.on ? myDraft.unit : null;
  for (const en of myDraft.entries) en.unit = u ? unitCode(u.v, u.w, u.map[en.row.day || 0] || 1) : '';
  const { store, newMy, hitMy, hitBook } = applyImport(myStore, myDraft.entries, { book });
  ui.addBook = book;
  if (u) ui.unitLast = { ...(ui.unitLast || {}), [book]: { v: u.v, w: u.w, d: Math.max(...Object.values(u.map)) } };
  save(UI_KEY, ui);
  saveMy(store);
  const again = restartCards([...hitMy, ...hitBook]), first = hitMy.length + hitBook.length - again;
  sync.now();
  const noted = myDraft.entries.filter(e => canNote(e) && e.note).length;
  myDraft = null;
  const parts = [newMy.length ? `새 내 단어 ${newMy.length}개` : '', again ? `처음부터 다시 ${again}개` : '', first ? `아직 안 배운 단어책 단어 ${first}개는 먼저 배워요` : ''].filter(Boolean);
  if (noted) parts.push(`노트에만 ${noted}개`);
  // 고른 학습 범위 밖의 자리에 올렸으면 오늘 안 나옴
  const r = u ? rangeOfBook(book) : null, far = !!r && ![...newMy, ...hitMy].some(k => byId.has(k) && !waitsRange(byId.get(k))) && !hitBook.some(hitNew);
  toast(`'${bookName(book)}'에 ${parts.join(' · ') || '저장했어요'}${!newMy.length && !first ? '' : far ? ' · 학습 계획에서 범위에 넣으면 나와요' : ' · 오늘의 학습에 나와요'}`, 3200);
  $('#my-text').value = '';
  $('#my-typed').value = '';
  myShots = [];
  renderShots();
  // 올린 단어장의 그 날짜로 (단어장 화면)
  listFilter = 'all';
  show('list', false); // 올리기 화면 자리에 (뒤로 가면 올리기 전 화면)
  setBook(book, u ? { vols: [u.v] } : { dates });
}
function exportMy() {
  const blob = new Blob(['\ufeff' + exportMyCSV(myStore)], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `voca-mywords-${dateStr()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
// 내 단어 (학습 계획 '하루 새 내 단어', 두 모드 공용 설정, 기기끼리 맞춤)
function renderMySettings() {
  const c = cfg();
  setSeg('#seg-my-per', String(c.per));
  const live = myWords.length, hits = Object.values(myStore.hit || {}).filter(h => h && !h.del).length;
  const grad = myWords.filter(w => stats[w.id] && stats[w.id].g).length, wait = myQueue().length, out = waitingN(), notes = myWords.filter(w => w.note && !stats[w.id]).length;
  $('#my-info').textContent = live || hits
    ? [`내 단어 ${live}개`, hits ? `독해에서 막힌 단어책 단어 ${hits}개` : '', wait ? `배울 차례를 기다리는 ${wait}개` : '', out ? `범위 밖이라 쉬는 ${out}개` : '', notes ? `노트에만 ${notes}개` : '', grad ? `졸업 ${grad}개` : ''].filter(Boolean).join(' · ')
    : '';
}
function setMyCfg(patch) {
  saveMy({ ...myStore, cfg: { ...cfg(), ...patch, at: Date.now() } });
  renderMySettings();
}

// 단어책 새로 시작 (겨울방학 같은 때): 단어책 단어의 진도만 두 모드 모두 처음으로. 내 단어 진도·독해 표시·형광펜은 그대로.
// 누르기 전에 백업 파일을 받아 두고, 지난 바퀴에 틀린 횟수는 단어마다 숫자 하나로 남김(단어장에 '지난 바퀴 n번 틀림')
async function restartBook() {
  const o = load(OTHER_P + 'stats.v1', {});
  const learned = words.filter(w => (stats[w.id] && !stats[w.id].del) || (o[w.id] && !o[w.id].del)).length;
  if (!learned) { toast('단어책에 지울 진도가 없어요'); return; }
  const round = (myStore.round && myStore.round.n) || 1;
  if (!(await ask({
    title: '단어책을 처음부터 다시 시작할까요?',
    body: `예문·단어 모드에서 단어책 단어 ${learned}개의 진도가 처음으로 돌아가요 (${round + 1}바퀴째).\n내 단어 진도, 독해에서 막힌 표시, 형광펜은 그대로예요.\n지난 바퀴에 틀린 횟수는 단어장에 남고, 누르면 지금 진도를 백업 파일로 먼저 받아요.` + (sync.enabled ? '\n동기화된 다른 기기에서도 처음부터예요.' : ''),
    ok: '새로 시작', danger: true,
  }))) return;
  exportProgress();
  const now = Date.now(), wrong = {};
  for (const w of words) {
    const n = ((stats[w.id] && !stats[w.id].del && stats[w.id].w) || 0) + ((o[w.id] && !o[w.id].del && o[w.id].w) || 0);
    if (n) wrong[w.id] = n;
  }
  saveMy({ ...myStore, round: { n: round + 1, at: now, w: wrong } }, { quiet: true });
  bookResetAt = now;
  save(KEY.bookResetAt, now);
  for (const id of Object.keys(stats)) if (!isMyId(id)) delete stats[id];
  for (const id of Object.keys(tombs)) if (!isMyId(id)) delete tombs[id];
  saveStats();
  save(OTHER_P + 'stats.v1', Object.fromEntries(Object.entries(o).filter(([id]) => isMyId(id))));
  save(OTHER_P + 'bookResetAt.v1', now);
  localStorage.removeItem(OTHER_P + 'session.v1');
  localStorage.removeItem(OTHER_P + 'day.v1');
  dropOtherMemo();
  const day = loadDay();
  if (Array.isArray(day.review)) { day.review = day.review.filter(isMyId); save(KEY.day, day); }
  dropSession();
  sync.now();
  renderSettings();
  toast(`단어책 ${round + 1}바퀴째를 시작해요`, 2600);
}

// ---------- 시작 ----------
function boot(fromLocal) {
  const status = $('#load-status');
  if (!words.length) {
    status.hidden = false;
    status.innerHTML = '';
    status.append(
      '단어 데이터를 찾지 못했어요.\n저장소에 ',
      el('code', null, DATA_FILES.join(', ')),
      ' 파일을 올렸는지 확인해 주세요.\n\n',
    );
    const b = el('button', 'btn secondary small', '폰에 있는 CSV 직접 열기');
    b.addEventListener('click', () => $('#csv-file').click());
    status.appendChild(b);
    $('#home-body').hidden = true;
    return;
  }
  status.hidden = true;
  $('#home-body').hidden = false;
  migrateOldWordMode();
  migrateVac();
  noticeBooks();
  fillDaySelects();
  if (fromLocal) { settings.from = days[0]; settings.to = days[days.length - 1]; }
  renderHome();
  // 단어를 다 불러온 뒤 홈이면 처음 한 번 사용법 둘러보기 (계정 화면이 먼저 뜨면 거기서 홈으로 올 때 show가 띄움)
  maybeTour();
}

// 지난 날짜를 시험일로 고르면 알려 주고 원래 값으로
function examOk(input) {
  if (!input.value || input.value >= dateStr()) return true;
  toast('지난 날짜는 시험일로 정할 수 없어요');
  input.value = settings.exam || '';
  return false;
}

function bind() {
  $('#day-from').addEventListener('change', e => setRange(+e.target.value, settings.to));
  $('#day-to').addEventListener('change', e => setRange(settings.from, +e.target.value));
  $('#unit-from').addEventListener('change', e => setUnitRange(e.target.value, $('#unit-to').value));
  $('#unit-to').addEventListener('change', e => setUnitRange($('#unit-from').value, e.target.value));
  $('#unit-chips').addEventListener('click', e => {
    const cb = e.target.closest('button'), codes = unitCodes(mainBook());
    if (!cb || !codes.length) return;
    const last = codes[codes.length - 1], p = unitParts(last);
    setUnitRange(cb.dataset.range === 'all' ? codes[0] : cb.dataset.range === 'last' ? last : codes.find(u => unitParts(u).v === p.v && unitParts(u).w === p.w), last);
  });
  $('#range-chips').addEventListener('click', e => {
    const cb = e.target.closest('button');
    const r = cb && cb.dataset.range;
    const last = days[days.length - 1];
    if (r === 'last') setRange(last, last);
    if (r === 'last3') setRange(days[Math.max(0, days.length - 3)], last);
    if (r === 'all') setRange(days[0], last);
  });
  onSeg('#seg-kind', v => { settings.kind = v; saveSettings(); });
  $('#opt-review-mix').addEventListener('change', e => { settings.reviewMix = e.target.checked; settings.prefsAt = Date.now(); saveSettings(); sync.soon(); }); // 기기끼리도 맞춤
  onSeg('#seg-layout', v => { ui.choiceLayout = v; save(UI_KEY, ui); });
  onSeg('#seg-week', v => { ui.weekStart = v; save(UI_KEY, ui); renderSched(); });
  // 설정 탭: 누른 탭의 카드만 보임. 앱을 켜 둔 동안은 마지막 탭을 기억
  let setTab = 'quiz';
  const showSetTab = t => {
    setTab = t;
    setSeg('#set-tabs', t);
    document.querySelectorAll('#settings .card[data-tab]').forEach(c => c.classList.toggle('tab-off', c.dataset.tab !== t));
    $('#set-tabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === t));
  };
  onSeg('#set-tabs', v => {
    const order = [...$('#set-tabs').children].map(b => b.dataset.v), d = order.indexOf(v) - order.indexOf(setTab);
    showSetTab(v);
    scrollTo(0, 0);
    if (d) for (const c of document.querySelectorAll('#settings .card[data-tab]:not(.tab-off)')) if (c.getBoundingClientRect().top < innerHeight) enterAnim(c); // 새 묶음은 옅게 나타남
  });
  showSetTab(setTab);
  $('#btn-set-plan').addEventListener('click', () => { if (ui.simpleHome) { renderHome(); planFrom = 'settings'; show('plan', false); } else goHome(); });
  onSeg('#seg-ko', v => { settings.showKo = v === 'show'; saveSettings(); renderHome(); });
  onSeg('#seg-sweep-w', v => setSweepKind('w', v));
  onSeg('#seg-sweep-e', v => setSweepKind('e', v));
  onSeg('#seg-sweep-first', v => setSweepKind('first', v));
  onSeg('#seg-sweep-strict', v => setSweep({ strict: v }));
  $('#sel-sweep-end').addEventListener('change', e => setSweepEnd(e.target.value));
  onSeg('#seg-new', v => { settings.newPerDay = +v; settings.prefsAt = Date.now(); saveSettings(); renderPlan(); sync.soon(); });
  // 학습 › 복습 › 더 하기를 눌러 그 단계로
  $('#today-flow').addEventListener('click', e => {
    const sp = e.target.closest('span[data-s]');
    if (!sp) return;
    if (sp.classList.contains('link')) { viewStage = sp.dataset.s; renderPlan(); }
    else if (!sp.classList.contains('on')) toast('오늘의 학습과 복습을 끝내면 열려요');
  });
  const setExam = v => { settings.exam = v; settings.examAt = Date.now(); saveSettings(); shareExam(v, settings.examAt); if (coachActive()) planCoach(true); coachMoved = false; renderHome(); sync.soon(); };
  $('#exam-date').addEventListener('change', e => { if (examOk(e.target)) setExam(e.target.value); });
  $('#btn-exam-clear').addEventListener('click', () => { $('#exam-date').value = ''; setExam(''); });
  $('#btn-start').addEventListener('click', () => startSession('today'));
  // 총정리면 지금 보이는 단계(몫 · 복습)로
  $('#btn-review').addEventListener('click', () => startSession('review', null, { part: !inSweep() ? '' : $('#card-today').dataset.stage === 'due' ? 'due' : 'sweep' }));
  $('#btn-day').addEventListener('click', () => startSession('day'));
  $('#btn-solo-close').addEventListener('click', () => { soloDay = null; renderHome(); });
  $('#btn-day-reset').addEventListener('click', () => { if (soloDay != null) deleteDayRecords(soloDay); });
  $('#btn-unknown-test').addEventListener('click', () => startSession('unknown'));
  $('#btn-extra-new').addEventListener('click', () => startSession('extraNew'));
  $('#btn-extra-review').addEventListener('click', () => startSession('extraReview'));
  onSeg('#seg-extra', v => { settings.extraN = +v; saveSettings(); renderPlan(); });
  // 슬라이더: 5개 단위로 5~100개
  $('#extra-range').addEventListener('input', e => { settings.extraN = +e.target.value; saveSettings(); renderPlan(); });
  $('#btn-wrong').addEventListener('click', () => startSession('wrong'));
  $('#btn-order').addEventListener('click', startOrder);
  $('#btn-resume').addEventListener('click', resumeSession);
  $('#btn-home-days').addEventListener('click', () => openTab('days'));
  $('#btn-resume-drop').addEventListener('click', async () => {
    if (!(await ask({ title: '정말 지울까요?', body: '이어하던 학습 기록이 지워져요.\n지운 기록은 되돌릴 수 없어요.', ok: '지우기', danger: true }))) return;
    dropSession();
    sync.soon();
    renderHome();
    toast('지웠어요');
  });
  $('#tabbar').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) openTab(b.dataset.tab); });
  // 검색: 글자를 칠 때마다 다시 그리지 않고 잠깐 멈추면 한 번
  let searchT = null;
  $('#book-search').addEventListener('input', e => {
    bookQuery = e.target.value;
    clearTimeout(searchT);
    searchT = setTimeout(() => renderList(), 140);
  });
  $('#btn-day-syn').addEventListener('click', () => { if (bookOnly != null) startSynSession(bookOnly); });
  $('#btn-day-study').addEventListener('click', () => { if (bookOnly != null) startDayStudy(bookOnly); });
  $('#btn-list-back').addEventListener('click', () => goHome());
  // 내 단어 올리기
  $('#btn-list-my').addEventListener('click', openMyImport);
  $('#btn-my-back').addEventListener('click', () => { if (myDraft) { myDraft = null; $('#my-preview').hidden = true; $('#my-step-input').hidden = false; } else goHome(); });
  $('#btn-my-redo').addEventListener('click', () => { myDraft = null; $('#my-preview').hidden = true; $('#my-step-input').hidden = false; });
  $('#btn-my-prompt').addEventListener('click', copyPrompt);
  $('#btn-my-cam').addEventListener('click', () => $('#my-cam').click());
  $('#btn-my-pics').addEventListener('click', () => $('#my-pics').click());
  for (const sel of ['#my-cam', '#my-pics']) $(sel).addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) addShots(fs); });
  $('#btn-my-ai').addEventListener('click', runMyAi);
  $('#btn-my-check').addEventListener('click', () => checkMyText($('#my-text').value));
  $('#btn-my-file').addEventListener('click', () => $('#my-file').click());
  $('#my-file').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) checkMyText(await f.text()); });
  $('#btn-my-save').addEventListener('click', saveMyDraft);
  $('#toast').addEventListener('click', () => { clearTimeout(toast.timer); $('#toast').hidden = true; }); // 알림은 누르면 닫힘
  $('#btn-my-export').addEventListener('click', () => { if (!myWords.length && !Object.keys(myStore.hit || {}).length) { toast('내보낼 내 단어가 없어요'); return; } exportMy(); });
  onSeg('#seg-my-per', v => { setMyCfg({ per: v === 'all' ? 'all' : +v }); renderHome(); }); // 홈의 오늘 숫자도 바로
  $('#btn-book-restart').addEventListener('click', restartBook);
  $('#plan-sum-card').addEventListener('click', () => { planFrom = null; show('plan'); });
  $('#btn-swp-more').addEventListener('click', () => { planFrom = null; show('plan'); });
  $('#btn-swp-fix').addEventListener('click', openSweepFix);
  $('#sweep-banner').addEventListener('click', () => setHomeView('sweep'));
  window.addEventListener('voca:modehome', () => setHomeView('mode')); // 총정리 홈에서 이 페이지의 모드를 누름 (index.html 모드 전환)
  $('#btn-plan-back').addEventListener('click', () => {
    if (planFrom === 'settings' && history.state && history.state.s === 'settings') { planFrom = null; renderSettings(); renderSyncStatus(); show('settings', false); }
    else goHome();
  });
  onSeg('#seg-filter', v => { listFilter = v; renderList(); });
  $('#book-day-btn').addEventListener('click', openBookDays);
  $('#btn-book-pick').addEventListener('click', openBookPicker);

  $('#btn-quit').addEventListener('click', quitQuiz);
  $('#btn-hint').addEventListener('click', useHint);
  $('#btn-idk').addEventListener('click', giveUp);
  // 푸는 중에도 그 문제 신고 (해석 강조처럼 답하기 전에 보이는 것). 답한 걸로 치지 않고 문제는 그대로
  $('#btn-qreport').addEventListener('click', () => { if (current === 'quiz' && q && !q.answered) openReport(reportCtx()); });
  $('#fb-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setFbTab(b.dataset.t); });
  setupSheetDrag();
  // 닫힐 때도 자연스럽게 나가게 (정답 시트 · 창 · 알림 · 둘러보기)
  [$('#feedback'), $('#toast'), $('#tour'), ...document.querySelectorAll('.dialog')].forEach(exitOnHide);
  $('#btn-next').addEventListener('click', next);
  $('#btn-qback').addEventListener('click', () => goBack());
  $('#btn-res-home').addEventListener('click', () => goHome());

  $('#btn-settings-back').addEventListener('click', () => goHome());
  $('#btn-report').addEventListener('click', () => openReport(null));
  // 못 보낸 신고가 있으면 앱을 열 때·인터넷이 돌아올 때 다시 보냄
  flushReports();
  window.addEventListener('online', () => flushReports());
  onSeg('#seg-accent', v => { settings.accent = v; saveSettings(); });
  onSeg('#again-preset', v => { setAgain(AGAIN_PRESETS[v] || AGAIN_REC); renderAgain(); });
  onSeg('#seg-kokb', v => { settings.koKb = v; saveSettings(); });
  onSeg('#seg-strict', v => { settings.strict = v; saveSettings(); $('#strict-desc').textContent = STRICT_DESC[v] || ''; });
  $('#rate').addEventListener('input', e => { settings.rate = +e.target.value; $('#rate-val').textContent = `${settings.rate}x`; saveSettings(); });
  $('#opt-autospeak').addEventListener('change', e => { settings.autoSpeak = e.target.checked; saveSettings(); });
  $('#opt-meaning').addEventListener('change', e => { settings.showMeaning = e.target.checked; saveSettings(); });
  $('#opt-appkb').addEventListener('change', e => { settings.appKeyboard = e.target.checked; saveSettings(); });
  $('#opt-simplehome').addEventListener('change', e => { ui.simpleHome = e.target.checked; save(UI_KEY, ui); applyHomeLayout(); });
  // 꾸미기 (js/look.js): 누르면 바로 앱 전체에 보임
  for (const [sel, k] of [['#seg-theme', 'theme'], ['#seg-size', 'size'], ['#seg-font', 'font'], ['#seg-react', 'react'], ['#seg-kb', 'kb'], ['#seg-quiz', 'quiz']]) {
    onSeg(sel, v => { LOOK.set({ [k]: v }); renderLook(); if (k === 'react') previewReact(); });
  }
  for (const [id, k] of [['#opt-fx-sound', 'sound'], ['#opt-fx-buzz', 'buzz'], ['#opt-kb-sound', 'kbSound']]) {
    $(id).addEventListener('change', e => {
      LOOK.set({ [k]: e.target.checked });
      if (!e.target.checked) return;
      if (k === 'sound') answerFx('ok', true); else if (k === 'buzz') answerFx('bad', true); else tone([[1800, .012]], .025, 'square');
    });
  }
  onSeg('#seg-days', v => { LOOK.set({ days: v }); renderHome(); });
  $('#opt-look-share').addEventListener('change', e => {
    LOOK.set({ share: e.target.checked });
    if (e.target.checked) { sync.now(); toast(sync.enabled ? '꾸미기를 다른 기기와 맞출게요' : '꾸미기도 백업에 들어가요. 동기화를 켜면 다른 기기와도 맞춰요'); }
    else toast('꾸미기는 이제 이 기기에만 저장돼요');
  });
  $('#btn-look-reset').addEventListener('click', async () => {
    if (!(await ask({ title: '꾸미기를 처음대로 돌릴까요?', body: '디자인·밝기·글자 크기·홈에 보일 것 등 화면 꾸미기만 처음 모습으로 돌아가요. 학습 기록과 설정은 그대로예요.', ok: '처음대로' }))) return;
    LOOK.reset(); renderLook(); toast('꾸미기를 처음대로 돌렸어요');
  });
  onSeg('#seg-base', v => { settings.baseAccept = v; saveSettings(); });
  $('#btn-test-voice').addEventListener('click', () => {
    speak('I tried to convince him of the danger.');
    if (window.speechSynthesis && !pickVoice()) toast('이 기기에서 영어 음성을 찾지 못했어요. 기기 설정의 음성(TTS)을 확인해 주세요', 3500);
  });
  $('#btn-export').addEventListener('click', exportProgress);
  $('#btn-tour').addEventListener('click', () => { goHome(false); setTimeout(startTour, 250); });
  $('#btn-sync-connect').addEventListener('click', async () => {
    const token = $('#sync-token').value.trim();
    if (!token) { toast('토큰을 붙여넣어 주세요'); return; }
    const btn = $('#btn-sync-connect');
    btn.disabled = true;
    btn.textContent = '연결 중…';
    try {
      const login = await sync.connect(token);
      $('#sync-token').value = '';
      toast(`${login} 계정으로 연결했어요`);
    } catch (e) {
      toast(e.status === 401 ? '토큰이 맞지 않아요. 다시 복사해서 붙여넣어 주세요' : '연결하지 못했어요. 인터넷과 토큰을 확인해 주세요', 3500);
    }
    btn.disabled = false;
    btn.textContent = '연결';
    renderSyncStatus();
  });
  $('#opt-ai').addEventListener('change', e => { setAiSwitch(e.target.checked); renderAiStatus(); });
  // 키 연결: 안 되면 까닭을 입력칸 아래에 남김 (토스트는 금방 사라져서)
  const keyError = e => {
    const d = e && e.detail ? `\n(${e.detail})` : '';
    if (!e || e.status == null || e instanceof TypeError) return '확인하지 못했어요. 인터넷을 확인해 주세요.';
    switch (e.reason) {
      case 'disabled': return `이 키를 만든 프로젝트에서 AI API가 꺼져 있어요. Gemini라면 aistudio.google.com/apikey 에서 새로 만든 키를 넣어 주세요.${d}`;
      case 'restricted': return `키에 사용 제한(웹사이트·API 제한)이 걸려 있어요. 제한 없는 키를 만들거나 제한을 풀어 주세요.${d}`;
      case 'region': return `이 지역에서는 쓸 수 없는 키래요.${d}`;
      case 'tokentype': return `Google이 이 키 종류를 받지 않았어요 (Gemini API·Vertex AI 둘 다 해 봤어요). aistudio.google.com/apikey 에서 'API 키 만들기'로 새로 만든 키를 넣어 주세요.${d}`;
      case 'unknown': return '어느 회사 키인지 알 수 없어요. 키를 처음부터 끝까지 다시 복사해 주세요. (Gemini AIza…·AQ.…, Groq gsk_…, OpenRouter sk-or-…, Claude sk-ant-…)';
      case 'busy': return `요청이 너무 많대요. 조금 뒤에 다시 해 주세요.${d}`;
      case 'nomodel': return '지금 쓸 수 있는 모델을 찾지 못했어요.';
      case 'invalid': return `키가 맞지 않대요. 앞뒤가 잘리지 않게 처음부터 끝까지 다시 복사해 주세요.${d}`;
      default: return `확인하지 못했어요 (${e.status}).${d}`;
    }
  };
  const connectKey = async (slot, input, btn, errBox, label, done) => {
    const key = input.value.trim();
    errBox.hidden = true;
    if (!key) { toast('API 키를 붙여넣어 주세요'); return; }
    btn.disabled = true;
    btn.textContent = '확인 중…';
    try {
      await aiConnect(key, slot);
      input.value = '';
      done();
    } catch (e) {
      errBox.textContent = keyError(e);
      errBox.hidden = false;
      toast('연결하지 못했어요. 아래에 까닭을 적어 뒀어요', 3000);
    }
    btn.disabled = false;
    btn.textContent = label;
    renderAiStatus();
  };
  $('#btn-ai-connect').addEventListener('click', () => connectKey('main', $('#ai-key'), $('#btn-ai-connect'), $('#ai-key-err'), '연결', () => toast(`${aiName()}에 연결했어요`)));
  // 에이전트용 키: 연결하면 홈 말을 새 AI로 다시 짓게 저장해 둔 말을 지움
  const forgetCoachSay = () => { localStorage.removeItem('voca.coachsay.v1'); localStorage.removeItem('voca.word.coachsay.v1'); };
  $('#btn-ai-coach-connect').addEventListener('click', () => connectKey('coach', $('#ai-coach-key'), $('#btn-ai-coach-connect'), $('#ai-coach-err'), '에이전트 AI 연결', () => { forgetCoachSay(); toast(`에이전트 말은 이제 ${aiName('coach')}가 지어요`); }));
  $('#btn-ai-coach-off').addEventListener('click', async () => {
    if (!(await ask({ title: '에이전트 AI 연결을 끊을까요?', body: '이 기기에서 에이전트용 키를 지워요. 에이전트 말은 채점과 같은 AI가 지어요.', ok: '연결 끊기' }))) return;
    aiDisconnect('coach');
    forgetCoachSay();
    renderAiStatus();
  });
  $('#btn-ai-adv-hide').addEventListener('click', () => {
    setAiAdv(false);
    renderAiStatus();
    toast(aiHasKey('coach') ? `숨겼어요. 에이전트 말은 계속 ${aiName('coach')}가 지어요` : '숨겼어요', 2500);
  });
  $('#btn-ai-off').addEventListener('click', async () => {
    if (!(await ask({ title: 'AI 재확인 연결을 끊을까요?', body: '이 기기에서 API 키를 지우고 규칙대로 채점해요.', ok: '연결 끊기' }))) return;
    aiDisconnect();
    renderAiStatus();
  });
  $('#btn-sync-now').addEventListener('click', async () => { await sync.now(); toast(sync.status === 'ok' ? '동기화했어요' : sync.error); });
  $('#btn-sync-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(sync.token); toast('토큰을 복사했어요. 다른 기기의 설정에 붙여넣으세요'); }
    catch { prompt('이 토큰을 복사하세요', sync.token); }
  });
  $('#btn-sync-off').addEventListener('click', async () => {
    const acct = sync.kind === 'account';
    if (!(await ask(acct ? { title: '로그아웃할까요?', body: '진도는 이 기기에 그대로 남아요. 다시 로그인하면 이어서 맞춰져요.', ok: '로그아웃' } : { title: '동기화 연결을 끊을까요?', body: '진도는 이 기기에 그대로 남아요.', ok: '연결 끊기' }))) return;
    if (acct) { await sync.now(); acctLogout(sync.token); } // 마지막으로 한 번 올리고
    sync.disconnect();
    renderSyncStatus();
  });
  $('#btn-acct-login').addEventListener('click', () => openAccount('login'));
  $('#btn-account').addEventListener('click', () => openAccountScreen());
  $('#btn-sched').addEventListener('click', openSched);
  $('#cc-sched-btn').addEventListener('click', openSched);
  $('#btn-set-account').addEventListener('click', () => openAccountScreen({ from: 'settings' }));
  $('#btn-account-back').addEventListener('click', () => {
    if (accountFrom === 'settings') { accountFrom = null; renderSettings(); renderSyncStatus(); show('settings', false); }
    else goHome();
  });
  $('#btn-acct-skip').addEventListener('click', () => { save(SKIP_KEY, true); accountGate = false; goHome(false); });
  $('#btn-acct-signup').addEventListener('click', () => openAccount('signup'));
  $('#btn-acct-pw').addEventListener('click', () => openAccount('password'));
  $('#btn-acct-delete').addEventListener('click', () => openAccount('delete'));
  // GitHub로 맞추던 기기: 한 번 더 GitHub와 맞춘 뒤 계정으로 (이 기기 진도가 계정에 올라감)
  $('#btn-acct-move').addEventListener('click', async () => {
    await sync.now();
    openAccount(hasLocalProgress() ? 'signup' : 'login');
  });
  $('#btn-import').addEventListener('click', () => $('#import-file').click());
  $('#import-file').addEventListener('change', e => { if (e.target.files[0]) importProgress(e.target.files[0]); e.target.value = ''; });
  $('#btn-reset').addEventListener('click', async () => {
    if (!(await ask({
      title: `${WORD ? '단어' : '예문'} 모드 진도를 모두 지울까요?`,
      body: `${WORD ? '예문' : '단어'} 모드 진도와 형광펜은 그대로 남아요.\n` + (sync.enabled ? '동기화된 다른 기기에서도 함께 지워져요.\n' : '') + '지운 진도는 되돌릴 수 없어요.',
      ok: '지우기', danger: true,
    }))) return;
    // 내 단어 기록이 있으면 같이 지울지 따로 물어봄 (취소·바깥을 누르면 내 단어는 남김)
    const hasMine = Object.keys(stats).some(isMyId);
    const both = hasMine && await ask({ title: '내 단어 기록도 지울까요?', body: `내 단어 ${Object.keys(stats).filter(isMyId).length}개의 이 모드 진도예요. 내 단어 목록은 어느 쪽이든 그대로 남아요.`, ok: '같이 지우기', cancel: '내 단어는 남기기', danger: true });
    if (!hasMine || both) {
      stats = {}; tombs = {};
      resetAt = Date.now(); // 다른 기기의 예전 기록도 함께 지워지게
      save(KEY.resetAt, resetAt);
    } else {
      // 단어책 단어 기록만: '단어책 새로 시작'처럼 그 시각 전 단어책 기록을 버림 (이 모드만)
      for (const id of Object.keys(stats)) if (!isMyId(id)) delete stats[id];
      for (const id of Object.keys(tombs)) if (!isMyId(id)) delete tombs[id];
      bookResetAt = Date.now();
      save(KEY.bookResetAt, bookResetAt);
    }
    saveStats();
    dropSession();
    localStorage.removeItem(KEY.day); // 오늘 고정해 둔 복습 목록도 (안 배운 단어가 복습으로 남지 않게)
    sync.now();
    toast(`${WORD ? '단어' : '예문'} 모드 진도를 초기화했어요`);
  });
  $('#btn-reload').addEventListener('click', async () => {
    await loadData();
    boot();
    renderSettings();
    toast(`단어 ${words.length}개 · DAY ${days[0]}~${days[days.length - 1]}`);
  });
  $('#btn-local-csv').addEventListener('click', () => $('#csv-file').click());
  // 복습: 목표일·시험일
  $('#plan-goal-date').addEventListener('change', e => setGoal(e.target));
  $('#btn-goal-clear').addEventListener('click', () => { const i = $('#plan-goal-date'); i.value = ''; setGoal(i); });
  // 단어 에이전트: 설정과 학습 계획 화면의 스위치, 일정 다시 짜기, 캐릭터를 누르면 폴짝
  $('#opt-coach-plan').addEventListener('change', e => toggleCoach(e.target.checked));
  $('#btn-main-book').addEventListener('click', openMainPicker);
  onSeg('#seg-rest-x', v => setRestX(+v));
  $('#btn-coach-talk').addEventListener('click', () => talkCoach());
  $('#btn-coach-replan').addEventListener('click', () => { if (planCoach(true)) { coachMoved = false; renderHome(); toast('남은 날에 맞춰 일정을 다시 짰어요'); } });
  // 에이전트 얼굴을 누르면 한 번 폴짝 뛰고 에이전트 바꾸기, 이름을 눌러도 바꾸기
  $('#cc-char').addEventListener('click', e => { if (dropOn()) return; const c = e.currentTarget; c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop'); setTimeout(changeCoach, 280); });
  $('#cc-who').addEventListener('click', changeCoach);
  // '새 버전 확인'을 빠르게(1.5초 안에 이어서) 7번 누르면 AI 고급 설정이 열림. 4번째부터 몇 번 남았는지 알려 줌
  let advTaps = 0, advAt = 0;
  $('#btn-update').addEventListener('click', async () => {
    const now = Date.now();
    advTaps = now - advAt < 1500 ? advTaps + 1 : 1;
    advAt = now;
    if (advTaps >= 4) {
      if (aiAdvOn()) { toast('AI 고급 설정은 이미 열려 있어요'); advTaps = 0; return; }
      if (advTaps < 7) { toast(`${7 - advTaps}번 더 누르면 AI 고급 설정이 열려요`, 1200); return; }
      advTaps = 0;
      setAiAdv(true);
      renderAiStatus();
      if (aiSwitch()) { toast('AI 고급 설정이 열렸어요'); $('#ai-adv').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      else toast('AI 고급 설정이 열렸어요. AI 사용하기를 켜면 보여요', 3000);
      return;
    }
    if (advTaps > 1) return; // 이어서 누르는 중엔 다시 확인하지 않음
    try {
      const v = await latestVersion();
      if (v && v !== APP_VERSION) { location.reload(); return; }
      toast('최신 버전이에요');
      renderVersion();
    } catch { toast('인터넷 연결을 확인해 주세요'); }
  });
  $('#csv-file').addEventListener('change', e => { if (e.target.files.length) importLocalCSV([...e.target.files]); e.target.value = ''; });

  // 컴퓨터 키보드 단축키 (설정 > 단축키에서 바꿈, js/keys.js). Enter는 늘 채점·계속하기
  // Shift·Ctrl·Alt·⌘에 붙인 동작은 그 키만 눌렀다 뗄 때 (대문자 치려고 Shift+글자를 누른 건 아님)
  let modAlone = null;
  document.addEventListener('keydown', e => {
    const c = keyOf(e);
    const others = { Shift: e.shiftKey, Control: e.ctrlKey, Alt: e.altKey, Meta: e.metaKey };
    modAlone = isModKey(c) && !e.repeat && !Object.keys(others).some(m => m !== modBase(c) && others[m]) ? c : null;
  }, true);
  document.addEventListener('keyup', e => {
    const c = keyOf(e);
    // 떼는 키 이름이 비거나 쪽이 다르게 오는 키보드도 있어서, 같은 조합 키면 누를 때 이름으로
    if (!modAlone || (c !== modAlone && c && modBase(c) !== modBase(modAlone))) return;
    const k = modAlone;
    modAlone = null;
    const a = current === 'quiz' && !keyCapture ? actionFor(keymap, k) : null;
    if (a) quizKey(a);
  });
  document.addEventListener('pointerdown', () => { modAlone = null; }, true);
  // 지금 눌려 있는 키: 꾹 누를 때 반복해 오는 키를 e.repeat 없이 보내는 키보드·입력기(한글 자판 등)도 있어서 직접 셈
  document.addEventListener('keydown', e => { const c = keyOf(e); keyAgain = e.repeat || heldKeys.has(c); heldKeys.add(c); }, true);
  document.addEventListener('keyup', e => { heldKeys.delete(keyOf(e)); }, true);
  // 보기 키를 일찍 떼면 고르기만 (Enter로 채점), 창을 벗어나면 그만
  document.addEventListener('keyup', e => { if (hold && keyOf(e) === hold.code) releaseHold(); }, true);
  window.addEventListener('blur', () => { heldKeys.clear(); stopHold(); });
  // 맞히는 그 순간에 소리를 켜면 늦어서, 누르기 시작할 때 미리 깨워 둠
  document.addEventListener('pointerdown', warmAudio, true);
  document.addEventListener('keydown', warmAudio, true);

  document.addEventListener('keydown', e => {
    if (current !== 'quiz' || keyCapture) return;
    const fb = !$('#feedback').hidden;
    if (fb && e.key === 'Enter') { e.preventDefault(); next(); return; }
    // 앞 문제를 보는 중엔 →로도 돌아감
    if (backFrom && e.key === 'ArrowRight' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) { e.preventDefault(); backToNow(); return; }
    // 4지선다: 숫자는 보기를 고르기만 하고 Enter로 채점 (마우스로 누르면 바로 채점)
    if (e.key === 'Enter' && !(q && q.answered) && !e.isComposing) {
      const p = $('#q-actions').querySelector('.choice.picked:not(:disabled)');
      if (p) { e.preventDefault(); p.click(); return; }
    }
    const plain = !e.metaKey && !e.ctrlKey && !e.altKey;
    const typing = !!(kb && q && !q.answered);
    const code = keyOf(e);
    if (plain && !e.isComposing && !isModKey(code)) {
      // 답하는 중엔 글자 키가 입력으로 먼저 감 (앱 키보드·글 칸)
      const answering = q && !q.answered && !fb;
      const editable = e.target && e.target.matches && e.target.matches('input, textarea, [contenteditable="true"]');
      // 글 칸에 쓴 글자가 있으면 화살표는 글자 사이를 옮기는 데 씀. 빈 칸이면 옮길 데가 없으니 ← 앞 문제 다시 보기로
      // (직접 입력 문제는 입력 칸에 커서가 들어가 있어서, 예전엔 빈 칸이어도 ←가 안 먹었음, 2026-12-01 사용자 신고)
      const caret = editable && /^Arrow/.test(code) && !!e.target.value;
      const blocked = answering && ((typing && kbTypes(code)) || (editable && isTypingKey(code)) || caret);
      const a = blocked ? null : actionFor(keymap, code);
      // 보기 키를 꾹 누르는 동안 반복해 오는 키는 무시 (고른 채로 채점을 기다림. 다시 고르거나 선을 처음부터 그리지 않게)
      if (hold && hold.code === code) { e.preventDefault(); keepHold(); return; }
      if (keyAgain && /^c[1-4]$/.test(a || '')) { e.preventDefault(); return; }
      if (a && quizKey(a)) { e.preventDefault(); if (/^c[1-4]$/.test(a)) startHold(code); return; }
    }
    if (typing && plain && kb.ko) { if (kb.key(e)) e.preventDefault(); return; }
    if (typing && plain) {
      // 한글 자판 상태(e.key가 'Process'나 한글)여도 누른 자리(e.code)의 영문자로 받음
      const byCode = /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : e.code === 'Space' ? ' ' : e.code === 'Quote' ? "'" : e.code === 'Minus' ? '-' : '';
      const ch = /^[a-zA-Z' -]$/.test(e.key) ? e.key.toLowerCase() : e.key.length !== 1 || e.key.charCodeAt(0) > 127 ? byCode : '';
      if (e.key === 'Enter') kb.submit();
      else if (e.key === 'Backspace') kb.type('back');
      else if (ch) kb.type(ch);
      else return;
      e.preventDefault();
    }
  });

  // 설정 > 단축키: 버튼을 누르고 쓸 키를 누름 (Backspace·Delete = 없음, 다른 곳을 누르면 그만)
  $('#btn-keys-reset').addEventListener('click', () => {
    stopKeyCapture();
    keymap = cleanKeys({}); save(KEYS_KEY, keymap);
    renderKeys(); toast('단축키를 처음대로 돌렸어요');
  });
  renderKeys(); // 퀴즈 버튼에 단축키 이름 달기
}

// ---------- 컴퓨터 단축키 (js/keys.js) ----------
const actionName = a => (KEY_ACTIONS.find(([k]) => k === a) || [a, a])[1];

// 퀴즈에서 단축키를 누름. 지금 할 수 없는 동작이면 false (그 키의 원래 동작을 막지 않게)
function quizKey(a) {
  const fb = !$('#feedback').hidden;
  const open = !!(q && !q.answered && !fb);
  if (a === 'quit') { quitQuiz(); return true; }
  if (a === 'back') return goBack();
  if (a === 'next') { if (!fb) return false; next(); return true; }
  if (a === 'speak') { if (!fb) return false; $('#fb-speak').click(); return true; }
  if (a === 'mark') {
    if (!fb) return false;
    $('#fb-mark').click();
    return true;
  }
  if (a === 'hint') { if (!open) return false; useHint(); return true; }
  if (a === 'idk') { if (!open || $('#btn-idk').hidden) return false; giveUp(); return true; }
  const i = ['c1', 'c2', 'c3', 'c4'].indexOf(a);
  if (i < 0 || !open) return false;
  const c = $('#q-actions').querySelectorAll('.choice')[i];
  if (!c || c.disabled) return false;
  $('#q-actions').querySelectorAll('.choice.picked').forEach(x => x.classList.remove('picked'));
  c.classList.add('picked');
  c.scrollIntoView({ block: 'nearest' });
  return true;
}

// 4지선다: 보기 키를 꾹 누르고 있으면 Enter 없이 바로 채점 (한 손으로 키보드를 쓰는 사람, 2026-11-30 사용자 요청).
// 짧게 누르면 지금처럼 고르기만. 꾹 누른 채 조금(HOLD_WAIT) 있으면 보기 테두리를 따라 파란 선이 한 바퀴 돌고(HOLD_MS), 다 돌면 그 보기를 누른 것과 같음.
// 바로 돌지 않는 건, 한 번 누르고 Enter를 치는 사람에겐 선이 아예 안 보이게 (누를 때마다 선이 번쩍이면 난잡해 보여서, 2026-12-01 사용자 요청)
const HOLD_WAIT = 300, HOLD_MS = 450;
let hold = null; // { code, c: 보기 버튼, wait: 선을 그리기 전 타이머, t: 선 타이머, done: 다 돌았음, off: 뗀 것 같아 기다리는 타이머 }
const heldKeys = new Set(); // 지금 눌려 있는 키 (bind의 keydown·keyup에서)
let keyAgain = false; // 방금 keydown이 꾹 누르는 동안 반복해 온 것인지
// 어떤 기기는 꾹 누르는 동안 '뗌 → 누름'을 번갈아 보냄. 떼고 잠깐(90ms) 안에 다시 눌리면 계속 누르고 있는 걸로
const HOLD_GRACE = 90;
function startHold(code) {
  stopHold();
  const c = $('#q-actions .choice.picked:not(:disabled)');
  if (!c) return;
  const wait = setTimeout(() => { if (hold && hold.wait === wait) { hold.wait = null; ringHold(c); } }, HOLD_WAIT);
  hold = { code, c, wait, t: null, done: false, off: null };
}
function ringHold(c) {
  if (!hold || hold.c !== c || hold.off || !c.isConnected || c.disabled) return;
  // 테두리 선: 보기 크기·모서리에 맞춘 둥근 사각형을 둘레 길이만큼 그려 감 (pathLength 없이 px로, 오래된 사파리도)
  const r = c.getBoundingClientRect(), cs = getComputedStyle(c), bw = parseFloat(cs.borderTopWidth) || 0, sw = 3;
  const w = r.width - sw, h = r.height - sw, rx = Math.max(0, Math.min((parseFloat(cs.borderTopLeftRadius) || 0) - sw / 2, w / 2, h / 2));
  const len = Math.ceil(2 * (w + h) - 8 * rx + 2 * Math.PI * rx) + 1;
  c.insertAdjacentHTML('beforeend', `<svg class="hold-ring" aria-hidden="true" width="${r.width}" height="${r.height}" style="left:${-bw}px;top:${-bw}px"><rect x="${sw / 2}" y="${sw / 2}" width="${w}" height="${h}" rx="${rx}" style="stroke-width:${sw}px;stroke-dasharray:${len}px ${len}px;stroke-dashoffset:${len}px;animation-duration:${HOLD_MS}ms"/></svg>`);
  c.classList.add('holding');
  const t = setTimeout(() => {
    if (!hold || hold.t !== t) return;
    hold.done = true;
    if (!hold.off) fireHold(); // 뗀 것 같아 기다리는 중이면, 다시 눌리면(keepHold) 그때 채점
  }, HOLD_MS);
  hold.t = t;
}
function fireHold() {
  const h = hold;
  stopHold();
  if (h && h.c.isConnected && !h.c.disabled && current === 'quiz' && q && !q.answered) h.c.click();
}
function releaseHold() {
  if (!hold || hold.off) return;
  hold.off = setTimeout(stopHold, HOLD_GRACE);
}
function keepHold() {
  if (!hold || !hold.off) return;
  clearTimeout(hold.off);
  hold.off = null;
  if (hold.done) fireHold();
  else if (!hold.t && !hold.wait) ringHold(hold.c);
}
function stopHold() {
  if (!hold) return;
  clearTimeout(hold.wait);
  clearTimeout(hold.t);
  clearTimeout(hold.off);
  hold.c.classList.remove('holding');
  hold.c.querySelectorAll('.hold-ring').forEach(x => x.remove());
  hold = null;
}

function renderKeys() {
  const box = $('#key-rows');
  box.innerHTML = '';
  for (const [a, name] of KEY_ACTIONS) {
    const row = el('div', 'key-row');
    const b = el('button', 'key-chip' + (keymap[a] ? '' : ' none'), keyLabel(keymap[a]));
    b.type = 'button';
    b.setAttribute('aria-label', `${name} 단축키 ${keyLabel(keymap[a])}, 눌러서 바꾸기`);
    b.addEventListener('click', () => (keyCapture && keyCapture.action === a ? stopKeyCapture() : startKeyCapture(a, b)));
    row.append(el('span', null, name), b);
    box.appendChild(row);
  }
  const fixed = el('div', 'key-row');
  fixed.append(el('span', null, '채점 · 계속하기'), el('span', 'key-chip fixed', 'Enter'));
  const held = el('div', 'key-row');
  held.append(el('span', null, '보기 바로 채점'), el('span', 'key-chip fixed', '보기 키 꾹'));
  box.append(fixed, held);
  // 퀴즈 버튼에 마우스를 올리면 단축키가 보이게
  for (const [id, a, name] of [['#btn-hint', 'hint', '힌트'], ['#btn-idk', 'idk', '모르겠어요'], ['#fb-speak', 'speak', '발음 듣기'], ['#fb-mark', 'mark', '형광펜'], ['#btn-quit', 'quit', '그만하기'], ['#btn-qback', 'back', '앞 문제 다시 보기']]) {
    $(id).title = keymap[a] ? `${name} (${keyLabel(keymap[a])})` : name;
  }
}

function stopKeyCapture() { if (keyCapture) keyCapture.stop(); }
function startKeyCapture(a, b) {
  stopKeyCapture();
  b.classList.add('listening');
  b.textContent = '키를 누르세요';
  let mod = null;
  const finish = code => {
    const r = assignKey(keymap, a, code);
    keymap = r.map;
    save(KEYS_KEY, keymap);
    stopKeyCapture();
    renderKeys();
    if (r.swapped) toast(`'${actionName(r.swapped)}' 키와 맞바꿨어요`);
    else if (r.narrowed) toast(`'${actionName(r.narrowed)}' 키는 ${keyLabel(keymap[r.narrowed])}로 바꿨어요`);
    else if (WHILE_ANSWERING.includes(a) && kbTypes(code)) toast('직접 입력 문제에선 이 키가 글자로 쳐져서 그때는 안 먹어요', 3500);
  };
  const down = e => {
    e.preventDefault(); e.stopPropagation();
    const c = keyOf(e);
    if (isModKey(c)) { if (!e.repeat) mod = c; return; }
    mod = null;
    if (e.ctrlKey || e.metaKey || e.altKey) { toast('Ctrl·Alt·⌘와 같이 누르는 키는 못 써요'); return; }
    if (c === 'Backspace' || c === 'Delete') { finish(''); return; }
    if (!c) { toast('이 키는 알아볼 수 없어요. 다른 키를 눌러 주세요'); return; }
    if (c === 'Enter' || c === 'Tab') { toast('Enter·Tab은 바꿀 수 없어요'); return; }
    finish(c);
  };
  const up = e => {
    e.preventDefault(); e.stopPropagation();
    const u = keyOf(e);
    if (mod && (u === mod || !u || modBase(u) === modBase(mod))) finish(mod);
  };
  const away = e => { if (e.target !== b) stopKeyCapture(); };
  // window에서 먼저 받아 다른 화면 단축키(Esc로 뒤로 등)가 먹지 않게
  window.addEventListener('keydown', down, true);
  window.addEventListener('keyup', up, true);
  document.addEventListener('pointerdown', away, true);
  keyCapture = {
    action: a,
    stop() {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up, true);
      document.removeEventListener('pointerdown', away, true);
      keyCapture = null;
      renderKeys();
    },
  };
}
bind();
window.__vocaStarted = true;
// 저장해 둔 단어로 바로 화면을 띄우고(모드 전환이 빠르게), 서버 확인은 뒤에서.
// 서버 CSV가 바뀌었을 때만 다시 그림. 처음 여는 기기면 서버에서 받을 때까지 기다림.
const quickTexts = cachedCSVTexts();
if (quickTexts.length) {
  setWords(rowsToWords(quickTexts));
  applyHighlightMap(load('voca.highlights.v1', {}));
  dataInfo = describeData(quickTexts, 0, []);
  boot(); accountOnStart(); renderSyncStatus(); sync.now();
}
loadData(quickTexts.length ? quickTexts : null).then(changed => {
  if (!quickTexts.length) { boot(); accountOnStart(); renderSyncStatus(); sync.now(); }
  else if (changed) boot();
}).catch(err => {
  if (!quickTexts.length) $('#load-status').textContent = '단어를 불러오지 못했어요: ' + err.message;
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') { if (words.length) sync.now(); return; }
  checkNewDay();
  checkUpdate();
  if (words.length) sync.now();
});
setInterval(() => { if (!document.hidden) checkNewDay(); }, 60000);

// 홈 화면 앱은 계속 켜져 있어서 새 버전이 안 보일 수 있음 → 앱을 열 때·앱으로 돌아올 때 확인
let updateReady = false;
// 쓰던 글·사진이 있는지 (새로고침하면 사라짐): 내 단어 올리기는 다른 화면에 가 있어도, 나머지(신고·에이전트·로그인·키 …)는 보이는 입력칸만. 단어장 찾기는 빼고
function unsavedInput() {
  if (myShots.length || myDraft || $('#my-typed').value.trim() || $('#my-text').value.trim()) return true;
  return [...document.querySelectorAll('textarea, input:not([type]), input[type="text"], input[type="password"]')]
    .some(x => x.id !== 'book-search' && x.value.trim() && x.value !== x.defaultValue && x.offsetParent);
}
// 퀴즈 중·에이전트가 답하는 중·쓰던 글이 있으면 새로고침을 미룸: 홈으로 갈 때(goHome)나 앱으로 돌아올 때 다시 봄
const canReload = () => updateReady && current !== 'quiz' && !coachTalking && !unsavedInput();
async function latestVersion() {
  const res = await fetch('version.txt?t=' + Date.now(), { cache: 'no-store' });
  return res.ok ? (await res.text()).trim() : '';
}
async function checkUpdate() {
  if (updateReady) { if (canReload()) location.reload(); return; }
  try {
    const v = await latestVersion();
    if (v && v !== APP_VERSION) {
      // 같은 새 버전으로는 한 번만 자동 새로고침 (혹시 옛 파일이 계속 오면 무한 새로고침 방지)
      try { if (sessionStorage.getItem('voca.reloadFor') === v) return; sessionStorage.setItem('voca.reloadFor', v); } catch {}
      updateReady = true;
      if (canReload()) location.reload();
    }
  } catch {}
}
checkUpdate();

// 설정의 앱 버전: 이 폰에서 돌아가는 버전과 서버의 최신 버전
const fmtVer = v => (/^\d{12}$/.test(v) ? `${v.slice(0, 4)}.${v.slice(4, 6)}.${v.slice(6, 8)}-${v.slice(8)}` : v);
async function renderVersion() {
  $('#app-ver').textContent = fmtVer(APP_VERSION);
  const st = $('#app-ver-state');
  st.textContent = '확인 중…';
  try {
    const v = await latestVersion();
    st.textContent = !v ? '' : v === APP_VERSION ? '· 최신 버전이에요' : `· 새 버전이 있어요 (${fmtVer(v)})`;
    $('#btn-update').textContent = v && v !== APP_VERSION ? '지금 새 버전으로' : '새 버전 확인';
  } catch { st.textContent = '· 인터넷 연결을 확인해 주세요'; }
}

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
