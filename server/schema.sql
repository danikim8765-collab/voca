-- VOCA 계정 서버(Cloudflare D1) 표. server/README.md의 순서대로 한 번 실행
-- 사용자: 비밀번호는 앱이 PBKDF2로 바꾼 값(key)을 받아, 서버가 사용자마다 다른 salt와 한 번 더 SHA-256해서 저장 (원래 비밀번호는 서버에 안 옴)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,               -- 아이디 (영어 소문자·숫자·_ 3~20자)
  name TEXT NOT NULL,                -- 가입할 때 적은 이름
  pw TEXT NOT NULL,                  -- SHA-256(salt + key)
  salt TEXT NOT NULL,
  rec TEXT NOT NULL,                 -- SHA-256(salt + 복구 코드): 비밀번호를 잊었을 때
  created INTEGER NOT NULL,
  fails INTEGER NOT NULL DEFAULT 0,  -- 연달아 틀린 비밀번호 수
  lock_until INTEGER NOT NULL DEFAULT 0
);
-- 로그인한 기기: 토큰 원문은 기기에만, 여기엔 SHA-256만
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user TEXT NOT NULL,
  created INTEGER NOT NULL,
  seen INTEGER NOT NULL              -- 마지막으로 쓴 날 (180일 안 쓰면 풀림)
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user);
-- 진도 파일: 예전 GitHub Gist의 파일과 같은 이름·내용 (voca-progress.json 등)
CREATE TABLE IF NOT EXISTS files (
  user TEXT NOT NULL,
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (user, name)
);
-- 같이 쓰는 정답 기억: 단어 모드 직접 입력에서 Claude 키로(이 서버를 거쳐) 채점해 맞다(2점)고 받은 답만.
-- 단어·단어장 뜻·답이 같으면 다른 사람도 AI를 부르지 않고 정답 (AI 키가 없는 사람도). 지시문은 서버가 만들어서 앱이 바꿀 수 없음
CREATE TABLE IF NOT EXISTS grades (
  k TEXT PRIMARY KEY,                -- SHA-256(지시문 버전 + 단어 + 단어장 뜻 + 답)
  word TEXT NOT NULL,
  meaning TEXT NOT NULL,
  answer TEXT NOT NULL,
  strict INTEGER NOT NULL,           -- 맞다고 받은 가장 엄한 채점 난도: 0 느슨 · 1 보통 · 2 엄격 (이보다 느슨한 채점에도 씀)
  note TEXT NOT NULL DEFAULT '',     -- AI가 붙인 한 줄 (예: 철자: 설득하다)
  user TEXT NOT NULL,                -- 이 채점을 받은 사람 (잘못 들어간 걸 찾을 때)
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS grades_word ON grades(word);
