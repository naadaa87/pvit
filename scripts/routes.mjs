/* ------------------------------------------------------------
   사전 렌더링·사이트맵·llms.txt 가 함께 쓰는 라우트 목록
   - 슬러그·색인 규칙은 src/content/taxonomy.js, src/lib/data.js 와 같다
   ------------------------------------------------------------ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, "..");
const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);

export const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "public/data/spaces.json"), "utf8"));
export const { GUIDES } = await imp("src/content/guides.js");
export const TX = await imp("src/content/taxonomy.js");
const { TIPS } = { TIPS: Array.from({ length: 8 }, (_, i) => ({ id: i + 1 })) };

export const LANGS = ["ko", "en", "zh", "ja"];
export const HREFLANG = { ko: "ko", en: "en", zh: "zh-Hans", ja: "ja" };
export const today = new Date().toISOString().slice(0, 10);
export const dataDate = raw.meta?.generated || today;

/* 색인 대상 공간: 보류 제외 + 설명 있음 (data.js isIndexable 과 동일) */
export const spaces = raw.spaces
  .filter((s) => !s.hold)
  .map((s) => ({ ...s, kind: raw.kinds[s.k] }));
export const indexable = (s) => s.grade === "A" || s.grade === "B" || (!s.hold && !!(s.desc && s.desc.length > 10));

const count = (arr, f) => arr.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
export const byC1 = count(spaces, (s) => s.kind.c1);
export const byC3 = count(spaces, (s) => s.kind.c3);
export const bySido = count(spaces, (s) => s.s);
export const combos = count(spaces, (s) => `${s.s}|${s.kind.c3}`);

/* 라우트: { path, pri, freq, lastmod, index, paired } */
export function buildRoutes() {
  const R = [];
  const add = (p, pri = "0.6", freq = "weekly", extra = {}) => R.push({ path: p, pri, freq, lastmod: extra.lastmod || today, index: extra.index !== false, paired: !!extra.paired, kind: extra.kind || "page" });

  // 한국어 핵심
  add("/", "1.0", "daily", { paired: true });
  add("/search", "0.8", "daily", { paired: true });
  add("/guide", "0.8", "weekly");
  add("/community", "0.7", "daily");
  add("/play", "0.6", "weekly");
  add("/play/test", "0.6", "monthly");
  add("/play/worldcup", "0.5", "monthly");
  add("/ranking", "0.5", "daily");
  add("/badges", "0.5", "monthly");
  add("/standard", "0.8", "monthly", { lastmod: dataDate });
  add("/glossary", "0.7", "monthly");
  add("/data", "0.7", "weekly", { lastmod: dataDate });
  add("/host", "0.7", "monthly");
  add("/host/guide", "0.6", "monthly");
  add("/host/apply", "0.4", "monthly", { index: false }); // 페이지에 noindex → 사이트맵에서 뺌
  add("/hotdeal", "0.5", "weekly");
  add("/about", "0.5", "monthly", { paired: true });
  add("/faq", "0.6", "monthly", { paired: true });
  add("/terms", "0.2", "yearly", { index: false });
  add("/privacy", "0.2", "yearly", { index: false });

  Object.keys(byC1).forEach((c) => add(`/category/${TX.catSlugOf(c)}`, "0.9", "weekly", { paired: true, lastmod: dataDate }));
  Object.keys(byC3).forEach((c) => add(`/category/${TX.kindSlugOf(c)}`, "0.8", "weekly", { paired: true, lastmod: dataDate }));
  Object.keys(bySido).forEach((r) => add(`/region/${TX.regionSlugOf(r)}`, "0.8", "weekly", { paired: true, lastmod: dataDate }));
  Object.entries(combos).forEach(([k, n]) => {
    const [r, c] = k.split("|");
    add(`/region/${TX.regionSlugOf(r)}/${TX.kindSlugOf(c)}`, "0.7", "weekly", { index: n >= 2, lastmod: dataDate, kind: "combo" });
  });
  GUIDES.forEach((g) => add(`/guide/${g.slug}`, "0.7", "monthly", { lastmod: g.updated || g.date }));
  TIPS.forEach((t) => add(`/community/${t.id}`, "0.5", "monthly"));
  spaces.forEach((s) => add(`/space/${s.id}`, s.v ? "0.7" : "0.6", "weekly", { paired: true, index: indexable(s), lastmod: dataDate, kind: "space" }));

  // 외국어
  for (const l of ["en", "zh", "ja"]) {
    add(`/${l}`, "0.9", "weekly", { paired: true, kind: "intl" });
    add(`/${l}/search`, "0.6", "weekly", { paired: true, kind: "intl" });
    add(`/${l}/about`, "0.4", "monthly", { paired: true, kind: "intl" });
    add(`/${l}/faq`, "0.5", "monthly", { paired: true, kind: "intl" });
    add(`/${l}/guide`, "0.7", "monthly", { kind: "intl" });
    Object.keys(byC1).forEach((c) => add(`/${l}/category/${TX.catSlugOf(c)}`, "0.7", "weekly", { paired: true, kind: "intl", lastmod: dataDate }));
    Object.keys(byC3).forEach((c) => add(`/${l}/category/${TX.kindSlugOf(c)}`, "0.6", "weekly", { paired: true, kind: "intl", lastmod: dataDate }));
    Object.keys(bySido).forEach((r) => add(`/${l}/region/${TX.regionSlugOf(r)}`, "0.6", "weekly", { paired: true, kind: "intl", lastmod: dataDate }));
    spaces.forEach((s) => add(`/${l}/space/${s.id}`, "0.5", "weekly", { paired: true, index: indexable(s), kind: "intl", lastmod: dataDate }));
  }
  return R;
}

export const stripLang = (p) => p.replace(/^\/(en|zh|ja)(?=\/|$)/, "") || "/";
export const withLang = (p, l) => (l === "ko" ? p : p === "/" ? `/${l}` : `/${l}${p}`);
export const langOf = (p) => /^\/(en|zh|ja)(\/|$)/.exec(p)?.[1] || "ko";
