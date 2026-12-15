/* 회원 API
   POST /api/auth/signup   { email, password, nickname, region?, interests?, marketing, agree }
   POST /api/auth/login    { email, password }
   POST /api/auth/logout
   GET  /api/auth/me
   POST /api/auth/update   { nickname?, region?, interests?, marketing? }
   POST /api/auth/delete   { password }
   비밀번호는 PBKDF2(SHA-256, 10만 회)로 변환해 저장하며 원문은 저장하지 않는다. */
import {
  ensureSchema, q, json, readJson, sameOrigin, hashPassword, safeEqual,
  signToken, setCookie, currentMember, MEMBER_COOKIE, tooManyFails, recordFail, clientKey,
} from "../../_db.js";
import { award } from "../../_game.js";

const SESSION_DAYS = 30;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const clean = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");

const pub = (m) => m && ({ id: m.id, email: m.email, nickname: m.nickname, region: m.region || "", interests: m.interests || "", marketing: !!m.marketing, createdAt: m.created_at, lastLogin: m.last_login });

async function sessionCookie(env, request, id) {
  const token = await signToken(env, `m${id}`, SESSION_DAYS * 86400);
  return setCookie(request, MEMBER_COOKIE, token, SESSION_DAYS * 86400);
}

export async function onRequest({ request, env, params }) {
  const action = (params.path || [])[0] || "";
  if (!env.DB) return json({ ok: false, error: "회원 서비스 준비 중입니다. 잠시 후 다시 시도해 주세요.", code: "no-db" }, 503);
  await ensureSchema(env);

  if (request.method === "GET" && action === "me") {
    const m = await currentMember(env, request);
    return json({ ok: true, member: pub(m) });
  }

  if (request.method !== "POST") return json({ ok: false, error: "허용되지 않은 요청" }, 405);
  if (!sameOrigin(request)) return json({ ok: false, error: "잘못된 요청 출처" }, 403);
  const b = (await readJson(request)) || {};

  if (action === "signup") {
    const email = clean(b.email, 254).toLowerCase();
    const password = typeof b.password === "string" ? b.password : "";
    const nickname = clean(b.nickname, 20);
    if (!EMAIL.test(email)) return json({ ok: false, error: "이메일 형식을 확인해 주세요", field: "email" }, 400);
    if (password.length < 8 || password.length > 72) return json({ ok: false, error: "비밀번호는 8자 이상이어야 해요", field: "password" }, 400);
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return json({ ok: false, error: "비밀번호에 영문과 숫자를 함께 넣어주세요", field: "password" }, 400);
    if (nickname.length < 2) return json({ ok: false, error: "닉네임은 2자 이상이어야 해요", field: "nickname" }, 400);
    if (!b.agree) return json({ ok: false, error: "이용약관·개인정보 수집에 동의해 주세요", field: "agree" }, 400);
    const exists = await q.first(env, "SELECT id FROM members WHERE email=?", email);
    if (exists) return json({ ok: false, error: "이미 가입된 이메일이에요. 로그인해 주세요.", field: "email" }, 409);
    const { hash, salt } = await hashPassword(password);
    const now = Date.now();
    const r = await q.run(env,
      "INSERT INTO members (email, nickname, pw_hash, pw_salt, region, interests, marketing, created_at, last_login, logins, status, src) VALUES (?,?,?,?,?,?,?,?,?,1,'active',?)",
      email, nickname, hash, salt, clean(b.region, 20), clean(b.interests, 200), b.marketing ? 1 : 0, now, now, clean(b.src, 40));
    const id = r.meta?.last_row_id;
    const m = await q.first(env, "SELECT * FROM members WHERE id=?", id);
    const game = await award(env, id, "signup").catch(() => null);
    return json({ ok: true, member: pub(m), game }, 200, { "Set-Cookie": await sessionCookie(env, request, id) });
  }

  if (action === "login") {
    const email = clean(b.email, 254).toLowerCase();
    const password = typeof b.password === "string" ? b.password : "";
    const key = await clientKey(request, "member");
    if (await tooManyFails(env, key)) return json({ ok: false, error: "로그인 시도가 많아요. 15분 뒤 다시 시도해 주세요." }, 429);
    const m = await q.first(env, "SELECT * FROM members WHERE email=? AND status='active'", email);
    const ok = m ? await safeEqual((await hashPassword(password, m.pw_salt)).hash, m.pw_hash) : false;
    if (!ok) {
      await recordFail(env, key);
      return json({ ok: false, error: "이메일 또는 비밀번호가 맞지 않아요" }, 401);
    }
    const now = Date.now();
    await q.run(env, "UPDATE members SET last_login=?, logins=COALESCE(logins,0)+1 WHERE id=?", now, m.id);
    return json({ ok: true, member: pub({ ...m, last_login: now }) }, 200, { "Set-Cookie": await sessionCookie(env, request, m.id) });
  }

  if (action === "logout") {
    return json({ ok: true }, 200, { "Set-Cookie": setCookie(request, MEMBER_COOKIE, "", 0) });
  }

  const me = await currentMember(env, request);
  if (!me) return json({ ok: false, error: "로그인이 필요해요" }, 401);

  if (action === "update") {
    const nickname = b.nickname !== undefined ? clean(b.nickname, 20) : me.nickname;
    if (nickname.length < 2) return json({ ok: false, error: "닉네임은 2자 이상이어야 해요", field: "nickname" }, 400);
    await q.run(env, "UPDATE members SET nickname=?, region=?, interests=?, marketing=? WHERE id=?",
      nickname,
      b.region !== undefined ? clean(b.region, 20) : me.region,
      b.interests !== undefined ? clean(b.interests, 200) : me.interests,
      b.marketing !== undefined ? (b.marketing ? 1 : 0) : me.marketing,
      me.id);
    const m = await q.first(env, "SELECT * FROM members WHERE id=?", me.id);
    return json({ ok: true, member: pub(m) });
  }

  if (action === "delete") {
    const full = await q.first(env, "SELECT pw_hash, pw_salt FROM members WHERE id=?", me.id);
    const ok = await safeEqual((await hashPassword(String(b.password || ""), full.pw_salt)).hash, full.pw_hash);
    if (!ok) return json({ ok: false, error: "비밀번호가 맞지 않아요", field: "password" }, 401);
    // 탈퇴: 회원 정보 삭제, 방문 기록에서는 회원 번호만 지운다
    await env.DB.batch([
      env.DB.prepare("DELETE FROM members WHERE id=?").bind(me.id),
      env.DB.prepare("UPDATE events SET uid=NULL WHERE uid=?").bind(me.id),
      // 포인트·등급은 삭제, 작성한 글·댓글·후기는 '탈퇴한 회원'으로 남는다
      env.DB.prepare("DELETE FROM profiles WHERE uid=?").bind(me.id),
      env.DB.prepare("DELETE FROM point_log WHERE uid=?").bind(me.id),
      env.DB.prepare("DELETE FROM reactions WHERE uid=?").bind(me.id),
    ]);
    return json({ ok: true }, 200, { "Set-Cookie": setCookie(request, MEMBER_COOKIE, "", 0) });
  }

  return json({ ok: false, error: "알 수 없는 요청" }, 404);
}
