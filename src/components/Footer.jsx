import React from "react";
import { COMPANY } from "../content/legal.js";
import { C } from "../styles/tokens.js";
import { Link } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { CAT1, regionSlug } from "../lib/data.js";
import { Container, Logo } from "./ui.jsx";

/* 푸터는 검색엔진이 전체 구조를 파악하는 핵심 내부 링크 묶음이기도 하다. */
export function Footer() {
  const { data } = useApp();
  const regions = data ? Object.keys(data.regionCount).sort((a, b) => data.regionCount[b] - data.regionCount[a]).slice(0, 8) : [];
  const col = { fontWeight: 575, fontSize: 14, marginBottom: 12, color: "#fff" };
  const item = { display: "block", color: C.subDark, fontSize: 13.5, padding: "5px 0", textDecoration: "none" };
  return (
    <footer className="pv-footer" style={{ background: C.ink, color: "#fff", marginTop: 80 }}>
      <Container className="py-12 sm:py-14">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          <div className="col-span-2 md:col-span-1">
            <Logo dark />
            <p style={{ color: C.subDark, marginTop: 14, fontSize: 13.5, lineHeight: 1.7 }}>
              둘만의 저녁부터 여럿이 모이는 날까지.<br />우리끼리만 쓰는 프라이빗 공간을 찾아보세요.
            </p>
          </div>
          <div>
            <div style={col}>서비스</div>
            <Link to="/search" style={item}>공간 찾기</Link>
            <Link to="/hotdeal" style={item}>핫딜·타임딜</Link>
            <Link to="/guide" style={item}>프라이빗 공간 가이드</Link>
            <Link to="/community" style={item}>커뮤니티</Link>
            <Link to="/play" style={item}>놀이터 (출석·룰렛·테스트)</Link>
            <Link to="/ranking" style={item}>랭킹</Link>
            <Link to="/badges" style={item}>회원 등급·뱃지</Link>
            <Link to="/faq" style={item}>자주 묻는 질문</Link>
            <Link to="/about" style={item}>PVIT 소개</Link>
          </div>
          <div>
            <div style={col}>카테고리</div>
            {Object.entries(CAT1).map(([name, m]) => (
              <Link key={name} to={`/category/${m.slug}`} style={item}>{name}</Link>
            ))}
          </div>
          <div>
            <div style={col}>지역별</div>
            {regions.map((r) => (
              <Link key={r} to={`/region/${regionSlug(r)}`} style={item}>{r} 프라이빗 공간</Link>
            ))}
          </div>
          <div>
            <div style={col}>호스트</div>
            <Link to="/host" style={item}>입점 안내</Link>
            <Link to="/host/apply" style={item}>공간 등록</Link>
            <Link to="/host/center" style={item}>호스트 센터</Link>
            <Link to="/host/guide" style={item}>호스트 운영 가이드</Link>
            <Link to="/host" query={{ section: "ads" }} style={item}>광고·제휴 문의</Link>
            <div style={{ ...col, marginTop: 18 }}>자료</div>
            <Link to="/standard" style={item}>프라이빗 공간 기준</Link>
            <Link to="/glossary" style={item}>용어집</Link>
            <Link to="/data" style={item}>데이터 리포트</Link>
          </div>
        </div>
        <div style={{ borderTop: "1px solid rgba(255,255,255,.1)", marginTop: 36, paddingTop: 20, display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", fontSize: 12.5, color: "rgba(255,255,255,.67)" }}>
          <div className="flex flex-wrap gap-4">
            <Link to="/terms" style={{ color: "inherit", textDecoration: "none" }}>이용약관</Link>
            <Link to="/privacy" style={{ color: "inherit", textDecoration: "none", fontWeight: 700 }}>개인정보처리방침</Link>
            <a href="/en" hrefLang="en" style={{ color: "inherit", textDecoration: "none" }}>English</a>
            <a href="/zh" hrefLang="zh-Hans" style={{ color: "inherit", textDecoration: "none" }}>中文</a>
            <a href="/ja" hrefLang="ja" style={{ color: "inherit", textDecoration: "none" }}>日本語</a>
            <a href="https://blankgroup.kr/" target="_blank" rel="noopener" style={{ color: "inherit", textDecoration: "none" }}>주식회사 블랭크 공식 홈페이지</a>
            <span>공간 정보는 공개 자료를 바탕으로 프빗이 직접 조사했습니다. 방문 전 운영 여부를 확인해 주세요.</span>
          </div>
          <span>© 2026 PVIT · 우리끼리 쓰는 모든 공간</span>
        </div>
        {COMPANY.corp && <div style={{ fontSize: 12, color: "rgba(255,255,255,.67)", marginTop: 12, lineHeight: 1.7 }}>{[COMPANY.corp, COMPANY.ceo && `대표 ${COMPANY.ceo}`, COMPANY.bizNo && `사업자등록번호 ${COMPANY.bizNo}`, COMPANY.address, COMPANY.email].filter(Boolean).join(" · ")}</div>}
      </Container>
    </footer>
  );
}
