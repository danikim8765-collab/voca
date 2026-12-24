// 꾸미기 (설정 > 화면 · 소리, 앱 키보드는 설정 > 공부): 테마(오리지널·네온·글라스), 밝기, 글자 크기, 예문 글꼴, 홈에 보일 것,
// DAY별 진도 보기, 문제 화면(기본 · 읽기 중심), 정답 반응, 앱 키보드 높이·소리.
// 첫 화면을 그리기 전에 <html> 속성(data-skin · data-theme 등)으로 붙여야 깜빡이지 않아서 모듈이 아닌 보통 스크립트 (index.html <head>).
// 색은 테마가 정함: 오리지널은 모드마다 정해진 색(예문 인디고 · 단어 먹색), 네온은 늘 어둡게, 글라스(리퀴드 글라스)는 밝기를 따름(내용은 판, 떠 있는 탭 바·버튼·보기·시트만 유리, 그 뒤 가장자리에 옅은 색 빛. 예문 파랑 · 단어 주황).
// (예전의 강조 색·모서리·카드·퀴즈 바탕 고르기는 2026-11-28에 없앰. 저장돼 있던 값은 읽을 때 버림)
// 동기화·백업에도 들어감(at = 바꾼 시각, 더 최근에 바꾼 기기 것으로). share를 끄면 이 기기에만 (share는 기기마다, 동기화 안 함)
(function (root) {
  var KEY = 'voca.look.v1';
  var CHOICES = {
    skin: ['orig', 'neon', 'glass'],       // 테마: 오리지널 · 네온(늘 어둡게) · 글라스(밝기 따름)
    theme: ['auto', 'light', 'dark'],      // 밝기 (오리지널·글라스, 네온은 늘 어둡게): 폰 설정대로 · 늘 밝게 · 늘 어둡게
    size: ['s', 'm', 'l', 'xl'],           // 예문·보기·정답 시트 글자
    font: ['sans', 'serif'],               // 영어 예문 글꼴
    react: ['calm', 'mid', 'fun'],         // 정답 반응
    kb: ['s', 'm', 'l'],                   // 앱 키보드 키 높이
    days: ['grid', 'lines', 'heat', 'card'], // 진도 탭 보기: 격자 · 줄 막대 · 잔디 · 노선 카드
    quiz: ['card', 'read'],                // 문제 화면: 기본(예문 카드) · 읽기 중심(카드 없이 큰 예문, 보기는 아래)
  };
  var HIDE = ['coach', 'plan', 'practice', 'book', 'days']; // 홈에서 숨길 수 있는 덩어리 ('오늘' 카드는 늘 보임)
  var DEFAULT = { skin: 'orig', theme: 'auto', size: 'm', font: 'sans', react: 'mid', kb: 'm', days: 'grid', quiz: 'card', sound: false, buzz: false, kbSound: false, hide: [], at: 0, share: true };
  // 꾸미기 저장 형식 판: 3부터 모드마다 따로 고르던 색·카드·바탕이 없음
  var VER = 3;
  // 상태 표시줄 색 = 바탕색. 폰 홈은 화면 맨 위가 오늘 칸이라 그 색 (style.css --field)
  var BAR = { ex: { light: '#ffffff', dark: '#0b1226' }, word: { light: '#ffffff', dark: '#16130a' }, neon: '#07080f',
    home: { ex: { light: '#8ccbff', dark: '#1e4d7c' }, word: { light: '#ffd640', dark: '#6b5510' } },
    glass: { light: '#eef0f6', dark: '#050608' } };

  // 디자인 (2026-12-22): 오리지널 테마의 모습을 통째로 바꿈. <html data-design>, 모양은 designs/<이름>.css. '빈칸'은 style.css 그대로라 속성 없음.
  // '일반'은 새 디자인을 만들기 전의 오리지널. 네온도 그때 모습 그대로라, 둘은 <html class="lay-old">(예전 배치), 나머지는 lay-new (style.css 맨 위 설명)
  // 고른 값은 이 기기에만 따로(voca.design.v1) 두어서 꾸미기 저장 형식·동기화는 그대로. 주소에 ?design=route 를 붙여 열어도 그 안으로 바뀜
  // bar = [예문 밝게, 예문 어둡게, 단어 밝게, 단어 어둡게] 상태 표시줄 색 (page = 홈이 아닌 화면이 다를 때, home = 폰 홈만 다를 때)
  var DESIGN_KEY = 'voca.design.v1';
  var DESIGNS = {
    slot: { name: '빈칸' },
    route: { name: '노선도', bar: ['#ffffff', '#10151a', '#ffffff', '#15110f'] },
    station: { name: '승강장', bar: ['#e9eff2', '#111416', '#efebf5', '#131115'], home: ['#17191c', '#050607', '#17191c', '#050607'] },
    lexicon: { name: '사전', bar: ['#eceff1', '#14171a', '#eceff1', '#14171a'] },
    pixel: { name: '픽셀', bar: ['#cfeaf2', '#12162b', '#f6d9c4', '#22142b'] },
    blocks: { name: '색종이', bar: ['#ff7a45', '#a8431c', '#35a876', '#1d6d4a'], page: ['#ffffff', '#15111f', '#ffffff', '#15111f'] },
    ring: { name: '단어 카드', bar: ['#2b50c8', '#101a3d', '#c23b4e', '#33101a'] },
    classic: { name: '일반', bar: ['#f2f4f7', '#0f121c', '#f7f6f1', '#17171a'] },
  };
  // 설정 > 디자인에 보이는 차례와 이름: 디자인들 + 테마 둘 (네온·글라스는 꾸미기 저장값 skin이라 동기화됨)
  var PICKS = [];
  for (var id in DESIGNS) PICKS.push([id, DESIGNS[id].name]);
  PICKS.push(['neon', '네온'], ['glass', '글라스']);

  var pick = function (v, list, def) { return list.indexOf(v) >= 0 ? v : def; };
  // 저장된 값을 믿지 않고 고를 수 있는 값으로만 (예전 기기·고장 난 값이면 기본값)
  function clean(o) {
    o = o && typeof o === 'object' ? o : {};
    var out = {};
    for (var k in CHOICES) out[k] = pick(o[k], CHOICES[k], DEFAULT[k]);
    ['sound', 'buzz', 'kbSound'].forEach(function (k) { out[k] = o[k] === true; });
    out.at = typeof o.at === 'number' && o.at > 0 ? o.at : 0;
    out.share = o.share !== false;
    out.hide = HIDE.filter(function (k) { return Array.isArray(o.hide) && o.hide.indexOf(k) >= 0; });
    out.v = VER;
    return out;
  }

  // 동기화·백업에 넣는 몫: 기기마다인 share는 뺌
  function shared(o) { var c = clean(o), out = {}; for (var k in c) if (k !== 'share') out[k] = c[k]; return out; }
  // 두 기기의 꾸미기 중 더 최근에 바꾼 것 (같으면 이 기기 것). 둘 다 없으면 null
  function mergeLook(local, remote) {
    var ok = function (x) { return !!(x && typeof x === 'object'); };
    if (!ok(remote)) return ok(local) ? shared(local) : null;
    if (!ok(local)) return shared(remote);
    return (clean(remote).at > clean(local).at) ? shared(remote) : shared(local);
  }
  var sameLook = function (x, y) { return JSON.stringify(x ? shared(x) : null) === JSON.stringify(y ? shared(y) : null); };

  var api = { DESIGNS: DESIGNS, PICKS: PICKS, KEY: KEY, CHOICES: CHOICES, HIDE: HIDE, DEFAULT: DEFAULT, clean: clean, shared: shared, mergeLook: mergeLook, sameLook: sameLook };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; // 테스트 (node)
  if (typeof document === 'undefined') return;

  var doc = document.documentElement;
  var mode = function () { return doc.getAttribute('data-mode') === 'word' ? 'word' : 'ex'; };
  var mq = root.matchMedia ? root.matchMedia('(prefers-color-scheme: dark)') : null;
  var cur;
  try { cur = clean(JSON.parse(root.localStorage.getItem(KEY) || '{}')); } catch (e) { cur = clean({}); }

  var design = 'slot';
  try {
    var ask = /[?&]design=([a-z]+)/.exec(root.location.search);
    if (ask && DESIGNS[ask[1]]) root.localStorage.setItem(DESIGN_KEY, ask[1]);
    design = root.localStorage.getItem(DESIGN_KEY) || 'slot';
  } catch (e) { /* 저장이 막힌 창 */ }
  if (!DESIGNS[design]) design = 'slot';

  function apply() {
    var neon = cur.skin === 'neon';
    var dark = neon || cur.theme === 'dark' || (cur.theme === 'auto' && !!(mq && mq.matches)); // 네온은 늘 어둡게
    var attrs = {
      'data-skin': cur.skin, 'data-theme': dark ? 'dark' : 'light', 'data-size': cur.size, 'data-font': cur.font,
      'data-react': cur.react, 'data-kb': cur.kb, 'data-quiz': cur.quiz, 'data-hide': cur.hide.join(' '),
    };
    for (var k in attrs) doc.setAttribute(k, attrs[k]);
    if (cur.skin === 'orig' && design !== 'slot' && design !== 'classic') doc.setAttribute('data-design', design); else doc.removeAttribute('data-design');
    var old = neon || (cur.skin === 'orig' && design === 'classic');
    doc.classList.toggle('lay-old', old); doc.classList.toggle('lay-new', !old);
    doc.classList.toggle('drop-on', !old); // 새 디자인과 글라스의 에이전트는 방울 (js/agent-drop.js). 일반 · 네온은 고른 동물
    doc.style.colorScheme = dark ? 'dark' : 'light'; // 날짜 칸·스크롤바도 같이
    bar();
  }
  // 상태 표시줄 색 (화면을 바꿀 때도 app.js show()가 부름). 총정리 기간엔 오늘 칸 색이 달라서 바탕색 그대로
  function bar() {
    var m = mode(), dark = doc.getAttribute('data-theme') === 'dark';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    var own = cur.skin === 'orig' && DESIGNS[design].bar;
    if (own && DESIGNS[design].home && root.innerWidth < 700 && !doc.classList.contains('sweep-on') && (!document.body || document.body.getAttribute('data-screen') === 'home')) own = DESIGNS[design].home; // 폰 홈만 위쪽 색이 다른 디자인
    if (own && DESIGNS[design].page && document.body && document.body.getAttribute('data-screen') !== 'home') own = DESIGNS[design].page; // 홈만 위쪽 색이 다른 디자인
    if (own) { meta.setAttribute('content', own[(m === 'word' ? 2 : 0) + (dark ? 1 : 0)]); return; }
    var home = cur.skin === 'orig' && root.innerWidth < 700 && !doc.classList.contains('sweep-on') && (!document.body || document.body.getAttribute('data-screen') === 'home');
    meta.setAttribute('content', cur.skin === 'neon' ? BAR.neon : (cur.skin === 'glass' ? BAR.glass : home ? BAR.home[m] : BAR[m])[dark ? 'dark' : 'light']);
  }
  // 폰 설정을 따를 때 폰이 밝기를 바꾸면 바로
  if (mq) {
    var onScheme = function () { if (cur.theme === 'auto' && cur.skin !== 'neon') apply(); };
    if (mq.addEventListener) mq.addEventListener('change', onScheme); else if (mq.addListener) mq.addListener(onScheme);
  }

  api.get = function () { return cur; };
  api.mode = mode;
  api.onChange = null; // app.js가 동기화를 걸어 둠
  var store = function () { try { root.localStorage.setItem(KEY, JSON.stringify(cur)); } catch (e) { /* 저장이 막혀도 이번엔 바뀜 */ } };
  // set({ size: 'l' }) · set({ skin: 'neon' })
  api.set = function (patch) {
    var next = JSON.parse(JSON.stringify(cur));
    for (var k in patch) next[k] = patch[k];
    if (!('share' in patch)) next.at = Date.now(); // 동기화 여부만 바꿀 땐 꾸미기를 바꾼 게 아님
    cur = clean(next);
    store();
    apply();
    if (api.onChange) api.onChange(cur);
    return cur;
  };
  // 처음 모습으로 (다른 기기에도 처음 모습이 가게 바꾼 시각은 남김). 동기화 여부는 그대로
  api.reset = function () {
    cur = clean({ at: Date.now(), share: cur.share });
    store();
    api.setDesign('slot');
    if (api.onChange) api.onChange(cur);
    return cur;
  };
  // 동기화·백업에서 받은 꾸미기를 씀. stamp = 백업처럼 지금 바꾼 걸로 쳐서 다른 기기에도 퍼지게
  api.adopt = function (o, stamp) {
    var next = shared(o);
    if (stamp) next.at = Date.now();
    next.share = cur.share;
    cur = clean(next);
    store();
    apply();
    if (stamp && api.onChange) api.onChange(cur);
    return cur;
  };
  api.design = function () { return design; };
  api.setDesign = function (id) {
    if (!DESIGNS[id]) return;
    design = id;
    try { root.localStorage.setItem(DESIGN_KEY, id); } catch (e) { /* 저장이 막혀도 이번엔 바뀜 */ }
    apply();
  };
  // 지금 고른 것 · 고르기 (PICKS의 id. 'orig'는 예전 이름으로 부른 '일반')
  api.current = function () { return cur.skin === 'orig' ? design : cur.skin; };
  api.choose = function (id) {
    if (id === 'orig') id = 'classic';
    if (DESIGNS[id]) { if (cur.skin !== 'orig') api.set({ skin: 'orig' }); api.setDesign(id); } else if (CHOICES.skin.indexOf(id) > 0) api.set({ skin: id });
  };
  api.apply = apply;
  api.bar = bar;
  root.VocaLook = api;
  apply();
})(typeof window !== 'undefined' ? window : this);
