// 디자인 '노선도'의 노선 카드 (2026-12-24): 한 번 푼 학습을 노선도 한 장으로 그리고 모아 둠.
// 여기는 화면을 안 건드리는 계산만: 선 모양 · 역 자리 · 카드 만들기 · 기기끼리 합치기. 움직임과 창은 app.js
// 카드 = { id: 학습 번호(시작한 시각), t: 끝낸 시각, m: 'w'|'e' 끝낸 모드, l: 학습 이름, k: 단어 id를 줄바꿈으로 이은 역 차례 ('26|back off'처럼 띄어쓰기가 든 id가 있음), r: '112…' 역마다 1 바로 · 2 다시 }

export const RAIL_MAX = 300; // 모아 두는 장수
export const RAIL_W = 320, RAIL_H = 180;
const STOPS_MAX = 600;

// 0~1 사이 섞인 수 (같은 학습이면 언제 그려도 같은 노선)
function seeded(seed) {
  let s = (Math.floor(Number(seed) || 1) % 2147483646) + 1;
  return () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
}

// 역 n개의 노선: 줄을 오가며 꺾이는 선 하나 위에 같은 간격으로. 줄 끝을 학습마다 조금씩 다르게 들여서 카드마다 모양이 다름
// 반환 { d: 선, pts: [[x, y]], r: 역 반지름, line: 선 굵기 }
export function railLayout(n, seed = 1, w = RAIL_W, h = RAIL_H) {
  n = Math.max(1, Math.floor(n) || 1);
  const pad = 22, W = w - pad * 2, H = h - pad * 2, rnd = seeded(seed);
  // 역 사이 간격과 줄 사이 간격이 비슷해지는 줄 수
  let rows = 1;
  if (n > 6) {
    let best = Infinity;
    for (let r = 2; r <= 24; r++) {
      const gap = (W * .92 * r + H) / (n - 1), dy = H / (r - 1), off = Math.abs(Math.log(gap / dy / .72));
      if (off < best) { best = off; rows = r; }
    }
  }
  const dy = rows > 1 ? H / (rows - 1) : 0, c = Math.min(dy / 2, 16);
  const inset = () => W * [0, 0, .08, .16][Math.floor(rnd() * 4)];
  const v = []; // 꺾이는 곳
  let x = pad + (n > 6 ? inset() : 0);
  if (n < 5) x = w / 2 - W * (n - 1) / 10; // 역이 몇 개 없으면 가운데에 짧게
  for (let i = 0; i < rows; i++) {
    const y = rows > 1 ? pad + dy * i : h / 2;
    v.push([x, y]);
    x = n < 5 ? w - x : i % 2 ? pad + inset() : w - pad - inset();
    v.push([x, y]);
  }
  if (n === 1) { v[0][0] = w / 2 - W / 4; v[1][0] = w / 2 + W / 4; }
  // 모서리를 둥글린 선을 곧은 토막과 4분의 1 원으로 나눔
  const seg = [], f = a => +a.toFixed(2);
  let d = `M${f(v[0][0])} ${f(v[0][1])}`, p = v[0];
  const straight = to => { const l = Math.hypot(to[0] - p[0], to[1] - p[1]); if (l > .01) seg.push({ l, a: p, b: to }); d += `L${f(to[0])} ${f(to[1])}`; p = to; };
  for (let i = 1; i < v.length; i++) {
    const at = v[i], nx = v[i + 1];
    if (!nx) { straight(at); break; }
    const u = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const i1 = u(v[i - 1], at), o1 = u(at, nx);
    const s = [at[0] - i1[0] * c, at[1] - i1[1] * c], e = [at[0] + o1[0] * c, at[1] + o1[1] * c];
    straight(s);
    seg.push({ l: Math.PI * c / 2, o: [s[0] + o1[0] * c, s[1] + o1[1] * c], i1, o1 });
    d += `A${f(c)} ${f(c)} 0 0 ${i1[0] * o1[1] - i1[1] * o1[0] > 0 ? 1 : 0} ${f(e[0])} ${f(e[1])}`;
    p = e;
  }
  const len = seg.reduce((a, s) => a + s.l, 0), gap = n > 1 ? len / (n - 1) : len;
  const pts = [];
  for (let i = 0; i < n; i++) {
    let t = n > 1 ? gap * i : len / 2, k = 0;
    while (k < seg.length - 1 && t > seg[k].l) t -= seg[k++].l;
    const s = seg[k], q = Math.min(1, t / s.l);
    if (s.a) pts.push([f(s.a[0] + (s.b[0] - s.a[0]) * q), f(s.a[1] + (s.b[1] - s.a[1]) * q)]);
    else { // 원 위: 가운데에서 -나가는 쪽 → 들어온 쪽
      const g = q * Math.PI / 2;
      pts.push([f(s.o[0] - s.o1[0] * c * Math.cos(g) + s.i1[0] * c * Math.sin(g)), f(s.o[1] - s.o1[1] * c * Math.cos(g) + s.i1[1] * c * Math.sin(g))]);
    }
  }
  const r = Math.max(1.8, Math.min(7.5, gap * .32, dy ? dy * .32 : 99));
  return { d, pts, r: f(r), line: f(Math.max(1.6, r * .95)) };
}

// 노선도 그림 (SVG 글). st = 역마다 0 아직 · 1 바로 내림 · 2 다시 들러 내림. 색은 style.css '노선 카드'
export function railSvg(n, st = '', seed = 1) {
  const L = railLayout(n, seed), dots = w => L.pts.filter((p, i) => w(+st[i] || 0)).map(p => `M${p[0]} ${p[1]}h.01`).join('');
  const hole = +(L.r * 1.28).toFixed(2), dot = +(L.r * .8).toFixed(2);
  const path = (cls, d, w) => (d ? `<path class="${cls}" d="${d}" stroke-width="${w}"/>` : '');
  return `<svg class="rail-svg" viewBox="0 0 ${RAIL_W} ${RAIL_H}" aria-hidden="true">`
    + path('rl', L.d, L.line)
    + path('rl', dots(s => s !== 2), L.r * 2) + path('ra', dots(s => s === 2), L.r * 2)
    + path('rh', dots(() => true), hole)
    + path('rl', dots(s => s === 1), dot) + path('ra', dots(s => s === 2), dot)
    + '</svg>';
}

// 이번 학습의 역: 처음 나온 차례대로 한 번씩 (틀려서 다시 나온 건 같은 역)
export function railStops(s) {
  const again = new Set([...(s.wrong || []), ...(s.hinted || [])]), done = new Set(s.done || []);
  const keys = [...new Set(s.queue || [])];
  return { keys, st: keys.map(k => (again.has(k) ? (done.has(k) ? 2 : 0) : done.has(k) ? 1 : 0)).join('') };
}
export function railCard(s, m, now) {
  const { keys, st } = railStops(s);
  if (!keys.length) return null;
  // 끝까지 푼 학습이라 아직인 역은 없음 (설정에서 '다시 나오기'를 꺼서 못 맞히고 끝난 역은 '다시'로)
  return cleanCard({ id: s.sid || now, t: now, m, l: s.label || '', k: keys.join('\n'), r: st.replace(/0/g, '2') });
}
export function cleanCard(c) {
  if (!c || typeof c !== 'object' || !(c.id > 0) || typeof c.k !== 'string' || typeof c.r !== 'string') return null;
  const keys = c.k.split('\n').filter(Boolean).slice(0, STOPS_MAX);
  if (!keys.length) return null;
  return { id: +c.id, t: +c.t > 0 ? +c.t : +c.id, m: c.m === 'w' ? 'w' : 'e', l: String(c.l || '').slice(0, 60), k: keys.join('\n'), r: keys.map((_, i) => (c.r[i] === '2' ? '2' : '1')).join('') };
}
// 새것부터, 같은 학습은 한 장만, 최근 RAIL_MAX장
export function cleanCards(list) {
  const by = new Map();
  for (const x of Array.isArray(list) ? list : []) {
    const c = cleanCard(x), old = c && by.get(c.id);
    if (c && (!old || c.t > old.t || (c.t === old.t && JSON.stringify(c) > JSON.stringify(old)))) by.set(c.id, c);
  }
  return [...by.values()].sort((a, b) => b.t - a.t || b.id - a.id).slice(0, RAIL_MAX);
}
export const mergeCards = (a, b) => ({ v: 1, cards: cleanCards([...((a && a.cards) || []), ...((b && b.cards) || [])]) });
export const sameCards = (a, b) => JSON.stringify(cleanCards(a && a.cards)) === JSON.stringify(cleanCards(b && b.cards));
