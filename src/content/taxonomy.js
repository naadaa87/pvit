/* ------------------------------------------------------------
   분류 체계 공용 모듈 (React 의존성 없음)
   - 앱(src/lib/data.js), 빌드 스크립트(scripts/*.mjs), 서버 함수가 함께 쓴다
   - 대분류·소분류·지역 슬러그 + 영어·중국어·일본어 이름
   ------------------------------------------------------------ */

/* 대분류 슬러그 */
export const CAT_SLUGS = {
  "스파·웰니스": "spa",
  "영화·게임": "cinema-game",
  "운동·스포츠": "sports",
  "파티·모임": "party",
  "다이닝·쿠킹": "dining",
  "키즈·패밀리": "kids",
  "업무·스터디": "work",
  "행사·웨딩": "event-wedding",
  "아웃도어·캠핑": "outdoor",
  "취미·연습": "practice",
};

/* 소분류 슬러그 */
export const KIND_SLUGS = {
  "프라이빗 사우나": "private-sauna",
  "1인 세신·스파": "sesin-spa",
  "프라이빗 시네마룸": "cinema-room",
  "프라이빗 사운드룸": "sound-room",
  "1인 헬스룸": "private-gym",
  "프라이빗 골프룸": "golf-room",
  "올인원 파티룸": "party-room",
  "프라이빗 키친": "private-kitchen",
  "프라이빗 워터룸": "kids-water-room",
  "포커스룸": "focus-room",
  "룸식당": "room-restaurant",
  "룸식당(연회형)": "banquet-room",
  "원테이블 레스토랑": "one-table",
  "프라이빗 다이닝룸": "private-dining",
  "공유주방(단독대관)": "shared-kitchen",
  "워케이션 센터": "workation",
  "세미나·워크샵룸": "seminar-room",
  "스몰웨딩홀": "small-wedding",
  "컨벤션·행사장": "convention",
  "프라이빗 글램핑": "glamping",
  "독채 단체펜션": "group-pension",
  "종합 연습실": "practice-room",
};

/* 지역 슬러그 */
export const REGION_SLUGS = {
  서울: "seoul", 경기: "gyeonggi", 인천: "incheon", 부산: "busan", 대구: "daegu", 광주: "gwangju",
  대전: "daejeon", 울산: "ulsan", 세종: "sejong", 강원: "gangwon", 충북: "chungbuk", 충남: "chungnam",
  전북: "jeonbuk", 전남: "jeonnam", 경북: "gyeongbuk", 경남: "gyeongnam", 제주: "jeju",
};

export const slugify = (s) => encodeURIComponent(String(s || "").trim().replace(/\s+/g, "-"));
export const catSlugOf = (c1) => CAT_SLUGS[c1] || slugify(c1);
export const kindSlugOf = (c3) => KIND_SLUGS[c3] || slugify(c3);
export const regionSlugOf = (s) => REGION_SLUGS[s] || slugify(s);

/* ---------- 번역 ---------- */
export const LOCALES = ["ko", "en", "zh", "ja"];

export const CAT_I18N = {
  "스파·웰니스": { en: "Spa & Wellness", zh: "水疗·养生", ja: "スパ・ウェルネス" },
  "영화·게임": { en: "Cinema & Games", zh: "影院·游戏", ja: "シネマ・ゲーム" },
  "운동·스포츠": { en: "Fitness & Golf", zh: "健身·高尔夫", ja: "フィットネス・ゴルフ" },
  "파티·모임": { en: "Party Rooms", zh: "派对·聚会", ja: "パーティー・集まり" },
  "다이닝·쿠킹": { en: "Dining & Cooking", zh: "餐饮·烹饪", ja: "ダイニング・料理" },
  "키즈·패밀리": { en: "Kids & Family", zh: "亲子·家庭", ja: "キッズ・ファミリー" },
  "업무·스터디": { en: "Work & Study", zh: "办公·学习", ja: "ワーク・スタディ" },
  "행사·웨딩": { en: "Events & Weddings", zh: "活动·婚礼", ja: "イベント・ウェディング" },
  "아웃도어·캠핑": { en: "Outdoor & Glamping", zh: "户外·露营", ja: "アウトドア・グランピング" },
  "취미·연습": { en: "Hobby & Practice", zh: "兴趣·练习", ja: "趣味・練習" },
};

export const KIND_I18N = {
  "프라이빗 사우나": { en: "Private sauna", zh: "私人桑拿", ja: "プライベートサウナ" },
  "1인 세신·스파": { en: "1:1 Korean body scrub (seshin)", zh: "一对一韩式搓澡", ja: "1対1あかすり(セシン)" },
  "프라이빗 시네마룸": { en: "Private cinema room", zh: "私人影院包间", ja: "プライベートシネマルーム" },
  "프라이빗 사운드룸": { en: "Private listening room", zh: "私人音乐室", ja: "プライベートサウンドルーム" },
  "1인 헬스룸": { en: "Private 1-person gym", zh: "单人私人健身房", ja: "個室ジム" },
  "프라이빗 골프룸": { en: "Private golf room", zh: "私人高尔夫房", ja: "プライベートゴルフルーム" },
  "올인원 파티룸": { en: "All-in-one party room", zh: "一站式派对房", ja: "オールインワン・パーティールーム" },
  "프라이빗 키친": { en: "Private kitchen studio", zh: "私人厨房", ja: "プライベートキッチン" },
  "프라이빗 워터룸": { en: "Private kids water room", zh: "儿童私人戏水房", ja: "キッズ貸切プール" },
  "포커스룸": { en: "Focus room", zh: "专注室", ja: "フォーカスルーム(個室ブース)" },
  "룸식당": { en: "Restaurant with private rooms", zh: "包间餐厅", ja: "個室レストラン" },
  "룸식당(연회형)": { en: "Banquet & family-event rooms", zh: "宴会包间餐厅", ja: "宴会・顔合わせ個室" },
  "원테이블 레스토랑": { en: "One-table restaurant", zh: "一桌限定餐厅", ja: "1日1組レストラン" },
  "프라이빗 다이닝룸": { en: "Private dining room", zh: "私人餐厅包间", ja: "プライベートダイニングルーム" },
  "공유주방(단독대관)": { en: "Shared kitchen (exclusive hire)", zh: "共享厨房(包场)", ja: "シェアキッチン(貸切)" },
  "워케이션 센터": { en: "Workation center", zh: "旅居办公中心", ja: "ワーケーションセンター" },
  "세미나·워크샵룸": { en: "Seminar & workshop room", zh: "研讨会·工作坊室", ja: "セミナー・ワークショップルーム" },
  "스몰웨딩홀": { en: "Small wedding venue", zh: "小型婚礼场地", ja: "スモールウェディング会場" },
  "컨벤션·행사장": { en: "Convention & event hall", zh: "会展·活动场馆", ja: "コンベンション・イベントホール" },
  "프라이빗 글램핑": { en: "Private glamping", zh: "私人豪华露营", ja: "プライベートグランピング" },
  "독채 단체펜션": { en: "Private group pension", zh: "独栋团体民宿", ja: "一棟貸しグループペンション" },
  "종합 연습실": { en: "Practice studio", zh: "综合练习室", ja: "練習スタジオ" },
};

export const REGION_I18N = {
  서울: { en: "Seoul", zh: "首尔", ja: "ソウル" },
  경기: { en: "Gyeonggi", zh: "京畿道", ja: "京畿道" },
  인천: { en: "Incheon", zh: "仁川", ja: "仁川" },
  부산: { en: "Busan", zh: "釜山", ja: "釜山" },
  대구: { en: "Daegu", zh: "大邱", ja: "大邱" },
  광주: { en: "Gwangju", zh: "光州", ja: "光州" },
  대전: { en: "Daejeon", zh: "大田", ja: "大田" },
  울산: { en: "Ulsan", zh: "蔚山", ja: "蔚山" },
  세종: { en: "Sejong", zh: "世宗", ja: "世宗" },
  강원: { en: "Gangwon", zh: "江原道", ja: "江原道" },
  충북: { en: "Chungbuk", zh: "忠清北道", ja: "忠清北道" },
  충남: { en: "Chungnam", zh: "忠清南道", ja: "忠清南道" },
  전북: { en: "Jeonbuk", zh: "全罗北道", ja: "全羅北道" },
  전남: { en: "Jeonnam", zh: "全罗南道", ja: "全羅南道" },
  경북: { en: "Gyeongbuk", zh: "庆尚北道", ja: "慶尚北道" },
  경남: { en: "Gyeongnam", zh: "庆尚南道", ja: "慶尚南道" },
  제주: { en: "Jeju", zh: "济州", ja: "済州" },
};

/* 이용 방식(form)·금액대(price) 문구 번역 — 데이터 문구를 그대로 키로 쓴다 */
export const FORM_I18N = {
  "독립 키친 또는 단독 대관": { en: "Private kitchen or exclusive hire", zh: "独立厨房或包场", ja: "独立キッチンまたは貸切" },
  "독립룸 또는 단독 대관": { en: "Private room or exclusive hire", zh: "独立包间或包场", ja: "個室または貸切" },
  "독립 관리실": { en: "Private treatment room", zh: "独立护理室", ja: "個室施術ルーム" },
  "독립 부스 또는 독립룸": { en: "Closed booth or private room", zh: "独立隔间或独立房", ja: "個室ブースまたは個室" },
  "방음 독립룸": { en: "Soundproof private room", zh: "隔音独立房", ja: "防音個室" },
  "독립 타석 또는 독립룸": { en: "Private bay or private room", zh: "独立打位或独立房", ja: "個別打席または個室" },
  "독립 운동룸": { en: "Private workout room", zh: "独立健身房", ja: "個室トレーニングルーム" },
  "한 팀 단독 대관": { en: "One group at a time (exclusive)", zh: "一次仅接待一组", ja: "1組貸切" },
  "단독 대관": { en: "Exclusive hire", zh: "整场包场", ja: "貸切" },
  "독립룸(문·미닫이로 차단)": { en: "Private room with a closing door", zh: "带门的独立包间", ja: "扉で仕切る個室" },
  "독립룸 또는 단독 연회장": { en: "Private room or exclusive banquet hall", zh: "独立包间或宴会厅包场", ja: "個室または宴会場貸切" },
  "하루 한 팀 단독 대관": { en: "One party per day", zh: "每天仅接待一组", ja: "1日1組貸切" },
  "독립 룸(레스토랑·호텔 내)": { en: "Private room inside a restaurant/hotel", zh: "餐厅·酒店内独立包间", ja: "レストラン・ホテル内の個室" },
  "시간제 단독 대관": { en: "Hourly exclusive hire", zh: "按小时包场", ja: "時間制貸切" },
  "업무 공간 + 별도 회의실": { en: "Workspace + separate meeting room", zh: "办公区+独立会议室", ja: "ワークスペース+独立会議室" },
  "독립 회의실·강의장": { en: "Private meeting room / lecture hall", zh: "独立会议室·讲堂", ja: "独立会議室・講義室" },
  "단독 대관(하루/타임 한 팀)": { en: "Exclusive hire (one party per slot)", zh: "包场(每时段一组)", ja: "貸切(1枠1組)" },
  "홀·회의실 단위 대관": { en: "Hire by hall or room", zh: "按场馆·会议室租用", ja: "ホール・会議室単位で貸切" },
  "독채·독립동 단독 이용": { en: "Detached unit, exclusive use", zh: "独栋独立使用", ja: "一棟・独立棟を貸切" },
  "독채 단위 단독 이용": { en: "Whole house, exclusive use", zh: "整栋独立使用", ja: "一棟貸切" },
};

/* "시간당 2-6만원" → 대략 원화 금액을 그대로 두고 단위만 번역 */
export function priceI18n(price, locale) {
  if (!price || locale === "ko") return price;
  const PRE = {
    "시간당": { en: "per hour", zh: "每小时", ja: "1時間あたり" }, "1인": { en: "per person", zh: "每人", ja: "1人あたり" },
    "코스별": { en: "per course", zh: "每个疗程", ja: "コースごと" }, "타임당": { en: "per session", zh: "每时段", ja: "1枠あたり" },
    "1일": { en: "per day", zh: "每天", ja: "1日あたり" }, "대관": { en: "venue hire", zh: "包场", ja: "貸切" },
    "1박": { en: "per night", zh: "每晚", ja: "1泊" }, "홀별": { en: "", zh: "", ja: "" },
  };
  if (/별도 견적/.test(price)) return { en: "Quote on request (per hall)", zh: "按场馆另行报价", ja: "ホールごとに個別見積もり" }[locale] || price;
  const m = /^(\S+)\s+(무료|[\d.]+)(?:-([\d.]+))?(만원|천원)?$/.exec(price.trim());
  if (!m) return price;
  const [, pre, a, b, unit] = m;
  const p = PRE[pre]?.[locale] ?? pre;
  const mul = unit === "만원" ? 10000 : unit === "천원" ? 1000 : 1;
  const won = (x) => (x === "무료" ? null : Math.round(Number(x) * mul));
  const lo = won(a), hi = b ? won(b) : null;
  if (locale === "en") {
    const f = (n) => "₩" + n.toLocaleString("en-US");
    const range = lo === null ? (hi ? `Free–${f(hi)}` : "Free") : hi ? `${f(lo)}–${f(hi)}` : f(lo);
    return `${range} ${p}`.trim();
  }
  const cjk = (n) => (n >= 10000 ? `${n / 10000}万` : `${n / 1000}千`);
  const cur = locale === "zh" ? "韩元" : "ウォン";
  const range = lo === null ? (hi ? `${locale === "zh" ? "免费" : "無料"}〜${cjk(hi)}${cur}` : (locale === "zh" ? "免费" : "無料")) : hi ? `${cjk(lo)}〜${cjk(hi)}${cur}` : `${cjk(lo)}${cur}`;
  return `${p} ${range}`.trim();
}

export const nameIn = (map, key, locale) => (locale === "ko" ? key : map[key]?.[locale] || key);
export const catName = (c1, locale) => nameIn(CAT_I18N, c1, locale);
export const kindName = (c3, locale) => nameIn(KIND_I18N, c3, locale);
export const regionName = (s, locale) => nameIn(REGION_I18N, s, locale);
export const formName = (f, locale) => nameIn(FORM_I18N, f, locale);

/* 프라이빗 등급(구조 기준) — 데이터 필드 pg */
export const PRIVACY_GRADES = {
  S: { ko: "독채·단독 대관", en: "Whole venue, exclusive", zh: "整栋/整场独享", ja: "一棟・完全貸切", desc: "건물·공간 전체를 한 팀만 씁니다" },
  A: { ko: "독립룸", en: "Private room", zh: "独立包间", ja: "個室", desc: "벽과 문으로 분리된 방을 한 팀만 씁니다" },
  B: { ko: "구획·부스형", en: "Partitioned booth", zh: "隔断/隔间", ja: "仕切りブース", desc: "칸막이·구획으로 분리, 일부 동선을 공유합니다" },
};
