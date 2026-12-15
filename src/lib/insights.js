/* ------------------------------------------------------------
   데이터에서 바로 뽑는 '핵심 요약'과 FAQ
   - 검색엔진 스니펫·AI 답변이 그대로 인용하기 좋은 짧고 사실적인 문장
   - 숫자는 모두 현재 데이터에서 계산한다 (지어낸 수치 없음)
   ------------------------------------------------------------ */
/* 조사: 받침 유무에 따라 은/는, 이/가, 을/를 */
export function josa(word, pair) {
  const w = String(word).replace(/[^가-힣]+$/g, "");
  const c = w.charCodeAt(w.length - 1);
  const jong = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : false;
  const [a, b] = { 은: ["은", "는"], 이: ["이", "가"], 을: ["을", "를"], 과: ["과", "와"] }[pair];
  return word + (jong ? a : b);
}
const top = (m, n) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n);
const PG = { S: "독채·단독 대관(S)", A: "독립룸(A)", B: "구획·부스형(B)" };

export function statsOf(spaces) {
  const st = { n: spaces.length, kind: {}, c1: {}, sido: {}, gu: {}, pg: {}, v: 0 };
  for (const s of spaces) {
    st.kind[s.kind.c3] = (st.kind[s.kind.c3] || 0) + 1;
    st.c1[s.kind.c1] = (st.c1[s.kind.c1] || 0) + 1;
    st.sido[s.s] = (st.sido[s.s] || 0) + 1;
    if (s.g && s.g !== "확인중") st.gu[`${s.s} ${s.g}`] = (st.gu[`${s.s} ${s.g}`] || 0) + 1;
    if (s.pg) st.pg[s.pg] = (st.pg[s.pg] || 0) + 1;
    if (s.v) st.v++;
  }
  return st;
}

const list = (arr) => arr.map(([k, n]) => `${k}(${n}곳)`).join(", ");
const pgLine = (st) => {
  const parts = ["S", "A", "B"].filter((g) => st.pg[g]).map((g) => `${PG[g]} ${st.pg[g]}곳`);
  return parts.length ? `프라이빗 구조는 ${parts.join(", ")}입니다.` : "";
};

/* 카테고리(대분류·소분류) */
export function answerForCategory(name, spaces, kind) {
  const st = statsOf(spaces);
  const lines = [];
  lines.push(`프빗에 등록된 ${josa(name, "은")} 전국 ${st.n}곳입니다.`);
  const regions = top(st.sido, 3);
  if (regions.length) lines.push(`지역별로는 ${list(regions)} 순으로 많습니다.`);
  const gus = top(st.gu, 3);
  if (gus.length && gus[0][1] > 1) lines.push(`시군구 단위로는 ${list(gus)}에 모여 있습니다.`);
  if (!kind) { const ks = top(st.kind, 4); if (ks.length > 1) lines.push(`세부 유형은 ${list(ks)}입니다.`); }
  const pg = pgLine(st); if (pg) lines.push(pg);
  if (kind?.price) lines.push(`같은 유형의 일반적인 가격대는 ${kind.price}이고, 이용 형태는 '${kind.form}'입니다.`);
  return { lines, st };
}

export function faqForCategory(name, spaces, kind) {
  const st = statsOf(spaces);
  const out = [];
  const regions = top(st.sido, 1);
  if (regions.length) out.push([`${josa(name, "은")} 어느 지역에 가장 많나요?`, `프빗 데이터 기준 ${regions[0][0]}에 ${regions[0][1]}곳으로 가장 많습니다. 전체는 ${st.n}곳입니다.`]);
  if (kind?.price) out.push([`${name} 가격은 보통 얼마인가요?`, `일반적으로 ${kind.price} 수준입니다. 요일·시간·인원에 따라 달라지므로 예약 채널에서 최종 금액을 확인하세요.`]);
  if (st.pg.S) out.push([`${name} 중 공간 전체를 단독으로 쓰는 곳도 있나요?`, `네. 독채·단독 대관(S등급)으로 분류된 곳이 ${st.pg.S}곳 있습니다. 목록에서 프라이빗 등급 'S'로 걸러 볼 수 있습니다.`]);
  return out;
}

/* 지역 */
export function answerForRegion(sido, spaces) {
  const st = statsOf(spaces);
  const lines = [`프빗에 등록된 ${sido}의 프라이빗 공간은 ${st.n}곳입니다.`];
  const ks = top(st.kind, 4);
  if (ks.length) lines.push(`유형별로는 ${list(ks)}이 많습니다.`);
  const gus = top(st.gu, 3);
  if (gus.length && gus[0][1] > 1) lines.push(`${list(gus.map(([k, n]) => [k.replace(`${sido} `, ""), n]))}에 특히 모여 있습니다.`);
  const pg = pgLine(st); if (pg) lines.push(pg);
  if (st.v) lines.push(`이 중 ${st.v}곳은 전체 주소까지 확인했습니다.`);
  return { lines, st };
}

export function faqForRegion(sido, spaces) {
  const st = statsOf(spaces);
  const out = [];
  const ks = top(st.kind, 1);
  if (ks.length) out.push([`${sido}에서 가장 많은 프라이빗 공간 유형은?`, `${josa(ks[0][0], "이")} ${ks[0][1]}곳으로 가장 많습니다. ${sido} 전체 프라이빗 공간은 ${st.n}곳입니다.`]);
  const gus = top(st.gu, 1);
  if (gus.length && gus[0][1] > 1) out.push([`${sido}에서 프라이빗 공간이 많은 동네는?`, `${gus[0][0].replace(`${sido} `, "")}에 ${gus[0][1]}곳이 있어 가장 많습니다.`]);
  return out;
}

/* 지역 × 유형 */
export function answerForCombo(sido, kindName, spaces, kind) {
  const st = statsOf(spaces);
  const lines = [`${sido}의 ${josa(kindName, "은")} 프빗 기준 ${st.n}곳입니다.`];
  const gus = top(st.gu, 4);
  if (gus.length) lines.push(`${list(gus.map(([k, n]) => [k.replace(`${sido} `, ""), n]))}에 있습니다.`);
  const pg = pgLine(st); if (pg) lines.push(pg);
  if (kind?.price) lines.push(`일반적인 가격대는 ${kind.price}입니다.`);
  return { lines, st };
}
