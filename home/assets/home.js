// 聖經互動網站首頁腳本：深淺色主題切換與書卷列捲動高亮（沒有腳本時頁面仍可完整瀏覽與跳轉）

(function () {
  var THEME_KEY = "bible-interactive:theme";
  var manualTheme = null;

  function readStoredTheme() {
    try {
      var value = localStorage.getItem(THEME_KEY);
      return value === "dark" || value === "light" ? value : null;
    } catch (e) {
      return null;
    }
  }

  function systemTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function currentTheme() {
    var saved = document.documentElement.getAttribute("saved-theme");
    return saved === "dark" || saved === "light" ? saved : systemTheme();
  }

  function syncThemeButton(theme) {
    var btn = document.getElementById("bwz-theme-toggle");
    if (!btn) return;
    var isDark = theme === "dark";
    btn.setAttribute("aria-pressed", String(isDark));
    btn.setAttribute("aria-label", isDark ? "切換為淺色模式" : "切換為深色模式");
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("saved-theme", theme);
    syncThemeButton(theme);
  }

  function setupTheme() {
    var stored = readStoredTheme();
    if (stored) {
      manualTheme = stored;
      applyTheme(stored);
    } else {
      syncThemeButton(currentTheme());
    }
    var btn = document.getElementById("bwz-theme-toggle");
    if (btn) {
      btn.addEventListener("click", function () {
        var next = currentTheme() === "dark" ? "light" : "dark";
        manualTheme = next;
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch (e) {}
        applyTheme(next);
      });
    }
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var onMediaChange = function () {
        if (!readStoredTheme() && !manualTheme) {
          syncThemeButton(systemTheme());
        }
      };
      if (mq.addEventListener) mq.addEventListener("change", onMediaChange);
    }
  }

  function setupRail() {
    var rail = document.querySelector(".bwz-ia-rail");
    var strip = rail ? rail.querySelector("ol") : null;
    if (!rail || !strip) return;

    var chips = Array.from(strip.querySelectorAll(".bwz-ia-rail-chip"));
    var targets = chips.map(function (chip) {
      var href = chip.getAttribute("href") || "";
      return href.startsWith("#") ? document.getElementById(href.slice(1)) : null;
    });
    if (!chips.length || targets.some(function (target) { return !target; })) return;

    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
    var behavior = function () {
      return reduce && reduce.matches ? "auto" : "smooth";
    };

    var panel = document.createElement("div");
    panel.className = "bwz-ia-rail-panel";
    panel.id = "bwz-ia-rail-panel";
    panel.hidden = true;
    var panelList = document.createElement("ul");
    chips.forEach(function (chip) {
      var item = document.createElement("li");
      item.appendChild(chip.cloneNode(true));
      panelList.appendChild(item);
    });
    panel.appendChild(panelList);

    var allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "bwz-ia-rail-all";
    allBtn.hidden = true;
    allBtn.textContent = "全部";
    allBtn.setAttribute("aria-expanded", "false");
    allBtn.setAttribute("aria-controls", panel.id);
    allBtn.setAttribute("aria-label", "全部書卷");
    rail.append(allBtn, panel);

    var panelChips = Array.from(panel.querySelectorAll(".bwz-ia-rail-chip"));
    var pairs = function (index) {
      return [chips[index], panelChips[index]];
    };

    var setPanel = function (open) {
      panel.hidden = !open;
      allBtn.setAttribute("aria-expanded", String(open));
    };

    var GAP = 12;
    var offset = function () {
      return rail.offsetHeight + GAP;
    };

    var activeIndex = -1;
    var setActive = function (index) {
      if (index === activeIndex) return;
      if (activeIndex >= 0) {
        pairs(activeIndex).forEach(function (c) {
          c.removeAttribute("aria-current");
        });
      }
      activeIndex = index;
      if (index < 0) return;
      pairs(index).forEach(function (c) {
        c.setAttribute("aria-current", "true");
      });
      var chip = chips[index];
      var left = chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2;
      strip.scrollTo({ left: Math.max(0, left), behavior: behavior() });
    };

    var update = function () {
      var overflow = strip.scrollWidth > strip.clientWidth + 1;
      allBtn.hidden = !overflow;
      if (!overflow) setPanel(false);
      var probe = offset() + 1;
      var found = -1;
      targets.forEach(function (target, i) {
        if (target.getBoundingClientRect().top <= probe) found = i;
      });
      setActive(found);
    };

    rail.addEventListener("click", function (event) {
      var chip = event.target.closest(".bwz-ia-rail-chip");
      if (!chip) return;
      var idx = chips.indexOf(chip);
      if (idx < 0) idx = panelChips.indexOf(chip);
      var target = targets[idx];
      if (!target) return;
      event.preventDefault();
      setPanel(false);
      var top = target.getBoundingClientRect().top + window.scrollY - offset();
      window.scrollTo({ top: Math.max(0, top), behavior: behavior() });
    });

    allBtn.addEventListener("click", function () {
      setPanel(panel.hidden);
    });

    document.addEventListener("click", function (event) {
      if (!panel.hidden && !rail.contains(event.target)) setPanel(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !panel.hidden) {
        setPanel(false);
        allBtn.focus();
      }
    });

    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        update();
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setupTheme();
      setupRail();
    });
  } else {
    setupTheme();
    setupRail();
  }
})();
