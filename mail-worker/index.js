/* ------------------------------------------------------------
   pvit-mail — 프빗 메일 전담 Worker (Cloudflare 대시보드에서 이 코드로 배포)
   1) fetch : 프빗(Pages)이 서비스 바인딩(MAILER)으로 보낸 메일을 발송
              to 가 없으면 운영자 주소들(NOTIFY_TO)로 알림, to 가 있으면 그 주소(호스트·고객)로 안내 메일
   2) email : hello@pvit.kr 로 온 고객 메일을 대표 메일함(INBOX)으로 전달. 실패하면 NOTIFY_TO 로 보내 놓치지 않는다
   설정: 변수 NOTIFY_TO, INBOX (쉼표로 구분, 저장소에는 적지 않는다) · 메일 바인딩 EMAIL
   운영자 주소는 Cloudflare Email Routing 에서 확인(Verified)된 주소여야 한다. 호스트·고객 메일은 Email Sending(pvit.kr 등록됨)으로 나간다. workers.dev 공개 주소는 꺼 둔다.
   ------------------------------------------------------------ */
const split = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);
export default {
  async fetch(request, env) {
    if (request.method !== "POST") return new Response("not found", { status: 404 });
    const m = await request.json();
    const list = m.to ? [m.to] : split(env.NOTIFY_TO);
    const from = m.to ? { email: "noreply@pvit.kr", name: "프빗" } : { email: "alert@pvit.kr", name: "프빗 알림" };
    const r = await Promise.allSettled(list.map((to) => env.EMAIL.send({ from, to, replyTo: "hello@pvit.kr", subject: m.subject, text: m.text, html: m.html })));
    r.forEach((x) => x.status === "rejected" && console.error("발송 실패", x.reason?.code, x.reason?.message));
    return Response.json({ total: r.length, sent: r.filter((x) => x.status === "fulfilled").length, errors: r.filter((x) => x.status === "rejected").map((x) => String(x.reason?.code || x.reason?.message || "error").slice(0, 120)) });
  },
  async email(message, env) {
    const first = split(env.INBOX);
    const a = await Promise.allSettled(first.map((to) => message.forward(to)));
    if (first.length && a.every((x) => x.status === "fulfilled")) return;
    const rest = split(env.NOTIFY_TO).filter((to) => !first.includes(to));
    const b = await Promise.allSettled(rest.map((to) => message.forward(to)));
    if (![...a, ...b].some((x) => x.status === "fulfilled")) message.setReject("Mailbox temporarily unavailable");
  },
};
