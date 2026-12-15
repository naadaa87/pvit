/* 다국어 주소 규칙
   한국어: /space/PVIT-20001   영어: /en/space/PVIT-20001   중국어: /zh/...   일본어: /ja/...
   서로 같은 내용인 주소끼리 hreflang 으로 묶는다. */
export const LANGS = ["ko", "en", "zh", "ja"];
export const HREFLANG = { ko: "ko", en: "en", zh: "zh-Hans", ja: "ja" };
export const OG_LOCALE = { ko: "ko_KR", en: "en_US", zh: "zh_CN", ja: "ja_JP" };
export const LANG_LABEL = { ko: "한국어", en: "English", zh: "中文", ja: "日本語" };

export function langOf(path = "/") {
  const m = /^\/(en|zh|ja)(\/|$)/.exec(path);
  return m ? m[1] : "ko";
}
export function stripLang(path = "/") {
  const out = path.replace(/^\/(en|zh|ja)(?=\/|$)/, "");
  return out || "/";
}
/* 언어 간 1:1 대응이 있는 주소 */
const PAIRED = [/^\/$/, /^\/search$/, /^\/space\/[^/]+$/, /^\/category\/[^/]+$/, /^\/region\/[^/]+$/, /^\/about$/, /^\/faq$/];
export function isPaired(path) {
  const p = stripLang(path.split("?")[0]);
  return PAIRED.some((re) => re.test(p));
}
export function withLang(path, lang) {
  const p = stripLang(path);
  if (lang === "ko") return p;
  return p === "/" ? `/${lang}` : `/${lang}${p}`;
}
/* 언어 전환 버튼: 대응 주소가 있으면 그곳으로, 없으면 해당 언어 홈(외국어 안내 페이지는 /xx/guide) */
export function switchPath(path, lang) {
  const p = stripLang(path.split("?")[0]);
  if (isPaired(p)) return withLang(p, lang);
  if (langOf(path) !== "ko" && p === "/guide") return lang === "ko" ? "/guide/what-is-private-space" : withLang("/guide", lang);
  return lang === "ko" ? "/" : `/${lang}`;
}
export function alternatesOf(path) {
  if (!isPaired(path)) return null;
  const p = stripLang(path);
  return Object.fromEntries(LANGS.map((l) => [l, withLang(p, l)]));
}
