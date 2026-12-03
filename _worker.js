export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const path = new URL(request.url).pathname;

    if (!/^\/(feature-|guide-)/.test(path) ||
        !response.headers.get("content-type")?.includes("text/html")) {
      return response;
    }

    const remove = {
      element(element) {
        element.remove();
      }
    };

    return new HTMLRewriter()
      .on("figure.category-editorial-photo", remove)
      .on('img[src*="mart-category-"]', remove)
      .transform(response);
  }
};
