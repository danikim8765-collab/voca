// 앱 안 한글 키보드의 글자 조합 (단어 모드 직접 입력). 폰 키보드를 안 쓰면 크롬의 '저장된 비밀번호' 줄 같은 게 안 뜸.
// 누른 자모를 차례로 쌓아 두고(items) 매번 처음부터 조합해서 글자로 만듦 → 지우기는 마지막 자모 하나만 지움(각 → 가)
// 자판: 두벌식(쿼티)과 천지인. 둘 다 국가 표준(KS X 5002) 배치라 아이폰·갤럭시의 글자 자리가 같음
//   두벌식: 쌍자음·ㅒㅖ는 ⇧(아이폰·갤럭시) 또는 꾹 누르기(갤럭시)
//   천지인: 같은 자음 키를 이어 누르면 ㄱ → ㅋ → ㄲ, 모음은 ㅣ ㆍ ㅡ를 이어 눌러 만듦

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
// 두 모음 · 두 받침이 합쳐지는 것
const V2 = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
const C2 = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
const V2_SPLIT = Object.fromEntries(Object.entries(V2).map(([k, v]) => [v, [...k]]));
const C2_SPLIT = Object.fromEntries(Object.entries(C2).map(([k, v]) => [v, [...k]]));

export const isCons = c => CHO.includes(c) || c in C2_SPLIT;
export const isVowel = c => JUNG.includes(c);

/** 자모 목록 → 글자. ['ㄱ','ㅏ','ㄱ'] → '각', ['ㄷ','ㅏ','ㄹ','ㄱ','ㅇ','ㅣ'] → '달길'(받침 ㄱ이 다음 글자로 넘어감) */
export function compose(list) {
  let out = '', s = null; // 지금 만드는 글자 { c 첫소리, v 가운뎃소리, f 받침 [하나 또는 둘] }
  const flush = () => {
    if (!s) return;
    if (s.c && s.v) {
      const f = s.f.length === 2 ? C2[s.f[0] + s.f[1]] : s.f[0] || '';
      out += String.fromCharCode(0xAC00 + (CHO.indexOf(s.c) * 21 + JUNG.indexOf(s.v)) * 28 + JONG.indexOf(f));
    } else out += s.c || s.v;
    s = null;
  };
  for (const ch of list) {
    if (CHO.includes(ch)) {
      if (s && s.c && s.v && !s.f.length && JONG.includes(ch)) s.f = [ch];
      else if (s && s.c && s.v && s.f.length === 1 && C2[s.f[0] + ch]) s.f.push(ch);
      else { flush(); s = { c: ch, v: '', f: [] }; }
    } else if (isVowel(ch)) {
      if (s && s.f.length) { const mv = s.f.pop(); flush(); s = { c: mv, v: ch, f: [] }; } // 받침이 다음 글자 첫소리로
      else if (s && s.v && V2[s.v + ch]) s.v = V2[s.v + ch];
      else if (s && s.c && !s.v) s.v = ch;
      else { flush(); s = { c: '', v: ch, f: [] }; }
    } else { flush(); out += ch; }
  }
  flush();
  return out;
}

/** 글자 → 두벌식 자모 목록 (compose의 반대. 정답 보고 쓰기처럼 앱이 글을 넣을 때) */
export function decompose(str) {
  const out = [];
  for (const ch of String(str || '')) {
    const n = ch.charCodeAt(0) - 0xAC00;
    if (n >= 0 && n < 11172) {
      const f = JONG[n % 28], v = JUNG[Math.floor(n / 28) % 21];
      out.push(CHO[Math.floor(n / 588)], ...(V2_SPLIT[v] || [v]), ...(f ? C2_SPLIT[f] || [f] : []));
    } else out.push(...(V2_SPLIT[ch] || C2_SPLIT[ch] || [ch]));
  }
  return out;
}

// ---------- 두벌식 ----------
export const DUBEOL_ROWS = ['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ'];
export const DUBEOL_SHIFT = { 'ㅂ': 'ㅃ', 'ㅈ': 'ㅉ', 'ㄷ': 'ㄸ', 'ㄱ': 'ㄲ', 'ㅅ': 'ㅆ', 'ㅐ': 'ㅒ', 'ㅔ': 'ㅖ' };
// 실제 키보드(패드에 붙인 키보드 등)의 누른 자리 → 두벌식 자모
const CODE_JAMO = { KeyQ: 'ㅂ', KeyW: 'ㅈ', KeyE: 'ㄷ', KeyR: 'ㄱ', KeyT: 'ㅅ', KeyY: 'ㅛ', KeyU: 'ㅕ', KeyI: 'ㅑ', KeyO: 'ㅐ', KeyP: 'ㅔ', KeyA: 'ㅁ', KeyS: 'ㄴ', KeyD: 'ㅇ', KeyF: 'ㄹ', KeyG: 'ㅎ', KeyH: 'ㅗ', KeyJ: 'ㅓ', KeyK: 'ㅏ', KeyL: 'ㅣ', KeyZ: 'ㅋ', KeyX: 'ㅌ', KeyC: 'ㅊ', KeyV: 'ㅍ', KeyB: 'ㅠ', KeyN: 'ㅜ', KeyM: 'ㅡ' };
export const jamoOfCode = (code, shift) => { const j = CODE_JAMO[code]; return j && shift ? DUBEOL_SHIFT[j] || j : j || ''; };

// ---------- 천지인 ----------
// 자음 키: 이어 누르면 차례로 바뀜 (키 이름은 첫 글자)
export const CJI_CONS = { 'ㄱ': 'ㄱㅋㄲ', 'ㄴ': 'ㄴㄹ', 'ㄷ': 'ㄷㅌㄸ', 'ㅂ': 'ㅂㅍㅃ', 'ㅅ': 'ㅅㅎㅆ', 'ㅈ': 'ㅈㅊㅉ', 'ㅇ': 'ㅇㅁ' };
export const DOT = 'ㆍ', DOT2 = '‥'; // 아래아 하나 · 둘 (모음을 만드는 중에만 보임)
// 지금 모음(또는 점) + 누른 획 → 새 모음
const CJI_V = {
  'ㅣ': { [DOT]: 'ㅏ' }, 'ㅏ': { [DOT]: 'ㅑ', 'ㅣ': 'ㅐ' }, 'ㅑ': { [DOT]: 'ㅏ', 'ㅣ': 'ㅒ' },
  [DOT]: { [DOT]: DOT2, 'ㅣ': 'ㅓ', 'ㅡ': 'ㅗ' }, [DOT2]: { [DOT]: DOT, 'ㅣ': 'ㅕ', 'ㅡ': 'ㅛ' },
  'ㅓ': { 'ㅣ': 'ㅔ' }, 'ㅕ': { 'ㅣ': 'ㅖ' },
  'ㅡ': { [DOT]: 'ㅜ', 'ㅣ': 'ㅢ' }, 'ㅜ': { [DOT]: 'ㅠ', 'ㅣ': 'ㅟ' }, 'ㅠ': { 'ㅣ': 'ㅝ', [DOT]: 'ㅜ' }, 'ㅝ': { 'ㅣ': 'ㅞ' },
  'ㅗ': { 'ㅣ': 'ㅚ' }, 'ㅚ': { [DOT]: 'ㅘ' }, 'ㅘ': { 'ㅣ': 'ㅙ' },
};
// 같은 자음 키를 이만큼 안에 다시 누르면 다음 글자(ㄱ → ㅋ). 그보다 늦으면 새 자음 (먹고처럼 같은 키가 이어질 때)
export const CJI_CYCLE_MS = 1000;

/**
 * 한글 입력 상태. items: [{ j: 자모나 글자, cyc?: 천지인 자음 키, n?: 몇 번째, vw?: 천지인 모음, prev?: 획을 더하기 전 }]
 * - type(j): 두벌식 자모나 다른 글자(띄어쓰기·쉼표)
 * - cji(key, now): 천지인 키 (자음 키 이름 'ㄱ' 등, 'ㅣ' 'ㆍ' 'ㅡ')
 * - back(): 마지막 것 하나 지움 (천지인 모음은 획 하나만: ㅘ → ㅚ)
 * - swap(j): 마지막 자모를 바꿈 (두벌식 꾹 누르기: ㄱ → ㄲ)
 */
export function hangulInput(max = 60) {
  let items = [], last = null; // last: 천지인 자음 키를 마지막으로 누른 { key, at }
  const st = {
    get value() { return compose(items.map(i => i.j)).replace(/[ㆍ‥]/g, ''); }, // 채점에 보낼 글 (만드는 중인 점은 뺌)
    get shown() { return compose(items.map(i => i.j)); },                     // 화면에 보일 글
    get items() { return items; },
    set(text) { items = decompose(text).map(j => ({ j })); last = null; },
    type(j) {
      last = null;
      if (j === ' ' && (!items.length || items.at(-1).j === ' ')) return; // 앞에·겹쳐서 띄어 쓰지 않음
      if (st.shown.length >= max) return;
      items.push({ j });
    },
    swap(j) { if (items.length) items[items.length - 1] = { j }; },
    back() {
      last = null;
      const t = items.pop();
      if (t && t.prev) items.push(t.prev);
    },
    cji(key, now = Date.now()) {
      const t = items.at(-1);
      if (CJI_CONS[key]) {
        const seq = CJI_CONS[key];
        if (t && t.cyc === key && last && last.key === key && now - last.at < CJI_CYCLE_MS) {
          const n = (t.n + 1) % seq.length;
          items[items.length - 1] = { j: seq[n], cyc: key, n };
        } else if (st.shown.length < max) items.push({ j: seq[0], cyc: key, n: 0 });
        last = { key, at: now };
        return;
      }
      last = null;
      const nv = t && t.vw && CJI_V[t.j] && CJI_V[t.j][key];
      if (nv) items[items.length - 1] = { j: nv, vw: true, prev: t };
      else if (st.shown.length < max) items.push({ j: key, vw: true });
    },
  };
  return st;
}
