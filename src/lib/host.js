/* 호스트 API 호출 */
import { shrink } from "./photo.js";

async function call(path, body, raw) {
  try {
    const r = await fetch("/api/host/" + path, body === undefined ? { credentials: "same-origin" } : {
      method: "POST", credentials: "same-origin",
      ...(raw ? { body } : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) return { ok: false, status: r.status, code: j.code, step: j.step, field: j.field, offline: j.code === "no-db", error: j.error || "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요." };
    return j;
  } catch {
    return { ok: false, network: true, error: "인터넷 연결을 확인해 주세요" };
  }
}

export const hostApi = {
  me: () => call("me"),
  save: (id, data, claim) => call("save", { id, data, claim }),
  submit: (id) => call("submit", { id, agree: true }),
  open: (id, on) => call("open", { id, on }),
  remove: (id) => call("remove", { id }),
  photoOrder: (space, ids) => call("photos/order", { space, ids }),
  photoRemove: (id) => call("photos/remove", { id }),
  booking: (id, status, reply) => call("booking", { id, status, reply }),
  deal: (b) => call("deal", b),
  dealEnd: (id) => call("deal/end", { id }),
  reply: (review, body) => call("reply", { review, body }),
  async photo(space, file) {
    let s;
    try { s = await shrink(file); } catch { return { ok: false, error: `'${file.name}' 은(는) 열 수 없는 사진이에요. JPG나 PNG로 올려주세요.` }; }
    const fd = new FormData();
    fd.append("full", s.full, "full.jpg");
    fd.append("thumb", s.thumb, "thumb.jpg");
    return call("photo?space=" + encodeURIComponent(space), fd, true);
  },
};
export const photoUrl = (id, small) => `/api/photo/${id}${small ? "?s=t" : ""}`;

/* 문자 보내기 링크 (안드로이드·아이폰 공통 형식) */
export const smsUrl = (phone, body) => `sms:${String(phone || "").replace(/[^0-9+]/g, "")}?&body=${encodeURIComponent(body)}`;
export const isPhoneDevice = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
