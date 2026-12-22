# PVIT 프빗 — 우리끼리 쓰는 모든 프라이빗 공간

남들과 섞이지 않는 프라이빗 공간(파티룸·프라이빗 사우나·1인 세신샵·룸식당·시네마룸·골프룸·글램핑·스몰웨딩홀 등)만 모아 보여주는 정보 플랫폼입니다. 한국어·영어·중국어·일본어로 제공합니다. React + Vite 로 만들었고 Cloudflare Pages 에 배포합니다.

## 무엇이 들어 있나

| 영역 | 내용 |
|---|---|
| 고객 | 홈, 공간찾기(지역·카테고리·금액대·목적·프라이빗 등급 필터), 공간 상세(지도·전화·예약 요청·별점 후기), 카테고리·지역·지역×유형 랜딩, 가이드 14편, FAQ, 핫딜 |
| 참여 | 포인트·7단계 등급·뱃지 31종, 놀이터(`/play` 출석·미션·룰렛, 취향 테스트, 공간 월드컵), 랭킹·명예의 전당, 회원 프로필 |
| 커뮤니티 | 게시판 5개(글·댓글·공감·신고), 공간별 후기, 운영팀 팁 |
| 다국어 | `/en` `/zh` `/ja` — 홈·검색·공간 상세·카테고리·지역·예약 가이드·FAQ, hreflang |
| 호스트 | 입점 안내(`/host`), 가입 포함 4단계 공간 등록(`/host/apply`, 자동 저장·사진 업로드), 호스트 센터(`/host/center` 예약·공간·핫딜·후기), 운영 가이드(`/host/guide`) |
| SEO·GEO | 약 1,600개 라우트 사전 렌더링, 페이지별 메타·canonical·hreflang, JSON-LD(Organization·WebSite·Breadcrumb·ItemList·FAQ·Article·HowTo·LocalBusiness·DefinedTermSet·Dataset·DiscussionForumPosting), 사이트맵 인덱스, robots.txt(AI 크롤러 허용), llms.txt·llms-full.txt, RSS, IndexNow, 기준·용어집·데이터 리포트 페이지 |
| 회원 | 회원가입·로그인(`/signup`, `/login`), 마이페이지(`/mypage` 찜 목록·정보 수정·탈퇴) |
| 관리자 KPI | `/admin` — KPI 대시보드, 실시간·언어·AI 유입, 방문·유입, 공간(지점)별 성과, 콘텐츠·검색, 회원, 참여·등급·포인트, 커뮤니티 관리, 접수 관리, KPI 정의·목표 |
| 백엔드 | Cloudflare Pages Functions — 접수(`/api/host/apply`, `/api/booking/request`, `/api/contact`), 방문 수집(`/api/track`), 회원(`/api/auth/*`), 포인트·랭킹(`/api/game/*`), 커뮤니티·후기(`/api/community/*`), 관리자(`/api/admin/*`). D1(`DB`) 저장, KV·웹훅 선택 |

자세한 기획·구조는 `docs/` 폴더를 보세요.

- `docs/호스트_기능_기획서.md` — 호스트 입점·승인·예약 흐름, 운영자가 할 일, Cloudflare 설정
- `docs/SEO_전략.md` — 키워드, 페이지 구조, 색인 정책, 서치어드바이저·서치콘솔 등록법
- `docs/배포_가이드.md` — GitHub ↔ Cloudflare Pages 연동, D1·KV·웹훅 설정
- `docs/KPI_관리자_가이드.md` — 관리자 페이지 켜는 법, 메뉴, 수집 항목, 지표 정의
- `docs/데이터_교체_가이드.md` — `public/data/spaces.json` 구조와 교체 방법
- `docs/참여_커뮤니티_다국어_가이드.md` — 포인트·등급·뱃지 규칙, 커뮤니티, 관리자 새 메뉴, 다국어, 검색·AI 노출 파일

## 빠른 시작 (로컬)

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ 생성 (클라이언트 + SSR 사전 렌더링 + 사이트맵)
npm run preview    # 빌드 결과 미리보기
```

Node 18 이상. 빌드는 브라우저가 필요 없습니다(Playwright 불필요). `npm run og` 만 Playwright 를 씁니다 (OG 이미지 재생성용, 결과 PNG 는 이미 `public/` 에 포함).

## 폴더 구조

```
src/
  App.jsx               라우트 테이블·전역 상태
  entry-server.jsx      사전 렌더링용 SSR 엔트리
  lib/                  router(URL 라우터) · seo(메타·JSON-LD) · data(데이터 로딩·필터) · store(로컬 저장·API)
  styles/               pvit.css(디자인 시스템) · tokens.js(색상)
  components/           Header · Footer · SpaceCard · BookingRequest · ui(공용)
  pages/                Home · Search · Detail · LandingPages(카테고리·지역) · GuidePages · CommunityPages · StaticPages · Host* · AccountPages
  pages/admin/          관리자 KPI 화면 (sections · sections2)
  pages/intl/           영어·중국어·일본어 페이지
  i18n/                 외국어 문구 · 주소 규칙 · 로마자 변환
  content/              guides(가이드 14편) · categories · regions · faq · host · legal · taxonomy(슬러그·번역) · game(포인트·등급·뱃지 규칙) · play · reference(기준·용어집)
public/
  data/spaces.json      공간 데이터 (교체 가능)
  og-image.png, icon-*.png, favicon.svg, site.webmanifest, _headers
functions/               Cloudflare Pages Functions (_db.js 공용 DB 모듈, api/)
scripts/                routes.mjs(공용 라우트 목록) · prerender.mjs · sitemap.mjs(사이트맵·robots·llms·rss·IndexNow) · og-image.mjs
data-archive/           예전 자동 생성 후보 3,000건 (배포에 포함되지 않음)
docs/                   기획·운영 문서
```

## 운영 스위치 (`src/lib/data.js` → `CONFIG`)

| 키 | 기본값 | 설명 |
|---|---|---|
| `VERIFY_MODE` | `"open"` | `"open"` 전체 노출 + 미검증은 '정보 확인 중' 뱃지 / `"strict"` A·B 등급만 노출 |
| `INDEX_UNVERIFIED` | `false` | 미검증 공간 상세를 검색엔진에 색인할지 (false = noindex, 사이트맵 제외) |
| `PAGE_SIZE` | `24` | 목록 한 번에 보여줄 개수 |

도메인을 연결하면 `src/lib/seo.jsx` 의 `SITE.url` 을 바꾸고, 빌드 시 `SITE_URL=https://pvit.kr npm run build` 처럼 환경변수를 주면 사이트맵·canonical 이 그 주소로 생성됩니다.

## 배포

Cloudflare Pages 에 GitHub 저장소를 연결하면 push 할 때마다 자동 배포됩니다.

- Build command: `npm run build`
- Build output directory: `dist`
- `_redirects` 파일을 두지 마세요 — Cloudflare 에서는 리다이렉트가 정적 파일보다 우선해 사전 렌더링된 페이지가 가려집니다. 404.html 도 두지 않습니다(SPA 폴백 유지).

자세한 절차는 `docs/배포_가이드.md` 참고.
