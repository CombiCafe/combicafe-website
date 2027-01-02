const PAGES = new Set([
  "/",
  "/index.html",
  "/coffee",
  "/coffee.html",
  "/thrift",
  "/thrift.html",
  "/studio-rental",
  "/studio-rental.html",
  "/about",
  "/about.html",
  "/admin",
  "/admin.html",
  "/robots.txt",
  "/sitemap.xml",
  "/site.webmanifest",
  "/favicon.ico",
  "/favicon-32.png",
  "/favicon-192.png",
  "/apple-touch-icon.png",
  "/styles.css",
  "/script.js",
  "/admin.css",
  "/admin.js",
  "/404.html",
]);

function allowed(pathname) {
  if (PAGES.has(pathname)) return true;
  if (pathname.startsWith("/images/")) return true;
  if (pathname.startsWith("/api/")) return true;
  if (pathname.startsWith("/cdn-cgi/")) return true;
  return false;
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  let pathname = url.pathname;
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    pathname = url.pathname;
  }
  if (allowed(pathname)) return context.next();
  const page = await context.env.ASSETS.fetch(new URL("/404.html", url.origin));
  const headers = new Headers(page.headers);
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "public, max-age=0, must-revalidate");
  return new Response(page.body, { status: 404, headers });
}
