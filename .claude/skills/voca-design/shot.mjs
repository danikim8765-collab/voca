#!/usr/bin/env node
// VOCA 화면 찍기: 저장소 파일을 그대로 띄워서 갤럭시·아이패드 크기로 스크린샷을 찍고, 가로 넘침·콘솔 오류를 알려 줌.
// 서버를 띄우지 않음(page.route로 저장소 파일을 바로 돌려줌). 바깥 인터넷 요청은 다 막음(계정 서버·AI 안 부름).
// 쓰는 법은 같은 폴더의 SKILL.md. 예:
//   node .claude/skills/voca-design/shot.mjs                       # 홈·진도·단어장·설정, 갤럭시+아이패드, 밝게+어둡게
//   node .claude/skills/voca-design/shot.mjs --skin glass --screens home,quiz --theme dark
//   node .claude/skills/voca-design/shot.mjs --devices galaxy --before "#btn-plan" --name plan
import { createRequire } from 'node:module';
import { execSync, spawnSync } from 'node:child_process';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const ORIGIN = 'http://localhost:5173';

// ---------- 옵션 ----------
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def; };
const flag = name => argv.includes('--' + name);
if (flag('help')) {
  console.log(`옵션:
  --devices  galaxy,ipad (기본) | galaxy-wide, ipad-land, desk 도 있음
  --screens  home,days,list,settings (기본) | coach, quiz, account 도 있음
  --skin     orig (기본) | neon | glass | all
  --design   slot (기본) | route | station | lexicon | pixel | blocks | ring | classic(일반) | all  (오리지널 테마의 디자인)
  --theme    both (기본) | light | dark
  --mode     ex (기본) | word
  --before   "css선택자;css선택자"  화면에 간 다음 차례로 누를 것 (창·시트 같은 화면을 찍을 때)
  --name     파일 이름 앞에 붙일 말 (--before를 쓸 때 구별용)
  --full     화면 전체 길이로 찍기 (기본은 보이는 만큼)
  --out      저장 폴더 (기본 /tmp/voca-shots)`);
  process.exit(0);
}
const DEVICES = {
  // 갤럭시 S24 기본 폭(360). 폭이 제일 좁아서 넘침이 먼저 보임. 크롬 엔진(삼성 인터넷·크롬과 같음)
  galaxy: { engine: 'chromium', viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' },
  // 갤럭시 울트라·플러스 폭
  'galaxy-wide': { engine: 'chromium', viewport: { width: 412, height: 915 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' },
  // 아이패드(에어·10세대) 세로. 사파리 엔진(WebKit)으로: 아이패드에서만 어긋나는 것을 잡으려고
  ipad: { engine: 'webkit', viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' },
  'ipad-land': { engine: 'webkit', viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' },
  // 컴퓨터(마우스) 넓은 화면: 왼쪽 메뉴·두 칸 홈
  desk: { engine: 'chromium', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
};
const list = (s, all) => (s === 'all' ? all : s.split(',').map(x => x.trim()).filter(Boolean));
const devices = list(opt('devices', 'galaxy,ipad'), Object.keys(DEVICES));
const screens = list(opt('screens', 'home,days,list,settings'), ['home', 'days', 'list', 'coach', 'settings', 'quiz']);
const skins = list(opt('skin', 'orig'), ['orig', 'neon', 'glass']);
const designs = list(opt('design', 'slot'), ['slot', 'route', 'station', 'lexicon', 'pixel', 'blocks', 'ring', 'classic']);
const themeOpt = opt('theme', 'both');
const mode = opt('mode', 'ex') === 'word' ? 'word' : 'ex';
const before = (opt('before', '') || '').split(';').map(s => s.trim()).filter(Boolean);
const prefix = opt('name', '');
const OUT = path.resolve(opt('out', '/tmp/voca-shots'));
for (const d of devices) if (!DEVICES[d]) { console.error(`모르는 기기: ${d} (있는 것: ${Object.keys(DEVICES).join(', ')})`); process.exit(2); }

// ---------- Playwright 찾기 (저장소엔 package.json이 없어서 전역 설치본을 씀) ----------
async function loadPlaywright() {
  for (const name of ['playwright', 'playwright-core']) {
    try { return await import(name); } catch {}
    try {
      const root = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      return createRequire(path.join(root, 'noop.js'))(name);
    } catch {}
  }
  console.log('Playwright가 없어서 전역으로 설치함: npm i -g playwright');
  execSync('npm i -g playwright', { stdio: 'inherit' });
  const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
  return createRequire(path.join(root, 'noop.js'))('playwright');
}

// 브라우저가 없으면 한 번만 내려받아 봄. 안 되면 null (VOCA_SHOT_NO_INSTALL=1이면 내려받지 않음)
const tried = new Set();
async function launch(pw, engine) {
  const go = () => pw[engine].launch();
  try { return await go(); } catch (e) {
    const msg = String(e.message || e);
    if (process.env.VOCA_SHOT_NO_INSTALL === '1' || tried.has(engine)) { console.log(`! ${engine} 못 띄움: ${msg.split('\n')[0]}`); return null; }
    tried.add(engine);
    const env = { ...process.env }; delete env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD;
    const cli = (args) => spawnSync('npx', ['-y', 'playwright', ...args], { stdio: 'inherit', env, timeout: 300000 });
    if (/Executable doesn't exist|browserType\.launch/.test(msg)) { console.log(`${engine} 브라우저를 내려받는 중…`); cli(['install', engine]); }
    try { return await go(); } catch (e2) {
      // WebKit은 시스템 라이브러리가 더 필요할 때가 있음
      if (/missing|dependencies|libicu|libwoff|libgstreamer|error while loading shared/i.test(String(e2.message))) { cli(['install-deps', engine]); try { return await go(); } catch {} }
      console.log(`! ${engine} 못 띄움: ${String(e2.message || e2).split('\n')[0]}`);
      return null;
    }
  }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.csv': 'text/csv; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

async function serve(route) {
  const url = new URL(route.request().url());
  if (url.origin !== ORIGIN) return route.abort(); // 바깥 요청(계정 서버·AI·글꼴)은 막음
  let rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep) || !existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
  return route.fulfill({ status: 200, body: await readFile(file), headers: { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' } });
}

const wait = ms => new Promise(r => setTimeout(r, ms));
async function clickIfShown(page, sel) {
  const el = page.locator(sel).first();
  if (await el.isVisible().catch(() => false)) { await el.click().catch(() => {}); await wait(350); return true; }
  return false;
}

// 화면 폭보다 넓은 요소(가로 스크롤·잘림의 원인)를 찾음
const overflowCheck = () => {
  const W = document.documentElement.clientWidth, out = [];
  const name = el => el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.position === 'fixed' && r.right <= 0) continue;
    if (r.right > W + 1 || r.left < -1) {
      // 가로 스크롤 상자 안의 것은 괜찮음
      let p = el.parentElement, scroller = false;
      while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') { scroller = true; break; } p = p.parentElement; }
      if (!scroller) out.push(`${name(el)} (${Math.round(r.left)}~${Math.round(r.right)}px, 화면 ${W}px)`);
    }
  }
  return { page: document.documentElement.scrollWidth > W + 1 ? document.documentElement.scrollWidth : 0, items: out.slice(0, 6) };
};

async function goScreen(page, s) {
  if (s === 'account') { await page.evaluate(() => document.querySelector('#btn-account')?.click()); return; }
  if (s === 'quiz') {
    await clickIfShown(page, '#tabbar [data-tab="home"]');
    if (!(await clickIfShown(page, '#btn-start'))) await page.evaluate(() => document.querySelector('#btn-start')?.click());
    await wait(600);
    return;
  }
  const tab = page.locator(`#tabbar [data-tab="${s}"]`).first();
  if (await tab.isVisible().catch(() => false)) await tab.click();
  else await page.evaluate(t => document.querySelector(`#tabbar [data-tab="${t}"]`)?.click(), s);
  await wait(450);
}

(async () => {
  const pw = await loadPlaywright();
  await mkdir(OUT, { recursive: true });
  const browsers = {}, notes = [], files = [];
  const report = [];
  for (const d of devices) {
    const dev = DEVICES[d];
    let engine = dev.engine;
    if (!(engine in browsers)) browsers[engine] = await launch(pw, engine);
    if (!browsers[engine] && engine === 'webkit') {
      notes.push(`${d}: WebKit(사파리 엔진)을 못 띄워서 크롬 엔진으로 대신 찍음 → 아이패드 사파리에서만 생기는 문제는 못 잡음`);
      engine = 'chromium';
      if (!(engine in browsers)) browsers[engine] = await launch(pw, engine);
    }
    const browser = browsers[engine];
    if (!browser) { notes.push(`${d}: 브라우저를 못 띄워서 못 찍음`); continue; }
    const { engine: _e, ...ctxOpt } = dev;
    if (engine === 'chromium' && dev.engine === 'webkit') ctxOpt.isMobile = true;
    for (const [skin, design] of skins.flatMap(k => (k === 'orig' ? designs : ['slot']).map(x => [k, x]))) { // 디자인은 오리지널에서만 바뀜
      const themes = skin === 'neon' ? ['dark'] : (themeOpt === 'both' ? ['light', 'dark'] : [themeOpt]);
      for (const theme of themes) {
        const ctx = await browser.newContext({ ...ctxOpt, colorScheme: theme, serviceWorkers: 'block', locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
        await ctx.addInitScript(({ skin, theme, design }) => {
          try {
            if (!sessionStorage.getItem('voca-shot')) {
              sessionStorage.setItem('voca-shot', '1');
              localStorage.setItem('voca.look.v1', JSON.stringify({ skin, theme, at: Date.now(), share: false }));
              localStorage.setItem('voca.design.v1', design);
              localStorage.setItem('voca.account.skip', 'true');
              localStorage.setItem('voca.ui.v1', JSON.stringify({ tourDone: 1 })); // 첫 실행 안내 창이 늦게 떠서 탭을 가리지 않게
            }
          } catch {}
        }, { skin, theme, design });
        const page = await ctx.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(String(e.message || e).split('\n')[0]));
        page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text().slice(0, 160)); });
        await page.route('**/*', serve);
        await page.goto(`${ORIGIN}/index.html${mode === 'word' ? '?m=word' : ''}`, { waitUntil: 'load' });
        await wait(900);
        await clickIfShown(page, '#btn-acct-skip');
        await clickIfShown(page, '#tour-skip');
        for (const s of screens) {
          await goScreen(page, s);
          for (const sel of before) { if (!(await clickIfShown(page, sel))) notes.push(`${d}/${s}: '${sel}'이 안 보여서 못 누름`); }
          await clickIfShown(page, '#tour-skip');
          const tag = [prefix, s, d + (engine !== dev.engine ? '-chromium' : ''), skin, design === 'slot' ? '' : design, theme, mode === 'word' ? 'word' : ''].filter(Boolean).join('_');
          const file = path.join(OUT, tag + '.png');
          await page.screenshot({ path: file, fullPage: flag('full') });
          files.push(file);
          const of = await page.evaluate(overflowCheck);
          if (of.page || of.items.length) report.push(`${tag}: 가로 넘침${of.page ? ` (문서 폭 ${of.page}px)` : ''} ${of.items.join(', ')}`);
          if (before.length) { await page.keyboard.press('Escape').catch(() => {}); await wait(250); }
        }
        if (errors.length) report.push(`${d}/${skin}/${design}/${theme}: 콘솔 오류 ${[...new Set(errors)].slice(0, 5).join(' | ')}`);
        await ctx.close();
      }
    }
  }
  for (const b of Object.values(browsers)) if (b) await b.close();
  console.log(`\n찍은 사진 ${files.length}장 (${OUT})`);
  for (const f of files) console.log('  ' + f);
  if (report.length) { console.log('\n살펴볼 것:'); for (const r of report) console.log('  - ' + r); } else if (files.length) console.log('\n가로 넘침·콘솔 오류 없음');
  if (notes.length) { console.log('\n알림:'); for (const n of notes) console.log('  - ' + n); }
  process.exit(files.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
