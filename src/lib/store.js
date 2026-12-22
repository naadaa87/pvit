/* ------------------------------------------------------------
   브라우저 로컬 저장소 (localStorage) 래퍼
   - 찜 목록처럼 이 기기에만 두면 되는 것. 입점 신청·예약·회원 정보는 모두 서버(/api)에 저장한다.
   ------------------------------------------------------------ */

const isBrowser = typeof window !== "undefined";
const NS = "pvit:";

export function load(key, fallback) {
  if (!isBrowser) return fallback;
  try {
    const raw = window.localStorage.getItem(NS + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  if (!isBrowser) return;
  try {
    window.localStorage.setItem(NS + key, JSON.stringify(value));
  } catch {
    /* 사생활 보호 모드 등에서는 조용히 무시 */
  }
}

export function remove(key) {
  if (!isBrowser) return;
  try { window.localStorage.removeItem(NS + key); } catch { /* noop */ }
}

/* 접수번호: PV-20261107-A3K9 */
export function makeRef(prefix = "PV") {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let tail = "";
  for (let i = 0; i < 4; i++) tail += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}-${ymd}-${tail}`;
}

/* ---------- API 전송 (Cloudflare Pages Functions) ----------
   /functions/api/... 가 배포되어 있으면 서버에 저장되고,
   실패하면 ok:false 와 이유(error)를 돌려준다. 화면에서 반드시 안내할 것. */
export async function postApi(path, payload) {
  if (!isBrowser) return { ok: false, stored: false, offline: true };
  try {
    const r = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, stored: false, error: j.error || "요청을 보내지 못했어요. 잠시 후 다시 시도해 주세요." };
    return { ok: true, stored: !!j.stored, ...j };
  } catch {
    return { ok: false, stored: false, offline: true, error: "인터넷 연결을 확인하고 다시 시도해 주세요." };
  }
}
