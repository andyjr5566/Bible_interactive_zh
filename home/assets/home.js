"use strict";

// 書卷、網站與網址都在 HTML 裡；腳本負責翻頁、選站、進出網站的鏡頭。
(function () {
  const THEME = "bible-interactive:theme";
  const MOTION = "bible-interactive:motion";
  const VISITED = "bible-interactive:opened";
  const RECENT = "bible-interactive:recent-folio";
  const RETURN = "bible-interactive:return-folio";
  const INDEX = "bwz-index";
  const ALL = "bwz-all";
  const COVER_WAIT = 1100;

  function read(store, key) {
    try { return window[store].getItem(key); } catch { return null; }
  }
  function write(store, key, value) {
    try { window[store].setItem(key, value); } catch {}
  }
  function remove(store, key) {
    try { window[store].removeItem(key); } catch {}
  }

  function setupTheme() {
    const button = document.getElementById("bwz-theme-toggle");
    if (!button) return;
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const saved = read("localStorage", THEME);
    if (saved === "dark" || saved === "light") root.setAttribute("saved-theme", saved);
    const theme = () => root.getAttribute("saved-theme") || (media.matches ? "dark" : "light");
    function sync() {
      const dark = theme() === "dark";
      button.setAttribute("aria-pressed", String(dark));
      button.setAttribute("aria-label", dark ? "切換為淺色模式" : "切換為深色模式");
    }
    sync();
    button.addEventListener("click", () => {
      const next = theme() === "dark" ? "light" : "dark";
      const apply = () => { root.setAttribute("saved-theme", next); sync(); };
      write("localStorage", THEME, next);
      if (document.startViewTransition && read("localStorage", MOTION) !== "off") document.startViewTransition(apply);
      else apply();
    });
    media.addEventListener?.("change", sync);
  }

  function setupBook() {
    const book = document.getElementById("bwz-book");
    if (!book) return;
    const data = JSON.parse(document.getElementById("bwz-data").textContent);
    const panels = Array.from(book.querySelectorAll("[data-panel]"));
    const panelById = new Map(panels.map((panel) => [panel.id, panel]));
    if (!panelById.has(INDEX)) return;
    const slot = book.querySelector(".bwz-theatre-slot");
    const navigation = document.querySelector(".bwz-page-navigation");
    const motionButton = document.getElementById("bwz-motion-toggle");
    const cover = book.querySelector(".bwz-book-cover");
    const spread = book.querySelector(".bwz-book-spread");
    const tabs = Array.from(book.querySelectorAll("[data-tab]"));
    const sequence = panels.filter((panel) => panel.id !== ALL);
    // 目錄的窗先放一張總圖，指到哪一卷就換成那一卷的畫面
    const overview = { key: "", title: "", tone: "#d9b878", poster: "assets/folio-art/index.webp", film: "" };
    const picked = new Map();
    let motion = read("localStorage", MOTION) !== "off";
    let active = INDEX;
    let requested = INDEX;
    let theatre = null;
    let timer = null;
    let turnNumber = 0;
    let openingFromCover = false;

    // 索引籤排成一橫條時：還有沒露出來的，那一端就淡掉，看得出可以滑
    const strip = tabs[0]?.parentElement;
    function updateStrip() {
      strip.classList.toggle("has-before", strip.scrollLeft > 6);
      strip.classList.toggle("has-after", strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 6);
    }
    strip?.addEventListener("scroll", updateStrip, { passive: true });


    const siteOf = (key) => data.sites[key];
    const title = (id) => panelById.get(id)?.querySelector("h2")?.textContent || "";
    const entriesOf = (panel) => Array.from(panel.querySelectorAll(".bwz-site-entry"));

    function updateMotion() {
      book.dataset.motion = motion ? "on" : "off";
      const join = document.getElementById("bwz-page-join");
      if (join) join.disabled = !motion;
      motionButton.querySelector(".bwz-motion-label").textContent = motion ? "動態：開" : "動態：關";
      motionButton.setAttribute("aria-pressed", String(motion));
      motionButton.setAttribute("aria-label", motion ? "動態已開啟，按一下關閉" : "動態已關閉，按一下開啟");
      book.querySelector("[data-replay-cover]").hidden = !motion;
    }

    function hashTarget() {
      let hash = location.hash.slice(1);
      try { hash = decodeURIComponent(hash); } catch {}
      if (hash === "貫穿好幾卷書" && panelById.has("bwz-wide")) return "bwz-wide";
      if (hash === "依聖經順序") return INDEX;
      return panelById.has(hash) ? hash : null;
    }

    function updateContinue() {
      const link = book.querySelector(".bwz-continue");
      const recent = read("localStorage", RECENT);
      const valid = panelById.has(recent) && recent !== INDEX && recent !== ALL;
      link.hidden = !valid;
      if (valid) {
        link.href = "#" + recent;
        link.textContent = "上次看到" + title(recent) + "，接著看";
      }
    }

    // 選一站：左頁展開那一格，右頁的窗換成那一站的畫面
    function pick(panel, key, { focus = false } = {}) {
      const entries = entriesOf(panel);
      const chosen = entries.find((entry) => entry.dataset.site === key) || entries[0];
      if (!chosen) return;
      picked.set(panel.id, chosen.dataset.site);
      entries.forEach((entry) => {
        const on = entry === chosen;
        entry.classList.toggle("is-picked", on);
        entry.querySelector("[data-pick]").setAttribute("aria-expanded", String(on));
        entry.querySelector(".bwz-site-more").inert = !on;
      });
      if (panel.id === active || panel.id === requested) theatre?.show(siteOf(chosen.dataset.site));
      if (focus) chosen.querySelector("[data-pick]").focus({ preventScroll: true });
      warm(chosen.dataset.site);
    }

    // 進站要用的定格先載好，按下去才不用等
    const warmed = new Set();
    function warm(key) {
      const site = siteOf(key);
      if (!site || warmed.has(key)) return;
      warmed.add(key);
      new Image().src = window.innerWidth / window.innerHeight < 0.75 ? site.stillTall : site.still;
    }
    function prefetch(key) {
      const site = siteOf(key);
      if (!site || warmed.has("page:" + key)) return;
      warmed.add("page:" + key);
      [site.href, ...site.files].forEach((href) => {
        const link = document.createElement("link");
        link.rel = "prefetch";
        link.href = href;
        document.head.append(link);
      });
    }

    function siteForPanel(panel) {
      const first = entriesOf(panel)[0];
      return first ? siteOf(picked.get(panel.id) || first.dataset.site) : overview;
    }

    function renderTheatre(panel, folded) {
      theatre?.destroy();
      theatre = window.BWZTheatre.create({ paper: data.papers[panel.id], site: siteForPanel(panel), motion });
      if (folded) theatre.el.classList.add("is-folded");
      slot.replaceChildren(theatre.el);
    }

    const narrow = window.matchMedia("(max-width: 1000px)");
    const gaps = ["left", "right"].map((side) => {
      const gap = document.createElement("span");
      gap.className = "bwz-tab-gap";
      gap.dataset.side = side;
      gap.textContent = "⋮";
      gap.setAttribute("aria-hidden", "true");
      gap.hidden = true;
      strip.append(gap);
      return gap;
    });

    // 換邊時先收進書口，再從另一側伸出；同側的籤從原位置滑到新位置。
    function moveTab(tab, old, side) {
      const now = tab.getBoundingClientRect();
      const away = (where) => ({ transform: `translateX(${where === "left" ? 60 : -60}%)`, opacity: 0 });
      const still = { transform: "none", opacity: 1 };
      if (!old || old.side !== side) {
        tab.animate([away(side), still], { duration: 300, easing: "ease-out" });
      } else {
        tab.animate([{ transform: `translate(${old.rect.left - now.left}px, ${old.rect.top - now.top}px)` }, still],
          { duration: 300, easing: "ease-out" });
      }
    }

    function layoutTabs(id, animate = false) {
      const at = Math.max(0, tabs.findIndex((tab) => tab.dataset.tab === id));
      const old = new Map();
      strip.querySelectorAll(".bwz-tab-ghost").forEach((ghost) => ghost.remove());
      tabs.forEach((tab) => {
        if (!tab.hidden && tab.dataset.side && !narrow.matches) old.set(tab, { rect: tab.getBoundingClientRect(), side: tab.dataset.side });
        tab.getAnimations().forEach((animation) => animation.cancel());
        tab.hidden = false;
        tab.style.removeProperty("--extra-pad");
        tab.style.removeProperty("--tab-top");
      });
      gaps.forEach((gap) => { gap.hidden = true; });
      if (narrow.matches) {
        const mark = tabs[at];
        if (at === 0) strip.scrollTo({ left: 0, behavior: "auto" });
        else strip.scrollTo({ left: mark.offsetLeft - (strip.clientWidth + tabs[0].offsetWidth - mark.offsetWidth) / 2, behavior: animate ? "smooth" : "auto" });
        updateStrip();
        return;
      }

      const sizes = tabs.map((tab) => tab.offsetHeight);
      const available = strip.clientHeight;
      const spacing = 7;
      const gapHeight = 18;
      const shown = new Set();
      const wide = tabs.at(-1)?.dataset.tab === "bwz-wide";
      function placeSide(side, candidates, required, gap, gapAfter) {
        const total = (items) => items.reduce((sum, i) => sum + sizes[i], 0) + Math.max(0, items.length - 1) * spacing;
        let selected = [...candidates];
        const omitted = total(selected) > available;
        if (omitted) {
          selected = [...required];
          for (const i of candidates.filter((i) => !required.includes(i))) {
            if (total([...selected, i]) + gapHeight + spacing > available) break;
            selected.push(i);
          }
        }
        selected.sort((a, b) => a - b);
        const extra = omitted ? Math.max(0, (available - total(selected) - gapHeight - spacing) / selected.length) : 0;
        let top = 0;
        const gapIndex = side === "left" ? 1 : gapAfter ? selected.length - 1 : selected.length;
        selected.forEach((i, n) => {
          if (omitted && n === gapIndex) {
            gap.hidden = false;
            gap.style.top = top + "px";
            top += gapHeight + spacing;
          }
          const tab = tabs[i];
          shown.add(tab);
          tab.dataset.side = side;
          tab.style.setProperty("--tab-top", top + "px");
          tab.style.setProperty("--extra-pad", extra / 2 + "px");
          top += sizes[i] + extra + spacing;
        });
        if (omitted && gapIndex === selected.length) {
          gap.hidden = false;
          gap.style.top = top + "px";
        }
      }
      const left = Array.from({ length: at + 1 }, (_, i) => at - i);
      const right = Array.from({ length: tabs.length - at - 1 }, (_, i) => at + i + 1);
      placeSide("left", left, at ? [0, at] : [0], gaps[0], false);
      placeSide("right", right, wide && right.length ? [tabs.length - 1] : [], gaps[1], wide);
      const stripRect = strip.getBoundingClientRect();
      function leave(tab, before) {
        const ghost = tab.cloneNode(true);
        ghost.removeAttribute("href");
        ghost.removeAttribute("data-tab");
        ghost.removeAttribute("data-select");
        ghost.removeAttribute("aria-current");
        ghost.setAttribute("aria-hidden", "true");
        ghost.inert = true;
        ghost.hidden = false;
        ghost.classList.add("bwz-tab-ghost");
        ghost.dataset.side = before.side;
        ghost.style.top = before.rect.top - stripRect.top + "px";
        ghost.style.height = before.rect.height + "px";
        strip.append(ghost);
        ghost.animate([{ opacity: 1 }, { opacity: 0, transform: `translateX(${before.side === "left" ? 60 : -60}%)` }],
          { duration: 180, easing: "ease-in" }).finished.then(() => ghost.remove(), () => ghost.remove());
      }
      tabs.forEach((tab) => {
        const before = old.get(tab);
        tab.hidden = !shown.has(tab);
        if (!animate || !motion) return;
        if (before && (tab.hidden || before.side !== tab.dataset.side)) leave(tab, before);
        if (!tab.hidden) moveTab(tab, before, tab.dataset.side);
      });
    }

    const slider = document.querySelector(".bwz-book-slider");
    const range = slider.querySelector("input");
    const preview = slider.querySelector(".bwz-slider-preview");
    const sliderName = slider.querySelector(".bwz-slider-name");
    let keyTimer = null;
    let hideTimer = null;
    let keyboard = false;
    let dragging = false;
    function syncSlider(id, force = false) {
      if (!force && (dragging || keyTimer !== null)) return;
      clearTimeout(keyTimer);
      keyTimer = null;
      range.value = Math.max(0, sequence.findIndex((panel) => panel.id === id));
      const name = title(sequence[Number(range.value)].id);
      range.setAttribute("aria-valuetext", name);
      sliderName.textContent = name;
    }
    function showPreview(index) {
      clearTimeout(hideTimer);
      const count = narrow.matches ? 1 : 2;
      preview.replaceChildren();
      for (let i = index - count; i <= index + count; i++) {
        const name = document.createElement("span");
        if (i === index) name.className = "is-pointed";
        name.textContent = sequence[i] ? title(sequence[i].id) : "";
        preview.append(name);
      }
      preview.classList.add("is-visible");
      const rect = range.getBoundingClientRect();
      const x = rect.left + 10 + (rect.width - 20) * index / Math.max(1, Number(range.max));
      const half = preview.offsetWidth / 2;
      preview.style.left = Math.min(innerWidth - half - 8, Math.max(half + 8, x)) - rect.left + "px";
    }
    function hidePreview() {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => preview.classList.remove("is-visible"), 240);
    }
    function commitSlider() {
      clearTimeout(keyTimer);
      keyTimer = null;
      const id = sequence[Number(range.value)].id;
      select(id, { historyMode: "push" });
      hidePreview();
    }
    range.addEventListener("pointerdown", () => {
      clearTimeout(timer);
      clearTimeout(keyTimer);
      keyTimer = null;
      keyboard = false;
      dragging = true;
      showPreview(Number(range.value));
    });
    range.addEventListener("pointerup", () => {
      dragging = false;
      // 即使點在原本的位置，也能翻開闔著的封面。
      if (book.dataset.view === "cover") setTimeout(() => {
        if (book.dataset.view === "cover" && requested === active) commitSlider();
      }, 0);
      hidePreview();
    });
    range.addEventListener("pointercancel", () => { dragging = false; hidePreview(); syncSlider(active); });
    range.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" || dragging) return;
      const rect = range.getBoundingClientRect();
      const fraction = (event.clientX - rect.left - 10) / Math.max(1, rect.width - 20);
      showPreview(Math.max(0, Math.min(Number(range.max), Math.round(fraction * Number(range.max)))));
    });
    range.addEventListener("pointerleave", () => { if (!dragging) hidePreview(); });
    range.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) return;
      event.stopPropagation();
      clearTimeout(timer);
      keyboard = true;
    });
    range.addEventListener("input", () => {
      const index = Number(range.value);
      range.setAttribute("aria-valuetext", title(sequence[index].id));
      showPreview(index);
      if (keyboard) {
        clearTimeout(keyTimer);
        keyTimer = setTimeout(commitSlider, 250);
      }
    });
    range.addEventListener("change", () => { if (!keyboard) commitSlider(); });
    range.addEventListener("blur", hidePreview);
    slider.hidden = false;

    function updateNavigation(id, turning) {
      document.querySelectorAll("[data-select]").forEach((link) => {
        if (link.getAttribute("href") === "#" + id) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
      const index = sequence.findIndex((panel) => panel.id === id);
      layoutTabs(id, turning && motion);
      syncSlider(id);
      const previous = id === ALL ? INDEX : sequence[index - 1]?.id;
      const next = id === ALL ? null : sequence[index + 1]?.id;
      const back = navigation.querySelector("[data-prev]");
      const forward = navigation.querySelector("[data-next]");
      back.hidden = !previous;
      forward.hidden = !next;
      if (previous) { back.href = "#" + previous; back.textContent = title(previous); }
      if (next) { forward.href = "#" + next; forward.textContent = title(next); }
      navigation.hidden = !(previous || next);
    }

    function renderPanel(id, focus, folded = false) {
      const panel = panelById.get(id);
      panels.forEach((item) => { item.hidden = item !== panel; });
      book.dataset.view = id === INDEX ? "index" : "book";
      book.dataset.folio = id;
      cover.inert = true;
      spread.inert = false;
      active = id;
      openingFromCover = false;
      renderTheatre(panel, folded);
      // 縮圖不等捲到才載，翻過來就看得到
      Array.from(panel.querySelectorAll("img[loading=lazy]")).slice(0, 24).forEach((image) => { image.loading = "eager"; });
      if (entriesOf(panel).length) pick(panel, picked.get(id));
      updateNavigation(id, folded);
      if (id !== INDEX && id !== ALL) write("localStorage", RECENT, id);
      updateContinue();
      write("localStorage", VISITED, "1");
      if (focus) panel.querySelector("h2")?.focus({ preventScroll: true });
    }

    // 在書頁下面按了翻頁：先回到頁首，新的一頁才從頭看起
    function toTop() {
      if (window.scrollY < 40) return Promise.resolve();
      window.scrollTo({ top: 0, behavior: motion ? "smooth" : "auto" });
      return new Promise((resolve) => {
        const limit = performance.now() + 520;
        const check = () => (window.scrollY < 4 || performance.now() > limit ? resolve() : requestAnimationFrame(check));
        check();
      });
    }

    function select(id, { historyMode, focus = false, animate = true } = {}) {
      if (!panelById.has(id)) return;
      window.clearTimeout(timer);
      if (historyMode && location.hash !== "#" + id) {
        history[historyMode === "replace" ? "replaceState" : "pushState"](null, "", "#" + id);
      }
      if (id === requested && (book.dataset.view !== "cover" || openingFromCover)) {
        syncSlider(id, true);
        if (focus) panelById.get(id).querySelector("h2")?.focus({ preventScroll: true });
        return;
      }
      requested = id;
      syncSlider(id, true);
      const number = ++turnNumber;
      const from = book.dataset.view;
      openingFromCover = from === "cover";
      const to = id === INDEX ? "index" : "book";
      const order = (panelId) => (panelId === ALL ? 0.5 : sequence.findIndex((panel) => panel.id === panelId));
      const direction = from === "cover" || order(id) > order(active) ? "forward" : "backward";
      const moving = motion && animate && window.BWZBookMotion?.transition;
      if (!moving) {
        renderPanel(id, focus);
        if (animate) toTop();
        return;
      }
      let committed = false;
      const commit = () => {
        if (committed || number !== turnNumber) return;
        committed = true;
        renderPanel(id, focus, true);
      };
      const unfold = () => { commit(); if (number === turnNumber) { theatre?.unfold(); rehearseSoon(1000); } };
      // 紙雕先收平，再翻頁，新的一頁攤平後紙雕立起來
      const folded = from === "cover" ? Promise.resolve() : theatre.fold();
      Promise.all([folded, toTop()]).then(() => {
        if (number !== turnNumber) return;
        try {
          Promise.resolve(window.BWZBookMotion.transition(book, { from, to, direction, commit, onSettling: unfold })).then(unfold, unfold);
        } catch { unfold(); }
      });
    }

    // 第一次來會自己翻開；讀者自己闔上的就一直闔著，等他翻開
    function openCover(auto) {
      openingFromCover = false;
      book.dataset.view = "cover";
      cover.inert = false;
      spread.inert = true;
      navigation.hidden = true;
      window.clearTimeout(timer);
      if (auto) timer = window.setTimeout(() => select(INDEX), COVER_WAIT);
    }

    function closeCover() {
      window.clearTimeout(timer);
      const done = () => { openCover(false); cover.querySelector("[data-open-book]")?.focus({ preventScroll: true }); };
      const number = ++turnNumber;
      theatre.fold().then(() => {
        if (number !== turnNumber) return;
        const move = window.BWZBookMotion?.transition(book, { from: "index", to: "cover", direction: "backward", commit: done });
        Promise.resolve(move).catch(() => {});
      });
    }

    // 進站的鏡頭先彩排一次。彩排時字會稍微變軟，所以趁頁面剛打開就做；第一次來的人要等封面翻開
    let rehearsed = false;
    function rehearseSoon(wait) {
      if (rehearsed || !motion) return;
      window.setTimeout(() => {
        if (rehearsed || !motion || book.dataset.view === "cover" || requested !== active || book.classList.contains("bwz-is-binding")) return;
        const site = siteOf(theatre.window.dataset.site) || Object.values(data.sites)[0];
        rehearsed = window.BWZPassage?.rehearse({ site, from: theatre.window }) === true;
      }, wait);
    }

    function enterSite(link) {
      const key = link.dataset.site || link.closest("[data-site]")?.dataset.site;
      const site = siteOf(key);
      if (!site || !motion || !window.BWZPassage) return false;
      const thumb = link.querySelector(".bwz-all-thumb");
      const from = thumb && thumb.getClientRects().length ? thumb : theatre.window;
      write("sessionStorage", RETURN, JSON.stringify({ folio: active, site: key }));
      window.BWZPassage.enter({ site, from });
      return true;
    }

    document.addEventListener("click", (event) => {
      const anchor = event.target.closest("a");
      const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
      if (event.target.closest("[data-open-book], .bwz-book-cover")) {
        select(INDEX, { focus: true });
      } else if (event.target.closest("[data-replay-cover]")) {
        closeCover();
      } else if (anchor && plain) {
        if (anchor.hasAttribute("data-select")) {
          event.preventDefault();
          select(anchor.hash.slice(1), { historyMode: "push", focus: true });
        } else if (anchor.hasAttribute("data-pick")) {
          event.preventDefault();
          pick(panelById.get(active), anchor.closest("[data-site]").dataset.site);
        } else if (anchor.hasAttribute("data-enter") || anchor.classList.contains("bwz-window")) {
          if (enterSite(anchor)) event.preventDefault();
          else write("sessionStorage", RETURN, JSON.stringify({ folio: active, site: anchor.closest("[data-site]")?.dataset.site }));
        }
      }
    });

    // 目錄與全部網站：指到哪一列，窗裡就先看到哪一站
    let hover = 0;
    function peek(event) {
      const row = event.target.closest?.(".bwz-contents-list a, .bwz-all-item");
      window.clearTimeout(hover);
      if (!row || !book.contains(row)) return;
      hover = window.setTimeout(() => {
        const panel = row.hash && panelById.get(row.hash.slice(1));
        const site = panel ? siteForPanel(panel) : siteOf(row.dataset.site);
        if (site && (active === INDEX || active === ALL)) theatre?.show(site);
      }, event.type === "focusin" ? 0 : 130);
    }
    if (window.matchMedia("(hover: hover)").matches) book.addEventListener("pointerover", peek);
    book.addEventListener("focusin", peek);
    ["pointerover", "focusin", "touchstart"].forEach((type) => document.addEventListener(type, (event) => {
      const link = event.target.closest?.("[data-enter], .bwz-window");
      const key = link && (link.dataset.site || link.closest("[data-site]")?.dataset.site);
      if (key) { warm(key); prefetch(key); }
    }, { passive: true }));

    document.addEventListener("keydown", (event) => {
      if (event.target === range) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || book.dataset.view === "cover") return;
      if (document.body.classList.contains("is-diving")) return;
      const step = event.key === "ArrowRight" ? "[data-next]" : event.key === "ArrowLeft" ? "[data-prev]" : null;
      const link = step && navigation.querySelector(step);
      // 焦點原本在舊的那一頁裡，就跟著移到新的一頁
      if (link && !link.hidden && !navigation.hidden) select(link.hash.slice(1), { historyMode: "push", focus: book.contains(document.activeElement) });
    });

    // 手機：左右滑就翻頁。從螢幕邊緣滑進來是瀏覽器的上一頁，不算
    let touch = null;
    spread.addEventListener("touchstart", (event) => {
      const { clientX: x, clientY: y } = event.touches[0];
      touch = event.touches.length === 1 && x > 28 && x < window.innerWidth - 28 ? { x, y, at: event.timeStamp } : null;
    }, { passive: true });
    spread.addEventListener("touchend", (event) => {
      if (!touch) return;
      const dx = event.changedTouches[0].clientX - touch.x;
      const dy = event.changedTouches[0].clientY - touch.y;
      const quick = event.timeStamp - touch.at < 700;
      touch = null;
      if (!quick || Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      const link = navigation.querySelector(dx < 0 ? "[data-next]" : "[data-prev]");
      if (!link.hidden && !navigation.hidden) select(link.hash.slice(1), { historyMode: "push" });
    }, { passive: true });

    motionButton.addEventListener("click", () => {
      motion = !motion;
      write("localStorage", MOTION, motion ? "on" : "off");
      updateMotion();
      layoutTabs(active);
      if (!motion && book.dataset.view === "cover") { select(INDEX, { animate: false }); return; }
      if (requested !== active) { ++turnNumber; renderPanel(requested, false); }
      theatre?.unfold();
      theatre?.setMotion(motion);
    });

    const restore = () => {
      window.BWZPassage?.cancel();
      select(hashTarget() || INDEX);
    };
    window.addEventListener("popstate", restore);

    let last = null;
    try { last = JSON.parse(read("sessionStorage", RETURN)); } catch {}
    remove("sessionStorage", RETURN);
    const back = window.BWZReturn;
    if (back) window.clearTimeout(back.limit);
    // 從首頁進了甲站、又從甲站連到乙站才回來：以乙站為準
    if (back && last && last.site !== back.site) last = null;
    const initialHash = hashTarget();
    let initialId = initialHash || (panelById.has(last?.folio) ? last.folio : INDEX);
    // 直接打開網站、沒有經過首頁的人，回來時翻到收錄那一站的那一卷
    if (back && !last) {
      const home = panels.find((panel) => entriesOf(panel).some((entry) => entry.dataset.site === back.site));
      if (home && !initialHash) initialId = home.id;
    }
    const lastSite = back?.site || last?.site;
    if (lastSite && siteOf(lastSite)) picked.set(initialId, lastSite);

    const firstVisit = !read("localStorage", VISITED) && !initialHash && !last && !back;
    document.body.classList.add("bwz-ready");
    updateMotion();
    requested = initialId;
    renderPanel(initialId, false);
    if (firstVisit && motion) {
      requested = INDEX;
      openCover(true);
    } else if (back) {
      const row = initialId === ALL && Array.from(panelById.get(ALL).querySelectorAll("[data-site]")).find((item) => item.dataset.site === back.site);
      window.BWZPassage.arrive({ site: siteOf(back.site), layer: back.layer, to: row ? row.querySelector(".bwz-all-thumb") : theatre.window });
    }
    window.addEventListener("resize", () => layoutTabs(active));
    document.fonts?.ready.then(() => layoutTabs(active));
    book.classList.add("is-live");
    if (!back && !(firstVisit && motion)) rehearseSoon(60);
  }

  setupTheme();
  setupBook();
})();
