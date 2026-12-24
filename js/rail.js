// 디자인 '노선도'의 지도와 노선 카드 (2026-12-24): 이번에 풀 단어가 역 이름으로 적힌 노선도 한 장. 다 풀면 카드로 모아 둠.
// 여기는 화면을 안 건드리는 계산만: 역 자리 · 선 모양 · 카드 만들기 · 기기끼리 합치기. 카메라와 그리기는 js/rail-cam.js, 연결과 창은 app.js
// 카드 = { id: 학습 번호(시작한 시각), t: 끝낸 시각, m: 'w'|'e' 끝낸 모드, l: 학습 이름, k: 단어 id를 줄바꿈으로 이은 역 차례 ('26|back off'처럼 띄어쓰기가 든 id가 있음), r: '112…' 역마다 1 바로 · 2 다시 }

export const RAIL_MAX = 300; // 모아 두는 장수
const STOPS_MAX = 600;

// ---------- 지도: 역 = 단어가 적힌 알약, 줄을 오가는 굵은 선 하나 ----------
// 단위 = 문제 화면에서 보이는 크기(px). 화면의 역 이름판(designs/route.css .qw)과 같은 치수라, 배율 1로 다가가면 지도의 역이 그대로 문제의 단어가 됨
export const PILL = { padX: .62, padY: .34, border: 9, line: 26, lead: 1.1 }; // 폰의 치수. padX · padY · lead는 글자 크기의 배수. 화면에선 app.js railLook이 실제 값을 읽어 넘김 (아이패드는 더 굵음)
const BLANK_W = 3.6; // 이름을 숨긴 역(예문 문제)의 글자 자리, 글자 크기의 배수

// 알약 하나의 크기. em(글) = 글자 크기 1일 때의 폭. 넓은 단어는 화면의 fitQw처럼 글자를 줄이고, 여러 낱말이면 줄을 바꿈
export function railPill(text, F, maxW, em, D = PILL) {
  const out = f => 2 * D.padX * f + 2 * D.border;
  if (!text) return { lines: [], f: F, w: BLANK_W * F + out(F), h: (D.lead + 2 * D.padY) * F + 2 * D.border };
  const parts = text.split(/\s+/).filter(Boolean), need = Math.max(...parts.map(em)) * F + out(F);
  const f = need > maxW ? Math.max(18, Math.floor(F * maxW / need) - 1) : F, room = (maxW - out(f)) / f;
  const lines = [];
  for (const x of parts) {
    const last = lines.length - 1;
    if (last >= 0 && em(`${lines[last]} ${x}`) <= room) lines[last] += ` ${x}`; else lines.push(x);
  }
  return { lines, f, w: lines.length > 1 ? maxW : em(lines[0]) * f + out(f), h: (D.lead * lines.length + 2 * D.padY) * f + 2 * D.border };
}

const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = x => Math.max(0, Math.min(1, x));
// 지도 한 장. pills = 역 차례대로 railPill, box = 지도 전체가 들어갈 화면 크기, rest = 배율 1에서 보이는 크기(다가갔을 때 옆 역 · 옆 줄이 안 보이게 벌어짐)
// 반환 { pills, cols, rows, k: 전체가 보이는 배율, far: 그때의 간격, near: 배율 1의 간격 }  간격 = { sx 역 사이, sy 줄 사이, e 줄 끝 역에서 꺾이는 곳까지 }
export function railMap(pills, box, rest = null, kMax = .8, D = PILL) {
  const n = pills.length, H = Math.max(...pills.map(p => p.h)), W = Math.max(...pills.map(p => p.w));
  let best = null;
  for (let cols = n < 4 ? 1 : box.w >= 700 && n > 8 ? 3 : 2; cols <= Math.min(n, 24); cols++) { // 단어마다 꺾이지 않게 한 줄에 둘 이상
    const rows = Math.ceil(n / cols), gap = H * .5;
    let sx = 0, end = 0;
    for (let i = 0; i < n; i++) {
      if (i % cols && pills[i - 1]) sx = Math.max(sx, (pills[i - 1].w + pills[i].w) / 2 + gap);
      if (i % cols === 0 || i % cols === cols - 1 || i === n - 1) end = Math.max(end, pills[i].w / 2);
    }
    const sy = H * 1.75, e = end + 4, bend = rows > 1 ? sy / 2 : 0;
    const wide = (cols - 1) * sx + 2 * (e + bend) + D.line, tall = (rows - 1) * sy + H;
    const k = Math.min(box.w / wide, box.h / tall, kMax);
    if (!best || k > best.k * 1.001) best = { cols, rows, k, far: { sx, sy, e }, wide, tall };
  }
  const { cols, rows, k, far } = best;
  // 남는 자리만큼 벌림: 위아래로는 줄 사이를, 옆으로는 역 사이를
  if (rows > 1) {
    far.sy = Math.min(H * 2.9, (box.h / k - H) / (rows - 1));
    const over = (cols - 1) * far.sx + 2 * far.e + far.sy + D.line - box.w / k; // 줄 사이가 벌어지면 꺾이는 원도 커짐
    if (over > 0) far.sy = Math.max(H * 1.75, far.sy - over);
  }
  if (cols > 1) far.sx = Math.max(far.sx, Math.min(far.sx * 1.35, (box.w / k - 2 * far.e - (rows > 1 ? far.sy : 0) - D.line) / (cols - 1)));
  const near = rest ? { sx: Math.max(far.sx, rest.w / 2 + W / 2 + 24), sy: Math.max(far.sy, rest.h / 2 + H), e: Math.max(far.e, rest.w / 2 + 12) } : far;
  return { pills, cols, rows, k, far, near, D };
}
// 배율 s에서의 간격: 멀리선 촘촘하게, 다가갈수록 벌어짐
export function railGeo(M, s) {
  const t = M.k < 1 ? clamp01((s - M.k) / (1 - M.k)) : 1;
  return { sx: mix(M.far.sx, M.near.sx, t), sy: mix(M.far.sy, M.near.sy, t), e: mix(M.far.e, M.near.e, t) };
}
export function railPos(M, g, i) {
  const r = Math.floor(i / M.cols), j = i % M.cols;
  return [(r % 2 ? M.cols - 1 - j : j) * g.sx, r * g.sy];
}
// i번 역에서 다음 역까지 선을 따라 f(0~1)만큼 간 자리. 줄 끝이면 바깥으로 나가 반 바퀴 돌아 아랫줄로
export function railAlong(M, g, i, f) {
  const a = railPos(M, g, i), b = railPos(M, g, i + 1);
  if (a[1] === b[1]) return [mix(a[0], b[0], f), a[1]];
  const d = Math.floor(i / M.cols) % 2 ? -1 : 1, r = g.sy / 2, arc = Math.PI * r, len = 2 * g.e + arc, at = f * len;
  if (at < g.e) return [a[0] + d * at, a[1]];
  if (at > g.e + arc) return [b[0] + d * (len - at), b[1]];
  const q = (at - g.e) / r;
  return [a[0] + d * (g.e + r * Math.sin(q)), a[1] + r - r * Math.cos(q)];
}
// 지도 전체의 가운데 (선이 꺾이는 곳까지 쳐서 좌우가 같음)
export const railMid = (M, g) => [(M.cols - 1) * g.sx / 2, (M.rows - 1) * g.sy / 2];

// 선: ctx(캔버스 · Path2D 흉내)에 그림. at = 지도 자리 → 화면 자리, s = 배율, bleed = 처음과 끝이 화면 밖으로 이어지는 길이
export function railTrace(ctx, M, g, at, s, bleed) {
  const n = M.pills.length, last = Math.ceil(n / M.cols) - 1, end = r => (M.cols - 1) * g.sx + g.e * (r % 2 ? 0 : 1);
  ctx.moveTo(...at([-bleed, 0]));
  for (let r = 0; r <= last; r++) {
    const back = r % 2, y = r * g.sy;
    if (r === last) { ctx.lineTo(...at([back ? -bleed : (M.cols - 1) * g.sx + bleed, y])); break; }
    const x = back ? -g.e : end(r), c = at([x, y + g.sy / 2]);
    ctx.lineTo(...at([x, y]));
    ctx.arc(c[0], c[1], g.sy / 2 * s, -Math.PI / 2, Math.PI / 2, !!back);
  }
}

const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// 카드에 넣는 그림(SVG 글): 화면의 지도와 같은 모양을 작게. st = 역마다 1 바로 · 2 다시. 색은 style.css '노선 카드'
export function railSvg(M, st, w, h) {
  const g = M.far, k = M.k, mid = railMid(M, g), f = x => +x.toFixed(2);
  const at = p => [w / 2 + (p[0] - mid[0]) * k, h / 2 + (p[1] - mid[1]) * k];
  let d = '';
  railTrace({
    moveTo: (x, y) => { d += `M${f(x)} ${f(y)}`; }, lineTo: (x, y) => { d += `L${f(x)} ${f(y)}`; },
    arc: (x, y, r, a, b, ccw) => { d += `A${f(r)} ${f(r)} 0 0 ${ccw ? 0 : 1} ${f(x)} ${f(y + r)}`; },
  }, M, g, at, k, w / k);
  let out = `<path class="rl" d="${d}" stroke-width="${f(Math.max(1.4, M.D.line * k))}"/>`;
  M.pills.forEach((p, i) => {
    const [x, y] = at(railPos(M, g, i)), pw = p.w * k, ph = p.h * k, again = st[i] === '2' ? ' again' : '';
    out += `<rect class="rp${again}" x="${f(x - pw / 2)}" y="${f(y - ph / 2)}" width="${f(pw)}" height="${f(ph)}" rx="${f(ph / 2)}"/>`;
    if (p.f * k >= 4.5) p.lines.forEach((t, j) => { out += `<text class="rt${again}" x="${f(x)}" y="${f(y + (j - (p.lines.length - 1) / 2) * M.D.lead * p.f * k + p.f * k * .35)}" font-size="${f(p.f * k)}">${esc(t)}</text>`; });
  });
  return `<svg class="rail-svg" viewBox="0 0 ${w} ${h}" aria-hidden="true">${out}</svg>`;
}

// 이번 학습의 역: 처음 나온 차례대로 한 번씩 (틀려서 다시 나온 건 같은 역). st = 0 아직 · 1 바로 · 2 다시 풀어 맞힘 · 3 틀려서 다시 들를 역
export function railStops(s) {
  const again = new Set([...(s.wrong || []), ...(s.hinted || [])]), done = new Set(s.done || []);
  const keys = [...new Set(s.queue || [])];
  return { keys, st: keys.map(k => (again.has(k) ? (done.has(k) ? 2 : 3) : done.has(k) ? 1 : 0)).join('') };
}
export function railCard(s, m, now) {
  const { keys, st } = railStops(s);
  if (!keys.length) return null;
  // 끝까지 푼 학습이라 아직인 역은 없음 (설정에서 '다시 나오기'를 꺼서 못 맞히고 끝난 역은 '다시'로)
  return cleanCard({ id: s.sid || now, t: now, m, l: s.label || '', k: keys.join('\n'), r: st.replace(/[03]/g, '2') });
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
