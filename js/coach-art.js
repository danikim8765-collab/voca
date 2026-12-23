// 단어 에이전트 캐릭터 도트 그림 (48×48). 코드로 찍음: 부품(타원·다각형)을 쌓고 → 부품마다 명암 → 부품 사이 안쪽 선 → 바깥 외곽선 → 얼굴·효과.
// 기분(mood): idle 기본 · correct 정답(기쁨) · wrong 오답(걱정) · cheer 응원 · sleepy 졸림
// 옷(neon): 네온 테마일 때 입는 옷. 빛나는 칸은 색 대신 'n1'(모드 주색) · 'n2'(모드 보조색) 클래스라서 예문·단어 모드 색을 따라감.
//   고양이 = 후드 집업 + 헤드폰(졸릴 땐 후드를 뒤집어씀) · 햄스터 = 야구 점퍼 + LED 머리띠 · 부엉이 = 네온 안경 + 가디건 + 나비넥타이 · 슬라임 = 속빛 몸 + 빛나는 꽃 + 후드 담요
// 소품은 응원할 때만: 고양이 책 · 햄스터 해바라기씨(네온은 응원봉) · 부엉이 안경 + 깃펜 · 슬라임 꽃

export const COACH_NAMES = { cat: '고양이', hamster: '햄스터', owl: '부엉이', slime: '슬라임' };
// 에이전트 고르기 창에 보여 줄 한 줄 소개 (AI 에이전트의 이야기·말투는 js/ai.js COACH_PERSONA)
export const COACH_BIO = {
  cat: '헌책방에서 영어 소설을 몰래 읽으며 자란 까칠한 과외 선배. 칭찬은 짧게, 핵심만 콕.',
  hamster: '단어를 씨앗처럼 모으는 응원단장. 작은 진도에도 신나서 같이 달려요.',
  owl: '도서관 꼭대기를 지키는 사서 선생님. 차분하게 까닭과 어원을 짚어 줘요.',
  slime: '연못가에서 천천히 흡수하는 말랑한 쉼터 친구. 밀려도 괜찮다고 다독여요.',
};
export const COACH_MOODS = ['idle', 'correct', 'wrong', 'cheer', 'sleepy'];

const N = 48;

// ---------- 모양 ----------
const ell = (cx, cy, rx, ry) => (x, y) => ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1;
const poly = pts => (x, y) => {
  const px = x + .5, py = y + .5; let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
};
const or = (...f) => (x, y) => f.some(g => g(x, y));
const and = (...f) => (x, y) => f.every(g => g(x, y));
const not = f => (x, y) => !f(x, y);
const box = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const mir = f => (x, y) => f(x, y) || f(N - 1 - x, y); // 좌우 대칭
// 굵은 곡선 (2차 베지어를 따라 원을 찍음)
const tube = (p0, p1, p2, r0, r1 = r0) => {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, a = (1 - t) ** 2, b = 2 * (1 - t) * t, c = t * t;
    pts.push([a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1], r0 + (r1 - r0) * t]);
  }
  return (x, y) => pts.some(([px, py, r]) => (x + .5 - px) ** 2 + (y + .5 - py) ** 2 <= r * r);
};

// ---------- 캔버스 ----------
class Grid {
  constructor() { this.c = Array(N * N).fill(null); this.o = Array(N * N).fill(-1); this.parts = []; }
  get(x, y) { return x >= 0 && y >= 0 && x < N && y < N ? this.c[y * N + x] : null; }
  obj(x, y) { return x >= 0 && y >= 0 && x < N && y < N ? this.o[y * N + x] : -1; }
  set(x, y, col, obj = -1) { if (x >= 0 && y >= 0 && x < N && y < N) { this.c[y * N + x] = col; this.o[y * N + x] = obj; } }
  // 부품: 색 {base, shade, light, line(뒤 부품일 때 맞닿은 선), ol(바깥 외곽선)}
  // opt.shade [dx,dy]: 그 방향 칸이 부품 밖이면 그림자 · opt.light: 위(또는 왼쪽)가 밖이면 밝은 칸 · opt.cast: 이 부품이 앞일 때 뒤 부품에 지는 선 색
  part(mask, col, opt = {}) {
    const id = this.parts.length;
    const M = (x, y) => x >= 0 && y >= 0 && x < N && y < N && mask(x, y);
    const [sx, sy] = opt.shade || [1, 1];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!M(x, y)) continue;
      let c = col.base;
      if (col.shade && (!M(x + sx, y + sy) || (opt.shade2 && !M(x + opt.shade2[0], y + opt.shade2[1])))) c = col.shade;
      else if (col.light && (!M(x, y - 1) || (opt.lightL && !M(x - 1, y)))) c = col.light;
      this.set(x, y, c, id);
    }
    this.parts.push({ col, line: opt.line !== false, cast: opt.cast });
    return id;
  }
  // 칸만 칠하기 (부품 번호는 그대로, on=true면 이미 칠한 칸만)
  paint(mask, col, on = true) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (mask(x, y) && (!on || this.get(x, y))) this.c[y * N + x] = col;
  }
  // 글자 그림 찍기: 행 문자열 배열, 글자 → 색 ('.'·' '은 건너뜀). obj를 주면 그 부품 번호로(외곽선이 생김)
  stamp(x0, y0, rows, keys, obj) {
    rows.forEach((r, y) => [...r].forEach((k, x) => {
      if (k === '.' || k === ' ') return;
      if (obj === undefined && this.get(x0 + x, y0 + y) !== null) this.c[(y0 + y) * N + x0 + x] = keys[k];
      else this.set(x0 + x, y0 + y, keys[k], obj === undefined ? -3 : obj);
    }));
  }
  // 앞 부품과 맞닿은 뒤 부품 칸을 선으로
  innerLines() {
    const add = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const o = this.o[y * N + x]; if (o < 0) continue;
      const me = this.parts[o]; if (!me || !me.col.line) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const o2 = this.obj(x + dx, y + dy);
        if (o2 > o && this.parts[o2] && this.parts[o2].line) { add.push([x, y, this.parts[o2].cast || me.col.line]); break; }
      }
    }
    for (const [x, y, c] of add) this.c[y * N + x] = c;
  }
  // 바깥 외곽선: 맞닿은 부품의 ol 색 (아래 → 옆 → 위 순으로 고름)
  outline(col) {
    const add = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (this.c[y * N + x]) continue;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        if (!this.get(x + dx, y + dy)) continue;
        const o2 = this.obj(x + dx, y + dy);
        if (o2 === -2) continue;
        add.push([x, y, (this.parts[o2] && this.parts[o2].col.ol) || col]); break;
      }
    }
    for (const [x, y, c] of add) this.set(x, y, c, -2);
  }
}

// ---------- 같이 쓰는 색·조각 ----------
const FX = {
  y: '#ffd23f', Y: '#fff6c2', B: '#3d8bd9', O: '#9ad8ff', P: '#e6f7ff', s: '#7b6cf6', S: '#a99dff',
  h: '#ff5d7a', H: '#ffc2cf', W: '#ffffff',
};
const SPARK = ['..y..', '..y..', 'yyYyy', '..y..', '..y..'];
const SPARK_S = ['.y.', 'yYy', '.y.'];
const SWEAT = ['..B.', '.BOB', 'BOPB', 'BOOB', '.BB.'];
const HEART = ['.hh.hh.', 'hHhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'];
const ZZZ = ['sssss', '...s.', '..s..', '.s...', 'sssss'];
const ZZ_S = ['sss', '.s.', 'sss'];
function effects(g, mood, at = {}) {
  const fx = g.parts.length; g.parts.push({ col: { ol: '#2b2238' }, line: false }); // 효과 테두리는 캐릭터와 상관없이 짙은 색
  if (mood === 'correct') {
    g.stamp(...(at.spark1 || [1, 6]), SPARK, FX, fx);
    g.stamp(...(at.spark2 || [42, 3]), SPARK, FX, fx);
    g.stamp(...(at.spark3 || [43, 13]), SPARK_S, FX, fx);
  }
  if (mood === 'wrong') g.stamp(...(at.sweat || [40, 10]), SWEAT, FX, fx);
  if (mood === 'cheer') g.stamp(...(at.heart || [1, 24]), HEART, FX, fx);
  if (mood === 'sleepy') { g.stamp(...(at.z1 || [40, 1]), ZZZ, FX, fx); g.stamp(...(at.z2 || [44, 8]), ZZ_S, FX, fx); }
}
// 눈 (왼눈 x0,y0 · 5칸 폭). 오른눈은 좌우 대칭 자리, 반짝이는 칸은 같은 쪽(빛이 왼쪽 위에서 옴)
const EYES = {
  idle: [['.kkk.', 'kwwkk', 'kwwkk', 'kkkkk', 'kkkwk', '.kkk.'], 0],
  happy: [['.kkk.', 'k...k'], 2],
  wrong: [['kk...', '..kk.', '....k', '..kk.', 'kk...'], 0],
  sleepy: [['k...k', '.kkk.'], 3],
  blink: [['.....', 'kkkkk'], 2],
};
function eyes(g, kind, x0, y0, k) {
  const [rows, dy] = EYES[kind], keys = { k, w: '#ffffff' };
  g.stamp(x0, y0 + dy, rows, keys);
  const x1 = N - x0 - rows[0].length;
  g.stamp(x1, y0 + dy, kind === 'wrong' ? rows.map(r => [...r].reverse().join('')) : rows, keys);
}
const MOUTH = {
  omega: ['o.oo.o', '.o..o.'],
  smile: ['o....o', '.oooo.'],
  open: ['oooooo', 'orrrro', '.otto.', '..oo..'],
  wavy: ['.o..o.', 'o.oo.o'],
  small: ['.oo.', 'o..o', '.oo.'],
};
function mouth(g, kind, y, o) {
  const rows = MOUTH[kind];
  g.stamp(24 - rows[0].length / 2, y, rows, { o, r: '#9e2a3f', t: '#ff7a90' });
}
const faceOf = mood => ({ idle: 'idle', correct: 'happy', wrong: 'wrong', cheer: 'idle', sleepy: 'sleepy', blink: 'blink' })[mood];
const mouthOf = (mood, base) => ({ idle: base, blink: base, correct: 'open', wrong: 'wavy', cheer: 'open', sleepy: 'small' })[mood];
// 들어 올린 팔 (오른쪽, 응원할 때 소품을 듦)
function raisedArm(g, col, from, to, paw, cast) {
  g.part(tube(from, [(from[0] + to[0]) / 2 + 2, from[1]], to, 2.4, 2.2), col, { shade: [1, 1], cast });
  if (paw) g.part(ell(to[0] + .5, to[1] - .5, 2.4, 2.2), paw, { shade: [1, 1] });
}

// ---------- 고양이 ----------
const CAT = {
  fur: { base: '#f6a450', shade: '#de7d34', light: '#ffc888', line: '#ab5520' },
  cream: { base: '#fff4e2', shade: '#f2d1a8', line: '#cf9460' },
  ol: '#4a2416', stripe: '#cd6a2b', pink: '#ff8ea4', pinkD: '#e3657f', eye: '#2b1610', blush: '#ff9cb0', blush2: '#ffb9c4',
  hood: { base: '#3a3f7a', shade: '#282b58', light: '#4f56a0', line: '#171936', ol: '#0e0f24' },
};
function drawCat(g, mood, neon) {
  const P = CAT, H = P.hood, hoodUp = neon && mood === 'sleepy', cheer = mood === 'cheer';
  g.part(tube([32, 45], [44, 44], [41, 30], 2.3, 2), P.fur, { shade: [1, 0] }); // 꼬리
  const body = and(ell(24, 40, 10, 9), box(0, 0, 47, 46));
  const legL = and(ell(20, 41, 2.6, 6), box(0, 36, 47, 46)), legR = and(ell(28, 41, 2.6, 6), box(0, 36, 47, 46));
  const pawL = ell(20, 45.2, 2.7, 1.6), pawR = ell(28, 45.2, 2.7, 1.6);
  const feet = or(ell(15.5, 45.2, 3.4, 1.9), ell(32.5, 45.2, 3.4, 1.9));
  if (!neon) {
    g.part(body, P.fur, { shade: [1, 1], shade2: [2, 0] });
    g.part(and(ell(24, 41, 5, 7), body), { base: P.cream.base, shade: P.cream.shade }, { shade: [1, 0] });
    g.part(feet, P.fur, { shade: [0, 1] });
    g.part(or(legL, legR), P.fur, { shade: [1, 0], cast: P.fur.shade });
    g.part(or(pawL, pawR), P.cream, { shade: [0, 1] });
  } else {
    if (!hoodUp) g.part(and(ell(24, 33.5, 13.5, 4.6), box(0, 0, 47, 36)), H, { shade: [0, 1] }); // 등 뒤로 넘긴 후드 모자
    g.part(and(ell(24, 40.5, 11, 9.2), box(0, 0, 47, 44)), H, { shade: [1, 1], shade2: [2, 0] }); // 몸판 (몸보다 살짝 크게)
    g.part(feet, P.fur, { shade: [0, 1] });
    const slL = and(ell(19.5, 40, 3.3, 5.5), box(0, 34, 47, 44)), slR = and(ell(28.5, 40, 3.3, 5.5), box(0, 34, 47, 44));
    g.part(or(slL, slR), H, { shade: [1, 0], cast: H.shade }); // 소매
    g.part(or(pawL, pawR), P.cream, { shade: [0, 1] }); // 소매 끝으로 나온 앞발
  }
  // 귀 · 머리
  const earL = poly([[8.5, 21], [9, 10], [10.5, 4.5], [12.5, 3.8], [17, 7], [22, 12]]);
  const ears = mir(earL);
  const head = or(ell(24, 21, 16, 12.5), ell(24, 25, 17, 8.2));
  const hoodOut = or(ell(24, 21.5, 18.5, 14.5), ell(24, 27, 19, 8.5)), face = ell(24, 24, 14, 10.5);
  if (hoodUp) {
    g.part(and(hoodOut, box(0, 0, 47, 36)), H, { shade: [1, 2] });
    g.part(head, P.fur, { shade: [1, 2], light: true, lightL: true, cast: H.shade });
    g.part(and(hoodOut, not(face), box(0, 0, 47, 36)), H, { shade: [1, 1], lightL: true }); // 얼굴 둘레 후드
    g.part(and(ears, box(0, 0, 47, 12)), P.fur, { shade: [1, 1], cast: H.line }); // 후드 구멍으로 나온 귀
  } else {
    g.part(ears, P.fur, { shade: [1, 1] });
    g.part(head, P.fur, { shade: [1, 2], lightL: true });
  }
  g.innerLines();
  // 귀 안쪽
  { g.stamp(11, 7, ['p...', 'pp..', 'ppp.', 'ppp.', '.pp.'], { p: P.pink }); g.stamp(33, 7, ['...p', '..pp', '.ppp', '.ppp', '.pp.'], { p: P.pink }); }
  g.paint(ell(24, 29, 5.5, 3.4), P.cream.base); // 입가
  g.stamp(20, 10, ['s...ss...s', 's...ss...s', '....ss....'], { s: P.stripe }); // 이마 무늬
  if (!hoodUp) { g.stamp(8, 21, ['ss', '', 'ss'], { s: P.stripe }); g.stamp(38, 21, ['ss', '', 'ss'], { s: P.stripe }); }
  eyes(g, faceOf(mood), 14, 20, P.eye);
  g.stamp(22, 27, ['pppp', '.dd.'], { p: P.pink, d: P.pinkD });
  mouth(g, mouthOf(mood, 'omega'), 29, P.ol);
  g.stamp(10, 27, ['.cbb', 'cbb.'], { b: P.blush, c: P.blush2 }); g.stamp(34, 27, ['bbc.', '.bbc'], { b: P.blush, c: P.blush2 });
  if (neon) {
    const n = { a: 'n1', b: 'n2', d: '#0e0f24', h: '#5a62b0', m: '#1d1f3f', s: '#c9cde8' };
    if (hoodUp) {
      g.paint(and(not(face), ell(24, 24, 15, 11.5), box(0, 0, 47, 33)), 'n1'); // 얼굴 둘레 끈 고리
    } else {
      for (let y = 35; y <= 43; y++) g.set(23, y, 'n1', 2); // 지퍼
      g.stamp(22, 36, ['.s'], n);
      g.stamp(20, 34, ['h', 'h', 'h', 'b'], n); g.stamp(27, 34, ['h', 'h', 'h', 'b'], n); // 후드 끈
      // 헤드폰: 귀 사이 띠 + 양 볼 옆 컵
      g.paint(and(ell(24, 21, 16.5, 13.5), not(ell(24, 21, 14.6, 11.6)), box(0, 0, 47, 21)), '#1d1f3f', false);
      g.paint(and(ell(24, 21, 16.5, 13.5), not(ell(24, 21, 14.6, 11.6)), box(18, 0, 29, 10)), 'n1', false);
      const cup = ['.ddd.', 'dmmmd', 'dmamd', 'dmamd', 'dmamd', 'dmmmd', '.ddd.'];
      g.stamp(5, 19, cup, n, 61); g.stamp(38, 19, cup, n, 61);
    }
    // 밑단 · 소매 시보리
    for (let x = 12; x <= 36; x++) if (g.parts[g.obj(x, 44)] && g.parts[g.obj(x, 44)].col === H) g.c[44 * N + x] = 'n1';
    g.stamp(17, 43, ['bbbbb'], n); if (!cheer) g.stamp(26, 43, ['bbbbb'], n);
  }
  if (cheer) { // 두 앞발로 펼친 책을 들어 보임
    const book = ['.oooooo..oooooo.', 'oWWWWWWooWWWWWWo', 'oWllllWooWllllWo', 'oWWWWWWooWWWWWWo', 'oWlllWWooWlllWWo', 'oWWWWWWooWWWWWWo', 'rrrrrrrrrrrrrrrr', '.rrrrrr..rrrrrr.'];
    g.stamp(16, 33, book, neon ? { o: '#0e0f24', W: '#2c3064', l: 'n1', r: 'n2' } : { o: '#4a2416', W: '#fffaf0', l: '#c9b8a6', r: '#e8505b' }, 60);
    const paw = ['.cc.', 'cccc', 'cccs', '.ss.'];
    g.stamp(13, 35, paw, { c: P.cream.base, s: P.cream.shade }, 61); g.stamp(31, 35, paw, { c: P.cream.base, s: P.cream.shade }, 61);
  }
  effects(g, mood, cheer ? { heart: [0, 31] } : {});
  g.outline(P.ol);
}

// ---------- 햄스터 ----------
const HAM = {
  fur: { base: '#f0ad5c', shade: '#d48a3d', light: '#ffcd8f', line: '#a8652a' },
  cream: { base: '#fff4e4', shade: '#f0d6b4', line: '#d1a273' },
  ol: '#4b2a17', stripe: '#c9792f', pink: '#ffa3b5', pinkD: '#ef7f96', eye: '#2b1810', blush: '#ffb3c1', blush2: '#ffd0d8',
  paw: { base: '#ffe9df', shade: '#f2c8bb' }, foot: { base: '#f7c2b5', shade: '#e2a091' },
  jacket: { base: '#2b3a78', shade: '#1d2856', light: '#3d4f9a', line: '#121a3c', ol: '#0b1026' },
  sleeve: { base: '#e9e2d3', shade: '#c8bea9', light: '#fbf7ee', line: '#8f846f', ol: '#2b261c' },
};
function drawHamster(g, mood, neon) {
  const P = HAM, J = P.jacket, cheer = mood === 'cheer';
  const body = and(or(ell(24, 30, 17.5, 15), ell(24, 37, 18.5, 8.5)), box(0, 0, 47, 45));
  // 귀
  const ear = mir(ell(12.5, 15, 4.6, 4.4));
  g.part(ear, P.fur, { shade: [1, 1] });
  // 몸 (머리와 몸이 한 덩어리)
  g.part(body, P.fur, { shade: [1, 2], light: true, lightL: true });
  // 볼·배 크림 (볼주머니가 볼록)
  const cream = and(body, or(ell(24, 38, 13, 9), mir(ell(13.5, 31.5, 6.8, 5.6)), ell(24, 31, 6, 4)));
  g.part(cream, P.cream, { shade: [1, 1], line: false });
  // 뒷발
  g.part(mir(ell(16.5, 45, 3.2, 1.7)), P.foot, { shade: [0, 1] });
  if (neon) {
    // 야구 점퍼: 턱 아래로 둥글게 파인 목선, 몸 아래를 감쌈
    const jk = and(body, not(ell(24, 28.5, 12.5, 7.5)), box(0, 31, 47, 47));
    g.part(jk, J, { shade: [1, 1], shade2: [2, 0] });
    // 소매: 양옆에서 배 앞으로 모은 팔
    g.part(mir(tube([9, 32], [7.5, 37], [9, 40.5], 2.6, 2.3)), P.sleeve, { shade: [1, 1], cast: P.sleeve.shade });
  }
  if (cheer) raisedArm(g, neon ? P.sleeve : P.fur, [39, 31], [41.5, 17], null, neon ? P.sleeve.shade : P.fur.shade);
  // 앞발 (배 앞에 모음)
  if (neon) g.part(mir(ell(9.5, 43, 2.3, 1.9)), P.paw, { shade: [0, 1], cast: P.paw.shade });
  g.innerLines();
  // 귀 안쪽 · 이마 줄
  g.paint(mir(ell(12.5, 15.5, 2.4, 2.3)), P.pink);
  g.stamp(23, 15, ['ss', 'ss', 'ss', '..'], { s: P.stripe });
  g.stamp(19, 16, ['s', 's'], { s: P.stripe }); g.stamp(28, 16, ['s', 's'], { s: P.stripe });
  eyes(g, faceOf(mood), 14, 23, P.eye);
  g.stamp(23, 29, ['pp'], { p: P.pinkD });
  if (!neon) { const paw = ['.ss.', 'sffs']; g.stamp(18, 38, paw, { s: P.paw.shade, f: '#e8a99b' }); g.stamp(26, 38, paw, { s: P.paw.shade, f: '#e8a99b' }); } // 배 앞에 모은 앞발 (살짝만)
  const m = mouthOf(mood, 'teeth');
  if (m === 'teeth') g.stamp(21, 30, ['o.oo.o', '.oWWo.', '..WW..'], { o: P.ol, W: '#ffffff' });
  else mouth(g, m, 30, P.ol);
  g.stamp(10, 30, ['cbbc'], { b: P.blush, c: P.blush2 }); g.stamp(34, 30, ['cbbc'], { b: P.blush, c: P.blush2 });
  if (neon) {
    const n = { a: 'n1', b: 'n2', d: '#0b1026', k: '#1d2856', w: '#f5f0e4' };
    const isJ = (x, y) => g.obj(x, y) >= 0 && g.parts[g.obj(x, y)].col === J;
    // 시보리: 목선 빛 · 밑단 두 줄
    for (let x = 0; x < N; x++) {
      if (isJ(x, 43)) g.c[43 * N + x] = 'n2';
      if (isJ(x, 44)) g.c[44 * N + x] = 'n1';
      for (let y = 30; y < 43; y++) if (isJ(x, y)) { g.c[y * N + x] = 'n1'; break; }
    }
    g.paint(mir(and(tube([9, 32], [7.5, 37], [9, 40.5], 2.6, 2.3), box(0, 41, 47, 42))), 'n2', true); // 소매 시보리
    g.stamp(27, 37, ['a..a', 'a..a', '.aa.'], n); // 가슴 글자 V
    for (const y of [37, 40]) g.stamp(23, y, ['ww'], n); // 단추
    // 응원 머리띠: 머리 위 띠 + 더듬이 두 개 끝에 빛 방울
    for (let x = 16; x <= 31; x++) for (let y = 10; y < 30; y++) if (g.get(x, y) && g.obj(x, y) >= 0 && g.parts[g.obj(x, y)].col === P.fur) {
      g.set(x, y, '#1d2240', 62); g.set(x, y + 1, x % 3 === 1 ? 'n1' : '#2a3060', 62); break;
    }
    for (const [x, top] of [[19, 7], [28, 7]]) {
      for (let y = top + 3; y <= 14; y++) g.set(x, y, '#1d2240', 62);
      g.stamp(x - 1, top, ['.b.', 'bWb', '.b.'], { b: 'n2', W: '#ffffff' }, 62);
    }
  }
  if (cheer) {
    // 해바라기씨(평소) · 응원봉(네온)을 번쩍
    if (!neon) g.stamp(38, 5, ['..oo..', '.oKKo.', 'oKWKKo', 'oKWKKo', 'oKWKKo', 'oKKWKo', '.oKWo.', '.oKKo.', '..oo..'], { o: P.ol, K: '#3a3530', W: '#e8e1cf' }, 60);
    else g.stamp(39, 2, ['.aaa.', 'aaaaa', 'aaWaa', 'aaWaa', 'aaWaa', 'aaaaa', '.aaa.', '.ddd.', '.dkd.', '.dkd.', '.dkd.'], { a: 'n2', W: '#ffffff', d: '#0b1026', k: '#3d4f9a' }, 60);
    g.stamp(39, 13, ['.pp.', 'pppp', 'pppq', '.qq.'], { p: P.paw.base, q: P.paw.shade }, 61); // 든 손
  }
  effects(g, mood, { heart: [0, 33], sweat: [40, 14], spark1: [1, 9], spark2: [41, 4], z1: [39, 2], z2: [43, 9] });
  g.outline(P.ol);
}

// ---------- 부엉이 ----------
const OWL = {
  fur: { base: '#8d5d38', shade: '#6e4527', light: '#aa7650', line: '#4c2d17' },
  wing: { base: '#76492a', shade: '#5a3720', light: '#90603a', line: '#3b2312' },
  disc: { base: '#f2dfbd', shade: '#dcc095' },
  belly: { base: '#e3c597', shade: '#cba876' },
  ol: '#2e1a0d', eye: '#22140b', beak: '#f29b38', beakD: '#c8721b', mark: '#5f3b20', blush: '#ff9cb0', blush2: '#ffbfca',
  card: { base: '#3d2c63', shade: '#2a1e48', light: '#54407f', line: '#170f2b', ol: '#0f0a1e' },
};
function drawOwl(g, mood, neon) {
  const P = OWL, C = P.card, cheer = mood === 'cheer';
  const body = and(ell(24, 29, 15.5, 16.5), box(0, 0, 47, 44));
  g.part(mir(poly([[10.5, 19], [8, 9.5], [9.5, 8.5], [18, 14.5]])), P.fur, { shade: [1, 1] }); // 귀깃
  g.part(body, P.fur, { shade: [1, 2], light: true, lightL: true });
  g.part(and(ell(24, 37.5, 9, 7.5), body), P.belly, { shade: [1, 1], line: false }); // 배
  g.part(mir(ell(19.5, 45, 2.6, 1.5)), { base: P.beak, shade: P.beakD }, { shade: [0, 1] }); // 발
  if (neon) {
    // 가디건: 앞이 트인 옷. 날개가 소매가 됨
    const card = and(body, box(0, 30, 47, 47), not(and(box(20, 0, 27, 47), not(box(0, 43, 47, 47)))));
    g.part(card, C, { shade: [1, 1], shade2: [2, 0] });
  }
  const wingL = ell(10, 33, 3.6, 8), wingR = cheer ? null : ell(38, 33, 3.6, 8);
  g.part(wingR ? or(wingL, wingR) : wingL, neon ? C : P.wing, { shade: [1, 1], cast: neon ? C.line : P.wing.line });
  if (cheer) raisedArm(g, neon ? C : P.wing, [37, 32], [42, 19], null, neon ? C.line : P.wing.line);
  g.part(mir(ell(17.5, 23, 7.3, 6.6)), P.disc, { shade: [1, 1], line: false, cast: P.disc.shade }); // 얼굴판
  g.innerLines();
  // 이마·배 무늬
  g.stamp(21, 15, ['m....m', '.m..m.'], { m: P.mark });
  g.stamp(19, 34, ['s...s', '.s.s.', '.....', '..s..', '.s.s.'], { s: P.belly.shade });
  if (!neon) g.stamp(26, 35, ['s...s', '.s.s.'], { s: P.belly.shade });
  eyes(g, faceOf(mood), 15, 20, P.eye);
  // 부리 (기쁠 땐 살짝 벌림)
  const open = mood === 'correct' || mood === 'cheer';
  g.stamp(23, 26, open ? ['yy', 'rr', 'dd'] : ['yy', 'yy', 'dd', '..'], { y: P.beak, d: P.beakD, r: '#9e2a3f' });
  if (mood === 'wrong') g.stamp(21, 29, ['o..o'], { o: P.ol });
  g.stamp(10, 27, ['.cbb', 'cbb.'], { b: P.blush, c: P.blush2 }); g.stamp(34, 27, ['bbc.', '.bbc'], { b: P.blush, c: P.blush2 });
  // 안경: 네온은 늘 빛나는 테, 평소엔 응원할 때만 (사서 안경)
  if (neon || cheer) {
    const rim = neon ? 'n1' : '#3b2312';
    g.paint(mir(and(ell(17.5, 23, 5.4, 5.2), not(ell(17.5, 23, 4.4, 4.2)))), rim, false);
    for (let x = 22; x <= 25; x++) g.set(x, 22, rim, -3); // 코받침
  }
  if (neon) {
    const n = { a: 'n1', b: 'n2', k: '#ffffff', d: '#170f2b' };
    g.stamp(20, 30, ['bb..bb', 'bbbbbb', 'bb..bb'], n); g.set(23, 31, '#ffffff'); g.set(24, 31, '#ffffff'); // 나비넥타이
    for (const y of [34, 38, 42]) { g.set(19, y, 'n2'); g.set(28, y, 'n2'); } // 가디건 단추
    // 가디건 앞섶·밑단 빛 선
    for (let y = 31; y <= 44; y++) { if (g.obj(19, y) >= 0 && g.parts[g.obj(19, y)].col === C) g.c[y * N + 19] = y % 4 === 2 ? 'n2' : '#54407f'; if (g.obj(28, y) >= 0 && g.parts[g.obj(28, y)].col === C) g.c[y * N + 28] = y % 4 === 2 ? 'n2' : '#54407f'; }
    for (let x = 0; x < N; x++) if (g.obj(x, 43) >= 0 && g.parts[g.obj(x, 43)].col === C) g.c[43 * N + x] = 'n1';
    g.stamp(7, 39, ['bbbbbb'], n); if (!cheer) g.stamp(35, 39, ['bbbbbb'], n); // 소매 끝
  }
  if (cheer) { // 깃펜 (네온은 빛나는 펜)
    g.stamp(40, 3, ['..W..', '.WWW.', '.WWW.', 'WWWWW', 'WWsWW', '.WsW.', '.WsW.', '..s..', '..s..', '..k..'], neon ? { W: 'n2', s: '#ffffff', k: 'n1' } : { W: '#fffaf0', s: '#b9a48a', k: '#2b3a78' }, 60);
  }
  effects(g, mood, { heart: [0, 34], sweat: [41, 12], spark1: [1, 10], spark2: [42, 3], z1: [40, 2], z2: [44, 9] });
  g.outline(P.ol);
}

// ---------- 슬라임 ----------
const SLM = {
  body: { base: '#5ab8ff', shade: '#3a8fe0', light: '#9ad8ff', line: '#2d6fb8' },
  ol: '#173a6b', eye: '#14274a', blush: '#ff9cb0', blush2: '#ffc2cf', shine: '#e6f7ff',
  leaf: { base: '#7ed957', shade: '#4caf50', line: '#2e7d32' }, stem: '#4caf50',
  // 네온: 몸이 비치고 안에서 모드 색으로 빛남
  nbody: { base: 'n1/0.42', shade: 'n1/0.24', light: 'n1/0.7', line: 'n1/0.8', ol: 'n1' },
  cape: { base: '#33275a', shade: '#231a42', light: '#46367a', line: '#140e28', ol: '#0e0a1e' },
};
function drawSlime(g, mood, neon) {
  const P = SLM, B = neon ? P.nbody : P.body, K = P.cape, cheer = mood === 'cheer';
  const body = and(or(ell(24, 32, 17, 14.5), ell(24, 41, 20.5, 4.5)), box(0, 0, 47, 45));
  g.part(body, B, { shade: [1, 2], light: true, lightL: true });
  if (neon) {
    g.paint(ell(24, 36.5, 11, 6.5), 'n1/0.5', true); // 속빛 (가운데로 갈수록 밝게)
    g.paint(ell(24, 37, 7, 4), 'n1/0.62', true);
    g.paint(ell(24, 37.5, 3.5, 2), 'n1/0.8', true);
    // 작은 후드 담요: 머리 꼭대기를 덮고 양옆으로 살짝 흘러내림
    const outer = ell(24, 31.5, 18.6, 15.6), inner = ell(24, 32.5, 15.6, 12.2);
    const cape = or(and(outer, box(0, 0, 47, 22)), and(outer, not(inner), box(0, 0, 47, 34)));
    g.part(cape, K, { shade: [1, 1], light: true, lightL: true });
  }
  g.innerLines();
  // 반짝이 (왼쪽 위)
  if (!neon) g.stamp(11, 23, ['.ww', 'w..', 'w..', 'w..', '...', 'w..'], { w: P.shine });
  else g.stamp(12, 26, ['.w', 'w.', 'w.'], { w: '#ffffff' });
  // 새싹 · 꽃
  if (!neon) {
    for (let y = 12; y <= 18; y++) g.set(23, y, P.stem, 63), g.set(24, y, y > 15 ? P.stem : P.leaf.shade, 63);
    g.part(ell(19.5, 12.5, 3.6, 2.1), P.leaf, { shade: [0, 1] }); g.part(ell(28.5, 10.5, 3.6, 2.1), P.leaf, { shade: [0, 1] });
    if (cheer) g.stamp(26, 4, ['.f.f.', 'ffcff', '.fff.', '..f..'], { f: '#ff8fb1', c: '#ffd23f' }, 60);
  } else {
    for (let y = 9; y <= 16; y++) g.set(23, y, '#2a6b3a', 63), g.set(24, y, '#3d8f4d', 63);
    const fl = cheer ? ['.b.b.b.', 'bbbbbbb', '.bbWbb.', 'bbWWWbb', '.bbWbb.', 'bbbbbbb', '.b.b.b.'] : ['.b.b.', 'bbbbb', '.bWb.', 'bbbbb', '.b.b.'];
    g.stamp(cheer ? 20 : 21, cheer ? 2 : 4, fl, { b: 'n2', W: '#ffffff' }, 60);
    const lf = { base: '#3d8f4d', shade: '#2a6b3a', ol: '#0e2a18' };
    g.part(ell(19.5, 13.5, 3, 1.7), lf, { shade: [0, 1] }); g.part(ell(28.5, 12, 3, 1.7), lf, { shade: [0, 1] });
  }
  eyes(g, faceOf(mood), 14, 27, neon ? '#0b0d1c' : P.eye);
  mouth(g, mouthOf(mood, 'smile'), 33, neon ? '#0b0d1c' : P.ol);
  g.stamp(9, 33, ['.cbb', 'cbb.'], { b: P.blush, c: P.blush2 }); g.stamp(35, 33, ['bbc.', '.bbc'], { b: P.blush, c: P.blush2 });
  if (neon) {
    // 담요 끝단 빛 · 끈
    for (let x = 0; x < N; x++) for (let y = 47; y > 5; y--) if (g.obj(x, y) >= 0 && g.parts[g.obj(x, y)].col === K) { g.c[y * N + x] = 'n2'; break; }

  }
  effects(g, mood, { heart: [0, 20], sweat: [41, 16], spark1: [2, 12], spark2: [41, 6], z1: [39, 3], z2: [43, 10] });
  g.outline(neon ? 'n1' : P.ol);
}

const DRAW = { cat: drawCat, hamster: drawHamster, owl: drawOwl, slime: drawSlime };
export const COACH_LIST = Object.keys(COACH_NAMES);

// 한 장면의 칸 배열 (길이 48×48, 값: '#rrggbb' · 'n1' · 'n2' · 'n1/0.3'(투명도) · null)
// mood에 'blink'(평소 얼굴에 눈만 감음)도 받음: 눈 깜빡임 겹칠 그림용
export function coachPixels(char, mood = 'idle', neon = false) {
  const g = new Grid();
  const m = COACH_MOODS.includes(mood) || mood === 'blink' ? mood : 'idle';
  (DRAW[char] || DRAW.cat)(g, m, !!neon);
  return g.c;
}

// 칸 배열 → 색마다 <path> 하나 (가로로 같은 색이 이어지면 한 칸짜리 직사각형으로). only: 이 칸만 그림
function paths(c, only) {
  const d = new Map();
  for (let y = 0; y < N; y++) for (let x = 0; x < N;) {
    const i = y * N + x, v = c[i];
    const on = j => !only || only[j];
    if (!v || !on(i)) { x++; continue; }
    let k = 1;
    while (x + k < N && c[i + k] === v && on(i + k)) k++;
    d.set(v, (d.get(v) || '') + `M${x} ${y}h${k}v1h-${k}z`);
    x += k;
  }
  let base = '', glow = '';
  for (const [v, path] of d) {
    if (v[0] === '#') { base += `<path fill="${v}" d="${path}"/>`; continue; }
    const [cls, a] = v.split('/');
    const el = `<path class="${cls}"${a ? ` fill-opacity="${a}"` : ''} d="${path}"/>`;
    if (a) base += el; else glow += el;
  }
  return { base, glow };
}

// SVG 안에 넣을 조각: base(보통 칸) · glow(빛나는 n1·n2 칸, 빛 필터를 씌울 것) · blink(평소 표정일 때 눈 감은 칸만, 없으면 '')
export function coachRects(char, mood = 'idle', neon = false) {
  const c = coachPixels(char, mood, neon);
  const out = paths(c);
  out.blink = '';
  if (mood === 'idle') {
    const b = coachPixels(char, 'blink', neon);
    const diff = b.map((v, i) => v !== c[i]);
    const r = paths(b, diff);
    out.blink = r.base + r.glow;
  }
  return out;
}

// ---------- 도트 방울 ('픽셀' 디자인의 홈, 3D를 못 그리는 기기) ----------
// 색칠 규칙은 js/drop.js의 DOT와 같음: 외곽선 · 짙은 가장자리 · 아래 초승달 · 창문 빛. 색은 style.css .drop-svg .o · .b · .s · .l · .w
const DN = 32;
const DOT_EYE = { normal: ['##', 'w#', '##', '##', '##'], cheer: ['###', 'w##', '###', '###', '###'], happy: ['.##.', '#..#'], sleep: ['#..#', '.##.'], worry: ['.##', 'w##', '###', '###'] };
export function dropRects(mood = 'normal') {
  const low = mood === 'sleep', cy = low ? 20 : 17, ry = low ? 10.5 : 13.5, rx = low ? 15 : 14, floor = 30;
  const N = (x, y) => [(x + .5 - 16) / rx, (y + .5 - cy) / ry], inside = (x, y) => { const [a, b] = N(x, y); return y < floor && Math.pow(Math.abs(a), 2.15) + Math.pow(Math.abs(b), 2.15) <= 1; };
  const g = [];
  for (let y = 0; y < DN; y++) for (let x = 0; x < DN; x++) {
    let c = '';
    if (inside(x, y)) {
      const [a, b] = N(x, y), l = Math.hypot(a, b), t = (a * .62 + b * .78) / (l || 1), u = (a + .42) * .82 - (b + .54) * .57, v = (a + .42) * .57 + (b + .54) * .82;
      c = Math.abs(u) < .23 && Math.abs(v) < .12 ? 'w' : t > .55 && l > .66 && l < .88 ? 'l' : l > .78 && t < .35 ? 's' : 'b';
    } else if (inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1) || inside(x, y - 1)) c = 'o';
    g.push(c);
  }
  const eye = DOT_EYE[mood] || DOT_EYE.normal, w = eye[0].length, top = (low ? 21 : 18) - (eye.length >> 1);
  eye.forEach((row, y) => [...row].forEach((k, x) => { if (k === '.') return; const put = X => { g[(top + y) * DN + X] = k === 'w' ? 'w' : 'o'; }; put(11 - (w >> 1) + x); put(mood === 'worry' && k !== 'w' ? 21 + (w >> 1) - x : 21 - (w >> 1) + x); }));
  if (mood === 'worry') g[(top + 1) * DN + 20] = 'w';
  let out = '';
  for (let y = 0; y < DN; y++) for (let x = 0; x < DN;) { const c = g[y * DN + x]; let n = 1; while (x + n < DN && g[y * DN + x + n] === c) n++; if (c) out += `<rect class="${c}" x="${x}" y="${y}" width="${n}" height="1"/>`; x += n; }
  return out;
}
