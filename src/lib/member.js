/* 회원 API 호출 도우미 — 실패해도 화면이 멈추지 않게 { ok:false, error } 로 돌려준다 */

async function call(path, body) {
  try {
    const r = await fetch(path, body === undefined
      ? { credentials: "same-origin" }
      : { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 503 || j.code === "no-db") return { ok: false, offline: true, error: j.error || "회원 서비스 준비 중입니다." };
    if (!r.ok) return { ok: false, status: r.status, error: j.error || "요청을 처리하지 못했어요", field: j.field };
    return j;
  } catch {
    return { ok: false, offline: true, error: "네트워크 연결을 확인해 주세요" };
  }
}

export const memberApi = {
  me: () => call("/api/auth/me"),
  signup: (b) => call("/api/auth/signup", b),
  login: (b) => call("/api/auth/login", b),
  logout: () => call("/api/auth/logout", {}),
  update: (b) => call("/api/auth/update", b),
  remove: (b) => call("/api/auth/delete", b),
  bookings: () => call("/api/auth/bookings"),
  forgot: (email) => call("/api/auth/forgot", { email }),
  reset: (token, password) => call("/api/auth/reset", { token, password }),
};

export const adminApi = {
  status: () => call("/api/admin/status"),
  login: (password) => call("/api/admin/login", { password }),
  logout: () => call("/api/admin/logout", {}),
  get: (section, params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "")).toString();
    return call(`/api/admin/${section}${qs ? "?" + qs : ""}`);
  },
  post: (section, body) => call(`/api/admin/${section}`, body),
};
