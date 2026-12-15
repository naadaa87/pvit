/* ------------------------------------------------------------
   프빗 활동 점수·등급·뱃지 규칙 (화면과 서버가 같이 쓰는 파일)
   - 포인트(P)는 활동하면 쌓이고, 누적 P 로 등급이 정해진다
   - 하루 상한(cap)과 '한 번만(once)' 규칙으로 도배·어뷰징을 막는다
   ------------------------------------------------------------ */

/* 활동별 포인트
   pts: 지급 P / cap: 하루 최대 횟수 / once: ref 마다 1번만 (공간·가이드 등) / life: 평생 1번 */
export const ACTIONS = {
  signup:   { pts: 100, life: true, label: "회원가입 환영" },
  profile:  { pts: 50,  life: true, label: "프로필 완성" },
  checkin:  { pts: 10,  cap: 1,   label: "출석 체크" },
  streak7:  { pts: 50,  label: "7일 연속 출석 보너스" },
  streak30: { pts: 300, label: "30일 연속 출석 보너스" },
  post:     { pts: 20,  cap: 5,   label: "글쓰기" },
  post_long:{ pts: 10,  cap: 5,   label: "정성 글 보너스(300자+)" },
  comment:  { pts: 5,   cap: 20,  label: "댓글" },
  like_got: { pts: 2,   cap: 50, once: true, label: "공감 받음" },
  review:   { pts: 30,  cap: 5, once: true, label: "공간 후기" },
  view:     { pts: 1,   cap: 20, once: true, label: "공간 둘러보기" },
  wish:     { pts: 1,   cap: 10, once: true, label: "찜하기" },
  guide:    { pts: 5,   cap: 10, once: true, label: "가이드 읽기" },
  share:    { pts: 3,   cap: 5,   label: "공유하기" },
  booking:  { pts: 50,  cap: 3, once: true, label: "예약 요청" },
  quiz:     { pts: 20,  life: true, label: "프라이빗 취향 테스트" },
  worldcup: { pts: 10,  cap: 1,   label: "공간 월드컵" },
  roulette: { pts: 0,   cap: 1,   label: "오늘의 룰렛" },
  mission:  { pts: 30,  cap: 1,   label: "오늘의 미션 달성" },
  admin:    { pts: 0,   label: "운영자 지급" },
};

/* 오늘의 미션 — 3개를 모두 하면 mission 보너스 */
export const MISSIONS = [
  { key: "checkin", need: 1, label: "출석 체크하기" },
  { key: "view", need: 3, label: "공간 3곳 둘러보기" },
  { key: "social", need: 1, label: "글·댓글·후기 중 하나 남기기" },
];

/* 등급 */
export const LEVELS = [
  { lv: 1, name: "방문객",          min: 0,     color: "#94A3B8", perk: "출석·둘러보기로 포인트 모으기 시작" },
  { lv: 2, name: "탐색가",          min: 300,   color: "#22A06B", perk: "닉네임 옆 등급 아이콘 표시" },
  { lv: 3, name: "단골",            min: 1000,  color: "#2F80ED", perk: "대표 뱃지(칭호) 달기" },
  { lv: 4, name: "프빗러",          min: 3000,  color: "#7A5CFA", perk: "프로필 테두리 컬러" },
  { lv: 5, name: "공간 큐레이터",   min: 8000,  color: "#E0559C", perk: "커뮤니티 '큐레이터' 표시" },
  { lv: 6, name: "프라이빗 마스터", min: 20000, color: "#F2994A", perk: "명예의 전당 등재" },
  { lv: 7, name: "프빗 레전드",     min: 50000, color: "#D4A017", perk: "명예의 전당 최상단 + 전용 컬러" },
];
export const TITLE_MIN_LEVEL = 3;
export function levelOf(points = 0) {
  let cur = LEVELS[0];
  for (const l of LEVELS) if (points >= l.min) cur = l;
  const next = LEVELS.find((l) => l.min > points) || null;
  const pct = next ? Math.round(((points - cur.min) / (next.min - cur.min)) * 100) : 100;
  return { ...cur, next, pct, toNext: next ? next.min - points : 0 };
}

/* 뱃지 — st: 서버가 모아 둔 활동 통계 */
export const BADGES = [
  { id: "first_step",  icon: "👣", name: "첫 발자국",      desc: "프빗에 가입했어요",               group: "시작",   test: (st) => true },
  { id: "profile",     icon: "🪪", name: "명함 완성",      desc: "프로필(지역·관심사·소개)을 채웠어요", group: "시작",   test: (st) => !!st.profile },
  { id: "early",       icon: "🌱", name: "얼리 프빗러",    desc: "2027년 3월 전에 가입한 초기 멤버",  group: "시작",   test: (st) => st.joined && st.joined < Date.parse("2027-03-01T00:00:00+09:00") },
  { id: "streak7",     icon: "🔥", name: "일주일 개근",    desc: "7일 연속 출석",                    group: "출석",   test: (st) => (st.best_streak || 0) >= 7 },
  { id: "streak30",    icon: "☄️", name: "한 달 개근",     desc: "30일 연속 출석",                   group: "출석",   test: (st) => (st.best_streak || 0) >= 30 },
  { id: "checkin100",  icon: "💯", name: "백일 출석",      desc: "출석 누적 100일",                  group: "출석",   test: (st) => (st.checkins || 0) >= 100 },
  { id: "night_owl",   icon: "🦉", name: "올빼미",         desc: "새벽 0~4시에 출석했어요",           group: "출석",   test: (st) => !!st.night },
  { id: "first_post",  icon: "✏️", name: "첫 글",          desc: "커뮤니티에 첫 글을 썼어요",         group: "커뮤니티", test: (st) => (st.posts || 0) >= 1 },
  { id: "writer10",    icon: "📝", name: "글쟁이",         desc: "글 10개",                          group: "커뮤니티", test: (st) => (st.posts || 0) >= 10 },
  { id: "writer50",    icon: "📚", name: "이야기꾼",       desc: "글 50개",                          group: "커뮤니티", test: (st) => (st.posts || 0) >= 50 },
  { id: "comment30",   icon: "💬", name: "댓글 요정",      desc: "댓글 30개",                        group: "커뮤니티", test: (st) => (st.comments || 0) >= 30 },
  { id: "liked50",     icon: "❤️", name: "공감 부자",      desc: "공감 50개를 받았어요",              group: "커뮤니티", test: (st) => (st.likes_got || 0) >= 50 },
  { id: "liked300",    icon: "🌟", name: "프빗 인플루언서", desc: "공감 300개를 받았어요",             group: "커뮤니티", test: (st) => (st.likes_got || 0) >= 300 },
  { id: "first_review",icon: "⭐", name: "첫 후기",        desc: "공간 후기를 처음 남겼어요",          group: "후기",   test: (st) => (st.reviews || 0) >= 1 },
  { id: "reviewer10",  icon: "🏅", name: "후기 장인",      desc: "후기 10개",                        group: "후기",   test: (st) => (st.reviews || 0) >= 10 },
  { id: "explorer30",  icon: "🧭", name: "공간 탐험가",    desc: "서로 다른 공간 30곳 둘러보기",       group: "탐험",   test: (st) => (st.views || 0) >= 30 },
  { id: "explorer100", icon: "🗺️", name: "공간 박사",      desc: "서로 다른 공간 100곳 둘러보기",      group: "탐험",   test: (st) => (st.views || 0) >= 100 },
  { id: "allcat",      icon: "🎯", name: "카테고리 정복",  desc: "8개 이상 대분류의 공간을 둘러봤어요", group: "탐험",   test: (st) => (st.cats || []).length >= 8 },
  { id: "nation",      icon: "🚄", name: "전국 일주",      desc: "10개 이상 시·도의 공간을 둘러봤어요", group: "탐험",   test: (st) => (st.regions || []).length >= 10 },
  { id: "wish10",      icon: "💜", name: "찜 수집가",      desc: "공간 10곳을 찜했어요",              group: "탐험",   test: (st) => (st.wishes || 0) >= 10 },
  { id: "student",     icon: "🎓", name: "공부하는 프빗러", desc: "가이드 5편 읽기",                   group: "탐험",   test: (st) => (st.guides || 0) >= 5 },
  { id: "taste",       icon: "🧪", name: "취향 발견",      desc: "프라이빗 취향 테스트 완료",          group: "놀이",   test: (st) => !!st.quiz },
  { id: "worldcup",    icon: "🏆", name: "월드컵 심사위원", desc: "공간 월드컵을 5번 완주했어요",       group: "놀이",   test: (st) => (st.worldcups || 0) >= 5 },
  { id: "lucky",       icon: "🍀", name: "럭키 룰렛",      desc: "룰렛에서 잭팟(100P)을 뽑았어요",     group: "놀이",   test: (st) => !!st.jackpot },
  { id: "mission10",   icon: "✅", name: "미션 수행자",    desc: "오늘의 미션 10회 달성",             group: "놀이",   test: (st) => (st.missions || 0) >= 10 },
  { id: "booker",      icon: "📅", name: "첫 예약 요청",   desc: "프빗에서 예약 요청을 보냈어요",      group: "이용",   test: (st) => (st.bookings || 0) >= 1 },
  { id: "booker5",     icon: "🎟️", name: "예약 고수",      desc: "예약 요청 5회",                     group: "이용",   test: (st) => (st.bookings || 0) >= 5 },
  { id: "sharer",      icon: "📣", name: "소문쟁이",       desc: "공간을 10번 공유했어요",            group: "이용",   test: (st) => (st.shares || 0) >= 10 },
  { id: "lv3",         icon: "🥉", name: "단골 등극",      desc: "Lv.3 단골 달성",                    group: "등급",   test: (st) => (st.level || 1) >= 3 },
  { id: "lv5",         icon: "🥈", name: "큐레이터 등극",  desc: "Lv.5 공간 큐레이터 달성",           group: "등급",   test: (st) => (st.level || 1) >= 5 },
  { id: "lv7",         icon: "🥇", name: "레전드",         desc: "Lv.7 프빗 레전드 달성",             group: "등급",   test: (st) => (st.level || 1) >= 7 },
];
export const BADGE_MAP = Object.fromEntries(BADGES.map((b) => [b.id, b]));

/* 커뮤니티 게시판 */
export const BOARDS = [
  { id: "free",  name: "자유수다",   desc: "프라이빗 공간 이야기라면 뭐든" },
  { id: "ask",   name: "질문·추천",  desc: "\"이런 자리엔 어디가 좋아요?\"" },
  { id: "visit", name: "다녀왔어요", desc: "방문 후기·사진 없는 솔직 후기" },
  { id: "tip",   name: "꿀팁",       desc: "예약·할인·준비물 팁" },
  { id: "meet",  name: "모임 장소",  desc: "상견례·돌잔치·워크숍 장소 고민" },
];
export const BOARD_MAP = Object.fromEntries(BOARDS.map((b) => [b.id, b]));

/* 룰렛 — 서버에서만 뽑는다 */
export const ROULETTE = [
  { pts: 1, w: 22 }, { pts: 3, w: 22 }, { pts: 5, w: 20 }, { pts: 10, w: 16 },
  { pts: 15, w: 9 }, { pts: 20, w: 6 }, { pts: 30, w: 2 }, { pts: 100, w: 3 },
];

/* 화면 표시용 */
export const fmtP = (n) => `${Number(n || 0).toLocaleString("ko-KR")}P`;
