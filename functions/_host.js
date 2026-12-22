/* 호스트 공간 공용 로직 — 호스트 API·관리자 API·공개 API 가 같이 쓴다 */
import { q, ensureSchema } from "./_db.js";
import { delPhoto } from "./_photo.js";
import { toPublic } from "../src/lib/host-model.js";

export const SITE = "https://pvit.kr";
const parse = (s, d = null) => { try { return JSON.parse(s) ?? d; } catch { return d; } };

/* 사이트에 보이는 번호: 기존 등록 공간을 맡은 경우 그 번호를 그대로 쓴다 */
export const publicId = (row) => row.claim || row.id;

export async function photosOf(env, ids) {
  const map = {};
  // D1 은 한 번에 묶을 수 있는 값이 100개라 나눠서 조회한다
  for (let i = 0; i < ids.length; i += 90) {
    const part = ids.slice(i, i + 90);
    const rows = await q.all(env, `SELECT id, space_id FROM host_photos WHERE space_id IN (${part.map(() => "?").join(",")}) ORDER BY sort, created`, ...part);
    rows.forEach((r) => (map[r.space_id] = map[r.space_id] || []).push(r.id));
  }
  return map;
}

export function shape(row, photos) {
  return {
    id: row.id, publicId: publicId(row), status: row.status, open: !!row.is_open, recheck: !!row.recheck, claim: row.claim || "",
    data: parse(row.data, {}), note: row.note || "", photos: photos || [],
    created: row.created, updated: row.updated, submitted: row.submitted, approved: row.approved,
  };
}

/* 공개 목록: 승인됐고 호스트가 노출을 켜 둔 공간 */
export async function publicSpaces(env, onlyId) {
  if (!env.DB) return [];
  await ensureSchema(env);
  const rows = onlyId
    ? await q.all(env, "SELECT * FROM host_spaces WHERE status='live' AND is_open=1 AND (claim=? OR (id=? AND claim IS NULL)) LIMIT 1", onlyId, onlyId)
    : await q.all(env, "SELECT * FROM host_spaces WHERE status='live' AND is_open=1 ORDER BY approved DESC LIMIT 2000");
  if (!rows.length) return [];
  const ph = onlyId ? await photosOf(env, [rows[0].id]) : await allPhotos(env);
  return rows.map((r) => toPublic(publicId(r), parse(r.pub, parse(r.data, {})), ph[r.id] || []));
}
async function allPhotos(env) {
  const map = {};
  const rows = await q.all(env, "SELECT p.id, p.space_id FROM host_photos p JOIN host_spaces s ON s.id=p.space_id WHERE s.status='live' ORDER BY p.sort, p.created");
  rows.forEach((r) => (map[r.space_id] = map[r.space_id] || []).push(r.id));
  return map;
}

export async function removeSpace(env, row) {
  const ph = await q.all(env, "SELECT id FROM host_photos WHERE space_id=?", row.id);
  for (const p of ph) await delPhoto(env, p.id);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM host_photos WHERE space_id=?").bind(row.id),
    env.DB.prepare("DELETE FROM host_deals WHERE space_id=?").bind(row.id),
    env.DB.prepare("DELETE FROM host_spaces WHERE id=?").bind(row.id),
    env.DB.prepare("DELETE FROM submissions WHERE id=? AND kind='apply'").bind(row.id),
  ]);
}

/* 회원 탈퇴: 공간·사진을 지우고, 받은 예약 요청에서는 호스트 연결만 끊는다 */
export async function removeHost(env, uid) {
  for (const row of await q.all(env, "SELECT * FROM host_spaces WHERE uid=?", uid)) await removeSpace(env, row);
  await env.DB.batch([
    env.DB.prepare("UPDATE bookings SET host_uid=NULL WHERE host_uid=?").bind(uid),
    env.DB.prepare("UPDATE bookings SET member_id=NULL WHERE member_id=?").bind(uid),
    env.DB.prepare("DELETE FROM review_replies WHERE uid=?").bind(uid),
  ]);
}

/* 새 공간이 열리면 검색엔진(빙·네이버)에 주소를 알린다 */
export async function pingIndex(path) {
  const key = "1465dd6ee50dc9ae1a777da3a0ed6385";
  try {
    await fetch(`https://api.indexnow.org/indexnow?url=${encodeURIComponent(SITE + path)}&key=${key}`);
  } catch { /* 실패해도 노출에는 영향 없음 */ }
}
