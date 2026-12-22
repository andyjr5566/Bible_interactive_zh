import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { BIBLE_BOOKS, folderSlug } from "../registry/bibleBooks.mjs";

const HOME_DIR = dirname(fileURLToPath(import.meta.url));
const ASSETS_SRC = join(HOME_DIR, "assets");
const REPO_ROOT = resolve(HOME_DIR, "..");

const SITE_TITLE = "聖經互動網站";
const SITE_INTRO =
  "方舟有多大？十二支派怎麼圍著會幕紮營？這些網站把經文畫成場景和地圖，可以自己動手看。";
const WIKI_LINK_TEXT = "聖經研讀知識庫";
const NOT_FOUND_TITLE = "找不到這個網頁";

const WORDS = {
  skipLink: "跳到主要內容",
  wideHeading: "跨書卷主題",
  chapterUnit: " 章",
  homeLink: "回首頁",
};

const INDEX_ID = "bwz-index";
const WIDE_ID = "bwz-wide";
const ALL_ID = "bwz-all";
const ART_BY_BOOK = { 1: "genesis", 4: "numbers" };
const PREVIEW_ART = new Map([["創世記/第6章", "ark"], ["民數記/第2章", "camp"]]);

const BOOK_BY_NUM = new Map(BIBLE_BOOKS.map((book) => [book.num, book]));
const BOOK_BY_NAME = new Map(BIBLE_BOOKS.map((book) => [book.name, book]));

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function encodeSegments(pathValue) {
  return pathValue
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

function normalizeBase(url, fallback = "") {
  const raw = (url || fallback || "").trim();
  return raw.replace(/\/+$/, "");
}

function parseChapterEntry(entry) {
  if (entry && typeof entry === "object" && Number.isInteger(entry.book) && Number.isInteger(entry.chapter)) {
    return { book: entry.book, chapter: entry.chapter };
  }
  if (typeof entry !== "string") return null;
  const parts = entry.trim().split("/");
  if (parts.length !== 2) return null;
  const book = BOOK_BY_NAME.get(parts[0].trim());
  const match = /^第(\d+)章$/.exec(parts[1].trim());
  if (!book || !match) return null;
  const chapter = Number(match[1]);
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters) return null;
  return { book: book.num, chapter };
}

function normalizedChapters(site) {
  const seen = new Set();
  const refs = [];
  for (const raw of site.chapters ?? []) {
    const ref = parseChapterEntry(raw);
    if (!ref) continue;
    const key = `${ref.book}:${ref.chapter}`;
    if (seen.has(key)) continue;
    seen.add(key);
    refs.push(ref);
  }
  refs.sort((a, b) => a.book - b.book || a.chapter - b.chapter);
  return refs;
}

function formatRanges(chapters) {
  const sorted = [...new Set(chapters.filter((ch) => Number.isInteger(ch) && ch > 0))].sort(
    (a, b) => a - b,
  );
  if (!sorted.length) return "";
  const ranges = [];
  let start = sorted[0];
  let end = sorted[0];
  for (const ch of sorted.slice(1)) {
    if (ch === end + 1) {
      end = ch;
      continue;
    }
    ranges.push(start === end ? `${start}` : `${start}–${end}`);
    start = ch;
    end = ch;
  }
  ranges.push(start === end ? `${start}` : `${start}–${end}`);
  return ranges.join("、");
}

function coverageByBook(chapters) {
  const counts = new Map();
  for (const ref of chapters) {
    counts.set(ref.book, (counts.get(ref.book) ?? 0) + 1);
  }
  return BIBLE_BOOKS.flatMap((book) => {
    const count = counts.get(book.num) ?? 0;
    return count ? [{ book, count }] : [];
  });
}

function chaptersInBook(chapters, bookNum) {
  return [...new Set(chapters.filter((ref) => ref.book === bookNum).map((ref) => ref.chapter))].sort(
    (a, b) => a - b,
  );
}

function compareTitleAndKey(a, b) {
  return (
    String(a.title ?? "").localeCompare(String(b.title ?? ""), "zh-Hant") ||
    String(a.key ?? "").localeCompare(String(b.key ?? ""), "zh-Hant")
  );
}

function prepareSites(manifest) {
  return (manifest?.sites ?? []).map((site) => ({
    ...site,
    _chapters: normalizedChapters(site),
  }));
}

function wideSites(sites) {
  return sites
    .filter((site) => site.scope === "wide")
    .sort((a, b) => {
      const firstA = a._chapters[0];
      const firstB = b._chapters[0];
      if (firstA && firstB) {
        const order = firstA.book - firstB.book || firstA.chapter - firstB.chapter;
        if (order) return order;
      } else if (firstA) {
        return -1;
      } else if (firstB) {
        return 1;
      }
      return compareTitleAndKey(a, b);
    });
}

function axisGroups(sites) {
  const narrowSites = sites.filter((site) => site.scope !== "wide");
  return BIBLE_BOOKS.flatMap((book) => {
    const items = narrowSites
      .map((site) => ({ site, chapters: chaptersInBook(site._chapters, book.num) }))
      .filter((item) => item.chapters.length > 0)
      .sort((a, b) => a.chapters[0] - b.chapters[0] || compareTitleAndKey(a.site, b.site));
    return items.length ? [{ book, items }] : [];
  });
}

function siteRelativeHref(site) {
  return `${encodeSegments(site.key)}/`;
}

function coverFilename(coverUrl) {
  if (!coverUrl || typeof coverUrl !== "string") return null;
  let pathname = coverUrl;
  try {
    pathname = new URL(coverUrl, "https://example.invalid").pathname;
  } catch {
    pathname = coverUrl;
  }
  const raw = pathname.split("/").filter(Boolean).pop();
  if (!raw) return null;
  try {
    return encodeURIComponent(decodeURIComponent(raw));
  } catch {
    return encodeURIComponent(raw);
  }
}

function renderTypeCover(site) {
  const refText = coverageByBook(site._chapters)
    .slice(0, 2)
    .map(({ book }) => `${book.short} ${formatRanges(chaptersInBook(site._chapters, book.num))}`)
    .join("・");
  return `<span class="bwz-ia-tcover"><span class="bwz-ia-tcover-title">${escapeHtml(site.title)}</span>${
    refText ? `<span class="bwz-ia-tcover-ref">${escapeHtml(refText)}</span>` : ""
  }</span>`;
}

function renderCoverArt(site) {
  const filename = coverFilename(site.cover);
  const inner = filename
    ? `<img src="covers/${escapeHtml(filename)}" alt="" loading="lazy" decoding="async" width="640" height="400">`
    : renderTypeCover(site);
  return inner;
}

function bookAnchorId(bookNum) {
  return `bwz-ia-b-${bookNum}`;
}

function renderChapterMarker(book, chapters, site, wikiBase) {
  const label = `${book.name} ${formatRanges(chapters)}${WORDS.chapterUnit}`;
  const readChapter =
    site.readAt && Object.hasOwn(site.readAt, book.name) ? site.readAt[book.name] : null;
  if (
    Number.isInteger(readChapter) &&
    readChapter > 0 &&
    readChapter <= book.chapters &&
    wikiBase
  ) {
    const href = `${wikiBase}/${encodeURIComponent(folderSlug(book))}/${encodeURIComponent(`第${readChapter}章`)}`;
    return `<a class="bwz-ia-ch" href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
  }
  return `<span class="bwz-ia-ch">${escapeHtml(label)}</span>`;
}

function attachCrossReferences(groups, wide) {
  return groups.map(({ book, items }) => ({
    book,
    items,
    related: wide
      .map((site) => ({ site, chapters: chaptersInBook(site._chapters, book.num) }))
      .filter((item) => item.chapters.length),
  }));
}

function navigationEntries(groups, wide) {
  return [
    ...groups.map(({ book, items, related }) => ({
      id: bookAnchorId(book.num), title: book.name, count: items.length + related.length,
    })),
    ...(wide.length ? [{ id: WIDE_ID, title: WORDS.wideHeading, count: wide.length }] : []),
  ];
}

function renderContents(entries) {
  return `<section class="bwz-folio-panel bwz-contents" id="${INDEX_ID}" data-panel data-art="index">
    <h2 class="bwz-page-title" tabindex="-1">目錄</h2>
    <ol class="bwz-contents-list">
      ${entries.map(({ id, title, count }, index) => `<li><a href="#${id}" data-select>
        <span class="bwz-contents-number" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
        <span class="bwz-contents-name">${escapeHtml(title)}</span>
        <span class="bwz-contents-count">${count} 個主題</span><span class="bwz-arrow" aria-hidden="true">→</span>
      </a></li>`).join("\n")}
    </ol>
    <a class="bwz-continue" href="#${INDEX_ID}" data-select hidden></a>
    <a class="bwz-contents-all" href="#${ALL_ID}" data-select>瀏覽全部網站 <span aria-hidden="true">→</span></a>
    <button type="button" class="bwz-replay-cover" data-replay-cover hidden>重看開書</button>
  </section>`;
}

function renderSiteEntry(site, { book, chapters, wikiBase, preview = false, compact = false } = {}) {
  const href = siteRelativeHref(site);
  const previewId = preview ? `preview-${book.num}-${site.key.split("/").at(-1)}` : "";
  const coverage = book
    ? renderChapterMarker(book, chapters, site, wikiBase)
    : `<span class="bwz-site-coverage" aria-label="涵蓋的書卷與章數">${escapeHtml(coverageByBook(site._chapters).map(({ book: covered, count }) => `${covered.short} ${count} 章`).join("、"))}</span>`;
  return `<li class="bwz-site-entry${compact ? " bwz-site-entry-compact" : ""}">
    <div class="bwz-site-line">
      <a class="bwz-site-name" href="${escapeHtml(href)}"${preview ? ` data-preview="${escapeHtml(previewId)}" aria-controls="${escapeHtml(previewId)}" aria-expanded="false"` : ""}>
        <span>${escapeHtml(site.title)}</span><span class="bwz-preview-hint" ${preview ? "" : "hidden"}>預覽</span><span class="bwz-arrow" aria-hidden="true">→</span>
      </a>
      <div class="bwz-site-meta">${coverage}
        ${site.description?.trim() && !compact ? `<details class="bwz-site-about"><summary>簡介</summary><p>${escapeHtml(site.description.trim())}</p></details>` : ""}
      </div>
    </div>
    ${preview ? `<div class="bwz-preview" id="${escapeHtml(previewId)}" hidden>
      <div class="bwz-preview-image" data-preview-art="${PREVIEW_ART.get(site.key)}"><template>${renderCoverArt(site)}</template></div>
      <div class="bwz-preview-actions">
        <a class="bwz-enter-site" href="${escapeHtml(href)}">進入〈${escapeHtml(site.title)}〉 <span aria-hidden="true">→</span></a>
        <button type="button" data-close-preview>收合</button>
      </div>
    </div>` : ""}
  </li>`;
}

function renderBookPanel(group, wikiBase) {
  const { book, items, related } = group;
  const id = bookAnchorId(book.num);
  const art = ART_BY_BOOK[book.num];
  const list = (entries, preview) => entries.map(({ site, chapters }) => renderSiteEntry(site, {
    book, chapters, wikiBase, preview: preview && PREVIEW_ART.has(site.key),
  })).join("\n");
  return `<section class="bwz-folio-panel bwz-book-panel" id="${id}" data-panel${art ? ` data-art="${art}"` : ""}>
    <h2 class="bwz-page-title" tabindex="-1">${escapeHtml(book.name)}</h2>
    <p class="bwz-page-subtitle">全書 ${book.chapters} 章</p>
    <ul class="bwz-site-list">${list(items, Boolean(art))}</ul>
    ${related.length ? `<h3 class="bwz-related-title">相關跨卷主題</h3><ul class="bwz-site-list bwz-related-list">${list(related, false)}</ul>` : ""}
    <template data-gallery>${renderGallery(items.map(({ site }) => site))}</template>
  </section>`;
}

function renderGallery(sites) {
  return `<div class="bwz-book-gallery">${sites.map((site) => `<a class="bwz-gallery-item" href="${escapeHtml(siteRelativeHref(site))}">
    ${renderCoverArt(site)}<span>${escapeHtml(site.title)} <span aria-hidden="true">→</span></span>
  </a>`).join("\n")}</div>`;
}

function renderWidePanel(wide) {
  if (!wide.length) return "";
  return `<section class="bwz-folio-panel bwz-book-panel" id="${WIDE_ID}" data-panel>
    <h2 class="bwz-page-title" tabindex="-1">${WORDS.wideHeading}</h2>
    <p class="bwz-page-subtitle">書名旁的數字表示涵蓋幾章。</p>
    <ul class="bwz-site-list">${wide.map((site) => renderSiteEntry(site)).join("\n")}</ul>
    <template data-gallery>${renderGallery(wide)}</template>
  </section>`;
}

function renderAllPanel(groups, wide, sites) {
  const seen = new Set();
  const items = [];
  for (const { items: groupItems } of groups) {
    for (const { site } of groupItems) if (!seen.has(site.key)) {
      seen.add(site.key);
      items.push(site);
    }
  }
  for (const site of [...wide, ...sites]) if (!seen.has(site.key)) {
    seen.add(site.key);
    items.push(site);
  }
  return `<section class="bwz-folio-panel bwz-all-panel" id="${ALL_ID}" data-panel data-art="index">
    <h2 class="bwz-page-title" tabindex="-1">全部網站</h2>
    <p class="bwz-page-subtitle">共 ${items.length} 個互動網站</p>
    <nav class="bwz-all-return" aria-label="返回書卷">
      <a href="#${INDEX_ID}" data-select>← 返回目錄</a>
      <a href="#${INDEX_ID}" data-select data-all-return-source hidden></a>
    </nav>
    <ul class="bwz-site-list">${items.map((site) => renderSiteEntry(site, { compact: true })).join("\n")}</ul>
  </section>`;
}

function renderToolbar(entries, wikiHome) {
  return `<header class="bwz-toolbar">
    <a href="#${INDEX_ID}" data-select class="bwz-brand"><svg viewBox="0 0 44 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M22 9C16 4 9 5 4 7v22c6-2 13-3 18 2 5-5 12-4 18-2V7C35 5 28 4 22 9Zm0 0v22"/><path d="M1.5 30V11M42.5 30V11M1.5 30c7-2 14-2.5 20.5 3 6.5-5.5 13.5-5 20.5-3"/></svg><span>${SITE_TITLE}</span></a>
    <nav class="bwz-main-nav" aria-label="主要導覽">
      <details class="bwz-book-menu">
        <summary>選書卷 <span aria-hidden="true"></span></summary>
        <ul><li><a href="#${INDEX_ID}" data-select>目錄</a></li>
          ${entries.map(({ id, title }) => `<li><a href="#${id}" data-select>${escapeHtml(title)}</a></li>`).join("\n")}
        </ul>
      </details>
      <a href="#${ALL_ID}" data-select>全部網站</a>
      <a class="bwz-wiki-link" href="${escapeHtml(wikiHome)}">${WIKI_LINK_TEXT} <span aria-hidden="true">↗</span></a>
    </nav>
    <div class="bwz-settings">
      <button type="button" id="bwz-motion-toggle" aria-pressed="true">動態開啟</button>
      ${renderThemeToggleButton()}
    </div>
  </header>`;
}

function renderThemeToggleButton() {
  return `<button type="button" class="bwz-theme-toggle" id="bwz-theme-toggle" aria-label="切換深淺色模式" aria-pressed="false">
  <svg class="bwz-theme-icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
  <svg class="bwz-theme-icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
  <span class="bwz-theme-label bwz-theme-label-dark">深色模式</span>
  <span class="bwz-theme-label bwz-theme-label-light">淺色模式</span>
</button>`;
}

const THEME_INIT_SCRIPT =
  '<script>(function(){var t=null;try{t=localStorage.getItem("bible-interactive:theme");}catch(e){}if(t==="light"||t==="dark"){document.documentElement.setAttribute("saved-theme",t);}})();</script>';

const NO_JS_STYLE = "<noscript><style>.bwz-theme-toggle{display:none}</style></noscript>";

const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;500;600;700&family=Noto+Sans+TC:wght@400;500;600;700&display=swap">`;

function pickOgImage(sites, base) {
  const withCover = sites.filter((site) => coverFilename(site.cover));
  if (!withCover.length) return null;
  const preferred =
    withCover.find((site) => site.key === "創世記/第6章") ?? withCover[0];
  const filename = coverFilename(preferred.cover);
  if (!filename) return null;
  if (base) return `${base}/covers/${filename}`;
  return preferred.cover;
}

function renderIndexHtml({ manifest, siteConfig }) {
  const base = normalizeBase(siteConfig?.base, manifest?.base);
  const wikiBase = normalizeBase(siteConfig?.wikiBase);
  const wikiHome = wikiBase ? `${wikiBase}/` : "/";
  const canonical = base ? `${base}/` : "";
  const sites = prepareSites(manifest);
  const wide = wideSites(sites);
  const groups = attachCrossReferences(axisGroups(sites), wide);
  const entries = navigationEntries(groups, wide);
  const ogImage = pickOgImage(sites, base);

  const extraMeta = [
    canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}">` : "",
    canonical ? `<meta property="og:url" content="${escapeHtml(canonical)}">` : "",
    ogImage ? `<meta property="og:image" content="${escapeHtml(ogImage)}">` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${SITE_TITLE}</title>
<meta name="description" content="${SITE_INTRO}">
<meta property="og:type" content="website">
<meta property="og:title" content="${SITE_TITLE}">
<meta property="og:description" content="${SITE_INTRO}">
${extraMeta ? `${extraMeta}\n` : ""}<link rel="icon" type="image/png" href="assets/icon.png">
<link rel="apple-touch-icon" href="assets/icon.png">
${THEME_INIT_SCRIPT}
${FONT_LINKS}
<link rel="stylesheet" href="assets/book.css">
<link rel="stylesheet" href="assets/home.css">
${NO_JS_STYLE}
<script defer src="assets/book-motion.js"></script>
<script defer src="assets/home.js"></script>
</head>
<body class="bwz-home">
<a class="bwz-skip-link" href="#main">${WORDS.skipLink}</a>
<div class="bwz-home-layout">
  ${renderToolbar(entries, wikiHome)}
  <main id="main" tabindex="-1">
    <div class="bwz-book-stage">
      <div class="bwz-book" id="bwz-book" data-view="index" data-motion="on">
        <div class="bwz-book-cover">
          <div class="bwz-cover-content"><h1>${SITE_TITLE}</h1>
            <button type="button" data-open-book aria-label="翻開聖經，略過片頭">翻開聖經</button>
          </div>
        </div>
        <div class="bwz-book-spread">
          <section class="bwz-book-page bwz-book-page-left" id="bwz-page-left">
            ${renderContents(entries)}
            ${groups.map((group) => renderBookPanel(group, wikiBase)).join("\n")}
            ${renderWidePanel(wide)}
            ${renderAllPanel(groups, wide, sites)}
          </section>
          <section class="bwz-book-page bwz-book-page-right" id="bwz-page-right" aria-label="書卷插畫">
            <figure class="bwz-book-art"></figure>
          </section>
        </div>
        <div class="bwz-book-turn" aria-hidden="true"></div>
      </div>
    </div>
    <nav class="bwz-page-navigation" aria-label="翻閱書卷" hidden>
      <a href="#${INDEX_ID}" data-select data-prev>← 目錄</a>
      <a href="#${INDEX_ID}" data-select data-next>下一卷 →</a>
    </nav>
  </main>
  <footer class="bwz-home-footer">
    <a class="bwz-wiki-link" href="${escapeHtml(wikiHome)}">${WIKI_LINK_TEXT}</a>
  </footer>
</div>
</body>
</html>
`;
}

function basePathPrefix(base) {
  if (!base) return "";
  try {
    const pathname = new URL(base).pathname.replace(/\/+$/, "");
    return pathname === "/" ? "" : pathname;
  } catch {
    return "";
  }
}

function render404Html({ manifest, siteConfig }) {
  const base = normalizeBase(siteConfig?.base, manifest?.base);
  const wikiBase = normalizeBase(siteConfig?.wikiBase);
  const wikiHome = wikiBase ? `${wikiBase}/` : "/";
  const prefix = basePathPrefix(base);
  const homeHref = `${prefix}/`;
  const cssHref = `${prefix}/assets/home.css`;
  const jsHref = `${prefix}/assets/home.js`;
  const iconHref = `${prefix}/assets/icon.png`;

  return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${NOT_FOUND_TITLE}｜${SITE_TITLE}</title>
<link rel="icon" type="image/png" href="${escapeHtml(iconHref)}">
<link rel="apple-touch-icon" href="${escapeHtml(iconHref)}">
${THEME_INIT_SCRIPT}
${FONT_LINKS}
<link rel="stylesheet" href="${escapeHtml(cssHref)}">
${NO_JS_STYLE}
<script defer src="${escapeHtml(jsHref)}"></script>
</head>
<body>
<a class="bwz-skip-link" href="#main">${WORDS.skipLink}</a>
<div class="bwz-page">
  <header class="bwz-header">
    <div class="bwz-topbar">
      <a class="bwz-wiki-link" href="${escapeHtml(wikiHome)}"><span aria-hidden="true">←</span> ${WIKI_LINK_TEXT}</a>
      ${renderThemeToggleButton()}
    </div>
  </header>
  <main id="main" tabindex="-1" class="bwz-404">
    <h1>404</h1>
    <p>${NOT_FOUND_TITLE}</p>
    <a class="bwz-home-btn" href="${escapeHtml(homeHref)}">${WORDS.homeLink}</a>
  </main>
  <footer class="bwz-footer">
    <a class="bwz-wiki-link" href="${escapeHtml(wikiHome)}">${WIKI_LINK_TEXT}</a>
  </footer>
</div>
</body>
</html>
`;
}

export async function buildHome({ manifest, siteConfig, outDir }) {
  if (!outDir) throw new Error("buildHome 需要 outDir 參數。");
  if (!manifest || !Array.isArray(manifest.sites)) {
    throw new Error("buildHome 需要有效的 manifest.sites。");
  }
  mkdirSync(outDir, { recursive: true });
  const assetsOut = join(outDir, "assets");
  cpSync(ASSETS_SRC, assetsOut, { recursive: true });
  writeFileSync(join(outDir, "index.html"), renderIndexHtml({ manifest, siteConfig }), "utf8");
  writeFileSync(join(outDir, "404.html"), render404Html({ manifest, siteConfig }), "utf8");
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
}

function parseCliArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--out=")) opts.out = arg.slice(6);
    else if (arg === "--out") opts.out = argv[++i];
    else if (arg.startsWith("--manifest=")) opts.manifest = arg.slice(11);
    else if (arg === "--manifest") opts.manifest = argv[++i];
    else if (arg.startsWith("--config=")) opts.config = arg.slice(9);
    else if (arg === "--config") opts.config = argv[++i];
  }
  return opts;
}

async function runCli() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (!opts.out) {
    throw new Error("用法：node home/build.mjs --out <資料夾> [--manifest <sites.json>]");
  }
  const manifestFile = resolve(opts.manifest ?? join(REPO_ROOT, "sites.json"));
  const configFile = resolve(opts.config ?? join(REPO_ROOT, "site.config.json"));
  if (!existsSync(manifestFile)) {
    throw new Error(`找不到網站清單檔案：${manifestFile}`);
  }
  if (!existsSync(configFile)) {
    throw new Error(`找不到網站設定檔案：${configFile}`);
  }
  const manifest = readJson(manifestFile);
  const siteConfig = readJson(configFile);
  const outDir = resolve(opts.out);
  await buildHome({ manifest, siteConfig, outDir });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runCli().catch((error) => {
    console.error(error.message ?? error);
    process.exitCode = 1;
  });
}
