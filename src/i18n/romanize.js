/* 한글 → 로마자 (국어의 로마자 표기법 기본 규칙, 음운 변화 일부 반영)
   지명(강남구 → Gangnam-gu)과 상호 읽기 보조용. 완벽한 표기는 아니며 원문 한글을 항상 함께 보여 준다. */
const CHO = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const JUNG = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
const JONG = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];

export function romanize(str) {
  if (!str) return "";
  let out = "";
  const chars = [...String(str)];
  for (let i = 0; i < chars.length; i++) {
    const code = chars[i].charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) { out += chars[i]; continue; }
    const cho = Math.floor(code / 588), jung = Math.floor((code % 588) / 28), jong = code % 28;
    let c = CHO[cho];
    // 앞 글자 받침 + ㅇ 초성 → 연음 (단순화)
    const prev = i > 0 ? chars[i - 1].charCodeAt(0) - 0xac00 : -1;
    if (cho === 5) {
      const pj = prev >= 0 && prev <= 11171 ? JONG[prev % 28] : "";
      if (pj === "l") c = "l";
      else if (pj === "n") { c = "l"; if (out.endsWith("n")) out = out.slice(0, -1) + "l"; }
      else if (["ng", "m", "k", "p"].includes(pj)) c = "n";
      else c = "r";
    }
    let j = JONG[jong];
    const next = i + 1 < chars.length ? chars[i + 1].charCodeAt(0) - 0xac00 : -1;
    if (j && next >= 0 && next <= 11171 && Math.floor(next / 588) === 11) {
      // 받침 뒤 모음 시작 → 연음: 받침을 다음 초성처럼
      j = { k: "g", t: "d", p: "b", l: "r", n: "n", m: "m", ng: "ng" }[j] ?? j;
    }
    out += c + JUNG[jung] + j;
  }
  return out;
}

/* 지명: 강남구 → Gangnam-gu, 해운대구 → Haeundae-gu, 제주시 → Jeju-si */
export function placeEn(name) {
  if (!name || name === "확인중") return "";
  const m = /^(.+?)(시|군|구|동|읍|면)$/.exec(name);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  if (m && m[1].length >= 1) return `${cap(romanize(m[1]))}-${romanize(m[2])}`;
  return cap(romanize(name));
}

export function nameRoman(name) {
  if (!name) return "";
  const r = romanize(name).replace(/\s+/g, " ").trim();
  return r === name ? "" : r.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}
