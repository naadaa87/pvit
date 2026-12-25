/* ------------------------------------------------------------
   관리자 API — 입점·호스트 관리
   ------------------------------------------------------------ */
import { q, cleanText, kst } from "./_db.js";
import { photosOf, shape, publicId, pingIndex, SITE } from "./_host.js";
import { sendMail, mailOn } from "./_mail.js";
import { resetToken } from "./_reset.js";

/* D1 연결 전에 KV 로 들어온 접수를 한 번만 옮겨 온다 */
async function importKv(env) {
  if (!env.PVIT_KV) return;
  if (await q.first(env, "SELECT 1 x FROM meta WHERE k='kv_imported'")) return;
  for (const kind of ["apply", "booking", "contact"]) {
    let idx = [];
    try { idx = JSON.parse((await env.PVIT_KV.get(`${kind}:_index`)) || "[]"); } catch { /* 없음 */ }
    for (const { id } of idx.slice(0, 200)) {
      const v = await env.PVIT_KV.get(`${kind}:${id}`);
      if (!v) continue;
      let p; try { p = JSON.parse(v); } catch { continue; }
      const at = Date.parse(p.receivedAt) || Date.now();
      const title = kind === "apply" ? p.basic?.name : kind === "booking" ? `${p.spaceName || p.spaceId} · ${p.date || ""} ${p.start || ""}` : `${p.type || "문의"} · ${p.space || p.spaceId || ""}`;
      const contact = kind === "apply" ? [p.basic?.owner, p.basic?.phone, p.basic?.email] : [p.name, p.phone, p.contact, p.email];
      await q.run(env, "INSERT OR IGNORE INTO submissions (id, kind, created_at, day, status, title, contact, ref, payload) VALUES (?,?,?,?,'new',?,?,?,?)",
        id, kind, at, kst(at).day, String(title || "").slice(0, 200), contact.filter(Boolean).join(" · ").slice(0, 200), String(p.spaceId || p.basic?.claimId || "").slice(0, 40), v.slice(0, 20000));
    }
  }
  await q.run(env, "INSERT OR REPLACE INTO meta (k, v) VALUES ('kv_imported', ?)", String(Date.now()));
}

export async function hostBadge(env) {
  await importKv(env).catch((e) => console.error("KV 이관 실패", e));
  const r = await q.first(env, `SELECT (SELECT COUNT(*) FROM host_spaces WHERE status='review' OR (status='live' AND recheck=1)) review,
    (SELECT COUNT(*) FROM host_deals WHERE status='review') deals, (SELECT COUNT(*) FROM submissions WHERE status='new' AND NOT (kind='apply' AND id LIKE 'PVIT-5%')) subs`);
  return r || {};
}

export async function hostList(env, url) {
  const status = url.searchParams.get("status") || "todo";
  const term = cleanText(url.searchParams.get("q") || "", 60);
  const conds = [], args = [];
  if (status === "todo") conds.push("(s.status='review' OR (s.status='live' AND s.recheck=1))");
  else if (status !== "all") { conds.push("s.status=?"); args.push(status); }
  if (term) { conds.push("(s.data LIKE ? OR m.email LIKE ? OR s.id=?)"); args.push(`%${term}%`, `%${term}%`, term); }
  const where = conds.length ? "WHERE " + conds.join(" AND ") : "";
  const rows = await q.all(env, `SELECT s.*, m.email, m.nickname,
      (SELECT COUNT(*) FROM bookings b WHERE b.host_uid=s.uid AND b.space_id=COALESCE(s.claim, s.id)) bookings,
      (SELECT COUNT(*) FROM bookings b WHERE b.host_uid=s.uid AND b.space_id=COALESCE(s.claim, s.id) AND b.status='req') waiting
    FROM host_spaces s LEFT JOIN members m ON m.id=s.uid ${where} ORDER BY COALESCE(s.submitted, s.updated) DESC LIMIT 80`, ...args);
  const ph = await photosOf(env, rows.map((r) => r.id));
  const counts = Object.fromEntries((await q.all(env, "SELECT status, COUNT(*) n FROM host_spaces GROUP BY status")).map((x) => [x.status, x.n]));
  const todo = await q.first(env, "SELECT COUNT(*) n FROM host_spaces WHERE status='review' OR (status='live' AND recheck=1)");
  const deals = await q.all(env, `SELECT d.*, COALESCE(s.claim, s.id) pid, s.pub, m.email FROM host_deals d JOIN host_spaces s ON s.id=d.space_id LEFT JOIN members m ON m.id=d.uid
    WHERE d.status IN ('review','live') ORDER BY d.status='review' DESC, d.id DESC LIMIT 60`);
  return {
    counts: { ...counts, todo: todo.n }, mail: mailOn(env),
    list: rows.map((r) => ({ ...shape(r, ph[r.id]), before: r.recheck && r.pub ? JSON.parse(r.pub) : null, email: r.email, uid: r.uid, bookings: r.bookings, waiting: r.waiting })),
    deals: deals.map(({ pub, ...d }) => { let n = ""; try { n = JSON.parse(pub).name; } catch { /* noop */ } return { ...d, space_name: n }; }),
  };
}

const NEXT = { approve: "live", fix: "fix", reject: "rejected", pause: "paused", resume: "live" };
export async function hostDecide(env, b, waitUntil) {
  const row = await q.first(env, "SELECT s.*, m.email FROM host_spaces s LEFT JOIN members m ON m.id=s.uid WHERE s.id=?", String(b.id || ""));
  if (!row) return { ok: false, error: "공간을 찾지 못했어요" };
  const to = NEXT[b.decision];
  if (!to) return { ok: false, error: "결정값 오류" };
  const note = cleanText(b.note, 1000);
  if (["fix", "reject"].includes(b.decision) && !note) return { ok: false, error: "호스트에게 보여줄 사유를 적어주세요" };
  if (b.decision === "resume" && !row.pub) return { ok: false, error: "승인된 적이 없는 공간이에요" };
  const now = Date.now();
  const pid = publicId(row);
  const d = JSON.parse(row.data);
  if (b.decision === "approve") {
    if (row.claim) {
      const taken = await q.first(env, "SELECT id FROM host_spaces WHERE claim=? AND id<>? AND status='live'", row.claim, row.id);
      if (taken) return { ok: false, error: `이미 ${taken.id} 신청이 이 공간(${row.claim})을 관리하고 있어요` };
    }
    await env.DB.batch([
      env.DB.prepare("UPDATE host_spaces SET status='live', pub=data, recheck=0, note=NULL, approved=COALESCE(approved, ?), updated=? WHERE id=?").bind(now, now, row.id),
      env.DB.prepare("UPDATE submissions SET status='done' WHERE id=?").bind(row.id),
      // 호스트가 없던 동안 들어온 예약 요청을 연결
      env.DB.prepare("UPDATE bookings SET host_uid=? WHERE space_id=? AND host_uid IS NULL AND status='req' AND date>=?").bind(row.uid, pid, kst().day),
    ]);
    waitUntil(pingIndex(`/space/${pid}`));
  } else if (b.decision === "fix" && row.status === "live") {
    // 노출 중 변경 건: 사이트에는 기존 내용이 그대로 보이고, 안내만 남긴다
    await q.run(env, "UPDATE host_spaces SET note=?, recheck=0, updated=? WHERE id=?", note, now, row.id);
  } else {
    await q.run(env, "UPDATE host_spaces SET status=?, note=?, updated=? WHERE id=?", to, note || (to === "live" ? null : row.note), now, row.id);
    await q.run(env, "UPDATE submissions SET status=? WHERE id=?", to === "fix" ? "checking" : to === "rejected" ? "hold" : "done", row.id);
  }
  // 이미 노출 중인 공간의 '확인 완료'는 호스트에게 따로 알리지 않는다
  const msg = b.decision === "approve" && row.status === "live" ? null : decisionMessage(b.decision, { name: d.name, manager: d.manager, note, pid });
  if (msg) waitUntil(sendMail(env, { to: row.email, subject: msg.subject, text: msg.text, button: msg.button }));
  return { ok: true, status: b.decision === "fix" && row.status === "live" ? "live" : to, publicId: pid, mailed: mailOn(env) && !!msg };
}

function decisionMessage(k, { name, manager, note, pid }) {
  if (k === "approve") return { subject: `[프빗] ${name} 확인이 끝났어요. 지금부터 직접 관리하실 수 있습니다`, text: `${manager}님, ${name} 페이지가 올려주신 사진과 내용으로 바뀌었습니다.\n\n고객이 보낸 예약 요청은 호스트 센터에서 확인하실 수 있어요. 사진과 요금은 언제든 직접 고칠 수 있습니다.`, button: { label: "우리 공간 보기", url: `${SITE}/space/${pid}` } };
  if (k === "fix") return { subject: `[프빗] ${name} 등록 내용을 조금만 보완해 주세요`, text: `${manager}님, 신청 내용을 확인했습니다. 아래 내용을 보완해 주시면 바로 다시 확인할게요.\n\n${note}`, button: { label: "보완하러 가기", url: `${SITE}/host/center?tab=spaces` } };
  if (k === "reject") return { subject: `[프빗] ${name} 입점 검토 결과`, text: `${manager}님, 신청해 주셔서 감사합니다. 아쉽게도 이번에는 등록이 어렵습니다.\n\n${note}` };
  return null;
}

export async function hostDeal(env, b) {
  if (!["live", "rejected", "ended"].includes(b.status)) return { ok: false, error: "상태값 오류" };
  await q.run(env, "UPDATE host_deals SET status=?, note=? WHERE id=?", b.status, cleanText(b.note, 200) || null, Number(b.id) || 0);
  return { ok: true };
}

export async function resetLink(env, b) {
  const m = await q.first(env, "SELECT id, email, pw_hash FROM members WHERE id=? AND status='active'", Number(b.uid) || 0);
  if (!m) return { ok: false, error: "회원을 찾지 못했어요" };
  return { ok: true, email: m.email, link: `${SITE}/reset?token=${encodeURIComponent(await resetToken(env, m, 24 * 3600))}` };
}
