"use strict";

// 書卷與網址由 HTML 提供；腳本增強翻頁與預覽。
(function () {
  const THEME = "bible-interactive:theme";
  const MOTION = "bible-interactive:motion";
  const VISITED = "bible-interactive:opened";
  const RECENT = "bible-interactive:recent-folio";
  const RETURN = "bible-interactive:return-folio";
  const RETURN_SOURCE = "bible-interactive:return-index-source";
  const INDEX = "bwz-index";
  const ALL = "bwz-all";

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
      root.setAttribute("saved-theme", next);
      write("localStorage", THEME, next);
      sync();
    });
    media.addEventListener?.("change", sync);
  }

  function setupBook() {
    const book = document.getElementById("bwz-book");
    if (!book) return;
    const panels = Array.from(book.querySelectorAll("[data-panel]"));
    const panelById = new Map(panels.map((panel) => [panel.id, panel]));
    if (!panelById.has(INDEX)) return;
    const menu = document.querySelector(".bwz-book-menu");
    const figure = book.querySelector(".bwz-book-art");
    const navigation = document.querySelector(".bwz-page-navigation");
    const motionButton = document.getElementById("bwz-motion-toggle");
    const cover = book.querySelector(".bwz-book-cover");
    const spread = book.querySelector(".bwz-book-spread");
    const sequence = panels.filter((panel) => panel.id !== ALL);
    const artNames = {
      index: "聖經互動主題紙雕",
      genesis: "創世記的方舟、家譜樹及律法卷軸",
      numbers: "民數記的營陣與曠野旅程",
    };
    let motion = read("localStorage", MOTION) !== "off";
    let active = INDEX;
    let requested = INDEX;
    let allSource = null;
    let displayedAllSource = null;
    let openPreview = null;
    let timer = null;
    let turnNumber = 0;

    function updateMotion() {
      book.dataset.motion = motion ? "on" : "off";
      motionButton.textContent = motion ? "動態開啟" : "動態關閉";
      motionButton.setAttribute("aria-pressed", String(motion));
      document.querySelectorAll("[data-preview] .bwz-preview-hint").forEach((hint) => {
        hint.hidden = !motion;
      });
      book.querySelector("[data-replay-cover]").hidden = !motion;
    }

    function title(id) {
      return panelById.get(id)?.querySelector("h2")?.textContent || "";
    }

    function validSource(id) {
      return id !== INDEX && id !== ALL && panelById.has(id) ? id : null;
    }

    function updateAllReturn() {
      const link = panelById.get(ALL)?.querySelector("[data-all-return-source]");
      if (!link) return;
      displayedAllSource = allSource;
      link.hidden = !allSource;
      if (allSource) {
        link.href = "#" + allSource;
        link.textContent = "← 返回" + title(allSource);
      } else {
        link.href = "#" + INDEX;
        link.textContent = "";
      }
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
        link.textContent = "繼續看" + title(recent) + " →";
      }
    }

    function closePreview(focus = false) {
      if (!openPreview) return;
      const preview = openPreview;
      preview.hidden = true;
      const area = preview.querySelector(".bwz-preview-image");
      Array.from(area.children).filter((child) => child.tagName !== "TEMPLATE").forEach((child) => child.remove());
      const triggers = Array.from(document.querySelectorAll("[data-preview]"))
        .filter((link) => link.dataset.preview === preview.id);
      triggers.forEach((link) => link.setAttribute("aria-expanded", "false"));
      openPreview = null;
      if (focus) triggers[0]?.focus({ preventScroll: true });
    }

    function showPreview(trigger) {
      const preview = document.getElementById(trigger.dataset.preview);
      if (!preview) return;
      if (preview === openPreview) {
        closePreview(true);
        return;
      }
      closePreview();
      const area = preview.querySelector(".bwz-preview-image");
      const image = document.createElement("img");
      image.alt = preview.closest("li").querySelector(".bwz-site-name > span").textContent;
      image.width = 640;
      image.height = 320;
      image.addEventListener("error", () => {
        if (image.isConnected) image.replaceWith(area.querySelector("template").content.cloneNode(true));
      }, { once: true });
      image.src = "assets/" + "folio-art/" + area.dataset.previewArt + ".webp";
      area.append(image);
      preview.hidden = false;
      openPreview = preview;
      document.querySelectorAll("[data-preview]").forEach((link) => {
        if (link.dataset.preview === preview.id) link.setAttribute("aria-expanded", "true");
      });
      if (figure.contains(trigger)) preview.querySelector(".bwz-enter-site")?.focus({ preventScroll: true });
    }

    function renderArt(panel) {
      figure.replaceChildren();
      const art = panel.dataset.art;
      const gallery = panel.querySelector("[data-gallery]");
      figure.dataset.art = art || "gallery";
      if (!art) {
        if (gallery) figure.append(gallery.content.cloneNode(true));
        return;
      }
      const image = document.createElement("img");
      image.alt = artNames[art] || "";
      image.width = 1254;
      image.height = 1254;
      image.addEventListener("error", () => {
        if (!image.isConnected) return;
        image.remove();
        if (gallery) {
          figure.dataset.art = "gallery";
          figure.prepend(gallery.content.cloneNode(true));
        }
      }, { once: true });
      image.src = "assets/" + "folio-art/" + art + ".webp";
      figure.append(image);
      const siteTrigger = panel.querySelector("[data-preview]");
      if (siteTrigger) {
        const caption = document.createElement("figcaption");
        const link = siteTrigger.cloneNode(false);
        link.className = "bwz-art-preview";
        link.textContent = siteTrigger.querySelector("span").textContent;
        const hint = document.createElement("span");
        hint.className = "bwz-preview-hint";
        hint.hidden = !motion;
        hint.textContent = "預覽";
        link.append(hint);
        caption.append(link);
        figure.append(caption);
      }
    }

    function updateNavigation(id) {
      document.querySelectorAll("[data-select]").forEach((link) => {
        if (link.getAttribute("href") === "#" + id) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
      const index = sequence.findIndex((panel) => panel.id === id);
      const previous = sequence[index - 1]?.id;
      const next = sequence[index + 1]?.id;
      const back = navigation.querySelector("[data-prev]");
      const forward = navigation.querySelector("[data-next]");
      back.hidden = !previous;
      forward.hidden = !next || id === ALL;
      if (previous) {
        back.href = "#" + previous;
        back.textContent = "← " + title(previous);
      }
      if (next) {
        forward.href = "#" + next;
        forward.textContent = title(next) + " →";
      }
      navigation.hidden = !(previous || next) || id === ALL;
    }

    function renderPanel(id, focus) {
      const panel = panelById.get(id);
      closePreview();
      panels.forEach((item) => { item.hidden = item !== panel; });
      book.dataset.view = id === INDEX ? "index" : "book";
      book.dataset.folio = id;
      cover.inert = true;
      spread.inert = false;
      active = id;
      renderArt(panel);
      updateAllReturn();
      updateNavigation(id);
      if (id !== INDEX && id !== ALL) write("localStorage", RECENT, id);
      updateContinue();
      write("localStorage", VISITED, "1");
      if (focus) panel.querySelector("h2")?.focus({ preventScroll: true });
    }

    function select(id, { historyMode, focus = false, animate = true } = {}) {
      if (!panelById.has(id)) return;
      window.clearTimeout(timer);
      if (historyMode && location.hash !== "#" + id) {
        const method = historyMode === "replace" ? "replaceState" : "pushState";
        const source = book.dataset.view === "cover" ? null : validSource(requested);
        history[method](id === ALL ? { bwzAllSource: source } : null, "", "#" + id);
      }
      allSource = id === ALL ? validSource(history.state?.bwzAllSource) : null;
      if (id === requested && book.dataset.view !== "cover" && active === id) {
        updateAllReturn();
        if (focus) panelById.get(id).querySelector("h2")?.focus({ preventScroll: true });
        return;
      }
      requested = id;
      const number = ++turnNumber;
      const from = book.dataset.view;
      const to = id === INDEX ? "index" : "book";
      const previousIndex = sequence.findIndex((panel) => panel.id === active);
      const nextIndex = sequence.findIndex((panel) => panel.id === id);
      const direction = from === "cover" || nextIndex > previousIndex ? "forward" : "backward";
      let committed = false;
      function commit() {
        if (committed || number !== turnNumber) return;
        committed = true;
        renderPanel(id, focus);
      }
      if (motion && animate && window.BWZBookMotion?.transition) {
        try {
          Promise.resolve(window.BWZBookMotion.transition(book, { from, to, direction, commit }))
            .then(commit, commit);
        } catch { commit(); }
      } else {
        commit();
      }
    }

    function recordReturn(link) {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      const url = new URL(href, location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith(location.pathname)) return;
      write("sessionStorage", RETURN, active);
      if (active === ALL && displayedAllSource) write("sessionStorage", RETURN_SOURCE, displayedAllSource);
      else remove("sessionStorage", RETURN_SOURCE);
    }

    function openCover() {
      book.dataset.view = "cover";
      cover.inert = false;
      spread.inert = true;
      navigation.hidden = true;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => select(INDEX), 1000);
    }

    document.addEventListener("click", (event) => {
      const anchor = event.target.closest("a");
      const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
      if (event.target.closest("[data-open-book]")) {
        select(INDEX, { focus: true, animate: false });
      } else if (event.target.closest("[data-replay-cover]")) {
        openCover();
        cover.querySelector("[data-open-book]")?.focus({ preventScroll: true });
      } else if (event.target.closest("[data-close-preview]")) {
        closePreview(true);
      } else if (anchor && plain) {
        if (anchor.hasAttribute("data-select")) {
          event.preventDefault();
          select(anchor.hash.slice(1), { historyMode: "push", focus: true });
          menu.open = false;
        } else if (motion && anchor.hasAttribute("data-preview")) {
          event.preventDefault();
          showPreview(anchor);
        } else {
          recordReturn(anchor);
        }
      }
      if (!menu.contains(event.target)) menu.open = false;
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (menu.open) {
        menu.open = false;
        menu.querySelector("summary").focus({ preventScroll: true });
      } else if (openPreview) closePreview(true);
    });
    motionButton.addEventListener("click", () => {
      motion = !motion;
      write("localStorage", MOTION, motion ? "on" : "off");
      updateMotion();
      if (!motion) {
        closePreview();
        if (book.dataset.view === "cover") select(INDEX, { animate: false });
        else if (requested !== active) {
          ++turnNumber;
          renderPanel(requested, false);
        }
      }
    });
    function restore() { select(hashTarget() || INDEX, { animate: false }); }
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) {
        remove("sessionStorage", RETURN);
        remove("sessionStorage", RETURN_SOURCE);
      }
    });

    const initialHash = hashTarget();
    const returning = read("sessionStorage", RETURN);
    const returningSource = read("sessionStorage", RETURN_SOURCE);
    remove("sessionStorage", RETURN);
    remove("sessionStorage", RETURN_SOURCE);
    const initialId = initialHash || (panelById.has(returning) ? returning : INDEX);
    if (!initialHash && initialId === ALL) {
      allSource = validSource(returningSource);
      // 站內返回的索引仍是獨立歷史項目，往後翻閱可恢復上一卷。
      history.replaceState({ bwzAllSource: allSource }, "", "#" + ALL);
    } else if (initialId === ALL) {
      allSource = validSource(history.state?.bwzAllSource);
    }
    const firstVisit = !read("localStorage", VISITED) && !initialHash && !returning;
    document.body.classList.add("bwz-ready");
    updateMotion();
    if (firstVisit && motion) {
      renderPanel(INDEX, false);
      openCover();
    } else {
      requested = initialId;
      renderPanel(initialId, false);
    }
  }

  setupTheme();
  setupBook();
})();
