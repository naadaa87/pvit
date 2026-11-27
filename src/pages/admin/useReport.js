import { useEffect, useState, useCallback } from "react";
import { adminApi } from "../../lib/member.js";

/* 섹션 데이터 불러오기 — 다시 불러오는 동안 이전 화면을 흐리게 유지 */
export function useReport(section, params) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const key = section + JSON.stringify(params);
  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    adminApi.get(section, params).then((r) => {
      if (!r.ok) setState((s) => ({ ...s, loading: false, error: r.error || "불러오지 못했어요" }));
      else setState({ data: r, loading: false, error: "" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

