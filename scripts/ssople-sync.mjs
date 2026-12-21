// 쏘플파티룸 운영 지점 동기화: ssople.com 공개 지점 목록 → 프빗 spaces.json
// 사용: node scripts/ssople-sync.mjs            (ssople.com/api/spaces 에서 바로 받아옴)
//       node scripts/ssople-sync.mjs live.json  (미리 받아 둔 파일로)
// 다시 돌리면 같은 ID 로 덮어쓴다. 영업 종료로 목록에서 빠진 지점은 직접 지워야 한다(아래 로그 확인).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pvitPath = path.join(ROOT, "public/data/spaces.json");
const arg = process.argv[2];
const live = (arg ? JSON.parse(fs.readFileSync(arg, "utf8")) : await (await fetch("https://ssople.com/api/spaces", { headers: { "User-Agent": "Mozilla/5.0 pvit-sync" } })).json()).spaces;
const pvit = JSON.parse(fs.readFileSync(pvitPath, "utf8"));

const PARTY_KIND = pvit.kinds.findIndex((k) => k.c3 === "올인원 파티룸");
if (PARTY_KIND < 0) throw new Error("올인원 파티룸 kind 없음");

// 1차 웹리서치에 이미 들어 있던 같은 지점 → 기존 ID 유지(주소·찜·후기 연결 보존)
const EXISTING = {
  "S-0001": "PVIT-20132", "S-0002": "PVIT-20134", "S-0003": "PVIT-20136", "S-0005": "PVIT-20168",
  "S-0009": "PVIT-20154", "S-0013": "PVIT-20153", "S-0016": "PVIT-20129", "S-0019": "PVIT-20150",
};
// 쏘플파티룸 브랜드로 운영하는 지점만 (호스트가 직접 올린 외부 공간은 제외)
const isSsople = (x) => /^S-\d{4}$/.test(x.code) && Number(x.code.slice(2)) <= 45;

const NAME = {
  "S-0012": "플레이션 신촌1호점", "S-0013": "플레이션 신촌2호점", "S-0014": "플레이션 신촌3호점",
};
// 주소 확인 전 지점: 위치 설명만 (v 표시 안 함)
const NO_ADDR = { "S-0033": 1, "S-0034": 1, "S-0035": 1 };
const SUWON_INGYE = { a: "경기 수원시 팔달구 인계동 (수원시청역 6·8번 출구에서 약 500m)", g: "수원시 팔달구" };

function gu(addr, region) {
  const t = addr.replace(/,/g, " ").split(/\s+/).filter(Boolean);
  const i = t.findIndex((w, j) => j > 0 && /(시|군|구)$/.test(w));
  if (i < 0) return "확인중";
  if (/시$/.test(t[i]) && t[i + 1] && /구$/.test(t[i + 1])) return `${t[i]} ${t[i + 1]}`;
  return t[i];
}
function normAddr(addr, region) {
  return addr
    .replace(/^서울(특별)?시?\s/, "서울 ").replace(/^경기도\s/, "경기 ").replace(/^인천(광역시)?\s/, "인천 ")
    .replace(/^대전광역시\s/, "대전 ").replace(/^부산(광역시)?\s/, "부산 ").trim();
}
const man = (won) => {
  const m = won / 10000;
  return (Number.isInteger(m) ? m : m.toFixed(1)) + "만원";
};
function priceLine(pkgs) {
  const main = pkgs.filter((p) => ["낮", "밤"].includes(p.label));
  const use = main.length ? main : pkgs.slice(0, 2);
  return use.map((p) => {
    const v = (p.p || []).filter((x) => typeof x === "number" && x > 0);
    return v.length ? `${p.label} ${man(Math.min(...v))}~` : null;
  }).filter(Boolean).join(" · ");
}
function placeId(x) {
  const m = String(x.book || "").match(/entry\/place\/(\d+)/);
  return m ? m[1] : null;
}
function firstPara(t) {
  return String(t || "").split(/\n\s*\n/)[0].replace(/\s+/g, " ").trim();
}
// 첫 문장을 카드용 한 줄 소개로 (공간 특징이 드러나는 첫 문장)
function oneLine(t) {
  const p = firstPara(t);
  const s = p.split(/(?<=요\.|다\.)\s/)[0];
  return s.length > 90 ? s.slice(0, 88) + "…" : s;
}
const INFO_LABEL = [["size", "면적"], ["route", "오시는 길"], ["parking", "주차"], ["sameday", "당일 예약"], ["tour", "사전 답사"], ["minors", "미성년자"], ["noise", "소음"]];

const prevBySrc = Object.fromEntries(pvit.spaces.filter((s) => s.src).map((s) => [s.src, s.id]));
const usedNew = new Set(pvit.spaces.map((s) => s.id).filter((id) => /^PVIT-3\d{4}$/.test(id)));
let nextNew = 30001;
const newId = () => { while (usedNew.has(`PVIT-${nextNew}`)) nextNew++; usedNew.add(`PVIT-${nextNew}`); return `PVIT-${nextNew}`; };
const out = [];
for (const x of live.filter(isSsople).sort((a, b) => a.code.localeCompare(b.code))) {
  const id = prevBySrc[x.code] || EXISTING[x.code] || newId();
  const name = `쏘플파티룸 ${NAME[x.code] || x.name}`;
  const noAddr = NO_ADDR[x.code] || /확인/.test(x.addr || "");
  const a = noAddr ? SUWON_INGYE.a : normAddr(x.addr, x.region);
  const g = noAddr ? SUWON_INGYE.g : gu(normAddr(x.addr, x.region), x.region);
  const pid = placeId(x);
  const pkgUrl = (x.pkgs || []).map((p) => p.url).find(Boolean);
  const feat = x.feat || {};
  const amen = [
    feat.karaoke?.on && "노래방", feat.projector && "빔프로젝터", feat.tv && "TV", feat.console && "게임기",
    feat.bbq?.on && "바베큐", (feat.games || []).length && `보드게임 ${feat.games.length}종`, feat.cook && feat.cook,
    feat.pet?.on && "반려동물 동반", feat.elevator === true && "엘리베이터",
  ].filter(Boolean);
  const rec = {
    id, n: name, s: x.region, g,
    q: noAddr ? `${name} 수원 인계동` : `${name} ${a.replace(/,.*$/, "")}`,
    k: PARTY_KIND, d: 0,
    desc: oneLine(x.intro),
    pg: "S",
    grade: "A",
    v: noAddr ? undefined : 1,
    a,
    brand: "쏘플파티룸",
    img: x.thumb ? `https://ssople.com${x.thumb}` : undefined,
    imgs: (x.photos || []).slice(0, 6).map((p) => `https://ssople.com${p}`),
    intro: String(x.intro || "").trim(),
    cap: `기준 ${x.base}명 · 최대 ${x.max}명`,
    price: priceLine(x.pkgs || []),
    pk: (x.pkgs || []).map((p) => [p.label, p.hrs, (p.p || []).map((v) => (typeof v === "number" && v > 0 ? v : 0))]),
    fee: [x.addFeeLabel && `인원 추가 ${x.addFeeLabel}`, x.depositLabel && `보증금 ${x.depositLabel}`].filter(Boolean).join(" · ") || undefined,
    amen,
    info: INFO_LABEL.map(([k, l]) => (x.info?.[k] ? [l, String(x.info[k]).trim()] : null)).filter(Boolean),
    tel: "1544-3523",
    naverUrl: pid ? `https://map.naver.com/p/entry/place/${pid}` : (x.place || undefined),
    reserve: pid ? `https://map.naver.com/p/entry/place/${pid}?placePath=%2Fticket` : (pkgUrl || undefined),
    home: `https://ssople.com/room/${x.code}`,
    insta: "https://www.instagram.com/ssople_partyroom",
    src: x.code,
  };
  for (const k of Object.keys(rec)) if (rec[k] === undefined || (Array.isArray(rec[k]) && !rec[k].length)) delete rec[k];
  out.push(rec);
}

// 병합: 기존 ID는 자리 그대로 교체, 새 지점은 뒤에 추가
const byId = Object.fromEntries(out.map((r) => [r.id, r]));
const replaced = [];
pvit.spaces = pvit.spaces.map((s) => {
  if (!byId[s.id]) return s;
  replaced.push(`${s.id} ${s.n} → ${byId[s.id].n}`);
  return byId[s.id];
});
const existingIds = new Set(pvit.spaces.map((s) => s.id));
const added = out.filter((r) => !existingIds.has(r.id));
pvit.spaces.push(...added);

pvit.meta.generated = new Date().toISOString().slice(0, 10);
pvit.meta.addressConfirmed = pvit.spaces.filter((s) => s.v).length;
pvit.meta.ssople = { synced: pvit.meta.generated, from: "https://ssople.com/api/spaces", count: out.length, codes: out.map((r) => r.src) };
pvit.meta.note = pvit.meta.note.replace(/\. 쏘플파티룸 직영·운영 지점은[^]*$/, "");
pvit.meta.note = pvit.meta.note.replace(/\.?$/, "") +
  ". 쏘플파티룸 직영·운영 지점은 운영사 공식 데이터(ssople.com)로 등록하며 grade A, 요금(pk: 월~목·금·토·일)·인원·이용 안내를 함께 담는다.";

const liveCodes = new Set(out.map((r) => r.src));
const gone = pvit.spaces.filter((s) => s.src && !liveCodes.has(s.src));
if (gone.length) console.log("※ ssople.com 목록에 없는 지점(영업 종료 확인 필요):", gone.map((s) => `${s.id} ${s.n}`).join(", "));
fs.writeFileSync(pvitPath, JSON.stringify(pvit));
console.log("쏘플 지점", out.length, "| 기존 교체", replaced.length, "| 신규", added.length, "| 전체", pvit.spaces.length);
replaced.forEach((l) => console.log("  교체", l));
out.forEach((r) => console.log(" ", r.id, r.n, "|", r.s, r.g, "|", r.a, "|", r.cap, "|", r.price, "|", r.desc));
