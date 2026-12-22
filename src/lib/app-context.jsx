import { createContext, useContext } from "react";

/* 전역 컨텍스트: data(공간 데이터), wish(찜), notify(토스트), member(로그인한 회원, member.host=공간을 등록한 호스트) */
export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);
