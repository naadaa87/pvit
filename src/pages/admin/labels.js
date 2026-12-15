import { CAT1, KIND_SLUG, REGION_SLUG } from "../../lib/data.js";
import { GUIDES } from "../../content/guides.js";
import { POSTS } from "../CommunityPages.jsx";

/* 수집된 원시 값(경로·코드)을 사람이 읽는 이름으로 */

const inv = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
const CAT_BY_SLUG = Object.fromEntries(Object.entries(CAT1).map(([name, m]) => [m.slug, name]));
const KIND_BY_SLUG = inv(KIND_SLUG);
const REGION_BY_SLUG = inv(REGION_SLUG);
const GUIDE_TITLE = Object.fromEntries(GUIDES.map((g) => [g.slug, g.title]));
const POST_TITLE = Object.fromEntries(POSTS.map((p) => [String(p.id), p.title]));

export const guideTitle = (slug) => GUIDE_TITLE[slug] || slug;
const dec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

export function landingName(ptype, ref) {
  if (ptype === "category") return `카테고리 · ${CAT_BY_SLUG[ref] || KIND_BY_SLUG[ref] || dec(ref)}`;
  if (ptype === "region") return `지역 · ${REGION_BY_SLUG[ref] || dec(ref)}`;
  if (ptype === "post") return `커뮤니티 · ${POST_TITLE[ref] || ref}`;
  return {
    guides: "가이드 목록", community: "커뮤니티 목록", hotdeal: "핫딜", host: "호스트 입점 안내",
    host_guide: "호스트 운영 가이드", about: "PVIT 소개", faq: "자주 묻는 질문",
  }[ptype] || ptype;
}

export function pageName(path, ptype, ref, data) {
  if (path === "/") return "홈";
  const lm = /^\/(en|zh|ja)(\/|$)/.exec(path || "");
  if (lm) return `[${lm[1].toUpperCase()}] ` + (path.replace(/^\/(en|zh|ja)/, "") || "/");
  if (ptype === "space") return data?.byId[ref]?.n ? `공간 · ${data.byId[ref].n}` : `공간 · ${ref}`;
  if (ptype === "guide") return `가이드 · ${guideTitle(ref)}`;
  if (["category", "region", "post", "guides", "community", "hotdeal", "host", "host_guide", "about", "faq"].includes(ptype)) return landingName(ptype, ref);
  return {
    search: "공간찾기", write: "글쓰기", play: "놀이터", ranking: "랭킹·뱃지", profile: "회원 프로필", reference: "기준·용어·데이터",
    host_apply: "입점 신청서", host_center: "호스트 센터", legal: "약관·개인정보", account: "회원(로그인·가입·마이)",
  }[ptype] || path;
}

export const SOURCE = {
  naver: "네이버", google: "구글", kakao: "카카오(톡·다음)", instagram: "인스타그램", facebook: "페이스북",
  youtube: "유튜브", bing: "빙", sns: "기타 SNS", choisijun: "choisijun.com", direct: "직접 방문·즐겨찾기", other: "기타 사이트",
  chatgpt: "AI · ChatGPT", perplexity: "AI · 퍼플렉시티", claude: "AI · Claude", gemini: "AI · 제미나이", copilot: "AI · 코파일럿", ai_kr: "AI · 국내(클로바X·뤼튼 등)",
};
export const LANG = { ko: "한국어", en: "English", zh: "中文", ja: "日本語" };
export const ACTION = {
  signup: "가입 환영", profile: "프로필 완성", checkin: "출석", streak7: "7일 연속 보너스", streak30: "30일 연속 보너스",
  post: "글쓰기", post_long: "정성 글 보너스", comment: "댓글", like_got: "공감 받음", review: "후기", view: "공간 둘러보기",
  wish: "찜", guide: "가이드 읽기", share: "공유", booking: "예약 요청", quiz: "취향 테스트", worldcup: "공간 월드컵",
  roulette: "룰렛", mission: "오늘의 미션", admin: "운영자 조정",
};
export const DEVICE = { mobile: "모바일", tablet: "태블릿", desktop: "PC" };
export const CLICK = { naver: "네이버지도", google: "구글지도", tel: "전화", reserve: "예약 페이지", home: "홈페이지", insta: "인스타그램", kakao: "카카오톡 채널" };
export const KIND = { apply: "입점 신청", booking: "예약 요청", contact: "문의·핫딜·수정" };
export const STATUS = { new: "신규", checking: "확인 중", done: "처리 완료", hold: "보류" };
export const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

const KR_REGION = [
  [/seoul/i, "서울"], [/busan/i, "부산"], [/daegu/i, "대구"], [/incheon/i, "인천"], [/gwangju/i, "광주"], [/daejeon/i, "대전"],
  [/ulsan/i, "울산"], [/sejong/i, "세종"], [/gyeonggi/i, "경기"], [/gangwon/i, "강원"], [/north chungcheong|chungcheongbuk/i, "충북"],
  [/south chungcheong|chungcheongnam/i, "충남"], [/north jeolla|jeollabuk|jeonbuk/i, "전북"], [/south jeolla|jeollanam/i, "전남"],
  [/north gyeongsang|gyeongsangbuk/i, "경북"], [/south gyeongsang|gyeongsangnam/i, "경남"], [/jeju/i, "제주"],
];
const COUNTRY = { US: "미국", JP: "일본", CN: "중국", TW: "대만", HK: "홍콩", SG: "싱가포르", VN: "베트남", TH: "태국", CA: "캐나다", AU: "호주", GB: "영국", DE: "독일", FR: "프랑스", KR: "한국(지역 미상)" };
export function regionName(k) {
  if (!k || k === "알 수 없음") return "알 수 없음";
  if (/^[A-Z]{2}$/.test(k)) return `해외 · ${COUNTRY[k] || k}`;
  for (const [re, name] of KR_REGION) if (re.test(k)) return name;
  return k;
}

/* KPI 정의 — 관리자 'KPI 정의·목표' 탭에 그대로 표시 */
export const KPI_DEFS = [
  ["방문자 수 (UV)", "기간 안에 한 번 이상 들어온 서로 다른 브라우저 수", "익명 방문자 번호 기준 중복 제거", "얼마나 많은 사람에게 닿고 있는지"],
  ["방문 수 (세션)", "들어와서 나갈 때까지의 한 번의 이용", "30분 동안 움직임이 없으면 새 방문으로 셈", "재방문까지 포함한 이용 빈도"],
  ["페이지뷰", "열어 본 페이지 수", "페이지 이동마다 1", "콘텐츠 소비량"],
  ["평균 체류시간", "한 번 방문할 때 화면을 실제로 보고 있던 시간", "다른 탭에 가 있는 시간은 빼고, 방문별 합계의 평균", "관심의 깊이"],
  ["이탈률", "한 페이지만 보고 나간 방문의 비율", "페이지뷰 1회인 방문 ÷ 전체 방문", "첫 화면이 기대에 맞는지 (낮을수록 좋음)"],
  ["공간 상세 조회", "공간 상세 페이지를 연 횟수", "/space/... 페이지뷰", "공간 정보에 대한 관심"],
  ["연락 클릭", "네이버지도·구글지도·전화·예약·홈페이지·인스타 버튼을 누른 횟수", "목록 카드와 상세 페이지 버튼 모두 포함", "실제 이용으로 이어지는 핵심 행동 (북극성 지표)"],
  ["전환율", "연락 클릭이나 예약 요청이 한 번이라도 있었던 방문의 비율", "전환 방문 ÷ 전체 방문", "플랫폼이 연결 역할을 하는지"],
  ["찜(좋아요)", "하트를 누른 수에서 해제한 수를 뺀 값", "기간 순증 / 누적", "공간 선호도"],
  ["예약 요청", "상세 페이지 '예약 요청' 제출 수", "요청 완료 기준", "직접 거래 수요 (향후 수수료 매출 기반)"],
  ["신규 회원 · 누적 회원", "가입한 회원 수", "가입일 기준", "재방문·마케팅 가능 고객 규모"],
  ["입점 신청", "호스트 입점 신청서 제출 수", "접수 기준", "공급(호스트) 확보 속도"],
  ["가이드 완독률", "가이드 글을 90% 이상 스크롤한 방문의 비율", "가이드별 스크롤 깊이", "콘텐츠 품질 (SEO 유입의 질)"],
  ["결과 없는 검색어", "검색했는데 결과가 0건이었던 검색어", "검색 이벤트 중 결과 수 0", "추가해야 할 공간·지역 데이터 목록"],
  ["DAU · WAU · MAU", "오늘 / 최근 7일 / 최근 30일 동안 들어온 방문자(또는 활동한 회원) 수", "방문자는 페이지뷰, 회원은 포인트 기록 기준", "서비스를 '자주' 쓰는 사람의 규모"],
  ["고착도 (DAU÷MAU)", "한 달 방문자 중 오늘도 온 사람의 비율", "DAU ÷ MAU", "습관처럼 들어오는지 (20% 이상이면 양호)"],
  ["출석 체크 수", "하루 동안 출석 버튼을 누른 회원 수", "포인트 기록의 출석 건수", "매일 돌아오는 회원 규모"],
  ["커뮤니티 활동", "글·댓글·후기 작성 수", "작성일 기준, 삭제 글 포함", "사용자 생성 콘텐츠(UGC) 증가 속도 — SEO 자산"],
  ["평균 별점", "기간 안에 작성된 후기의 평균 별점", "1~5점 평균", "공간 품질에 대한 이용자 평가"],
  ["주차별 재활동률 (코호트)", "가입 주별로, 가입 1~4주 뒤에도 포인트 활동을 한 회원 비율", "가입 후 n주차에 활동한 회원 ÷ 그 주 가입자", "가입 후 얼마나 남아 있는지"],
  ["언어별 방문", "/en·/zh·/ja 외국어 페이지 방문", "주소 앞부분으로 구분", "외국인 이용 수요"],
  ["AI 유입", "ChatGPT·퍼플렉시티·Claude·제미나이 등 AI 서비스에서 링크를 타고 들어온 방문", "유입 경로(리퍼러) 기준", "AI 답변 노출(GEO) 성과"],
];

export const TARGET_FIELDS = [
  ["uv", "월 방문자 수", "명"],
  ["signups", "월 신규 회원", "명"],
  ["contactClicks", "월 연락 클릭", "회"],
  ["bookingRequests", "월 예약 요청", "건"],
  ["hostApplies", "월 입점 신청", "건"],
  ["conversionRate", "전환율", "%"],
];
