import React from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "../lib/router.jsx";
import { useSEO, ld } from "../lib/seo.jsx";
import { Container, Breadcrumb } from "../components/ui.jsx";
import { HOST_GUIDE_SECTIONS } from "../content/host.js";

export function HostGuidePage() {
  useSEO({
    title: "호스트 운영 가이드 — 사진, 요금표, 예약 응대, 무인 운영, 정산",
    description: "프라이빗 공간 호스트를 위한 운영 매뉴얼. 문의를 늘리는 사진 구성, 요금표 작성법, 1시간 내 예약 응대, 프라이빗 기준 유지, 무인 운영 체크리스트, 후기 관리, 결제·정산 구조를 정리했습니다.",
    path: "/host/guide",
    jsonLd: [ld.breadcrumb([{ name: "홈", path: "/" }, { name: "호스트 입점", path: "/host" }, { name: "운영 가이드", path: "/host/guide" }])],
  });
  return (
    <Container className="pv-host-guide">
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "호스트 입점", to: "/host" }, { name: "운영 가이드" }]} />
      <div className="pv-host-guide-cover">
        <div>
          <div className="pv-host-kicker">HOST GUIDE</div>
          <h1>호스트 운영 가이드</h1>
          <p>처음 올리는 공간 사진부터 예약 응대와 정산까지,<br />운영에 필요한 내용을 순서대로 확인하세요.</p>
        </div>
        <img src="/pvit/editorial6.webp" alt="" />
      </div>
      <div className="pv-host-guide-body">
        <aside>
          <nav aria-label="호스트 운영 가이드 목차">
            <h2>목차</h2>
            {HOST_GUIDE_SECTIONS.map((s) => <a key={s.id} href={`#${s.id}`}>{s.title}</a>)}
          </nav>
          <Link to="/host/center" className="pv-link">호스트 센터 <ArrowRight size={15} /></Link>
        </aside>
        <article>
          {HOST_GUIDE_SECTIONS.map((s) => (
            <section key={s.id} id={s.id}>
              <h2>{s.title}</h2>
              <div className="pv-prose" dangerouslySetInnerHTML={{ __html: s.body }} />
            </section>
          ))}
          <div className="pv-host-guide-cta">
            <div>
              <h2>처음 공간을 등록하시나요?</h2>
              <p>신규 공간은 등록 즉시 노출되며 기본 입점은 무료입니다.</p>
            </div>
            <Link to="/host/apply" className="pv-btn pv-primary">공간 등록 신청 <ArrowRight size={15} /></Link>
          </div>
        </article>
      </div>
    </Container>
  );
}
