/* Cloudflare Pages Functions 공통 유틸
   - D1 바인딩(DB)이 있으면 submissions 테이블에 저장 → 관리자 페이지 '접수 관리'에서 확인
   - KV 바인딩(PVIT_KV)이 있으면 KV 에도 저장 (선택)
   - 둘 다 없으면 stored:false 로 응답 (프론트는 로컬 저장으로 이어감)
   - NOTIFY_WEBHOOK 환경변수가 있으면 접수 내용을 웹훅(Slack·Discord·Make 등)으로 전송 */
import { ensureSchema, q, kst } from "./_db.js";
import { sendMail, sendAlert } from "./_mail.js";

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

export async function readBody(request) {
  try { return await request.json(); } catch { return null; }
}

const strip = (v, max = 2000) => (typeof v === "string" ? v.slice(0, max) : v);

export function sanitize(obj, depth = 0) {
  if (depth > 4 || obj === null || typeof obj !== "object") return strip(obj);
  if (Array.isArray(obj)) return obj.slice(0, 50).map((v) => sanitize(v, depth + 1));
  const out = {};
  for (const [k, v] of Object.entries(obj)) if (k.length <= 64) out[k] = sanitize(v, depth + 1);
  return out;
}

/* 접수 종류별 목록에 보일 제목·연락처·대상 */
function summarize(prefix, p) {
  if (prefix === "apply") return { title: p.basic?.name, contact: [p.basic?.owner, p.basic?.phone, p.basic?.email].filter(Boolean).join(" · "), ref: p.basic?.claimId || "" };
  if (prefix === "booking") return { title: `${p.spaceName || p.spaceId} · ${p.date || ""} ${p.start || ""} · ${p.people || "?"}명`, contact: [p.name, p.phone].filter(Boolean).join(" · "), ref: p.spaceId };
  const typeName = { ads: "광고·제휴 문의", fix: "정보 수정 요청", deal: "핫딜 신청", interest: "상품 관심 등록" }[p.type] || p.type || "문의";
  return { title: [typeName, p.space || p.spaceId || p.product || p.kind || p.field].filter(Boolean).join(" · "), contact: [p.name, p.contact, p.email].filter(Boolean).join(" · "), ref: p.spaceId || "" };
}

/* 운영자가 메일만 보고 바로 연락할 수 있게, 접수 내용을 우리말 항목으로 정리 */
const FIELD = { spaceName: "공간", space: "공간", spaceId: "공간번호", region: "지역", date: "날짜", start: "시작", hours: "이용 시간", people: "인원", purpose: "목적", name: "이름", company: "회사", phone: "연락처", contact: "연락처", email: "이메일", kind: "종류", field: "분야", product: "상품", budget: "예산", memo: "내용", message: "내용" };
const HIDE = new Set(["ref", "agree", "type", "verified", "createdAt", "memberId"]);
export function alertText(prefix, id, p) {
  const sm = summarize(prefix, p);
  const head = prefix === "booking" ? "새 예약 요청" : prefix === "contact" ? "새 접수" : "새 신청";
  const lines = Object.entries(p).filter(([k, v]) => !HIDE.has(k) && v !== "" && v != null && typeof v !== "boolean")
    .map(([k, v]) => `${FIELD[k] || k}: ${typeof v === "object" ? JSON.stringify(v) : v}${k === "hours" ? "시간" : k === "people" ? "명" : ""}`);
  return { title: `[프빗] ${head} — ${sm.title || id}`, detail: `${lines.join("\n")}\n\n접수번호: ${id}`.slice(0, 3500) };
}

export async function persist(env, prefix, id, payload, waitUntil) {
  const record = { id, receivedAt: new Date().toISOString(), ...payload };
  let stored = false;
  if (env.DB) {
    try {
      await ensureSchema(env);
      const now = Date.now();
      const sm = summarize(prefix, payload);
      await q.run(env,
        "INSERT OR REPLACE INTO submissions (id, kind, created_at, day, status, title, contact, ref, payload) VALUES (?, ?, ?, ?, 'new', ?, ?, ?, ?)",
        id, prefix, now, kst(now).day, String(sm.title || "").slice(0, 200), String(sm.contact || "").slice(0, 200), String(sm.ref || "").slice(0, 40), JSON.stringify(record).slice(0, 20000));
      stored = true;
    } catch (e) { console.error("D1 저장 실패", e); }
  }
  if (env.PVIT_KV) {
    try {
      await env.PVIT_KV.put(`${prefix}:${id}`, JSON.stringify(record), { expirationTtl: 60 * 60 * 24 * 365 });
      const idxKey = `${prefix}:_index`;
      const idx = JSON.parse((await env.PVIT_KV.get(idxKey)) || "[]");
      idx.unshift({ id, at: record.receivedAt });
      await env.PVIT_KV.put(idxKey, JSON.stringify(idx.slice(0, 5000)));
      stored = true;
    } catch (e) { console.error("KV 저장 실패", e); }
  }
  const { title, detail } = alertText(prefix, id, payload);
  const job = notifyAdmin(env, title, detail, "submissions");
  if (waitUntil) waitUntil(job); else await job;
  return { stored };
}

/* 운영자 알림: 메일(pvit-mail) + 웹훅(Slack·Discord·Make, 선택). pvit-mail 이 없고 ADMIN_EMAIL 이 있으면 Resend 로 */
export async function notifyAdmin(env, title, detail = "", tab = "hosts") {
  if (env.NOTIFY_WEBHOOK) {
    try {
      await fetch(env.NOTIFY_WEBHOOK, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: `${title}\n${detail}`, content: `${title}\n${detail}`.slice(0, 1900) }) });
    } catch (e) { console.error("웹훅 전송 실패", e); }
  }
  const button = { label: "관리자 화면에서 보기", url: `https://pvit.kr/admin?tab=${tab}` };
  if (env.MAILER) await sendAlert(env, { subject: title, text: detail, button });
  else if (env.ADMIN_EMAIL) await sendMail(env, { to: env.ADMIN_EMAIL, subject: title, text: detail, button });
}

export function rateLimitKey(request) {
  return request.headers.get("CF-Connecting-IP") || "anon";
}
