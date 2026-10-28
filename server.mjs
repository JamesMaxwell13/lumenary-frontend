import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { renderPage } from "./dist/server/entry-server.js";

const template = await readFile(new URL("./dist/client/index.html", import.meta.url), "utf8");
const siteUrl = (process.env.SITE_URL || "https://lumenary.by").replace(/\/+$/, "");
const backendUrl = (process.env.BACKEND_INTERNAL_URL || "http://backend:8000").replace(/\/+$/, "");
const siteHost = new URL(siteUrl).host;
const port = Number(process.env.PORT || 3000);

function escapeHtml(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function plainText(value) {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function absoluteUrl(value) {
  return value ? new URL(value, siteUrl).toString() : null;
}

async function api(path) {
  const target = new URL(path, backendUrl);
  const response = await fetch(target, {
    headers: { Host: siteHost, "X-Forwarded-Proto": new URL(siteUrl).protocol.slice(0, -1) },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    const error = new Error(`Backend returned ${response.status} for ${target.pathname}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

async function allPages(path) {
  const first = await api(path);
  const items = [...first.results];
  let next = first.next;
  while (next) {
    const page = await api(new URL(next).pathname + new URL(next).search);
    items.push(...page.results);
    next = page.next;
  }
  return items;
}

async function optionalDetail(path) {
  try {
    return await api(path);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

async function loadData(path, query) {
  const [home, contacts, projectCategories, projects, featuredProjects, rentalCategories, rentalPreviewItems] = await Promise.all([
    api("/api/v1/pages/home/"),
    api("/api/v1/pages/contacts/"),
    api("/api/v1/projects/categories/"),
    allPages("/api/v1/projects/"),
    allPages("/api/v1/projects/?featured=true"),
    api("/api/v1/rental/categories/"),
    allPages("/api/v1/rental/items/"),
  ]);
  const data = { home, contacts, projectCategories, projects, featuredProjects, rentalCategories, rentalPreviewItems: rentalPreviewItems.slice(0, 6) };
  if (path === "/rent") {
    const category = query.get("category");
    data.rentalCatalogItems = category
      ? await allPages(`/api/v1/rental/items/?category=${encodeURIComponent(category)}`)
      : rentalPreviewItems;
  }
  const projectSlug = /^\/projects\/([\w-]+)$/.exec(path)?.[1];
  const rentalSlug = /^\/rent\/([\w-]+)$/.exec(path)?.[1];
  if (projectSlug) {
    data.projectDetail = await optionalDetail(`/api/v1/projects/${projectSlug}/`);
    if (!data.projectDetail) data.notFoundPath = path;
  }
  if (rentalSlug) {
    data.rentalDetail = await optionalDetail(`/api/v1/rental/items/${rentalSlug}/`);
    if (!data.rentalDetail) data.notFoundPath = path;
  }
  return data;
}

function metadata(path, data, notFound, hasQuery) {
  const home = data.home;
  let title = home.seo?.title || "Lumenary";
  let description = home.seo?.description || home.hero.text;
  let image = home.hero.image;
  let type = "WebPage";
  if (path === "/projects") {
    title = home.projects.seo_title || `${home.projects.title} — Lumenary`;
    description = home.projects.seo_description || home.projects.page_intro;
  } else if (path === "/rent") {
    title = home.rental.seo_title || `${home.rental.title} — Lumenary`;
    description = home.rental.seo_description || home.rental.page_intro;
  } else if (data.projectDetail) {
    const item = data.projectDetail;
    title = item.seo_title || `${item.title} — Lumenary`;
    description = item.seo_description || item.short_caption || plainText(item.description);
    image = item.cover_image_original || item.cover_image;
    type = "CreativeWork";
  } else if (data.rentalDetail) {
    const item = data.rentalDetail;
    title = item.seo_title || `${item.title} — Lumenary`;
    description = item.seo_description || item.short_description || item.description;
    image = item.main_image_original || item.main_image;
    type = "Product";
  }
  if (notFound) {
    title = "Страница не найдена — Lumenary";
    description = "";
    image = null;
  }
  return { title: plainText(title), description: plainText(description), image: absoluteUrl(image), type, canonical: `${siteUrl}${path}`, noindex: notFound || hasQuery };
}

function documentHtml(path, search, data, status) {
  const meta = metadata(path, data, status === 404, Boolean(search));
  const tags = [
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Lumenary" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.canonical)}" />`,
  ];
  if (meta.image) tags.push(`<meta property="og:image" content="${escapeHtml(meta.image)}" />`);
  if (meta.noindex) tags.push('<meta name="robots" content="noindex, follow" />');
  const structured = { "@context": "https://schema.org", "@type": meta.type, name: meta.title, description: meta.description, url: meta.canonical };
  if (meta.image) structured.image = meta.image;
  if (data.projectDetail?.published_at) structured.datePublished = data.projectDetail.published_at;
  if (data.rentalDetail && !data.rentalDetail.price_on_request && data.rentalDetail.price) {
    structured.offers = {
      "@type": "Offer",
      price: data.rentalDetail.price,
      priceCurrency: "BYN",
      availability: data.rentalDetail.status === "available"
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: meta.canonical,
    };
  }
  tags.push(`<script type="application/ld+json">${JSON.stringify(structured).replaceAll("<", "\\u003c")}</script>`);
  const bootstrap = JSON.stringify(data).replaceAll("<", "\\u003c").replaceAll("\u2028", "\\u2028").replaceAll("\u2029", "\\u2029");
  const app = renderPage(path + search, data);
  return template
    .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(meta.title)}</title>`)
    .replace("</head>", `${tags.join("\n    ")}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${app}</div>`)
    .replace("</body>", `<script>window.__LUMENARY_BOOTSTRAP__=${bootstrap}</script>\n  </body>`);
}

createServer(async (request, response) => {
  if (request.url === "/healthz") {
    response.writeHead(200, { "Content-Type": "text/plain" });
    response.end("ok\n");
    return;
  }
  const url = new URL(request.url || "/", siteUrl);
  const path = url.pathname.replace(/\/$/, "") || "/";
  if (!/^\/$|^\/projects(?:\/[\w-]+)?$|^\/rent(?:\/[\w-]+)?$/.test(path)) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" });
    response.end("Страница не найдена");
    return;
  }
  try {
    const data = await loadData(path, url.searchParams);
    const status = data.notFoundPath ? 404 : 200;
    response.writeHead(status, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    response.end(documentHtml(path, url.search, data, status));
  } catch (error) {
    console.error(error);
    response.writeHead(503, { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "30", "X-Robots-Tag": "noindex" });
    response.end("Сайт временно недоступен");
  }
}).listen(port, "0.0.0.0", () => console.log(`Renderer listening on ${port}`));
