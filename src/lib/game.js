/* ------------------------------------------------------------
   활동 점수·커뮤니티 클라이언트
   - 서버 응답에 포인트 변화가 있으면 reward 이벤트를 띄워 화면 어디서든 축하 표시
   ------------------------------------------------------------ */
import { ACTIONS, BADGE_MAP } from "../content/game.js";

async function call(path, body) {
  try {
    const r = await fetch(path, body === undefined
      ? { credentials: "same-origin" }
      : { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 503 || j.code === "no-db") return { ok: false, offline: true, error: j.error || "준비 중입니다." };
    if (!r.ok) return { ok: false, status: r.status, code: j.code, error: j.error || "요청을 처리하지 못했어요", field: j.field };
    return j;
  } catch {
    return { ok: false, offline: true, error: "네트워크 연결을 확인해 주세요" };
  }
}
const qs = (o) => { const s = new URLSearchParams(Object.entries(o || {}).filter(([, v]) => v !== undefined && v !== null && v !== "")).toString(); return s ? "?" + s : ""; };

/* ---------- 보상 알림 버스 ---------- */
const listeners = new Set();
export function onReward(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function emitReward(res, label) {
  if (!res || !res.ok) return res;
  const pts = res.pts || 0;
  const badges = (res.badges || []).map((id) => BADGE_MAP[id]).filter(Boolean);
  if (pts > 0 || res.levelUp || badges.length) listeners.forEach((fn) => fn({ pts, label, levelUp: res.levelUp || 0, badges, points: res.points }));
  return res;
}
const withReward = (action, label) => (r) => emitReward(r, label || ACTIONS[action]?.label);

/* ---------- 게임 ---------- */
let memberOn = false;
export const setGameMember = (on) => { memberOn = !!on; };

export const gameApi = {
  me: () => call("/api/game/me"),
  checkin: () => call("/api/game/checkin", {}).then(withReward("checkin")),
  roulette: () => call("/api/game/roulette", {}),
  mission: () => call("/api/game/mission", {}).then(withReward("mission")),
  ranking: (period, by) => call("/api/game/ranking" + qs({ period, by })),
  user: (id) => call(`/api/game/user/${id}`),
  hall: () => call("/api/game/hall"),
  stats: () => call("/api/game/stats"),
  title: (badge) => call("/api/game/title", { badge }),
  bio: (bio) => call("/api/game/bio", { bio }),
  /* 조용한 활동 기록 — 로그인 상태일 때만 서버에 보낸다 */
  act: (action, ref, meta) => {
    if (!memberOn) return Promise.resolve({ ok: false, guest: true });
    return call("/api/game/act", { action, ref, meta }).then(withReward(action));
  },
};

/* ---------- 커뮤니티 ---------- */
export const communityApi = {
  list: (p) => call("/api/community/posts" + qs(p)),
  get: (id) => call(`/api/community/posts/${id}`),
  write: (b) => call("/api/community/posts", b).then((r) => { if (r.game) emitReward(r.game, "글쓰기"); return r; }),
  edit: (id, b) => call(`/api/community/posts/${id}/edit`, b),
  remove: (id) => call(`/api/community/posts/${id}/delete`, {}),
  like: (id) => call(`/api/community/posts/${id}/like`, {}),
  comment: (id, body) => call(`/api/community/posts/${id}/comments`, { body }).then((r) => { if (r.game) emitReward(r.game, "댓글"); return r; }),
  removeComment: (id) => call(`/api/community/comments/${id}/delete`, {}),
  reviews: (space) => call("/api/community/reviews" + qs({ space })),
  review: (b) => call("/api/community/reviews", b).then((r) => { if (r.game) emitReward(r.game, "공간 후기"); return r; }),
  helpful: (id) => call(`/api/community/reviews/${id}/helpful`, {}),
  removeReview: (id) => call(`/api/community/reviews/${id}/delete`, {}),
  report: (kind, ref, reason) => call("/api/community/report", { kind, ref, reason }),
  recent: () => call("/api/community/recent"),
  summary: () => call("/api/community/summary"),
};

/* 상대 시간 */
export function ago(ts) {
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return "방금";
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}일 전`;
  const d = new Date(ts);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}
