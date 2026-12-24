// 디자인 '노선도'의 카메라 (2026-12-24): 단어가 적힌 노선도 한 장(js/rail.js railMap)을 캔버스에 그리고, 그 안에서 다가가기 · 선 따라 다음 역으로 · 물러나기.
// 캔버스에 매 장면 새로 그려서 멀리서든 가까이서든 글자가 또렷하고, 배율 1에서 화면의 역 이름판과 자리 · 크기가 같아 바뀌는 순간이 안 보임.
// 무엇을 언제 보일지는 app.js '노선도의 지도'가 정함. 여기는 단어 데이터를 모름
import { railGeo, railPos, railAlong, railMid, railTrace } from './rail.js';

const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = x => Math.max(0, Math.min(1, x));
const span = (t, a, b) => clamp01((t - a) / (b - a)); // t가 a~b를 지나는 동안 0 → 1
const mix2 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

// CSS 움직임 곡선(cubic-bezier)을 그대로 씀: 화면의 다른 움직임과 같은 느낌으로 (style.css --ease-ride)
export function curve(css) {
  const v = (css.match(/-?[\d.]+/g) || []).map(Number), [x1, y1, x2, y2] = v.length === 4 ? v : [.5, 0, .15, 1];
  const at = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  return x => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) { const e = at(x1, x2, t) - x; if (Math.abs(e) < 1e-5) break; if (e > 0) hi = t; else lo = t; t = (lo + hi) / 2; }
    return at(y1, y2, t);
  };
}

// 글자 폭 재기: 글자 크기 1일 때. font = 화면의 .qw가 쓰는 { family, weight, ls 자간 }
let ruler = null;
export function measurer(font) {
  ruler = ruler || document.createElement('canvas').getContext('2d');
  const seen = new Map();
  return t => {
    if (!seen.has(t)) { ruler.font = `${font.weight} 100px ${font.family}`; seen.set(t, ruler.measureText(t).width / 100 + font.ls * t.length); }
    return seen.get(t);
  };
}

// 색 섞기 (#rrggbb · rgb()). 반투명으로 겹치면 밑색이 비쳐서 색 자체를 섞음
const rgbs = new Map();
function rgb(c) {
  if (!rgbs.has(c)) { ruler = ruler || document.createElement('canvas').getContext('2d'); ruler.fillStyle = c; const x = ruler.fillStyle; rgbs.set(c, x[0] === '#' ? [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)) : x.match(/[\d.]+/g).slice(0, 3).map(Number)); }
  return rgbs.get(c);
}
const tone = (a, b, t) => (t <= 0 || a === b ? a : t >= 1 ? b : `rgb(${rgb(a).map((v, i) => Math.round(mix(v, rgb(b)[i], t))).join()})`);

function capsule(ctx, x, y, w, h) {
  const r = Math.max(0, h / 2), a = Math.max(0, w / 2 - r);
  ctx.beginPath();
  ctx.arc(x - a, y, r, Math.PI / 2, Math.PI * 1.5);
  ctx.arc(x + a, y, r, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fill();
}
// 역 하나. st: 0 아직(빈 고리) · 1 바로(채움) · 2 다시(다른 색으로 채움) · 3 틀려서 다시 들를 역(다른 색 고리). plain = 문제에서처럼 빈 고리로 보일 정도
function station(ctx, p, x, y, s, st, plain, C, D) {
  const main = st > 1 ? C.again : C.line, full = st === 1 || st === 2;
  ctx.fillStyle = tone(main, C.line, plain);
  capsule(ctx, x, y, p.w * s, p.h * s);
  if (!full || plain > 0) { ctx.fillStyle = tone(full ? main : C.bg, C.bg, plain); capsule(ctx, x, y, (p.w - 2 * D.border) * s, (p.h - 2 * D.border) * s); }
  const f = p.f * s, show = 1 - span(Math.log(s), .7, 1.7); // 역 '속'까지 들어갔을 땐 글자가 화면을 덮지 않게
  if (f < 4.5 || !p.lines.length || !show) return;
  ctx.globalAlpha = show;
  ctx.fillStyle = full && plain < .5 ? C.on : C.text; // 바탕이 바뀌는 중에도 읽히게 글자색은 가운데서 한 번에
  ctx.font = `${C.font.weight} ${f}px ${C.font.family}`;
  const own = 'letterSpacing' in ctx;
  if (own) ctx.letterSpacing = `${C.font.ls * f}px`;
  const m = ctx.measureText('x'), up = ((m.fontBoundingBoxAscent || f * .95) - (m.fontBoundingBoxDescent || f * .25)) / 2;
  p.lines.forEach((t, i) => {
    const w = C.em(t) * f, ty = y + (i - (p.lines.length - 1) / 2) * D.lead * f + up;
    if (own) { ctx.fillText(t, x - w / 2, ty); return; }
    ctx.save(); // 자간을 못 정하는 사파리: 같은 폭이 되게 옆으로만 아주 조금 줄임
    ctx.translate(x - w / 2, ty); ctx.scale(w / (ctx.measureText(t).width || 1), 1); ctx.fillText(t, 0, 0);
    ctx.restore();
  });
  ctx.globalAlpha = 1;
}
// 한 장면. world = 카메라가 붙잡은 지도 자리, at = 그 자리가 보이는 화면 자리, s = 배율, plain = 문제에서처럼 빈 고리로 보일 정도(역 번호 → 0~1)
function paint(ctx, { M, st, C }, s, world, at, w, h, plain) {
  const g = railGeo(M, s), to = p => [at[0] + (p[0] - world[0]) * s, at[1] + (p[1] - world[1]) * s];
  ctx.beginPath();
  railTrace(ctx, M, g, to, s, (w + h) / s + g.e);
  ctx.lineWidth = Math.max(1.4, M.D.line * s);
  ctx.strokeStyle = C.line;
  ctx.stroke();
  M.pills.forEach((p, i) => {
    const [x, y] = to(railPos(M, g, i));
    if (Math.abs(x - w / 2) > (w + p.w * s) / 2 || Math.abs(y - h / 2) > (h + p.h * s) / 2) return;
    station(ctx, p, x, y, s, +st[i] || 0, plain[i] || 0, C, M.D);
  });
}
// 그림판. 보통은 화면과 같은 촘촘함으로, 느린 기기에서 장면이 밀리면(연달아 세 번) 움직이는 동안만 덜 촘촘하게 그림
function board(cv, w, h, max = 3) {
  let d = Math.min(max, devicePixelRatio || 1), last = 0, slow = 0, ctx = null;
  const size = () => { cv.width = Math.round(w * d); cv.height = Math.round(h * d); ctx = cv.getContext('2d'); ctx.lineJoin = 'round'; };
  size();
  return moving => {
    const now = performance.now();
    slow = moving && last && now - last > 24 ? slow + 1 : 0;
    last = moving ? now : 0;
    if (slow >= 3 && d > 1.25) { d = Math.max(1.25, d * .6); slow = 0; size(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(d, 0, 0, d, 0, 0); ctx.globalAlpha = 1;
    return ctx;
  };
}
// 장면을 이어 그림. 첫 장면은 바로 그리고, 시간은 다음 장면부터 셈 (문제를 그리느라 늦어도 움직임이 건너뛰지 않게)
function film(frame, total, end) {
  let raf = 0, t0 = 0, over = false;
  const stop = () => { if (over) return; over = true; cancelAnimationFrame(raf); end(); };
  const step = now => { if (!t0) t0 = now; const t = now - t0; frame(Math.min(t, total)); if (t >= total) stop(); else raf = requestAnimationFrame(step); };
  frame(0);
  raf = requestAnimationFrame(step);
  return { stop };
}
const whole = (view, s) => railMid(view.M, railGeo(view.M, s));

// 전체 지도 → i번 역. aim = { x, y, s } 그 역이 앉을 화면 자리와 배율. mapAt = 지도 가운데가 놓일 화면 자리
export function flyIn(cv, view, i, { mapAt, aim, hold, dur, fade, ease, w, h, onFade, end }) {
  const clean = board(cv, w, h), k = view.M.k, g0 = railGeo(view.M, k), p0 = railPos(view.M, g0, i), mid = whole(view, k);
  const from = [mapAt[0] + (p0[0] - mid[0]) * k, mapAt[1] + (p0[1] - mid[1]) * k], start = hold + dur * .9;
  return film(t => {
    const ctx = clean(t > hold), e = ease((t - hold) / dur), s = Math.exp(mix(Math.log(k), Math.log(aim.s), e));
    ctx.fillStyle = view.C.bg;
    ctx.fillRect(0, 0, w, h);
    paint(ctx, view, s, railPos(view.M, railGeo(view.M, s), i), mix2(from, [aim.x, aim.y], e), w, h, { [i]: span(e, .5, 1) });
    onFade(clamp01((t - hold) / (dur * .3)), clamp01((t - start) / fade)); // 이름표가 사라지는 정도, 문제 화면이 드러나는 정도
  }, start + fade, end);
}

// a번 역 → b번 역. 크기는 그대로 두고 지도의 선만 따라감 (물러났다 다가가지 않음, 2026-12-24 사용자). x0,y0 → x1,y1 = 떠날 때와 닿을 때 그 역의 화면 자리
// 이웃 역이면 지도 그대로(줄 끝이면 굽은 선을 돌아서), 멀리 있는 역(틀려서 다시 온 단어)이면 사이 역 몇 개만 지나치는 급행
const isNext = (a, b) => Math.abs(a - b) === 1;
export const travelTime = (M, a, b, base) => base * (!isNext(a, b) ? (a === b ? 1 : 1.6) : Math.floor(a / M.cols) === Math.floor(b / M.cols) ? 1 : 1.5);
function express({ M, st, C }, a, b) {
  const d = b < a ? -1 : 1, seq = a === b ? [a, b] : [...new Set([a, a + d, b - d, b])], left = (Math.floor(a / M.cols) % 2 ? -d : d) < 0;
  if (left) seq.reverse();
  return { view: { M: { ...M, pills: seq.map(i => M.pills[i]), cols: seq.length, rows: 1 }, st: seq.map(i => st[i]), C }, from: left ? seq.length - 1 : 0, to: left ? 0 : seq.length - 1 };
}
export function travel(cv, view, a, b, { x0, x1, y0, y1, dur, ease, w, h, end }) {
  const clean = board(cv, w, h), t = isNext(a, b) ? { view, from: a, to: b } : express(view, a, b), { M } = t.view, g = railGeo(M, 1), p0 = railPos(M, g, t.from), p1 = railPos(M, g, t.to);
  return film(ms => {
    const e = ease(ms / dur), at = isNext(a, b) ? railAlong(M, g, Math.min(a, b), a < b ? e : 1 - e) : mix2(p0, p1, e);
    paint(clean(true), t.view, 1, at, [mix(x0, x1, e), mix(y0, y1, e)], w, h, { [t.from]: 1 - span(e, 0, .3), [t.to]: span(e, .7, 1) });
  }, dur, end);
}

// 마지막 역 → 전체 지도가 카드 한 장으로. from = { x, y, s }, card = { left, top, width, height, r } 카드의 지도 자리(mapAt)
export function flyOut(cv, view, i, { from, mapAt, card, dur, ease, w, h, end }) {
  const clean = board(cv, w, h, 2), k = view.M.k, g1 = railGeo(view.M, k), p1 = railPos(view.M, g1, i), mid = whole(view, k);
  const to = [mapAt[0] + (p1[0] - mid[0]) * k, mapAt[1] + (p1[1] - mid[1]) * k];
  return film(t => {
    const ctx = clean(true), u = t / dur, e = ease(u), s = Math.exp(mix(Math.log(from.s), Math.log(k), e)), c = span(e, .25, 1);
    ctx.save();
    ctx.globalAlpha = 1 - span(u, .6, .95); // 카드가 거의 앉은 다음에 결과 화면이 드러나게
    ctx.fillStyle = view.C.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    const L = mix(0, card.left, c), T = mix(0, card.top, c), R = mix(w, card.left + card.width, c), B = mix(h, card.top + card.height, c), r = card.r * c;
    if (c > 0) {
      ctx.beginPath();
      ctx.moveTo(L + r, T); ctx.arcTo(R, T, R, B, r); ctx.arcTo(R, B, L, B, r); ctx.arcTo(L, B, L, T, r); ctx.arcTo(L, T, R, T, r); ctx.closePath();
      ctx.clip();
      ctx.globalAlpha = c;
      ctx.fillStyle = view.C.card;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    paint(ctx, { ...view, C: { ...view.C, bg: c > .5 ? view.C.card : view.C.bg } }, s, railPos(view.M, railGeo(view.M, s), i), mix2([from.x, from.y], to, e), w, h, { [i]: 1 - (from.s > 1 ? span(e, .42, .62) : span(e, 0, .35)) });
    ctx.restore();
  }, dur, end);
}
