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

    const wikiLinks = html.match(
      /href="https:\/\/andyjr5566\.github\.io\/Bible_wiki_zh_website\/"/g,
    );
    assert.equal(wikiLinks?.length, 2, "頁首與頁尾都應有連回知識庫的連結");
    assert.ok(html.includes("聖經研讀知識庫"));
    assert.ok(!html.includes("target=\"_blank\""), "首頁網站連結應在同一分頁開啟");
    assert.ok(!html.includes("會開新分頁"), "介紹文字不可再寫會開新分頁");
  });
});

test("封面、網站相對網址與圖片屬性正確", async () => {
  await withTempDir(async (outDir) => {
    await buildHome({ manifest: fixture, siteConfig, outDir });
    const html = readFileSync(join(outDir, "index.html"), "utf8");

    assert.match(
      html,
      /<img src="covers\/%E5%89%B5%E4%B8%96%E8%A8%98-%E7%AC%AC6%E7%AB%A0\.webp" alt="" loading="lazy" decoding="async" width="640" height="400">/,
    );
    assert.match(
      html,
      /href="%E5%89%B5%E4%B8%96%E8%A8%98\/%E7%AC%AC6%E7%AB%A0\/"/,
    );
    assert.ok(!html.includes('src="https://'), "封面圖應使用相對網址 covers/...");
    assert.ok(!html.includes("/dist/index.html"), "網站連結不可包含 /dist/index.html");
  });
});

test("貫穿好幾卷書、依聖經順序與 readAt 連結邏輯", async () => {
  await withTempDir(async (outDir) => {
    const customManifest = structuredClone(fixture);
    const lev1 = customManifest.sites.find((s) => s.key === "利未記/第1章");
    lev1.readAt = {};

    await buildHome({ manifest: customManifest, siteConfig, outDir });
    const html = readFileSync(join(outDir, "index.html"), "utf8");

    const lawIdx = html.indexOf("摩西五經的律法");
    const geneIdx = html.indexOf("從亞當到耶穌");
    const feastIdx = html.indexOf("耶和華的節期");
    assert.ok(lawIdx > 0 && lawIdx < geneIdx && geneIdx < feastIdx, "跨卷網站依首章順序排列");

    assert.match(
      html,
      /<a class="bwz-ia-ch" href="https:\/\/andyjr5566\.github\.io\/Bible_wiki_zh_website\/01-%E5%89%B5%E4%B8%96%E8%A8%98\/%E7%AC%AC6%E7%AB%A0">創世記 6–9 章<\/a>/,
    );
    assert.match(
      html,
      /<span class="bwz-ia-ch">利未記 1–9 章<\/span>/,
      "readAt 沒有該書卷時只顯示文字，不可加連結",
    );

    const railLinks = [...html.matchAll(/href="#bwz-ia-b-(\d+)"/g)].map((m) => Number(m[1]));
    assert.deepEqual(railLinks, [1, 2, 3, 4, 6]);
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

test("無 JS、localStorage 受限、readAt 邊界與 44px 觸控目標", async () => {
  await withTempDir(async (outDir) => {
    const customManifest = structuredClone(fixture);
    const gen6 = customManifest.sites.find((s) => s.key === "創世記/第6章");
    gen6.readAt = { 創世記: 999 };
    const ex25 = customManifest.sites.find((s) => s.key === "出埃及記/第25章");
    ex25.readAt = Object.create({ 出埃及記: 25 });

    await buildHome({ manifest: customManifest, siteConfig, outDir });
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
    assert.match(js, /manualTheme/);

    assert.match(html, /<span class="bwz-ia-ch">創世記 6–9 章<\/span>/, "超出書卷章數的 readAt 不可產生連結");
    assert.match(html, /<span class="bwz-ia-ch">出埃及記 25–27 章<\/span>/, "繼承屬性不可當作 readAt");

    assert.match(css, /\.bwz-ia-rail-all\s*\{[^}]*min-height:\s*2\.75rem;/);
    assert.match(css, /\.bwz-ia-rail-chip\s*\{[^}]*min-width:\s*2\.75rem;\s*min-height:\s*2\.75rem;/);
    assert.match(css, /\.bwz-ia-ch\s*\{[^}]*min-height:\s*44px;/);
    assert.ok(!css.includes("--gray:"), "不可保留未使用的 --gray 變數");
    assert.ok(!css.includes("--bwz-ia-top"), "不可保留未使用的 --bwz-ia-top 變數");

    assert.ok(buildSrc.includes('join(REPO_ROOT, "sites.json")'), "正式 CLI 預設應讀根目錄 sites.json");
    assert.ok(!buildSrc.includes("fixture.json"), "home/build.mjs 不可引用 fixture.json");
  });
});

test("40 卷書時書卷列與錨點完整產生", async () => {
  await withTempDir(async (outDir) => {
    const { BIBLE_BOOKS } = await import("../registry/bibleBooks.mjs");
    const manifest40 = {
      version: 1,
      base: siteConfig.base,
      sites: BIBLE_BOOKS.slice(0, 40).map((book) => ({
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
    await buildHome({ manifest: manifest40, siteConfig, outDir });
    const html = readFileSync(join(outDir, "index.html"), "utf8");
    const railIds = [...html.matchAll(/href="#(bwz-ia-b-\d+)"/g)].map((m) => m[1]);
    assert.equal(railIds.length, 40);
    for (const id of railIds) {
      assert.ok(html.includes(`id="${id}"`), `缺少書卷錨點 ${id}`);
    }
  });
});
