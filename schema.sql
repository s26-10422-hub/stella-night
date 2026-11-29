-- 배포 때 BAZE 가 이 파일을 D1 에 적용한다. 바꿀 때는 기존 표를 지우지 말고 더하기만 한다.
CREATE TABLE IF NOT EXISTS music_song (
  video_id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  views INTEGER,
  high_water INTEGER,
  checked_at INTEGER,
  state TEXT NOT NULL DEFAULT 'pending'
);
CREATE TABLE IF NOT EXISTS music_milestone (
  video_id TEXT NOT NULL,
  threshold INTEGER NOT NULL,
  reached_at INTEGER NOT NULL,
  PRIMARY KEY (video_id, threshold)
);
CREATE INDEX IF NOT EXISTS music_milestone_time ON music_milestone(reached_at);
CREATE TABLE IF NOT EXISTS music_sync (
  key TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  next_at INTEGER NOT NULL DEFAULT 0,
  lock_until INTEGER NOT NULL DEFAULT 0,
  token TEXT
);
CREATE TABLE IF NOT EXISTS social_stat (
  member_id INTEGER NOT NULL,
  provider TEXT NOT NULL,
  count INTEGER,
  checked_at INTEGER,
  attempted_at INTEGER,
  state TEXT NOT NULL,
  PRIMARY KEY (member_id, provider)
);
CREATE TABLE IF NOT EXISTS social_refresh (
  provider TEXT PRIMARY KEY,
  next_attempt_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS live_cache (
  key TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS rate_limit (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);

-- 소유자가 /admin 에서 바꾸는 값(src/content.ts 의 settings). value 는 JSON. 없으면 content.ts 의 기본값.
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT
);

-- _base 의 /admin 견본이 쓰는 문의 표. 새 템플릿은 자기 표로 바꾸거나 지운다(아직 배포 전일 때만).
CREATE TABLE IF NOT EXISTS inquiry (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  assignee TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
