import React, { useEffect, useRef, useState } from "react";
import { Camera, Star, Trash2, ChevronLeft, ChevronRight, Loader2, MapPin, Search, AlertCircle } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Modal } from "./ui.jsx";
import { hostApi, photoUrl } from "../lib/host.js";
import { MAX_PHOTOS, MIN_PHOTOS, GOOD_PHOTOS, SPACE_STATUS, BOOKING_STATUS, parseAddr, sidoOf, exposure } from "../lib/host-model.js";

export function Badge({ map, s }) {
  const [label, cls] = map[s] || [s, "cancel"];
  return <span className={`pv-status ${cls}`}>{label}</span>;
}
export const SpaceBadge = ({ s }) => <Badge map={SPACE_STATUS} s={s} />;
export const BookingBadge = ({ s }) => <Badge map={BOOKING_STATUS} s={s} />;

/* 우리 공간이 사이트 어디에 보이는지: 열어보기 + 주소 복사 */
export function ExposureLinks({ pid, d, notify }) {
  const copy = async (u) => {
    try { await navigator.clipboard.writeText(u); notify?.("주소를 복사했어요"); } catch { notify?.("복사가 안 되는 브라우저예요. 주소를 길게 눌러 복사해 주세요"); }
  };
  const sm = { padding: "8px 12px", borderRadius: 10, fontSize: 13, whiteSpace: "nowrap" };
  return (
    <div>
      {exposure(pid, d).map(([name, path, desc], i) => (
        <div key={path} style={{ padding: "12px 0", borderTop: i ? `1px solid ${C.line}` : "none" }}>
          <div className="flex items-center justify-between gap-3">
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: 14.5, color: C.ink }}>{name}</div>
              <div style={{ fontSize: 12.5, color: C.sub, marginTop: 2, lineHeight: 1.5 }}>{desc}</div>
            </div>
            <a href={path} target="_blank" rel="noreferrer" className="pv-btn pv-ghost" style={{ ...sm, flexShrink: 0 }}>열어보기</a>
          </div>
          {i === 0 && (
            <div className="flex items-center justify-between gap-2" style={{ background: C.violetSoft, borderRadius: 10, padding: "8px 8px 8px 12px", marginTop: 8 }}>
              <span data-testid="space-url" style={{ fontSize: 13, color: C.violet, fontWeight: 800, overflowWrap: "anywhere", minWidth: 0 }}>pvit.kr{path}</span>
              <button type="button" className="pv-btn pv-primary" style={{ ...sm, flexShrink: 0 }} onClick={() => copy(`https://pvit.kr${path}`)}>주소 복사</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* 입력 칸: 라벨 · 도움말 · 오류를 한 묶음으로 */
export function F({ id, label, required, opt, hint, error, full, children }) {
  return (
    <div id={id ? `f-${id}` : undefined} className={full ? "col-span-full" : ""} style={{ scrollMarginTop: 90, minWidth: 0 }}>
      {label && (
        <label htmlFor={id} style={{ display: "block", fontWeight: 800, fontSize: 14, color: C.ink, marginBottom: 7 }}>
          {label}{required && <span style={{ color: C.coral }}> *</span>}
          {opt && <span style={{ fontWeight: 600, color: C.sub, fontSize: 12.5, marginLeft: 6 }}>선택</span>}
        </label>
      )}
      {children}
      {error ? <div role="alert" className="flex items-center gap-1" style={{ fontSize: 13, color: C.coral, marginTop: 6, fontWeight: 700 }}><AlertCircle size={13} style={{ flexShrink: 0 }} /> {error}</div>
        : hint ? <div style={{ fontSize: 12.5, color: C.sub, marginTop: 6, lineHeight: 1.5 }}>{hint}</div> : null}
    </div>
  );
}

/* 큼직한 선택 버튼 */
export function Pick({ on, onClick, title, desc, icon: Icon, color, compact }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "left", width: "100%", minHeight: compact ? 46 : 56, padding: compact ? "10px 12px" : "12px 14px", borderRadius: 13, cursor: "pointer", background: on ? C.violetSoft : "#fff", border: `1.5px solid ${on ? C.violet : C.line}` }}>
      {Icon && <Icon size={18} color={on ? C.violet : color || C.sub} style={{ flexShrink: 0 }} />}
      <span style={{ minWidth: 0 }}>
        <span style={{ display: "block", fontWeight: 800, fontSize: 14, color: on ? C.violet : C.ink }}>{title}</span>
        {desc && <span style={{ display: "block", fontSize: 12.5, color: C.sub, marginTop: 2, lineHeight: 1.45 }}>{desc}</span>}
      </span>
    </button>
  );
}

/* ---------- 주소 검색 (카카오 우편번호 서비스) ---------- */
let pcPromise = null;
function loadPostcode() {
  const get = () => window.kakao?.Postcode || window.daum?.Postcode;
  if (get()) return Promise.resolve(get());
  if (!pcPromise) {
    pcPromise = new Promise((res, rej) => {
      const s = document.createElement("script");
      const t = setTimeout(() => rej(new Error("timeout")), 8000);
      s.src = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
      s.onload = () => { clearTimeout(t); get() ? res(get()) : rej(new Error("no api")); };
      s.onerror = () => { clearTimeout(t); rej(new Error("load")); };
      document.head.appendChild(s);
    }).catch((e) => { pcPromise = null; throw e; });
  }
  return pcPromise;
}

export function AddressInput({ id = "addr", value, onPick, error }) {
  const [open, setOpen] = useState(false);
  const [fail, setFail] = useState(false);
  const [manual, setManual] = useState("");
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    setFail(false); setManual(value || "");
    loadPostcode().then((Postcode) => {
      if (!alive || !box.current) return;
      box.current.innerHTML = "";
      new Postcode({
        width: "100%", height: "100%", animation: false,
        oncomplete: (r) => {
          const addr = r.roadAddress || r.address || r.jibunAddress;
          onPick({ addr, sido: sidoOf(r.sido), sigungu: r.sigungu || parseAddr(addr).sigungu, building: r.buildingName || "" });
          setOpen(false);
        },
      }).embed(box.current, { autoClose: false });
    }).catch(() => alive && setFail(true));
    return () => { alive = false; };
  }, [open]);
  const useManual = () => { const a = manual.trim(); if (!a) return; onPick({ addr: a, ...parseAddr(a) }); setOpen(false); };
  return (
    <>
      <button id={id} type="button" onClick={() => setOpen(true)} className={`pv-input ${error ? "err" : ""}`} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, textAlign: "left", cursor: "pointer", minHeight: 48 }}>
        <span className="flex items-center gap-2" style={{ minWidth: 0, color: value ? C.ink : "#9AA0B4", fontWeight: value ? 700 : 500 }}><MapPin size={16} color={value ? C.violet : "#9AA0B4"} style={{ flexShrink: 0 }} /><span style={{ overflowWrap: "anywhere" }}>{value || "눌러서 주소 찾기"}</span></span>
        <span className="flex items-center gap-1" style={{ color: C.violet, fontWeight: 800, fontSize: 13, flexShrink: 0 }}><Search size={14} /> {value ? "다시 찾기" : "검색"}</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="주소 찾기" width={520}>
        {!fail && <div ref={box} style={{ height: "min(440px, 58vh)", border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden", display: "grid", placeItems: "center", color: C.sub, fontSize: 13.5 }}>주소 검색을 불러오는 중…</div>}
        {fail && <div style={{ background: C.bg, borderRadius: 12, padding: 14, fontSize: 13.5, color: C.sub, lineHeight: 1.6 }}>주소 검색을 열지 못했어요. 아래에 직접 적어주세요.</div>}
        <div style={{ fontWeight: 800, fontSize: 13, color: C.ink, margin: "14px 0 6px" }}>검색이 안 되면 직접 입력</div>
        <div className="flex gap-2">
          <input className="pv-input" aria-label="주소 직접 입력" value={manual} onChange={(e) => setManual(e.target.value)} onKeyDown={(e) => e.key === "Enter" && useManual()} placeholder="예: 서울 마포구 양화로 100" />
          <button type="button" className="pv-btn pv-primary" style={{ padding: "0 18px", borderRadius: 12, flexShrink: 0 }} onClick={useManual}>입력</button>
        </div>
      </Modal>
    </>
  );
}

/* ---------- 사진 올리기 ---------- */
export function PhotoPicker({ ensureId, photos, setPhotos, notify, error }) {
  const input = useRef(null);
  const [busy, setBusy] = useState([]); // { key, name, url }
  const [over, setOver] = useState(false);
  const [fails, setFails] = useState([]);
  const cur = useRef(photos);
  cur.current = photos;

  const add = async (files) => {
    const pics = [...(files || [])].filter((f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name));
    if (!pics.length) return;
    const room = MAX_PHOTOS - cur.current.length - busy.length;
    if (room <= 0) return notify(`사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요`);
    if (pics.length > room) notify(`${MAX_PHOTOS}장까지만 올릴게요`);
    const list = pics.slice(0, room).map((file, i) => ({ key: Date.now() + "-" + i, file, url: URL.createObjectURL(file) }));
    setFails([]);
    setBusy((b) => [...b, ...list]);
    const id = await ensureId();
    if (!id) { setBusy([]); return; }
    // 한 장씩 차례로: 순서가 섞이지 않고, 느린 통신에서도 안정적
    for (const it of list) {
      const r = await hostApi.photo(id, it.file);
      if (r.ok) { cur.current = [...cur.current, r.id]; setPhotos(cur.current); }
      else setFails((f) => [...f, { ...it, error: r.error }]);
      setBusy((b) => b.filter((x) => x.key !== it.key));
      URL.revokeObjectURL(it.url);
    }
  };
  const reorder = async (ids) => {
    const before = photos;
    setPhotos(ids);
    const r = await hostApi.photoOrder(await ensureId(), ids);
    if (!r.ok) { setPhotos(before); notify(r.error); }
  };
  const move = (i, d) => { const a = [...photos]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x); reorder(a); };
  const cover = (i) => { const a = [...photos]; const [x] = a.splice(i, 1); reorder([x, ...a]); };
  const del = async (id) => {
    const r = await hostApi.photoRemove(id);
    if (!r.ok) return notify(r.error);
    setPhotos(cur.current.filter((x) => x !== id));
  };
  const btn = { width: 30, height: 30, borderRadius: 9, border: "none", background: "rgba(10,14,26,.62)", color: "#fff", display: "grid", placeItems: "center", cursor: "pointer" };
  const n = photos.length;
  return (
    <div id="f-photos" style={{ scrollMarginTop: 90 }}>
      <input ref={input} type="file" accept="image/*" multiple style={{ display: "none" }} data-testid="photo-input" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
        style={{ width: "100%", border: `2px dashed ${error ? C.coral : over ? C.violet : "#CFC8FF"}`, borderRadius: 16, padding: n ? "16px" : "30px 18px", textAlign: "center", cursor: "pointer", background: over ? C.violetSoft : "#FAF9FF" }}>
        <Camera size={26} color={C.violet} style={{ margin: "0 auto 6px" }} />
        <span style={{ display: "block", fontWeight: 900, fontSize: 15.5, color: C.violet }}>{n ? "사진 더 올리기" : "사진 올리기"}</span>
        <span style={{ display: "block", fontSize: 13, color: C.sub, marginTop: 3 }}>여러 장을 한 번에 고를 수 있어요. 큰 사진은 알아서 줄여드려요.</span>
      </button>
      {error && <div role="alert" style={{ fontSize: 13, color: C.coral, fontWeight: 700, marginTop: 8 }}>{error}</div>}
      {fails.map((f) => <div key={f.key} role="alert" style={{ fontSize: 13, color: C.coral, fontWeight: 700, marginTop: 8 }}>{f.error}</div>)}
      {(n > 0 || busy.length > 0) && (
        <>
          <div className="flex items-center justify-between" style={{ margin: "14px 0 8px", fontSize: 13, color: C.sub }}>
            <span><b style={{ color: C.ink }}>{n}장</b> 올렸어요{n < MIN_PHOTOS ? ` · ${MIN_PHOTOS - n}장만 더 올리면 등록할 수 있어요` : n < GOOD_PHOTOS ? ` · ${GOOD_PHOTOS}장 이상이면 문의가 늘어요` : " · 충분해요"}</span>
            <span>최대 {MAX_PHOTOS}장</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {photos.map((id, i) => (
              <div key={id} style={{ position: "relative", borderRadius: 12, overflow: "hidden", background: C.line, aspectRatio: "4 / 3", outline: i === 0 ? `3px solid ${C.violet}` : "none" }}>
                <img src={photoUrl(id, true)} alt={`사진 ${i + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                {i === 0 && <span style={{ position: "absolute", top: 7, left: 7, fontSize: 11.5, fontWeight: 900, background: C.violet, color: "#fff", padding: "3px 9px", borderRadius: 999 }}>대표 사진</span>}
                <button type="button" aria-label={`사진 ${i + 1} 삭제`} onClick={() => del(id)} style={{ ...btn, position: "absolute", top: 6, right: 6 }}><Trash2 size={14} /></button>
                <div className="flex gap-1" style={{ position: "absolute", bottom: 6, right: 6 }}>
                  {i > 0 && <button type="button" aria-label={`사진 ${i + 1} 앞으로`} style={btn} onClick={() => move(i, -1)}><ChevronLeft size={16} /></button>}
                  {i < n - 1 && <button type="button" aria-label={`사진 ${i + 1} 뒤로`} style={btn} onClick={() => move(i, 1)}><ChevronRight size={16} /></button>}
                </div>
                {i > 0 && <button type="button" onClick={() => cover(i)} style={{ ...btn, width: "auto", padding: "0 9px", position: "absolute", bottom: 6, left: 6, fontSize: 11.5, fontWeight: 800, display: "flex", alignItems: "center", gap: 3 }}><Star size={12} /> 대표로</button>}
              </div>
            ))}
            {busy.map((b) => (
              <div key={b.key} style={{ position: "relative", borderRadius: 12, overflow: "hidden", background: C.line, aspectRatio: "4 / 3" }}>
                <img src={b.url} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.45 }} />
                <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}><Loader2 size={24} className="pv-spin" color={C.violet} /></span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
