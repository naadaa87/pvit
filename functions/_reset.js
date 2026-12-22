/* 비밀번호 재설정 링크 — 서명 토큰. 비밀번호가 바뀌면 이전 링크는 자동으로 무효가 된다 */
import { q, sha256, signToken, verifyToken } from "./_db.js";

const tag = async (m) => (await sha256("reset|" + m.pw_hash)).slice(0, 16);
export async function resetToken(env, m, ttl) {
  return signToken(env, `r${m.id}-${await tag(m)}`, ttl);
}
export async function readResetToken(env, token) {
  const p = await verifyToken(env, token);
  const x = p && p.match(/^r(\d+)-([a-f0-9]{16})$/);
  if (!x) return null;
  const m = await q.first(env, "SELECT id, email, pw_hash FROM members WHERE id=? AND status='active'", Number(x[1]));
  return m && (await tag(m)) === x[2] ? m : null;
}
