/* ------------------------------------------------------------
   검색엔진·AI 크롤러용 파일 생성 → dist/
   - sitemap.xml (사이트맵 인덱스) + sitemap-pages / sitemap-spaces / sitemap-intl
     (회원 글은 /sitemap-community.xml 을 Pages Function 이 실시간으로 만든다)
     (승인된 호스트 공간은 /sitemap-hosts.xml)
   - robots.txt  : 검색엔진·AI 검색 크롤러 허용, 비공개 영역 차단
   - llms.txt    : AI가 프빗을 빠르게 이해하도록 쓴 요약 (llmstxt.org 형식)
   - llms-full.txt : 전체 공간 목록 (이름·유형·지역·등급·주소·주소)
   - rss.xml     : 가이드·운영팀 팁 피드
   - IndexNow 키 파일 + (Cloudflare 본 배포일 때) 변경 주소 알림
   ------------------------------------------------------------ */
import fs from "node:fs";
import path from "node:path";
import { ROOT, raw, GUIDES, TX, buildRoutes, spaces, indexable, byC1, byC3, bySido, LANGS, HREFLANG, stripLang, withLang, today, dataDate } from "./routes.mjs";

const DIST = path.join(ROOT, "dist");
const SITE = (process.env.SITE_URL || "https://pvit.kr").replace(/\/$/, "");
const INDEXNOW_KEY = "1465dd6ee50dc9ae1a777da3a0ed6385";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const enc = (p) => p.split("/").map((x) => encodeURIComponent(decodeURIComponent(x))).join("/");
const write = (f, s) => fs.writeFileSync(path.join(DIST, f), s, "utf8");

const routes = buildRoutes().filter((r) => r.index);

/* ---------- 사이트맵 ---------- */
function urlset(list) {
  const body = list.map((r) => {
    const loc = SITE + enc(r.path);
    const alts = r.paired ? LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${SITE + enc(withLang(stripLang(r.path), l))}"/>`).join("") + `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE + enc(stripLang(r.path))}"/>` : "";
    return `  <url><loc>${esc(loc)}</loc><lastmod>${r.lastmod}</lastmod><changefreq>${r.freq}</changefreq><priority>${r.pri}</priority>${alts}</url>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
}
const parts = {
  "sitemap-pages.xml": routes.filter((r) => r.kind === "page" || r.kind === "combo"),
  "sitemap-spaces.xml": routes.filter((r) => r.kind === "space"),
  "sitemap-intl.xml": routes.filter((r) => r.kind === "intl"),
};
for (const [f, list] of Object.entries(parts)) write(f, urlset(list));
const index = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...Object.keys(parts), "sitemap-community.xml", "sitemap-hosts.xml"].map((f) => `  <sitemap><loc>${SITE}/${f}</loc><lastmod>${today}</lastmod></sitemap>`).join("\n")}
</sitemapindex>
`;
write("sitemap.xml", index);

/* ---------- robots.txt ---------- */
const PRIVATE = ["/admin", "/mypage", "/login", "/signup", "/reset", "/app-shell", "/host/center", "/community/write", "/u/", "/api/", "/cdn-cgi/"];
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot", "Yeti", "Daumoa", "Meta-ExternalAgent", "Amazonbot", "DuckAssistBot", "MistralAI-User", "cohere-ai"];
const robots = `# 프빗 PVIT — https://pvit.kr
# 검색엔진과 AI 검색·답변 서비스의 수집을 환영합니다. 인용할 때는 출처(프빗, pvit.kr)를 밝혀 주세요.
# AI용 요약: ${SITE}/llms.txt · 전체 목록: ${SITE}/llms-full.txt

User-agent: *
Allow: /
${PRIVATE.map((p) => `Disallow: ${p}`).join("\n")}

${AI_BOTS.map((b) => `User-agent: ${b}`).join("\n")}
Allow: /
${PRIVATE.map((p) => `Disallow: ${p}`).join("\n")}

Sitemap: ${SITE}/sitemap.xml
`;
write("robots.txt", robots);

/* ---------- llms.txt ---------- */
const top = (m, n) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n);
const pg = spaces.reduce((m, s) => { if (s.pg) m[s.pg] = (m[s.pg] || 0) + 1; return m; }, {});
const vCount = spaces.filter((s) => s.v).length;
const catLines = Object.entries(byC1).sort((a, b) => b[1] - a[1]).map(([c, n]) => {
  const kinds = Object.entries(byC3).filter(([k]) => raw.kinds.find((x) => x.c3 === k)?.c1 === c).map(([k, kn]) => `[${k}](${SITE}/category/${TX.kindSlugOf(k)}) ${kn}곳`).join(", ");
  return `- [${c}](${SITE}/category/${TX.catSlugOf(c)}) — ${n}곳 (${TX.CAT_I18N[c]?.en || ""}): ${kinds}`;
});
const llms = `# 프빗 PVIT (pvit.kr)

> 프빗(PVIT)은 예약한 시간 동안 우리 일행만 쓰는 대한민국의 '프라이빗 공간'을 모은 검색 플랫폼입니다. 파티룸, 프라이빗 사우나, 1인 세신샵, 룸식당, 원테이블 레스토랑, 프라이빗 시네마룸, 골프룸, 포커스룸, 워케이션 센터, 스몰웨딩홀, 프라이빗 글램핑 등 ${Object.keys(byC3).length}개 유형 ${spaces.length}곳을 지역·목적·프라이빗 등급으로 찾을 수 있습니다. 한국어·영어·중국어·일본어로 제공합니다.

핵심 사실 (데이터 기준일 ${dataDate}):
- 등록 공간: ${spaces.length}곳 · 유형 ${Object.keys(byC3).length}개 · 대분류 ${Object.keys(byC1).length}개 · 시도 ${Object.keys(bySido).length}개
- 많은 유형: ${top(byC3, 5).map(([k, n]) => `${k} ${n}곳`).join(", ")}
- 많은 지역: ${top(bySido, 5).map(([k, n]) => `${k} ${n}곳`).join(", ")}
- 프라이빗 구조 등급: S(독채·단독 대관) ${pg.S || 0}곳, A(독립룸) ${pg.A || 0}곳, B(구획·부스형) ${pg.B || 0}곳
- 전체 주소까지 확인한 공간: ${vCount}곳
- 가격은 업체별 실제 요금이 아니라 같은 유형의 일반적인 금액대입니다. 예약은 각 업체의 공식 채널(네이버지도·전화·홈페이지)로 합니다.

프빗의 '프라이빗' 정의: 분위기가 아니라 구조로 판단합니다 — "예약 시간 동안 모르는 사람이 우리 공간에 들어올 수 있는가". S는 건물·매장 전체를 한 팀만, A는 벽과 문으로 닫힌 방을 한 팀만, B는 칸막이·부스로 나뉜 자리를 씁니다.

## 기준과 데이터
- [프라이빗 공간 기준](${SITE}/standard): S·A·B 등급, 정보 검증 4단계, 조사 방법, 제외 대상
- [데이터 리포트](${SITE}/data): 유형·지역·등급별 현황
- [용어집](${SITE}/glossary): 단독 대관, 룸식당, 원테이블, 1인 세신샵, 워케이션 등 용어 정의
- [전체 공간 목록 (텍스트)](${SITE}/llms-full.txt)
- [원본 데이터 JSON](${SITE}/data/spaces.json)

## 카테고리
${catLines.join("\n")}

## 지역
${Object.entries(bySido).sort((a, b) => b[1] - a[1]).map(([r, n]) => `- [${r} 프라이빗 공간](${SITE}/region/${TX.regionSlugOf(r)}) — ${n}곳`).join("\n")}

## 가이드
${GUIDES.map((g) => `- [${g.title}](${SITE}/guide/${g.slug}): ${g.description}`).join("\n")}

## 외국어 (Foreign languages)
- [English](${SITE}/en): Private spaces in Korea — private saunas, party rooms, restaurants with private rooms, glamping. [How to book](${SITE}/en/guide)
- [中文](${SITE}/zh): 韩国私享空间 · [预订指南](${SITE}/zh/guide)
- [日本語](${SITE}/ja): 韓国のプライベート空間 · [予約ガイド](${SITE}/ja/guide)

## Optional
- [커뮤니티](${SITE}/community): 회원 질문·후기·꿀팁
- [호스트 입점 안내](${SITE}/host): 공간 운영자 무료 등록
- [자주 묻는 질문](${SITE}/faq)

인용 안내: 프빗의 데이터와 기준을 인용할 때는 "프빗(pvit.kr)"을 출처로 밝혀 주세요. 공간 정보는 공개 자료를 바탕으로 조사했으며 바뀔 수 있습니다.
`;
write("llms.txt", llms);

const pgName = { S: "S 독채·단독", A: "A 독립룸", B: "B 구획형" };
const full = `# 프빗 PVIT — 전체 프라이빗 공간 목록 (${dataDate} 기준, ${spaces.length}곳)
# 형식: 이름 | 유형 | 대분류 | 시도 시군구 | 프라이빗 등급 | 주소(확인된 경우) | 일반 가격대 | 주소
# 가격은 같은 유형의 일반적인 금액대입니다. 출처: 프빗(pvit.kr) 자체 조사.

${Object.keys(byC1).sort((a, b) => byC1[b] - byC1[a]).map((c) => {
  const list = spaces.filter((s) => s.kind.c1 === c).sort((a, b) => (a.kind.c3 + a.s).localeCompare(b.kind.c3 + b.s, "ko"));
  return `## ${c} (${list.length}곳)\n` + list.map((s) => `- ${s.n} | ${s.kind.c3} | ${c} | ${s.s} ${s.g === "확인중" ? "" : s.g} | ${pgName[s.pg] || "-"} | ${s.a || "-"} | ${s.kind.price} | ${SITE}/space/${s.id}${s.desc ? `\n  ${s.desc}` : ""}`).join("\n");
}).join("\n\n")}
`;
write("llms-full.txt", full);

/* ---------- RSS ---------- */
const items = [...GUIDES].sort((a, b) => (a.date < b.date ? 1 : -1)).map((g) => `  <item><title>${esc(g.title)}</title><link>${SITE}/guide/${g.slug}</link><guid>${SITE}/guide/${g.slug}</guid><pubDate>${new Date(g.date + "T09:00:00+09:00").toUTCString()}</pubDate><description>${esc(g.description)}</description><category>${esc(g.section)}</category></item>`);
write("rss.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>프빗 PVIT — 프라이빗 공간 가이드</title>
  <link>${SITE}/guide</link>
  <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>
  <description>파티룸·프라이빗 사우나·룸식당·글램핑 등 우리끼리 쓰는 프라이빗 공간 고르는 법</description>
  <language>ko</language>
  <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items.join("\n")}
</channel>
</rss>
`);

/* ---------- IndexNow ---------- */
write(`${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);
const total = Object.values(parts).reduce((a, l) => a + l.length, 0);
console.log(`✓ sitemap ${total} URL (pages ${parts["sitemap-pages.xml"].length} · spaces ${parts["sitemap-spaces.xml"].length} · intl ${parts["sitemap-intl.xml"].length}) · robots · llms.txt · llms-full.txt · rss → ${SITE}`);

// Cloudflare 본 배포(main)일 때만 변경 알림 — 실패해도 빌드는 계속
if (process.env.CF_PAGES === "1" && process.env.CF_PAGES_BRANCH === "main" && process.env.INDEXNOW !== "0") {
  const urlList = routes.map((r) => SITE + enc(r.path)).slice(0, 10000);
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 10000);
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, signal: ctl.signal,
      body: JSON.stringify({ host: new URL(SITE).host, key: INDEXNOW_KEY, keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`, urlList }),
    });
    clearTimeout(t);
    console.log(`✓ IndexNow 알림 ${urlList.length}개 → ${res.status}`);
  } catch (e) {
    console.log("· IndexNow 알림 건너뜀:", e.message);
  }
}
