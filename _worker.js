// くらしの発見マート: ページ共通のアクセス解析と既存の画像表示調整。
const MEASUREMENT_ID = "G-1XKVJDRTE5";
const ANALYTICS_TAG = `<!-- Google Analytics 4 (Cloudflare Pages) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${MEASUREMENT_ID}');
</script>`;
const VISUAL_TAG = '<link rel="stylesheet" href="/mart-visual-20261228.css?v=1">';
const DIRECTORY_VISUAL_TAG = '<script defer src="/mart-directory-visual-20261228.js?v=1"></script>';
const ANALYTICS_NOTICE = `<aside id="kurashi-analytics-notice" aria-label="アクセス解析について" style="max-width:1000px;margin:16px auto;padding:12px 18px;font:13px/1.7 system-ui,sans-serif;color:inherit;">
  当サイトは利用状況の把握と改善のためGoogle Analyticsを使用します。Cookie等を利用して閲覧状況やリンクのクリックなどの情報がGoogleに送信される場合があります。
  <a href="https://policies.google.com/technologies/partner-sites?hl=ja">Googleによるデータ利用について</a>・
  <a href="https://tools.google.com/dlpage/gaoptout?hl=ja">Google Analyticsのオプトアウト</a>
</aside>`;

function isExistingGoogleTag(src, requestUrl) {
  if (!src) return false;
  try {
    const url = new URL(src, requestUrl);
    // An existing Google tag or GTM container may already collect measurements.
    // Do not install a second tag in that case.
    return (url.hostname === "www.googletagmanager.com" ||
            url.hostname === "googletagmanager.com") &&
           (url.pathname === "/gtag/js" || url.pathname === "/gtm.js");
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    if (request.method !== "GET" ||
        response.status !== 200 ||
        !response.headers.get("content-type")?.toLowerCase().includes("text/html") ||
        !response.body) {
      return response;
    }

    const path = new URL(request.url).pathname;
    let hasGoogleTag = false;
    let hasNotice = false;
    let rewriter = new HTMLRewriter()
      // Inspect the existing head before adding any tag.
      .on("script[src]", {
        element(element) {
          if (isExistingGoogleTag(element.getAttribute("src"), request.url)) {
            hasGoogleTag = true;
          }
        }
      })
      .on("head", {
        element(element) {
          element.onEndTag(endTag => {
            if (!hasGoogleTag) endTag.before(ANALYTICS_TAG, { html: true });
            endTag.before(VISUAL_TAG, { html: true });
            if (/^\/category-directory(?:\.html)?\/?$/.test(path)) endTag.before(DIRECTORY_VISUAL_TAG, { html: true });
            if (/^\/(?:guide-|feature-)/.test(path) || /^\/category-directory(?:\.html)?\/?$/.test(path)) {
              endTag.before('<link rel="stylesheet" href="/mart-shopping-expansion-20261228.css?v=5"><script defer src="/mart-shopping-expansion-20261228.js?v=11"></script>', { html: true });
            }
          });
        }
      })
      .on("#kurashi-analytics-notice", {
        element() { hasNotice = true; }
      })
      .on("body", {
        element(element) {
          if (/^\/(feature-|guide-)/.test(path)) {
            const classes = element.getAttribute("class") || "";
            element.setAttribute("class", (classes + " kv-article").trim());
          }
          element.onEndTag(endTag => {
            if (!hasNotice) endTag.before(ANALYTICS_NOTICE, { html: true });
          });
        }
      });

    // Only generic category photos are hidden on article pages by the stylesheet.
    // Topic-specific photos already on a guide remain visible, including captions.
    return rewriter.transform(response);
  }
};
