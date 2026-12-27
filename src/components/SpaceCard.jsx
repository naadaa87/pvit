import React from "react";
import { MapPin, Navigation, Phone, Heart } from "lucide-react";
import { Link } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { telUrl } from "../lib/data.js";
import { SpaceImg, VerifyBadge, PrivacyGrade } from "./ui.jsx";
import { trackClick } from "../lib/track.js";

export function SpaceCard({ space, compact, row }) {
  const { wish, toggleWish } = useApp();
  const liked = wish.has(space.id);
  const k = space.kind;
  const to = `/space/${space.id}`;
  const highlights = space.brand || space.host
    ? [space.cap?.replace(/^기준 [\d,]+명 · /, ""), ...(space.amen || [])].filter(Boolean)
    : k.tags;

  return (
    <article className={["pv-listing", row && "pv-list-row", compact && "pv-list-compact", !space.img && "pv-list-missing"].filter(Boolean).join(" ")}>
      <div className="pv-list-cover">
        <Link to={to} aria-label={`${space.n} 상세 보기`}>
          <SpaceImg space={space} small />
        </Link>
        <div className="pv-list-grade"><PrivacyGrade pg={space.pg} dark /></div>
        <button onClick={() => toggleWish(space.id)} aria-label={liked ? "찜 해제" : "찜하기"}
          aria-pressed={liked} className="pv-save">
          <Heart size={23} fill={liked ? "currentColor" : "none"} strokeWidth={1.6} />
        </button>
      </div>
      <div className="pv-list-info">
        <div className="pv-list-byline"><span className="pv-clamp1">{space.s} {space.g === "확인중" ? "" : space.g} · {k.c3}</span>
          <VerifyBadge grade={space.grade} v={space.v} />
        </div>
        <h3 className="pv-clamp2"><Link to={to}>{space.n}</Link></h3>
        <p className="pv-clamp2">{space.desc}</p>
        <div className="pv-list-facts">
          <span>{space.form || k.form}</span>
          {highlights.slice(0, 3).map((t) => <span key={t}>{t}</span>)}
        </div>
        <div className="pv-list-price"><strong>{space.price || k.price}</strong> <small>{space.price ? "실제 요금" : "예상 금액대"}</small></div>
        <div className="pv-list-links">
          <a onClick={() => trackClick("naver", space.id)} href={space.naver} target="_blank" rel="noopener noreferrer nofollow">
            <MapPin size={14} /> {space.tel ? "네이버" : "네이버지도"}
          </a>
          <a onClick={() => trackClick("google", space.id)} href={space.google} target="_blank" rel="noopener noreferrer nofollow">
            <Navigation size={14} /> {space.tel ? "구글" : "구글지도"}
          </a>
          {space.tel && <a onClick={() => trackClick("tel", space.id)} href={telUrl(space.tel)}><Phone size={14} /> 전화</a>}
        </div>
      </div>
    </article>
  );
}
