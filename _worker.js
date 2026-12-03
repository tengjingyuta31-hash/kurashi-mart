export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const path = new URL(request.url).pathname;

    if (!/^\/(feature-|guide-)/.test(path) ||
        !response.headers.get("content-type")?.includes("text/html")) {
      return response;
    }

    return new HTMLRewriter()
      .on('img[src*="mart-category-"]', {
        element(element) {
          element.remove();
        }
      })
      .transform(response);
  }
};
