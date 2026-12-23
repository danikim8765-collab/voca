// 방울 에이전트가 화면에서 하는 일 (일반 · 네온을 뺀 디자인, <html class="drop-on">). 그리기와 출렁임은 js/drop.js.
//  - 에이전트 탭: D-28의 줄표 자리에 앉아 있다가, 인사하거나 감정이 드러나는 답일 때만 내 말 칸 위로 뛰어내림.
//    돌아갈 땐 화면 아래로 뛰어내려 사라졌다가 머리 위에서 떨어짐. 머리는 밀거나 화살표로 한 줄로 접힘(폰)
//  - 정답 시트 · 결과 · 일정 상의 · 사용법 안내: 작은 방울 하나를 옮겨 다니며 씀 (small)
// app.js가 방울이 나오는 디자인일 때만 불러옴. 왜 이렇게 했는지는 docs/기능기록서.md '방울 에이전트'
import { Drop } from './drop.js';

const $ = s => document.querySelector(s);
const mix = (a, b, t) => a + (b - a) * t;
const wait = ms => new Promise(r => setTimeout(r, ms));
const MOOD = { normal: 'idle', happy: 'happy', worry: 'worry', sleep: 'sleepy', cheer: 'cheer' }; // 에이전트 기분(js/ai.js) → 방울 표정
const phone = () => window.innerWidth < 700;
const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 언제 뛰어내릴까 ----------
const FEEL = /안녕|하이|반가|왔어|다녀왔|잘 ?자|굿나잇|고마|감사|미안|사랑해|신나|신난|기뻐|기쁘|행복|다 ?했|끝냈|끝났|해냈|맞았|맞혔|만점|백점|붙었|합격|망(했|할|함|한|쳤)|불안|걱정|무서|떨려|떨리|긴장|힘들|힘드|지쳤|지친|지쳐|피곤|졸려|졸리|졸림|우울|슬퍼|슬프|속상|짜증|화나|포기|못 ?하겠|어려워|스트레스|[ㅠㅜ]{2,}/;
const TASK = /뭐부터|짚어|퀴즈|문제 ?(내|줘)|알려|설명|뜻|어원|예문|발음|차이|일정|바꿔|바꾸|옮겨|추천|짜 ?줘|넣어|칠해|열어|보여|초기화|며칠|몇 ?개|언제|어떻게/;
/**
 * 이 답에 방울이 내 말 칸 위로 뛰어내릴지.
 * mood: 답에 붙은 기분, msg: 학생이 한 말, lately: 앞선 답들의 기분(최근 것부터, 안 내려왔으면 '')
 * 보통 답과 그냥 묻는 말에는 머리에 앉아 있고, 같은 기분으로 잇달아 또는 세 번 내리 뛰지는 않음
 */
export function dropRises(mood, msg = '', lately = []) {
  if (!['happy', 'cheer', 'worry', 'sleep'].includes(mood)) return false;
  if (TASK.test(msg) && !FEEL.test(msg)) return false;
  return lately[0] !== mood && !(lately[0] && lately[1]);
}

// ---------- 에이전트 탭 ----------
let drop = null, still = false, shown = false, root, log, head, seen = false;
let turn = 0, spoke = -1, came = null, up = '', rider = 0, reading = false;
const lately = [];
const usable = () => !!(drop && drop.ok && shown);

// 방울이 앉는 자리: 줄표 칸의 가운데, 굵은 선의 윗면. 줄표는 숨을 때 납작해져서 배치 크기로 잼
function measure() {
  const o = root.getBoundingClientRect(), d = $('#dday'), i = d.querySelector('i'), r = d.getBoundingClientRect(), h = head.getBoundingClientRect();
  const line = parseFloat(getComputedStyle(head).borderBottomWidth) || 0, k = parseFloat(getComputedStyle(d).getPropertyValue('--rk')) || .6;
  return { x: r.left + i.offsetLeft + i.offsetWidth / 2 - o.left, y: h.bottom - line - o.top, line, r: (i.offsetWidth / .56) * k };
}
// 줄표: 방울이 앉아 있으면 숨기고, 나가 있으면 보임
const seat = on => $('#dday').classList.toggle('has', on);

/** 탭을 열 때 (이야기를 그린 다음). hi: 열자마자 지을 표정 */
export function open(hi = 'normal') {
  root = $('.chat-card'); log = $('#cc-log'); head = $('.chat-head');
  if (shown && drop) { drawn(); mood(hi); return; } // 보고 있는데 말만 새로 그렸을 때
  still = lessMotion(); shown = true; turn++; reading = false;
  if (!drop) {
    initFold();
    drop = new Drop(root, { home, still });
    drop.ontap = tapped;
    new ResizeObserver(() => { if (shown && !F.on) drop.resize(); }).observe(root);
    new ResizeObserver(() => { if (shown && !F.on) drop.resize(); }).observe(head);
    log.addEventListener('scroll', scrolled, { passive: true });
    $('#cc-input').addEventListener('input', typed);
    document.fonts.ready.then(() => { if (shown) drop.resize(); });
  }
  document.documentElement.classList.toggle('drop-flat', !drop.ok); // 3D를 못 그리는 기기: 줄표 자리에 그림 (style.css)
  if (!drop.ok) return;
  drop.still = still; drop.colors(); drop.behind.at = -1e9; drop.reset(); drop.resize(); drop.nap(); tilt(true);
  drop.mood = 'idle';
  if (seen) { seat(true); mood(hi); } else { seen = true; seat(false); drop.enter(() => seat(true)).then(() => mood(hi === 'normal' ? 'happy' : hi)); }
}
/** 탭을 떠날 때 */
export function close() {
  shown = false; turn++; reading = false; rider = 0;
  if (F.on) { frame(null); foldEnd(F.p > .5); }
  if (!drop) return;
  tilt(false); clearTimeout(restT); if (drop.ok) drop.reset(); drop.sleep(); seat(true);
}
/** 이야기를 다시 그렸거나 글이 늘었을 때 */
export function drawn() {
  if (!usable()) return;
  if (reading) see();
  drop.refresh();
}
let restT = 0;
/** '기억하는 것'이 이야기를 덮을 때: 말 칸 위에 있었으면 머리로 */
export function away() { if (usable() && drop.where !== 'home') { turn++; back(); drop.setMood('idle'); } }
/** 앉은 자리에서 표정만 (카드를 눌러 일정이 바뀌었을 때 등) */
export function mood(m, ms = 1500) {
  if (!usable()) return;
  clearTimeout(restT); drop.setMood(MOOD[m] || 'idle');
  if (m !== 'normal') restT = setTimeout(() => { if (shown) drop.setMood('idle'); }, ms);
}
/** 학생이 말을 보냄: 생각하는 얼굴로 점 세 개를 봄. 이야기를 다시 그리기 전에 부름 */
export function think() {
  turn++; reading = true; up = '';
  if (!usable()) return;
  clearTimeout(restT);
  if (drop.where !== 'home' && !still) { const g = drop.groundOf(), r = drop.b.r; drop.ground = () => ({ x0: g.x, x1: g.x, y: g.y, r }); } // 칸 위에 있었으면 있던 자리에서 바로 뜀
  if (drop.where !== 'home') back();
  drop.setMood('think');
}
/** 답의 기분을 알게 됨 (받는 도중 한 번). t: 학생 말의 시각(그 말 칸을 찾음) */
export function speak(m, msg, t) {
  if (spoke === turn) return;
  spoke = turn;
  up = dropRises(m, msg, lately) ? m : '';
  lately.unshift(up); lately.length = 2;
  if (!usable()) return;
  if (drop.where !== 'home') back(); // 뛰어내리는 도중에 또 보냈을 때
  drop.setMood(up ? MOOD[up] : 'read');
  if (up) { reading = false; drop.look(null); }
  came = up ? climb(t, up, turn) : null;
}
/** 답을 다 보여 줌 */
export async function finish(m) {
  const id = turn, old = () => id !== turn;
  reading = false;
  if (!usable()) return;
  drop.look(null);
  if (!up) { mood(m || 'normal'); return; }
  const was = up;
  await came; if (old()) return;
  await wait(was === 'sleep' ? 1700 : was === 'worry' ? 1300 : 700); if (old()) return;
  await back(); if (old()) return;
  if (was === 'happy') mood('happy', 1200); else drop.setMood('idle');
}
// 답을 읽을 땐 이야기의 맨 끝 말을 봄
function see() {
  const list = log.querySelectorAll('.chat-msg.bot'), e = list[list.length - 1]; if (!e) return;
  const b = e.getBoundingClientRect(), o = root.getBoundingClientRect();
  drop.look(b.left - o.left + Math.min(b.width, 260) * .4, Math.min(b.bottom - o.top, log.getBoundingClientRect().bottom - o.top));
}
const mine = () => log.querySelector(`.chat-msg.me[data-t="${rider}"]`);
const gone = me => { if (!me) return true; const m = me.getBoundingClientRect(), l = log.getBoundingClientRect(); return m.top < l.top + 34 || m.bottom > l.bottom + 4; };
function back() { drop.look(null); return drop.goHome(() => seat(true)); }
// 내 말 칸의 윗면에 올라앉음. 앞 글의 마지막 줄을 덜 가리는 쪽을 고름
async function climb(t, m, id) {
  const old = () => id !== turn;
  if (drop.path) await drop.falling;
  if (old()) return;
  rider = t;
  const first = mine(); if (gone(first)) return;
  const r = phone() ? 17 : 21, o = root.getBoundingClientRect();
  let last = null; const seatUp = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--seat')) || 0; // 칸 밖으로 그은 테두리(픽셀) 위에
  const top = () => { // 이야기를 다시 그리면 칸도 새로 생기므로 늘 다시 찾음
    const e = mine(); if (!e) return last;
    const p = root.getBoundingClientRect(), b = e.getBoundingClientRect(), c = (b.left + b.right) / 2 - p.left;
    return last = { x0: Math.min(b.left - p.left + r * 1.25, c), x1: Math.max(b.right - p.left - r * 1.25, c), y: b.top - p.top - seatUp, r };
  };
  const g = top(), pre = first.previousElementSibling; let end = 0;
  if (pre) {
    const q = document.createRange(); q.selectNodeContents(pre);
    const rs = [...q.getClientRects()], low = Math.max(...rs.map(x => x.bottom));
    end = Math.max(0, ...rs.filter(x => x.bottom > low - 8).map(x => x.right));
  }
  drop.landX = Math.min(Math.max(mix(g.x0, g.x1, .5), end - o.left + r * 1.3), g.x1);
  setTimeout(() => { if (!old() && !still) seat(false); }, 230); // 방울이 떠난 뒤에 줄표
  if (still) seat(false);
  await drop.goTo(top, 'box');
  const off = () => old() || drop.where !== 'box';
  if (off()) return;
  const press = d => { const e = mine(); if (e && !still) e.animate([{ transform: 'none' }, { transform: `translateY(${d}px)`, offset: .3 }, { transform: 'none' }], { duration: 360, easing: 'ease-out' }); };
  press(4); // 앉는 무게에 칸이 살짝 눌림
  if (m === 'cheer') for (let i = 0; i < 3; i++) { await drop.hop(1, 1 - i * .2); if (off()) return; press(4 - i); }
  else if (m === 'happy') { await wait(260); if (off()) return; await drop.hop(1, .5); if (!off()) press(2); }
}

// ---------- 손가락 · 스크롤 · 글쓰기 · 기울임 ----------
let taps = 0, tapT = 0;
function tapped() {
  taps++; clearTimeout(tapT); tapT = setTimeout(() => { taps = 0; }, 900);
  if (taps >= 3 && drop.where === 'home' && !drop.path) { taps = 0; mood('cheer', 1400); drop.hop(1, .7); } else if (!reading) mood('happy', 1100);
}
let sy = 0, st = 0;
function scrolled() { // 이야기를 넘기면 물이 쏠림
  const y = log.scrollTop, t = performance.now(), v = (y - sy) / Math.max(t - st, 8), jump = Math.abs(y - sy) > 200;
  sy = y; st = t; if (!usable()) return;
  drop.behind.dirty = true;
  if (!still && !jump && !drop.path && Math.abs(v) > .15) drop.slosh((Math.random() < .5 ? -1 : 1) * v * .14, v * -.55);
  if (drop.where === 'box' && !drop.path && gone(mine())) back(); // 앉은 칸이 화면 밖으로 나가면 돌아감
  drop.wake();
}
let typeT = 0;
function typed(e) { // 칠 때마다 글자 쪽을 보고 살짝 떨림
  if (!usable() || drop.where !== 'home' || drop.path || reading) return;
  const o = root.getBoundingClientRect(), b = e.target.getBoundingClientRect(), c = drop.center();
  drop.look(b.left - o.left + 20 + Math.min(e.target.value.length * 13, b.width - 40), b.top - o.top);
  drop.poke(c.x + drop.b.r * .3, c.y + drop.b.r * .5, .22);
  clearTimeout(typeT); typeT = setTimeout(() => { if (!reading) drop.look(null); }, 1400);
}
// 폰을 기울이면 물이 아래쪽으로 쏠림. 아이폰·아이패드는 앱을 켤 때마다 허락 창이 떠야 해서 쓰지 않음
const canTilt = typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission !== 'function';
function tilt(on) {
  if (!canTilt) return;
  window.removeEventListener('devicemotion', tilted);
  if (on && !still) window.addEventListener('devicemotion', tilted); else drop.tilt = 0;
}
function tilted(e) {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null || !usable()) return;
  const w = (screen.orientation && screen.orientation.angle) || 0, side = w === 90 ? a.y : w === 270 ? -a.y : w === 180 ? a.x : -a.x;
  const v = Math.min(Math.max(side / 9.8, -1), 1);
  if (Math.abs(v - drop.tilt) > .05) { drop.tilt = v; drop.wake(); } // 손떨림에는 안 깨어나게
}

// ---------- 머리 접기 (폰) ----------
// p: 0 펼침 · 1 접힘. 움직이는 동안은 펼친 배치를 transform으로만 옮김. 이야기는 제자리에 있고 머리만 그 위를 미끄러짐
const FOLD_KEY = 'voca.coach.fold.v1';
const F = { p: 0, on: false, fn: null, raf: 0, moved: -1e3 };
let ext, tab, today, part;
const lay = () => { const o = head.getBoundingClientRect(); return { h: o.height, rc: part.map(e => { const r = e.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, h: r.height }; }), home: measure() }; };
function home() {
  if (!F.on) return measure();
  const a = F.a.home, b = F.b.home, p = F.p;
  return { x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), r: mix(a.r, b.r, p), line: a.line };
}
function foldBegin() { // 두 모습을 재고, 글자는 펼친 배치에 둔 채 머리 높이만 접힌 만큼으로 (펼침이 끝날 때 글자가 바뀌지 않게)
  if (F.on) return;
  const body = document.body, was = body.classList.contains('fold'), y = log.scrollTop;
  body.classList.add('fold'); F.b = lay();
  body.classList.remove('fold'); const maxO = log.scrollHeight - log.clientHeight; F.a = lay();
  head.style.height = F.b.h + 'px';
  Object.assign(F, { d: F.a.h - F.b.h, on: true, fresh: true, p: was ? 1 : 0 });
  // 이야기는 화면에서 제자리에 두고 머리만 덮거나 비켜 줌. 맨 위라 더 넘길 데가 없으면 그만큼(rest)만 머리와 같이 움직임
  if (was) {
    const max = log.scrollHeight - log.clientHeight, low = max > 0 && y > max - 3;
    F.rest = Math.max(y < 4 && !low ? F.d : 0, F.d - Math.max(maxO - y, 0)); log.scrollTop = y;
  } else { F.rest = Math.max(F.d - y, 0); log.scrollTop = Math.max(y - F.d, 0); }
  ext.hidden = false; ext.style.height = F.d + 6 + 'px'; sy = log.scrollTop; foldAt(F.p);
}
function foldAt(p) {
  F.p = p;
  ext.style.transform = `translateY(${-F.d * p}px)`; today.style.opacity = Math.max(1 - p * 2.6, 0);
  $('.chat-body').style.transform = F.rest ? `translateY(${F.rest * (1 - p)}px)` : '';
  part.forEach((e, i) => {
    const a = F.a.rc[i], b = F.b.rc[i], z = i || !a.h ? 1 : mix(1, b.h / a.h, p);
    e.style.transformOrigin = '0 0'; e.style.transform = p ? `translate(${(b.x - a.x) * p}px,${(b.y - a.y) * p}px) scale(${z})` : '';
  });
  if (!drop || !drop.ok) return;
  drop.behind.fast = true; drop.behind.part = F.rest > 1 || F.fresh ? null : head; // 바뀌는 칸만 다시 잼
  if (drop.where === 'home' && !drop.path) { const h = home(); drop.b.x = h.x; drop.b.r = h.r; }
  drop.refresh();
  if (F.fresh) { drop.behind.build(); drop.behind.dirty = true; F.fresh = false; }
}
function foldEnd(closed) {
  const y = log.scrollTop, low = y > log.scrollHeight - log.clientHeight - 3;
  head.style.height = ''; document.body.classList.toggle('fold', closed);
  for (const e of [...part, ext, today, $('.chat-body')]) e.style.transform = '';
  today.style.opacity = ''; ext.hidden = true; F.on = false; F.p = +closed;
  if (!closed) log.scrollTop = low ? 1e6 : y + F.d - F.rest;
  sy = log.scrollTop; mark(closed);
  try { localStorage.setItem(FOLD_KEY, closed ? '1' : ''); } catch { /* 저장이 막혀도 이번엔 접힘 */ }
  if (drop && drop.ok) { drop.behind.fast = false; drop.behind.part = null; drop.behind.at = -1e9; drop.resize(); drop.refresh(); }
}
function mark(closed) { tab.classList.toggle('up', closed); tab.setAttribute('aria-expanded', !closed); tab.setAttribute('aria-label', closed ? '머리 펼치기' : '머리 접기'); tab.title = closed ? '펼치기' : '접기'; }
function foldTo(closed) {
  foldBegin(); tab.classList.toggle('up', closed);
  if (still) { frame(null); foldEnd(closed); return; }
  const from = F.p, to = +closed; let t0 = 0;
  frame(t => {
    t0 = t0 || t; const u = Math.min(Math.max(t - t0, 0) / 360, 1);
    foldAt(mix(from, to, 1 - Math.pow(1 - u, 3.4)));
    if (u === 1) { frame(null); foldEnd(closed); }
  });
}
// 방울이 그려지기 바로 앞에 화면을 옮김: 화면과 방울 속 그림이 같은 순간의 것이 됨. 방울을 못 그리는 기기면 그냥 매 장면
function frame(fn) {
  F.fn = fn;
  if (drop && drop.ok) { drop.before = fn; if (fn) drop.wake(); return; }
  cancelAnimationFrame(F.raf);
  const go = t => { if (F.fn) { F.fn(t); F.raf = requestAnimationFrame(go); } };
  if (fn) F.raf = requestAnimationFrame(go);
}
function initFold() {
  const body = document.body;
  ext = $('.head-ext'); tab = $('#head-tab'); today = $('#cc-today'); part = ['#dday', '#cc-who', '#cc-sched-btn', '#cc-menu', '#head-tab'].map($);
  let was = ''; try { was = localStorage.getItem(FOLD_KEY); } catch { /* 저장이 막힌 창 */ }
  body.classList.toggle('fold', !!was); mark(!!was);
  const off = () => !phone() || body.classList.contains('kb-up') || !document.documentElement.classList.contains('drop-on');
  let s = null; // 누르면 접고 펴고, 밀면 손가락을 따라감
  head.addEventListener('pointerdown', e => { if (off() || e.button) return; s = { y: e.clientY, id: e.pointerId, on: false, p0: F.on ? F.p : +body.classList.contains('fold'), v: 0, ly: e.clientY, lt: e.timeStamp }; });
  head.addEventListener('pointermove', e => {
    if (!s || e.pointerId !== s.id) return;
    const d = e.clientY - s.y;
    if (!s.on) { if (Math.abs(d) < 6) return; s.on = true; try { head.setPointerCapture(s.id); } catch { /* 이미 뗀 손가락 */ } foldBegin(); }
    s.v = mix(s.v, (e.clientY - s.ly) / Math.max(e.timeStamp - s.lt, 1), .5); s.ly = e.clientY; s.lt = e.timeStamp;
    const p = Math.min(Math.max(s.p0 - d / F.d, 0), 1); frame(() => { foldAt(p); frame(null); });
  });
  const end = () => { if (!s) return; const q = s; s = null; if (q.on) { F.moved = performance.now(); foldTo(Math.abs(q.v) > .25 ? q.v < 0 : F.p > .5); } };
  head.addEventListener('pointerup', end); head.addEventListener('pointercancel', end);
  head.addEventListener('click', e => { if (performance.now() - F.moved < 80) { e.stopPropagation(); e.preventDefault(); } }, true); // 밀고 뗀 자리의 단추는 안 눌리게
  tab.addEventListener('click', () => foldTo(F.on ? F.p < .5 : !body.classList.contains('fold')));
}

// ---------- 작은 방울 (정답 시트 · 결과 · 일정 상의 · 사용법) ----------
let tiny = null, box = null, tinyN = 0;
/** host: 그림이 들어 있는 칸(다 준비되면 그림 대신 방울). act: 'hop' 한 번 뜀 · 'hops' 세 번 · 'sink' 움찔 */
export function small(host, m, act = '') {
  if (!box) { box = document.createElement('div'); box.className = 'drop-mini'; }
  if (tiny && !tiny.ok) return;
  const n = ++tinyN, size = host.clientWidth; if (!size) return;
  document.querySelectorAll('.drop-live').forEach(e => e.classList.remove('drop-live'));
  host.append(box);
  const calm = lessMotion() || document.documentElement.dataset.react === 'calm';
  if (!tiny) tiny = new Drop(box, { still: calm, flat: true, home: () => { const p = box.parentElement || box; return { x: box.clientWidth / 2, y: box.clientHeight - 16 - p.clientHeight * .06, r: p.clientWidth * .43, line: 0 }; } });
  if (!tiny.ok) { box.remove(); return; }
  host.classList.add('drop-live');
  tiny.still = calm; tiny.sleep(); tiny.reset(); tiny.behind.at = -1e9; tiny.resize(); tiny.col = null; tiny.colors(); tiny.nap(); tiny.refresh();
  tiny.mood = 'idle'; tiny.setMood(MOOD[m] || 'idle');
  if (calm) return;
  if (act === 'sink') { tiny.v[0] -= 5; tiny.v[1] += 2.4; }
  else if (act) { const k = act === 'hops' ? 3 : 1; (async () => { for (let i = 0; i < k && n === tinyN; i++) await tiny.hop(1, .62 - i * .12); })(); }
}
/** 닫히며 빠져나가는 복사본(app.js ghostOut)에 지금 모습을 옮겨 그림 */
export function copy(g) {
  const c = g.querySelector('.drop-mini canvas'); if (!c || !tiny || !tiny.ok) return;
  tiny.draw(); c.width = tiny.cv.width; c.height = tiny.cv.height;
  try { c.getContext('2d').drawImage(tiny.cv, 0, 0); } catch { c.closest('.drop-live')?.classList.remove('drop-live'); }
}
/** 미리 준비: 첫 정답 시트에서 멈칫하지 않게 한가할 때 한 번 */
export function warm() {
  if (tiny || !document.body) return;
  const h = document.createElement('div'); h.style.cssText = 'position:fixed;left:0;top:0;width:48px;height:48px;visibility:hidden;pointer-events:none';
  document.body.append(h); small(h, 'normal'); if (tiny) tiny.sleep(); if (box) box.remove(); h.remove();
}
