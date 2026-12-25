/* ------------------------------------------------------------
   메일 두 가지
   (1) 운영자 알림 sendAlert : pvit-mail Worker(mail-worker/index.js) → 운영자 메일함들
   (2) 호스트·고객에게 보내는 메일 sendMail (선택 기능) — Resend(resend.com) API
   - 비밀값 RESEND_API_KEY 가 있을 때만 보낸다. 없으면 조용히 건너뛴다.
   - 보내는 주소: MAIL_FROM (없으면 "프빗 <noreply@pvit.kr>") — Resend 에서 pvit.kr 도메인 인증 필요
   ------------------------------------------------------------ */
import { q, kst } from "./_db.js";

/* 호스트·고객에게 메일을 보낼 수 있는지: pvit-mail Worker(권장) 또는 Resend */
export const mailOn = (env) => !!env.MAILER || !!env.RESEND_API_KEY;

/* 한 달 발송량 제한 — Cloudflare 요금제에 포함된 무료 발송량(월 3,000통) 안에서만 보낸다 */
const MONTHLY_CAP = 2500;
async function underCap(env) {
  if (!env.DB) return true;
  try {
    const r = await q.first(env, "INSERT INTO meta (k, v) VALUES (?, '1') ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + 1 RETURNING v", "mail:" + kst().day.slice(0, 7));
    return Number(r?.v || 0) <= MONTHLY_CAP;
  } catch (e) { console.error("발송량 확인 실패", e); return true; }
}

async function viaWorker(env, msg) {
  try {
    const r = await env.MAILER.fetch("https://pvit-mail/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(msg) });
    if (!r.ok) { console.error("메일 실패", r.status); return { total: 0, sent: 0, errors: ["HTTP " + r.status] }; }
    const j = await r.json();
    if (j.errors?.length) console.error("메일 실패", j.errors.join(", "));
    return j;
  } catch (e) { console.error("메일 실패", e); return { total: 0, sent: 0, errors: [String(e.message || e).slice(0, 120)] }; }
}
const pack = ({ subject, text, button }) => ({ subject: String(subject).replace(/\s+/g, " ").slice(0, 180), text: button ? `${text}\n\n${button.label}: ${button.url}` : text, html: layout(text, button) });

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* 운영자 알림 메일이 켜져 있는지 (pvit-mail Worker 서비스 바인딩) */
export const alertOn = (env) => !!env.MAILER;

/* 운영자 메일함들로 알림 — 받을 주소는 pvit-mail 의 NOTIFY_TO 에 있다. 결과 { total, sent, errors } */
export async function sendAlert(env, { subject, text, button }) {
  if (!alertOn(env)) return null;
  return viaWorker(env, pack({ subject, text, button }));
}

const layout = (text, button) => `<div style="font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;max-width:560px;margin:0 auto;padding:28px 20px;color:#1A1F30">
<div style="font-weight:900;font-size:18px;color:#6D5BFF;margin-bottom:18px">PVIT 프빗</div>
<div style="font-size:15px;line-height:1.75;white-space:pre-wrap">${esc(text)}</div>
${button ? `<p style="margin:24px 0"><a href="${esc(button.url)}" style="background:#6D5BFF;color:#fff;text-decoration:none;padding:13px 22px;border-radius:12px;font-weight:800;font-size:15px;display:inline-block">${esc(button.label)}</a></p>` : ""}
<div style="border-top:1px solid #E7E9F1;margin-top:26px;padding-top:14px;font-size:12px;color:#6B7185">프빗 · https://pvit.kr</div></div>`;

export async function sendMail(env, { to, subject, text, button }) {
  if (!mailOn(env) || !to) return false;
  if (env.MAILER) {
    if (!(await underCap(env))) { console.error("이번 달 메일 발송 한도를 넘어 보내지 않음"); return false; }
    return (await viaWorker(env, { to, ...pack({ subject, text, button }) })).sent > 0;
  }
  const html = layout(text, button);
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.MAIL_FROM || "프빗 <noreply@pvit.kr>", to: [to], subject, html, text: button ? `${text}\n\n${button.label}: ${button.url}` : text }),
    });
    if (!r.ok) console.error("메일 발송 실패", r.status, await r.text().catch(() => ""));
    return r.ok;
  } catch (e) { console.error("메일 발송 실패", e); return false; }
}
