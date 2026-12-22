import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildHome } from "../home/build.mjs";

const REPO_ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const FIXTURE_PATH = join(REPO_ROOT, "home", "fixture.json");
const CONFIG_PATH = join(REPO_ROOT, "site.config.json");

const fixture = JSON.parse(readFileSync(FIXTURE_PATH, "utf8"));
const siteConfig = JSON.parse(readFileSync(CONFIG_PATH, "utf8"));

async function withTempDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), "bwz-home-test-"));
  try {
    return await fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("buildHome 產生 index.html、404.html 與 assets/", async () => {
  await withTempDir(async (outDir) => {
    await buildHome({ manifest: fixture, siteConfig, outDir });

    for (const rel of [
      "index.html",
      "404.html",
      "assets/home.css",
      "assets/home.js",
      "assets/theatre.css",
      "assets/theatre.js",
      "assets/passage.js",
      "assets/parchment.webp",
      "assets/dark_parchment.webp",
      "assets/icon.png",
    ]) {
      assert.ok(existsSync(join(outDir, rel)), `缺少輸出檔 ${rel}`);
    }

    const html = readFileSync(join(outDir, "index.html"), "utf8");
    assert.match(html, /<title>聖經互動網站<\/title>/);
    assert.match(html, /<meta name="description" content="方舟有多大？/);
    assert.match(
      html,
      /<link rel="canonical" href="https:\/\/andyjr5566\.github\.io\/Bible_interactive_zh\/">/,
    );
    assert.match(html, /<meta property="og:title" content="聖經互動網站">/);
    assert.match(html, /<meta property="og:description" content="方舟有多大？/);
    assert.match(
      html,
      /<meta property="og:image" content="https:\/\/andyjr5566\.github\.io\/Bible_interactive_zh\/covers\/[^"]+\.webp">/,
    );
    assert.match(html, /<link rel="icon" type="image\/png" href="assets\/icon\.png">/);
    assert.match(html, /class="bwz-skip-link" href="#main"/);
    assert.match(html, /<main id="main" tabindex="-1">/);
    assert.match(html, /<body class="bwz-home">/);
    assert.match(html, /<link rel="stylesheet" href="assets\/book.css">/);
    assert.match(html, /<script defer src="assets\/book-motion.js"><\/script>/);
    assert.match(html, /data-open-book>翻開聖經<\/button>/);
    assert.equal([...html.matchAll(/data-open-book/g)].length, 1, "封面只有一顆翻開按鈕");
    assert.match(html, /data-replay-cover hidden>闔上書<\/button>/);

    const wikiLinks = html.match(
      /href="https:\/\/andyjr5566\.github\.io\/Bible_wiki_zh_website\/"/g,
    );
    assert.equal(wikiLinks?.length, 2, "頁首與頁尾都應有連回知識庫的連結");
    assert.equal(html.match(/href="https:\/\/andyjr5566\.github\.io\/Bible_wiki_zh_website\/[^"]/g), null, "首頁不放連到知識庫章節頁的連結");
    assert.ok(html.includes("聖經研讀知識庫"));
    assert.ok(!html.includes("target=\"_blank\""), "首頁網站連結應在同一分頁開啟");
    assert.ok(!html.includes("會開新分頁"), "介紹文字不可再寫會開新分頁");
  });
});

test("還沒拍場景畫面的新網站先用封面圖，網址都是相對的", async () => {
  await withTempDir(async (outDir) => {
    const manifest = structuredClone(fixture);
    const site = manifest.sites.find((s) => s.key === "創世記/第6章");
    Object.assign(site, { key: "創世記/第3章", chapters: ["創世記/第3章"] });
    await buildHome({ manifest, siteConfig, outDir });
    const html = readFileSync(join(outDir, "index.html"), "utf8");

    assert.match(
      html,
      /<img src="covers\/%E5%89%B5%E4%B8%96%E8%A8%98-%E7%AC%AC6%E7%AB%A0\.webp" alt="" loading="lazy" decoding="async" width="640" height="400">/,
    );
    assert.match(html, /href="%E5%89%B5%E4%B8%96%E8%A8%98\/%E7%AC%AC3%E7%AB%A0\/"/);
    const data = JSON.parse(html.match(/<script id="bwz-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(data.sites["創世記/第3章"].joined, false, "沒有定格就直接進站，不接轉場");
    assert.match(data.sites["創世記/第3章"].still, /^covers\//);
    assert.ok(!html.includes('src="https://'), "圖片應使用相對網址");
    assert.ok(!html.includes("/dist/index.html"), "網站連結不可包含 /dist/index.html");
  });
});

test("依聖經順序與跨卷主題排列，章數只當文字", async () => {
  await withTempDir(async (outDir) => {
    await buildHome({ manifest: fixture, siteConfig, outDir });
    const html = readFileSync(join(outDir, "index.html"), "utf8");
    const panel = (id) => html.match(new RegExp(`<section class="bwz-folio-panel[^"]*" id="${id}"[\\s\\S]*?</section>`))?.[0];

    const widePanel = panel("bwz-wide");
    assert.ok(widePanel);
    const lawIdx = widePanel.indexOf("摩西五經的律法");
    const geneIdx = widePanel.indexOf("從亞當到耶穌");
    const feastIdx = widePanel.indexOf("耶和華的節期");
    assert.ok(lawIdx > 0 && lawIdx < geneIdx && geneIdx < feastIdx, "跨卷網站依首章順序排列");

    const contents = html.match(/<ol class="bwz-contents-list">[\s\S]*?<\/ol>/)?.[0];
    const railLinks = [...contents.matchAll(/href="#bwz-ia-b-(\d+)"/g)].map((m) => Number(m[1]));
    assert.deepEqual(railLinks, [1, 2, 3, 4, 6]);
    const tabs = html.match(/<nav class="bwz-tabs[^>]*>[\s\S]*?<\/nav>/)?.[0];
    assert.deepEqual([...tabs.matchAll(/data-tab="([^"]+)"/g)].map((m) => m[1]),
      ["bwz-index", "bwz-ia-b-1", "bwz-ia-b-2", "bwz-ia-b-3", "bwz-ia-b-4", "bwz-ia-b-6", "bwz-wide"]);

    const menu = html.match(/<details class="bwz-book-menu">[\s\S]*?<\/details>/)?.[0];
    assert.match(menu, /<summary>選書卷/);
    assert.deepEqual([...menu.matchAll(/href="#([^"]+)" data-select/g)].map((m) => m[1]),
      [...railLinks.map((num) => `bwz-ia-b-${num}`), "bwz-wide"]);
    assert.doesNotMatch(menu, /bwz-book-menu-heading/);
    assert.doesNotMatch(html, /<input[^>]*type="range"/);
    const groups = railLinks.map((num) => panel(`bwz-ia-b-${num}`));
    assert.deepEqual(groups.map((group) => [...group.matchAll(/class="bwz-site-name"/g)].length), [3, 4, 4, 4, 2]);
    assert.doesNotMatch(html, /id="bwz-ia-b-5"/, "僅跨書卷主題涵蓋的書卷不新增獨立頁");
    assert.match(groups[0], /<span class="bwz-ia-ch">6–9 章<\/span>/);
    assert.match(groups[0], /從亞當到耶穌/);
    assert.doesNotMatch(groups[0], /耶和華的節期/);
    assert.match(groups[1], /耶和華的節期/);
    assert.doesNotMatch(groups[4], /摩西五經的律法|耶和華的節期|從亞當到耶穌/);
    for (const group of groups) {
      assert.equal([...group.matchAll(/data-pick/g)].length, [...group.matchAll(/data-enter>進入〈/g)].length, "每一站都有進入按鈕");
    }

    const allPanel = panel("bwz-all");
    const directLinks = [...allPanel.matchAll(/class="bwz-all-item" href="([^"]+)" data-enter/g)].map((m) => m[1]);
    assert.equal(directLinks.length, 11);
    assert.equal(new Set(directLinks).size, 11);
    assert.equal([...html.matchAll(/<section[^>]*data-panel[^>]*hidden/g)].length, 0, "無腳本仍提供完整目錄與網站入口");
  });
});

test("窗裡的畫面、進站定格與紙雕都有檔案", async () => {
  await withTempDir(async (outDir) => {
    await buildHome({ manifest: JSON.parse(readFileSync(join(REPO_ROOT, "sites.json"), "utf8")), siteConfig, outDir });
    const html = readFileSync(join(outDir, "index.html"), "utf8");
    const data = JSON.parse(html.match(/<script id="bwz-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
    for (const site of Object.values(data.sites)) {
      for (const field of ["film", "poster", "still", "stillTall"]) {
        if (site[field].startsWith("assets/")) assert.ok(existsSync(join(outDir, site[field])), `${site.title} 缺少 ${site[field]}`);
      }
      assert.ok(site.poster, `${site.title} 沒有畫面可以放進窗裡`);
      assert.ok(site.ref);
    }
    for (const paper of Object.values(data.papers)) {
      assert.equal(paper.window.length, 4);
      for (const part of ["frame", "front", "window"]) assert.ok(existsSync(join(outDir, `assets/scenes/${paper.name}-${part}.webp`)), `缺少紙雕 ${paper.name}-${part}`);
    }
    assert.ok(data.papers["bwz-ia-b-1"] && data.papers["bwz-ia-b-4"] && data.papers["bwz-index"]);
  });
});

test("無封面網站使用書法備用封面且輸出做 HTML 跳脫", async () => {
  await withTempDir(async (outDir) => {
    const customManifest = {
      version: 1,
      base: "https://andyjr5566.github.io/Bible_interactive_zh",
      sites: [
        {
          key: "創世記/第1章",
          title: '測試 <script>"標題"</script>',
          description: "說明 & 細節",
          type: "場景",
          scope: "narrow",
          tocOnly: false,
          chapters: ["創世記/第1章"],
          url: "https://andyjr5566.github.io/Bible_interactive_zh/%E5%89%B5%E4%B8%96%E8%A8%98/%E7%AC%AC1%E7%AB%A0/",
          readAt: {},
        },
      ],
    };
    await buildHome({ manifest: customManifest, siteConfig, outDir });
    const html = readFileSync(join(outDir, "index.html"), "utf8");

    assert.ok(!html.includes("<script>\"標題\"</script>"));
    assert.ok(html.includes("&lt;script&gt;&quot;標題&quot;&lt;/script&gt;"));
    assert.ok(html.includes("說明 &amp; 細節"));
    assert.match(html, /class="bwz-ia-tcover"/);
    assert.ok(!html.includes('property="og:image"'));
  });
});

test("404.html 與深淺色／減少動態支援完整", async () => {
  await withTempDir(async (outDir) => {
    await buildHome({ manifest: fixture, siteConfig, outDir });
    const notFound = readFileSync(join(outDir, "404.html"), "utf8");
    const css = readFileSync(join(outDir, "assets/home.css"), "utf8");
    const bookCss = readFileSync(join(outDir, "assets/book.css"), "utf8");
    const js = readFileSync(join(outDir, "assets/home.js"), "utf8");

    assert.match(notFound, /找不到這個網頁/);
    assert.match(notFound, /href="\/Bible_interactive_zh\/"/);
    assert.match(notFound, /回首頁/);
    assert.match(notFound, /聖經研讀知識庫/);
    assert.match(notFound, /<meta name="robots" content="noindex">/);
    assert.match(notFound, /href="\/Bible_interactive_zh\/assets\/home\.css"/);

    assert.match(css, /prefers-color-scheme:\s*dark/);
    assert.match(css, /prefers-reduced-motion:\s*reduce/);
    assert.match(css, /parchment\.webp/);
    assert.match(css, /dark_parchment\.webp/);
    assert.doesNotMatch(bookCss, /\bradial-gradient\([^;]*?\bat(?=[+-]?(?:\d|\.\d))/, "徑向漸層的 at 與座標之間須有空白，避免整組書頁背景失效");
    assert.match(js, /bible-interactive:theme/);
  });
});

test("支援直接以 CLI 執行 node home/build.mjs --out", () => {
  withTempDir((outDir) => {
    execFileSync(
      process.execPath,
      [
        join(REPO_ROOT, "home", "build.mjs"),
        "--out",
        outDir,
        "--manifest",
        FIXTURE_PATH,
        "--config",
        CONFIG_PATH,
      ],
      { stdio: "pipe" },
    );
    assert.ok(existsSync(join(outDir, "index.html")));
    assert.ok(existsSync(join(outDir, "404.html")));
    assert.ok(existsSync(join(outDir, "assets", "home.css")));
  });
});

test("無 JS、localStorage 受限與 44px 觸控目標", async () => {
  await withTempDir(async (outDir) => {
    await buildHome({ manifest: fixture, siteConfig, outDir });
    const html = readFileSync(join(outDir, "index.html"), "utf8");
    const notFound = readFileSync(join(outDir, "404.html"), "utf8");
    const css = readFileSync(join(outDir, "assets/home.css"), "utf8");
    const js = readFileSync(join(outDir, "assets/home.js"), "utf8");
    const buildSrc = readFileSync(join(REPO_ROOT, "home", "build.mjs"), "utf8");

    assert.match(html, /<noscript><style>\.bwz-theme-toggle\{display:none\}<\/style><\/noscript>/);
    assert.match(notFound, /<noscript><style>\.bwz-theme-toggle\{display:none\}<\/style><\/noscript>/);
    assert.ok(
      html.indexOf("assets/home.css") < html.indexOf("<noscript>"),
      "index.html 的 <noscript> 樣式應在 home.css 之後以覆蓋按鈕顯示",
    );
    assert.ok(
      notFound.indexOf("assets/home.css") < notFound.indexOf("<noscript>"),
      "404.html 的 <noscript> 樣式應在 home.css 之後以覆蓋按鈕顯示",
    );
    assert.match(html, /class="bwz-theme-label bwz-theme-label-dark">深色模式</);
    assert.match(html, /class="bwz-theme-label bwz-theme-label-light">淺色模式</);
    assert.match(
      html,
      /var t=null;try\{t=localStorage\.getItem\("bible-interactive:theme"\);\}catch\(e\)\{\}/,
    );
    assert.match(js, /try \{ return window\[store\]\.getItem\(key\); \} catch/);

    assert.match(css, /\.bwz-main-nav > a,[\s\S]*?min-height:\s*44px;/);
    assert.match(css, /\.bwz-contents-list a\s*\{[^}]*min-height:\s*60px;/);
    assert.match(css, /\.bwz-site-name\s*\{[^}]*min-height:\s*44px;/);
    assert.match(css, /\.bwz-enter-site\s*\{[^}]*min-height:\s*48px;/);
    assert.ok(!css.includes("--gray:"), "不可保留未使用的 --gray 變數");
    assert.ok(!css.includes("--bwz-ia-top"), "不可保留未使用的 --bwz-ia-top 變數");

    assert.ok(buildSrc.includes('join(REPO_ROOT, "sites.json")'), "正式 CLI 預設應讀根目錄 sites.json");
    assert.ok(!buildSrc.includes("fixture.json"), "home/build.mjs 不可引用 fixture.json");
  });
});

test("66 卷書時目錄分部、每卷一籤、選書卷選單與錨點完整", async () => {
  await withTempDir(async (outDir) => {
    const { BIBLE_BOOKS, BOOK_GROUPS } = await import("../registry/bibleBooks.mjs");
    const manifest66 = {
      version: 1,
      base: siteConfig.base,
      sites: BIBLE_BOOKS.map((book) => ({
        key: `${book.name}/第1章`,
        title: `${book.name}導覽`,
        description: `${book.name}測試`,
        type: "場景導覽",
        scope: "narrow",
        tocOnly: false,
        chapters: [`${book.name}/第1章`],
        url: `${siteConfig.base}/${encodeURIComponent(book.name)}/${encodeURIComponent("第1章")}/`,
        readAt: { [book.name]: 1 },
      })),
    };
    manifest66.sites.push(...fixture.sites.filter((site) => site.scope === "wide"));
    await buildHome({ manifest: manifest66, siteConfig, outDir });
    const html = readFileSync(join(outDir, "index.html"), "utf8");
    const contents = html.match(/<section class="bwz-folio-panel bwz-contents bwz-contents-grouped"[\s\S]*?<\/section>/)?.[0];
    const railIds = [...contents.matchAll(/<li><a href="#(bwz-ia-b-\d+)"/g)].map((m) => m[1]);
    assert.deepEqual([...contents.matchAll(/class="bwz-contents-part">([^<]+)/g)].map((m) => m[1]), BOOK_GROUPS.map((group) => group.name));
    const tabs = html.match(/<nav class="bwz-tabs[^>]*>[\s\S]*?<\/nav>/)?.[0];
    assert.deepEqual([...tabs.matchAll(/data-tab="([^"]+)"/g)].map((m) => m[1]), ["bwz-index", ...railIds, "bwz-wide"]);
    const menu = html.match(/<details class="bwz-book-menu">[\s\S]*?<\/details>/)?.[0];
    assert.match(menu, /<summary>選書卷/);
    assert.deepEqual([...menu.matchAll(/class="bwz-book-menu-heading">([^<]+)/g)].map((m) => m[1]), ["舊約", "新約"]);
    assert.deepEqual([...menu.matchAll(/href="#([^"]+)" data-select>([^<]+)/g)].map((m) => [m[1], m[2]]),
      [...BIBLE_BOOKS.map((book) => [`bwz-ia-b-${book.num}`, book.name]), ["bwz-wide", "跨書卷主題"]]);
    assert.doesNotMatch(html, /<input[^>]*type="range"/);
    assert.equal(railIds.length, 66);
    assert.ok(html.includes('id="bwz-wide"'));
    for (const id of railIds) {
      assert.ok(html.includes(`id="${id}"`), `缺少書卷錨點 ${id}`);
    }
  });
});
