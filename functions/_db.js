/* ------------------------------------------------------------
   D1 데이터베이스 공통 모듈
   - 바인딩 이름: DB  (Cloudflare Pages → Settings → Bindings → D1 database → 변수명 DB)
   - 테이블은 첫 요청 때 자동으로 만들어진다 (콘솔에서 SQL 을 칠 필요 없음)
   - 세션 서명 비밀값도 처음 한 번 자동 생성해 meta 테이블에 보관한다
   ------------------------------------------------------------ */

const SCHEMA = [
  // 방문·행동 이벤트 (한 줄 = 한 행동)
  `CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts INTEGER NOT NULL,
    day TEXT NOT NULL,
    hour INTEGER NOT NULL,
    vid TEXT, sid TEXT, uid INTEGER,
    type TEXT NOT NULL,
    path TEXT, ptype TEXT, ref TEXT, label TEXT,
    value REAL, scroll INTEGER,
    device TEXT, src TEXT, region TEXT, newv INTEGER DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS ev_day_type ON events(day, type)`,
  `CREATE INDEX IF NOT EXISTS ev_type_ref ON events(type, ref)`,
  `CREATE INDEX IF NOT EXISTS ev_sid ON events(sid)`,
  // 회원
  `CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    nickname TEXT, pw_hash TEXT, pw_salt TEXT,
    region TEXT, interests TEXT,
    marketing INTEGER DEFAULT 0,
    created_at INTEGER, last_login INTEGER, logins INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active', src TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS mem_created ON members(created_at)`,
  // 입점 신청·예약 요청·문의 등 접수
  `CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY, kind TEXT, created_at INTEGER, day TEXT,
    status TEXT DEFAULT 'new', title TEXT, contact TEXT, ref TEXT, payload TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS sub_kind ON submissions(kind, created_at)`,
  // 설정값 (세션 비밀값, KPI 목표 등)
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`,
  // 로그인 실패 기록 (무차별 대입 방지)
  `CREATE TABLE IF NOT EXISTS login_fail (key TEXT, ts INTEGER)`,
  // ── 활동 점수·등급 ──
  `CREATE TABLE IF NOT EXISTS profiles (
    uid INTEGER PRIMARY KEY, points INTEGER DEFAULT 0, level INTEGER DEFAULT 1,
    streak INTEGER DEFAULT 0, last_checkin TEXT, stats TEXT DEFAULT '{}', badges TEXT DEFAULT '[]',
    title TEXT, bio TEXT, banned INTEGER DEFAULT 0, updated INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS prof_points ON profiles(points DESC)`,
  `CREATE TABLE IF NOT EXISTS point_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, ts INTEGER NOT NULL, day TEXT NOT NULL,
    action TEXT NOT NULL, pts INTEGER NOT NULL, ref TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS pl_uid_day ON point_log(uid, day, action)`,
  `CREATE INDEX IF NOT EXISTS pl_day ON point_log(day)`,
  `CREATE INDEX IF NOT EXISTS pl_uid_action_ref ON point_log(uid, action, ref)`,
  // ── 커뮤니티 ──
  `CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, board TEXT NOT NULL,
    title TEXT NOT NULL, body TEXT NOT NULL, space_id TEXT,
    created INTEGER NOT NULL, updated INTEGER, day TEXT,
    views INTEGER DEFAULT 0, likes INTEGER DEFAULT 0, comments INTEGER DEFAULT 0, status TEXT DEFAULT 'ok'
  )`,
  `CREATE INDEX IF NOT EXISTS posts_board ON posts(board, created DESC)`,
  `CREATE INDEX IF NOT EXISTS posts_uid ON posts(uid, created DESC)`,
  `CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL, uid INTEGER NOT NULL,
    body TEXT NOT NULL, created INTEGER NOT NULL, day TEXT, status TEXT DEFAULT 'ok'
  )`,
  `CREATE INDEX IF NOT EXISTS cm_post ON comments(post_id, created)`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT, space_id TEXT NOT NULL, uid INTEGER NOT NULL,
    rating INTEGER NOT NULL, body TEXT NOT NULL, purpose TEXT, visit TEXT,
    created INTEGER NOT NULL, day TEXT, helpful INTEGER DEFAULT 0, status TEXT DEFAULT 'ok',
    UNIQUE(space_id, uid)
  )`,
  `CREATE INDEX IF NOT EXISTS rv_space ON reviews(space_id, created DESC)`,
  `CREATE TABLE IF NOT EXISTS reactions (kind TEXT, ref TEXT, uid INTEGER, created INTEGER, PRIMARY KEY (kind, ref, uid))`,
  `CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, ref TEXT, uid INTEGER, reason TEXT,
    created INTEGER, status TEXT DEFAULT 'open'
  )`,
  // ── 호스트 공간 ── data=작성 중인 내용, pub=승인되어 사이트에 보이는 내용
  `CREATE TABLE IF NOT EXISTS host_spaces (
    no INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE, uid INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft', is_open INTEGER DEFAULT 1, recheck INTEGER DEFAULT 0,
    claim TEXT, data TEXT NOT NULL, pub TEXT, note TEXT,
    created INTEGER, updated INTEGER, submitted INTEGER, approved INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS hs_uid ON host_spaces(uid)`,
  `CREATE INDEX IF NOT EXISTS hs_status ON host_spaces(status, updated DESC)`,
  `CREATE INDEX IF NOT EXISTS hs_claim ON host_spaces(claim)`,
  `CREATE TABLE IF NOT EXISTS host_photos (
    id TEXT PRIMARY KEY, space_id TEXT NOT NULL, uid INTEGER NOT NULL, sort INTEGER DEFAULT 0, size INTEGER, created INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS hp_space ON host_photos(space_id, sort)`,
  // 사진 원본: R2·KV 가 없을 때만 여기에 저장
  `CREATE TABLE IF NOT EXISTS photo_blobs (k TEXT PRIMARY KEY, data BLOB)`,
  // ── 예약 요청 ── host_uid 가 비어 있으면 아직 호스트가 연결되지 않은 공간
  `CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY, space_id TEXT NOT NULL, space_name TEXT, host_uid INTEGER, member_id INTEGER,
    name TEXT, phone TEXT, date TEXT, start TEXT, hours REAL, people INTEGER, purpose TEXT, memo TEXT,
    status TEXT DEFAULT 'req', reply TEXT, created INTEGER, updated INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS bk_host ON bookings(host_uid, created DESC)`,
  `CREATE INDEX IF NOT EXISTS bk_member ON bookings(member_id, created DESC)`,
  `CREATE INDEX IF NOT EXISTS bk_space ON bookings(space_id, status)`,
  `CREATE TABLE IF NOT EXISTS host_deals (
    id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, space_id TEXT NOT NULL,
    title TEXT, date_from TEXT, date_to TEXT, cond TEXT, original INTEGER, sale INTEGER,
    status TEXT DEFAULT 'review', note TEXT, created INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS hd_status ON host_deals(status, date_to)`,
  `CREATE TABLE IF NOT EXISTS review_replies (review_id INTEGER PRIMARY KEY, uid INTEGER, body TEXT, created INTEGER)`,
];

let ready = null;
export function ensureSchema(env) {
  if (!env.DB) return Promise.resolve(false);
  if (!ready) {
    ready = env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)))
      .then(() => true)
      .catch((e) => { ready = null; throw e; });
  }
  return ready;
}

/* ---------- 쿼리 도우미 ---------- */
const nz = (v) => (v === undefined ? null : v);
export const q = {
  all: (env, sql, ...b) => env.DB.prepare(sql).bind(...b.map(nz)).all().then((r) => r.results || []),
  first: (env, sql, ...b) => env.DB.prepare(sql).bind(...b.map(nz)).first(),
  run: (env, sql, ...b) => env.DB.prepare(sql).bind(...b.map(nz)).run(),
};

/* ---------- 응답 ---------- */
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });

export async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}

/* 다른 사이트에서 보낸 요청(CSRF) 차단: Origin 이 있으면 같은 호스트여야 한다 */
export function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

/* ---------- 한국 시간 ---------- */
const KST = 9 * 3600 * 1000;
export function kst(ts = Date.now()) {
  const d = new Date(ts + KST);
  return { day: d.toISOString().slice(0, 10), hour: d.getUTCHours() };
}
export const isDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

/* ---------- 암호 ---------- */
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const unhex = (s) => new Uint8Array(s.match(/.{2}/g).map((h) => parseInt(h, 16)));
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export function randomHex(bytes = 32) {
  return hex(crypto.getRandomValues(new Uint8Array(bytes)));
}

/* PBKDF2-SHA256 100,000회 (Workers 런타임 상한) */
export async function hashPassword(pw, saltHex) {
  const salt = saltHex ? unhex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256);
  return { hash: hex(bits), salt: hex(salt) };
}

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
}

/* 길이·내용을 드러내지 않는 비교 */
export async function safeEqual(a, b) {
  const k = randomHex(16);
  return (await hmac(k, String(a))) === (await hmac(k, String(b)));
}

export async function sha256(s) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}

/* 서명 비밀값: 처음 쓸 때 만들어 DB 에 저장 */
let secretCache = null;
export async function getSecret(env) {
  if (secretCache) return secretCache;
  await ensureSchema(env);
  const row = await q.first(env, "SELECT v FROM meta WHERE k='session_secret'");
  if (row?.v) return (secretCache = row.v);
  const v = randomHex(32);
  await q.run(env, "INSERT OR IGNORE INTO meta (k, v) VALUES ('session_secret', ?)", v);
  const again = await q.first(env, "SELECT v FROM meta WHERE k='session_secret'");
  return (secretCache = again.v);
}

/* 서명 토큰: payload.exp.sig */
export async function signToken(env, payload, ttlSec) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const body = `${payload}.${exp}`;
  return `${body}.${await hmac(await getSecret(env), body)}`;
}
export async function verifyToken(env, token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [payload, exp, sig] = parts;
  if (Number(exp) < Date.now() / 1000) return null;
  const expect = await hmac(await getSecret(env), `${payload}.${exp}`);
  if (!(await safeEqual(expect, sig))) return null;
  return payload;
}

/* ---------- 쿠키 ---------- */
export function getCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1));
  }
  return null;
}
export function setCookie(request, name, value, maxAge) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

/* ---------- 로그인 실패 제한 (15분에 10회) ---------- */
export async function tooManyFails(env, key) {
  const since = Date.now() - 15 * 60 * 1000;
  const r = await q.first(env, "SELECT COUNT(*) AS n FROM login_fail WHERE key=? AND ts>?", key, since);
  return (r?.n || 0) >= 10;
}
export async function recordFail(env, key) {
  await q.run(env, "INSERT INTO login_fail (key, ts) VALUES (?, ?)", key, Date.now());
  // 오래된 기록 정리
  await q.run(env, "DELETE FROM login_fail WHERE ts < ?", Date.now() - 24 * 3600 * 1000);
}
export async function clientKey(request, extra = "") {
  return sha256((request.headers.get("CF-Connecting-IP") || "local") + "|" + extra);
}

/* ---------- 회원 세션 ---------- */
export const MEMBER_COOKIE = "pvit_s";
export async function currentMember(env, request) {
  if (!env.DB) return null;
  const payload = await verifyToken(env, getCookie(request, MEMBER_COOKIE));
  if (!payload || !payload.startsWith("m")) return null;
  const id = Number(payload.slice(1));
  if (!id) return null;
  return q.first(env, "SELECT id, email, nickname, region, interests, marketing, created_at, last_login, logins FROM members WHERE id=? AND status='active'", id);
}

/* 공개 닉네임 (탈퇴·정지 회원 처리) */
export const nickOf = (row) => (row && row.nickname) || "탈퇴한 회원";

/* 텍스트 정리: 제어문자 제거, 길이 제한 */
export function cleanText(v, max) {
  if (typeof v !== "string") return "";
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
}
