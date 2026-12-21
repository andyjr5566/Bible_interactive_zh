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
  wideHeading: "貫穿好幾卷書",
  axisHeading: "依聖經順序",
  railLabel: "跳到書卷",
  coverageLabel: "涵蓋的書卷",
  legend: "數字是涵蓋的章數",
  chapterUnit: " 章",
  homeLink: "回首頁",
};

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
  const badge = site.type ? `<span class="bwz-ia-type">${escapeHtml(site.type)}</span>` : "";
  return `${inner}${badge}`;
}

function renderCoverageCells(site) {
  const books = coverageByBook(site._chapters);
  if (!books.length) return "";
  const cells = books
    .map(
      ({ book, count }) =>
        `<span class="bwz-ia-cell" role="listitem"><span class="bwz-ia-cell-b">${escapeHtml(book.short)}</span><span class="bwz-ia-cell-n">${count}</span></span>`,
    )
    .join("");
  return `<div class="bwz-ia-cells" role="list" aria-label="${WORDS.coverageLabel}">${cells}</div><div class="bwz-ia-legend">${WORDS.legend}</div>`;
}

function renderFrame(site, { wide = false } = {}) {
  const href = siteRelativeHref(site);
  const desc = site.description?.trim()
    ? `<div class="bwz-ia-desc">${escapeHtml(site.description.trim())}</div>`
    : "";
  const coverage = wide ? renderCoverageCells(site) : "";
  return `<article class="bwz-ia-frame">
  <a class="bwz-ia-art" href="${escapeHtml(href)}" tabindex="-1" aria-hidden="true">${renderCoverArt(site)}</a>
  <div class="bwz-ia-plaque">
    <h3 class="bwz-ia-title"><a href="${escapeHtml(href)}">${escapeHtml(site.title)}</a></h3>
    ${desc}${coverage}
  </div>
</article>`;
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

function renderRail(groups) {
  const chips = groups
    .map(
      ({ book }) =>
        `<li><a class="bwz-ia-rail-chip" href="#${bookAnchorId(book.num)}" aria-label="${escapeHtml(book.name)}" title="${escapeHtml(book.name)}" data-book="${book.num}"><span class="bwz-ia-rail-s" aria-hidden="true">${escapeHtml(book.short)}</span><span class="bwz-ia-rail-f" aria-hidden="true">${escapeHtml(book.name)}</span></a></li>`,
    )
    .join("");
  return `<nav class="bwz-ia-rail" aria-label="${WORDS.railLabel}"><ol>${chips}</ol></nav>`;
}

function renderAxis(groups, wikiBase) {
  if (!groups.length) return "";
  const items = [];
  let stopIndex = 0;
  for (const group of groups) {
    items.push(
      `<li class="bwz-ia-book" id="${bookAnchorId(group.book.num)}"><span class="bwz-ia-book-name">${escapeHtml(group.book.name)}</span></li>`,
    );
    for (const item of group.items) {
      const side = stopIndex % 2 === 0 ? "bwz-ia-l" : "bwz-ia-r";
      items.push(
        `<li class="bwz-ia-stop ${side}">${renderChapterMarker(group.book, item.chapters, item.site, wikiBase)}${renderFrame(item.site)}</li>`,
      );
      stopIndex += 1;
    }
  }
  return `<div class="bwz-ia-scroll">
  ${renderRail(groups)}
  <span class="bwz-ia-rod" aria-hidden="true"></span>
  <ol class="bwz-ia-axis">${items.join("\n")}</ol>
  <span class="bwz-ia-rod" aria-hidden="true"></span>
</div>`;
}

function renderHallHeading(title) {
  return `<h2 class="bwz-ia-hall" id="${escapeHtml(title)}"><span>${escapeHtml(title)}</span></h2>`;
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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@400;700&family=Noto+Sans+TC:wght@500;600;700&display=swap">`;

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
  const groups = axisGroups(sites);
  const ogImage = pickOgImage(sites, base);

  const wideSection = wide.length
    ? `${renderHallHeading(WORDS.wideHeading)}\n<div class="bwz-ia-wall">${wide.map((site) => renderFrame(site, { wide: true })).join("\n")}</div>`
    : "";
  const axisSection = groups.length
    ? `${renderHallHeading(WORDS.axisHeading)}\n${renderAxis(groups, wikiBase)}`
    : "";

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
<link rel="stylesheet" href="assets/home.css">
${NO_JS_STYLE}
<script defer src="assets/home.js"></script>
</head>
<body>
<a class="bwz-skip-link" href="#main">${WORDS.skipLink}</a>
<div class="bwz-page">
  <header class="bwz-header">
    <div class="bwz-topbar">
      <a class="bwz-wiki-link" href="${escapeHtml(wikiHome)}"><span aria-hidden="true">←</span> ${WIKI_LINK_TEXT}</a>
      ${renderThemeToggleButton()}
    </div>
    <div class="bwz-masthead">
      <h1 class="bwz-site-title">${SITE_TITLE}</h1>
      <p class="bwz-ia-intro">${SITE_INTRO}</p>
    </div>
  </header>
  <main id="main" tabindex="-1">
    <div class="bwz-ia-hub">
      ${wideSection}
      ${axisSection}
    </div>
  </main>
  <footer class="bwz-footer">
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
