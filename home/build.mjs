import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { BIBLE_BOOKS, BOOK_GROUPS } from "../registry/bibleBooks.mjs";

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
  relatedHeading: "也寫到這卷書的跨卷主題",
  chapterUnit: " 章",
  homeLink: "回首頁",
};

const INDEX_ID = "bwz-index";
const WIDE_ID = "bwz-wide";
const ALL_ID = "bwz-all";
const WIDE_REF_BOOKS = 4;
// 書卷再多也要排得下：超過這個數目，索引籤改成一部一籤，目錄也分部排列，工具列多一個「選書卷」。
const GROUP_FROM = 9;

// 哪一頁用哪一組紙雕。還沒有紙雕的書卷先用一般的紙框，補了紙雕只要改 registry/papers.json。
const PAPERS = JSON.parse(readFileSync(join(REPO_ROOT, "registry", "papers.json"), "utf8"));

// 各網站自己的畫面（tools/capture-scenes.mjs 拍的），進站與回站的轉場也用它。
const SCENES = JSON.parse(readFileSync(join(REPO_ROOT, "registry", "scenes.json"), "utf8"));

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

function bookAnchorId(bookNum) {
  return `bwz-ia-b-${bookNum}`;
}

function sceneOf(site) {
  const scene = Object.hasOwn(SCENES, site.key) ? SCENES[site.key] : null;
  if (!scene) return null;
  const asset = (name) => (existsSync(join(ASSETS_SRC, "scenes", name)) ? `assets/scenes/${name}` : "");
  return {
    ...scene,
    film: asset(`${scene.id}.mp4`),
    poster: asset(`${scene.id}.webp`),
    still: asset(`${scene.id}-still.webp`),
    stillTall: asset(`${scene.id}-still-tall.webp`),
  };
}

// 網站一打開就要用的程式與樣式：讀者手指移到「進入」時先載，鏡頭推進的時間就不會白等。
// 開場一定會用到的大檔（模型）寫在 registry/scenes.json 的 files。該站還沒建置（例如單獨重建首頁）就略過。
function openingFiles(site, outDir) {
  const page = outDir && join(outDir, site.key, "index.html");
  if (!page || !existsSync(page)) return [];
  const html = readFileSync(page, "utf8");
  const paths = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="(\.\/[^"]+\.(?:js|css))"/g)].map((match) => match[1].slice(2));
  const models = (SCENES[site.key]?.files ?? []).filter((path) => existsSync(join(outDir, site.key, path)));
  return [...new Set([...paths, ...models])].map((path) => siteRelativeHref(site) + path);
}

// 首頁腳本要的資料：窗裡放什麼、進站時蓋什麼畫面、標題寫什麼。
function siteData(site, outDir) {
  const scene = sceneOf(site);
  const filename = coverFilename(site.cover);
  const cover = filename ? `covers/${filename}` : "";
  return {
    key: site.key,
    href: siteRelativeHref(site),
    title: scene?.title ?? site.title,
    ref: scene?.ref ?? wholeReference(site),
    tone: scene?.tone ?? "#2a1d12",
    ink: scene?.ink ?? "#fff6e2",
    film: scene?.film ?? "",
    poster: scene?.poster || scene?.still || cover,
    still: scene?.still || cover,
    stillTall: scene?.stillTall || scene?.still || cover,
    joined: Boolean(scene?.still) && scene.passage !== false,
    files: openingFiles(site, outDir),
  };
}

function wholeReference(site) {
  const covered = coverageByBook(site._chapters);
  if (site.scope === "wide") {
    const names = covered.slice(0, WIDE_REF_BOOKS).map(({ book }) => book.name).join("、");
    return covered.length > WIDE_REF_BOOKS ? `${names}等 ${covered.length} 卷` : names;
  }
  return covered
    .map(({ book }) => `${book.name} ${formatRanges(chaptersInBook(site._chapters, book.num))}${WORDS.chapterUnit}`)
    .join("、");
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
      id: bookAnchorId(book.num), num: book.num, title: book.name, count: items.length + related.length, part: book.group,
    })),
    ...(wide.length ? [{ id: WIDE_ID, title: WORDS.wideHeading, count: wide.length, part: "" }] : []),
  ];
}

// 依「摩西五經、歷史書、福音書…」分部；跨書卷主題自成一部，沒有標題。
function inParts(entries) {
  return [...BOOK_GROUPS, { id: "", name: "" }]
    .map(({ id, name }) => ({ name, entries: entries.filter((entry) => entry.part === id) }))
    .filter((part) => part.entries.length);
}

function renderContents(entries) {
  const grouped = entries.length >= GROUP_FROM;
  const list = (rows) => `<ol class="bwz-contents-list">
      ${rows.map(({ id, title, count }) => `<li><a href="#${id}" data-select>
        <span class="bwz-contents-name">${escapeHtml(title)}</span>
        <span class="bwz-contents-dots" aria-hidden="true"></span>
        <span class="bwz-contents-count">${count}<span class="bwz-contents-unit"> 個網站</span></span>
      </a></li>`).join("\n")}
    </ol>`;
  const body = grouped
    ? inParts(entries).map((part) => `${part.name ? `<h3 class="bwz-contents-part">${part.name}</h3>` : ""}${list(part.entries)}`).join("\n")
    : list(entries);
  return `<section class="bwz-folio-panel bwz-contents${grouped ? " bwz-contents-grouped" : ""}" id="${INDEX_ID}" data-panel>
    <h2 class="bwz-page-title" tabindex="-1">目錄</h2>
    <p class="bwz-contents-lead">選一卷書，看看經文裡的場景和地圖。</p>
    ${body}
    <p class="bwz-contents-foot">
      <a class="bwz-continue" href="#${INDEX_ID}" data-select hidden></a>
      <a class="bwz-contents-all" href="#${ALL_ID}" data-select>全部網站</a>
      <button type="button" class="bwz-replay-cover" data-replay-cover hidden>闔上書</button>
    </p>
  </section>`;
}

// 一個網站在書頁上的一格：站名、章數、簡介、進入按鈕。
// 沒有腳本時全部展開；有腳本時一次展開一格，右頁的窗跟著換成那一站。
// 跨卷的網站章數很長，寫在展開的內容裡（where），不擠在站名旁邊。
function renderSiteEntry(site, { reference = "", where = "" }) {
  const href = escapeHtml(siteRelativeHref(site));
  const intro = site.description?.trim();
  return `<li class="bwz-site-entry" data-site="${escapeHtml(site.key)}">
    <h3 class="bwz-site-head"><a class="bwz-site-name" href="${href}" data-pick>
      <span class="bwz-site-title">${escapeHtml(site.title)}</span>
      ${reference ? `<span class="bwz-ia-ch">${escapeHtml(reference)}</span>` : ""}
    </a></h3>
    <div class="bwz-site-more"><div class="bwz-site-body">
      ${where ? `<p class="bwz-site-where">${escapeHtml(where)}</p>` : ""}
      ${intro ? `<p class="bwz-site-intro">${escapeHtml(intro)}</p>` : ""}
      <a class="bwz-enter-site" href="${href}" data-enter>進入〈${escapeHtml(site.title)}〉</a>
    </div></div>
  </li>`;
}

function renderBookPanel(group) {
  const { book, items, related } = group;
  const range = (chapters) => `${formatRanges(chapters)}${WORDS.chapterUnit}`;
  const own = items.map(({ site, chapters }) => renderSiteEntry(site, { reference: range(chapters) }));
  const shared = related.map(({ site, chapters }) => renderSiteEntry(site, { where: `${book.name} ${range(chapters)}` }));
  return `<section class="bwz-folio-panel bwz-book-panel" id="${bookAnchorId(book.num)}" data-panel>
    <h2 class="bwz-page-title" tabindex="-1">${escapeHtml(book.name)}</h2>
    <ul class="bwz-site-list">${own.join("\n")}</ul>
    ${shared.length ? `<p class="bwz-related-title">${WORDS.relatedHeading}</p><ul class="bwz-site-list bwz-related-list">${shared.join("\n")}</ul>` : ""}
  </section>`;
}

function renderWidePanel(wide) {
  if (!wide.length) return "";
  return `<section class="bwz-folio-panel bwz-book-panel" id="${WIDE_ID}" data-panel>
    <h2 class="bwz-page-title" tabindex="-1">${WORDS.wideHeading}</h2>
    <ul class="bwz-site-list">${wide.map((site) => renderSiteEntry(site, { where: wholeReference(site) })).join("\n")}</ul>
  </section>`;
}

function allInOrder(groups, wide, sites) {
  const ordered = [...groups.flatMap(({ items }) => items.map(({ site }) => site)), ...wide, ...sites];
  return [...new Map(ordered.map((site) => [site.key, site])).values()];
}

function renderAllPanel(items) {
  return `<section class="bwz-folio-panel bwz-all-panel" id="${ALL_ID}" data-panel>
    <h2 class="bwz-page-title" tabindex="-1">全部網站</h2>
    <ul class="bwz-all-list">${items.map((site) => {
      const { poster } = siteData(site);
      return `<li><a class="bwz-all-item" href="${escapeHtml(siteRelativeHref(site))}" data-enter data-site="${escapeHtml(site.key)}">
        <span class="bwz-all-thumb">${poster ? `<img src="${escapeHtml(poster)}" alt="" loading="lazy" decoding="async" width="640" height="400">` : renderTypeCover(site)}</span>
        <span class="bwz-all-name">${escapeHtml(site.title)}</span>
        <span class="bwz-ia-ch">${escapeHtml(site.scope === "wide" ? `${coverageByBook(site._chapters).length} 卷書` : wholeReference(site))}</span>
      </a></li>`;
    }).join("\n")}</ul>
  </section>`;
}

// 書口每卷一籤，首頁依書高決定可見範圍。
function renderTabs(entries) {
  const tabs = [{ title: "目錄", id: INDEX_ID }, ...entries];
  return `<nav class="bwz-tabs" aria-label="書卷索引">
    ${tabs.map(({ title, id }) => `<a href="#${id}" data-select data-tab="${id}"><span>${escapeHtml(title)}</span></a>`).join("\n")}
  </nav>`;
}

function renderBookMenu(entries) {
  const oldBooks = entries.filter(({ num }) => num <= 39);
  const newBooks = entries.filter(({ num }) => num > 39);
  const wide = entries.find(({ id }) => id === WIDE_ID);
  const both = oldBooks.length && newBooks.length;
  const link = ({ id, title }) => `<a href="#${id}" data-select>${escapeHtml(title)}</a>`;
  const section = (books, title) => books.length ? `
      ${both ? `<p class="bwz-book-menu-heading">${title}</p>` : ""}
      <div class="bwz-book-menu-books">${books.map(link).join("\n")}</div>` : "";
  return `<details class="bwz-book-menu">
    <summary>選書卷<span aria-hidden="true"></span></summary>
    <div class="bwz-book-menu-card">
      ${section(oldBooks, "舊約")}
      ${section(newBooks, "新約")}
      ${wide ? `<div class="bwz-book-menu-wide">${link(wide)}</div>` : ""}
    </div>
  </details>`;
}

function renderToolbar(entries, wikiHome) {
  return `<header class="bwz-toolbar">
    <a class="bwz-wiki-link" href="${escapeHtml(wikiHome)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>回${WIKI_LINK_TEXT}</a>
    <a href="#${INDEX_ID}" data-select class="bwz-brand"><svg viewBox="0 0 44 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M22 9C16 4 9 5 4 7v22c6-2 13-3 18 2 5-5 12-4 18-2V7C35 5 28 4 22 9Zm0 0v22"/><path d="M1.5 30V11M42.5 30V11M1.5 30c7-2 14-2.5 20.5 3 6.5-5.5 13.5-5 20.5-3"/></svg><span>${SITE_TITLE}</span></a>
    ${renderBookMenu(entries)}
    <nav class="bwz-main-nav" aria-label="主要導覽">
      <a href="#${ALL_ID}" data-select>全部網站</a>
    </nav>
    <div class="bwz-settings">
      <button type="button" id="bwz-motion-toggle" class="bwz-motion-toggle" aria-pressed="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9c3-3 6-3 9 0s6 3 9 0M3 15c3-3 6-3 9 0s6 3 9 0"/><path class="bwz-motion-slash" d="M4 20 20 4"/></svg><span class="bwz-motion-label">動態：開</span></button>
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

// 樣式與程式還在路上時先鋪好底色、收起內容，免得先閃一下白畫面和沒有腳本時的排版。
// 程式萬一沒有載到，六秒後照沒有腳本的版面顯示。
const FIRST_PAINT = `<style>html{background:#e6d1aa}html[saved-theme="dark"]{background:#120c08}@media(prefers-color-scheme:dark){html:not([saved-theme="light"]){background:#120c08}}.bwz-js .bwz-home:not(.bwz-ready) .bwz-home-layout{visibility:hidden}</style>
<script>(function(){var c=document.documentElement.classList;c.add("bwz-js");setTimeout(function(){c.remove("bwz-js");},6000);})();</script>`;

function jsonForHtml(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

// 從網站回來時，第一格就要是那一站的畫面，所以寫在 <head> 裡，不等外部檔案。
function passageInit() {
  return readFileSync(join(HOME_DIR, "passage-init.js"), "utf8").trim();
}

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

function renderIndexHtml({ manifest, siteConfig, outDir }) {
  const base = normalizeBase(siteConfig?.base, manifest?.base);
  const wikiBase = normalizeBase(siteConfig?.wikiBase);
  const wikiHome = wikiBase ? `${wikiBase}/` : "/";
  const canonical = base ? `${base}/` : "";
  const sites = prepareSites(manifest);
  const wide = wideSites(sites);
  const groups = attachCrossReferences(axisGroups(sites), wide);
  const entries = navigationEntries(groups, wide);
  const ogImage = pickOgImage(sites, base);
  const all = allInOrder(groups, wide, sites);
  const data = {
    sites: Object.fromEntries(all.map((site) => [site.key, siteData(site, outDir)])),
    papers: Object.fromEntries([[INDEX_ID, "目錄"], [ALL_ID, "全部網站"], ...entries.map(({ id, title }) => [id, title])]
      .map(([id, title]) => [id, PAPERS.pages[title] ?? PAPERS.fallback])
      .filter(([, name]) => PAPERS.windows[name])
      .map(([id, name]) => [id, { name, window: PAPERS.windows[name] }])),
  };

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
${FIRST_PAINT}
${FONT_LINKS}
<link rel="stylesheet" href="assets/book.css">
<link rel="stylesheet" href="assets/theatre.css">
<link rel="stylesheet" href="assets/home.css">
${NO_JS_STYLE}
<script id="bwz-data" type="application/json">${jsonForHtml(data)}</script>
<script>${passageInit()}</script>
<script defer src="assets/book-motion.js"></script>
<script defer src="assets/theatre.js"></script>
<script defer src="assets/passage.js"></script>
<script defer src="assets/home.js"></script>
</head>
<body class="bwz-home">
<a class="bwz-skip-link" href="#main">${WORDS.skipLink}</a>
<div class="bwz-home-layout">
  ${renderToolbar(entries, wikiHome)}
  <main id="main" tabindex="-1">
    <div class="bwz-book-stage">
      <div class="bwz-book" id="bwz-book" data-view="index" data-motion="on">
        ${renderTabs(entries)}
        <div class="bwz-book-cover">
          <div class="bwz-cover-content"><h1>${SITE_TITLE}</h1>
            <button type="button" data-open-book>翻開聖經</button>
          </div>
        </div>
        <div class="bwz-book-spread">
          <section class="bwz-book-page bwz-book-page-left" id="bwz-page-left">
            ${renderContents(entries)}
            ${groups.map(renderBookPanel).join("\n")}
            ${renderWidePanel(wide)}
            ${renderAllPanel(all)}
          </section>
          <section class="bwz-book-page bwz-book-page-right" id="bwz-page-right" aria-label="網站畫面">
            <div class="bwz-theatre-slot"></div>
          </section>
        </div>
        <nav class="bwz-page-navigation" aria-label="前後翻頁" hidden>
          <a href="#${INDEX_ID}" data-select data-prev></a>
          <a href="#${INDEX_ID}" data-select data-next></a>
        </nav>
        <div class="bwz-book-turn" aria-hidden="true"></div>
      </div>
    </div>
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
  writeFileSync(join(outDir, "index.html"), renderIndexHtml({ manifest, siteConfig, outDir }), "utf8");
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
