/* ------------------------------------------------------------
   메일 발송 (선택 기능) — Resend(resend.com) API
   - 비밀값 RESEND_API_KEY 가 있을 때만 보낸다. 없으면 조용히 건너뛴다.
   - 보내는 주소: MAIL_FROM (없으면 "프빗 <noreply@pvit.kr>") — Resend 에서 pvit.kr 도메인 인증 필요
   ------------------------------------------------------------ */
export const mailOn = (env) => !!env.RESEND_API_KEY;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function sendMail(env, { to, subject, text, button }) {
  if (!mailOn(env) || !to) return false;
  const html = `<div style="font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;max-width:560px;margin:0 auto;padding:28px 20px;color:#1A1F30">
<div style="font-weight:900;font-size:18px;color:#6D5BFF;margin-bottom:18px">PVIT 프빗</div>
<div style="font-size:15px;line-height:1.75;white-space:pre-wrap">${esc(text)}</div>
${button ? `<p style="margin:24px 0"><a href="${esc(button.url)}" style="background:#6D5BFF;color:#fff;text-decoration:none;padding:13px 22px;border-radius:12px;font-weight:800;font-size:15px;display:inline-block">${esc(button.label)}</a></p>` : ""}
<div style="border-top:1px solid #E7E9F1;margin-top:26px;padding-top:14px;font-size:12px;color:#6B7185">프빗 · https://pvit.kr</div></div>`;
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
