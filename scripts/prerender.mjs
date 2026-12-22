/* ------------------------------------------------------------
   사전 렌더링 (Static Pre-render)
   - vite build 결과(dist/index.html) 를 템플릿으로, 라우트별 HTML 을 생성한다.
   - react-dom/server 만 사용 → 브라우저 불필요 → Cloudflare Pages 빌드 환경에서 그대로 동작
   - 결과: dist/<route>.html  (예: dist/category/party.html → /category/party 로 열림)
   - 라우트 목록은 scripts/routes.mjs 에서 (사이트맵과 같은 목록)
   ------------------------------------------------------------ */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, raw, buildRoutes, langOf, HREFLANG } from "./routes.mjs";

const DIST = path.join(ROOT, "dist");
const SSR = path.join(ROOT, "dist-ssr");
const template = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
const ssrEntry = fs.readdirSync(SSR).find((f) => f.startsWith("entry-server") && f.endsWith(".js"));
const { render } = await import(pathToFileURL(path.join(SSR, ssrEntry)).href);

// 빈 틀: 새로 승인된 호스트 공간 페이지를 Pages Function(functions/space/[id].js)이 채울 때 쓴다
fs.writeFileSync(path.join(DIST, "app-shell.html"), template, "utf8");

const routes = buildRoutes();
let ok = 0, fail = 0;
const t0 = Date.now();
for (const { path: route } of routes) {
  try {
    const { html, head } = render(route, raw);
    const lang = HREFLANG[langOf(route)];
    const out = template
      .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
      .replace(/<!--pvit-head-->[\s\S]*?<!--\/pvit-head-->/, `<!--pvit-head-->\n    ${head}\n    <!--/pvit-head-->`)
      .replace("<!--pvit-app-->", html);
    // /category/party → dist/category/party.html
    // (폴더/index.html 로 내보내면 Cloudflare Pages 가 주소 끝에 '/' 를 붙여 넘기는데,
    //  대표 주소·사이트맵·내부 링크는 '/' 없는 주소라 서치 콘솔에 '리디렉션이 포함된 페이지'로 잡힌다)
    const file = route === "/" ? path.join(DIST, "index.html") : path.join(DIST, route.replace(/^\//, "") + ".html");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, out, "utf8");
    ok++;
  } catch (e) {
    fail++;
    console.error("✗ prerender 실패:", route, e.message);
  }
}
console.log(`✓ prerender ${ok}개 완료${fail ? `, 실패 ${fail}개` : ""} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
if (fail > 0 && process.env.STRICT_PRERENDER === "1") process.exit(1);
