/* 右頁的立體紙雕舞台：紙雕圍成一扇窗，窗裡是各網站自己的畫面。
 *
 *   BWZTheatre.create({ paper, site, motion, onEnter }) → { el, show, fold, unfold, setMotion, destroy }
 *
 * show(site) 換窗裡的畫面；fold／unfold 是紙雕收平與立起。
 */
(function () {
  "use strict";

  // 一組紙雕由後到前；depth 是滑鼠移動時的位移量，也是進站時從鏡頭旁邊掠過的快慢。
  // 圖檔照名字找：assets/scenes/<名字>-frame.webp、-front.webp、-window.webp（窗的遮罩）。
  var LAYERS = [{ name: "frame", depth: 7 }, { name: "front", depth: 18 }];
  var SCENES = "assets/scenes/";
  var FADE = 700;
  // 讀者開了省流量模式：只放定格，不下載短片
  var SAVE_DATA = Boolean(navigator.connection && navigator.connection.saveData);

  function make(tag, className, attrs) {
    var el = document.createElement(tag);
    el.className = className;
    Object.keys(attrs || {}).forEach(function (key) { el.setAttribute(key, attrs[key]); });
    return el;
  }

  // 窗裡的一個畫面：先放定格，影片能播了才蓋上去，不會先黑一下。
  function makeView(site, motion) {
    var view = make("div", "bwz-view");
    view.style.backgroundColor = site.tone;
    var image = make("img", "bwz-view-image", { alt: "", decoding: "async", draggable: "false" });
    image.src = site.poster || site.still;
    view.appendChild(image);
    if (site.film && motion && !SAVE_DATA) {
      var film = make("video", "bwz-view-film", { playsinline: "", loop: "", "aria-hidden": "true", tabindex: "-1", preload: "auto" });
      film.muted = true;
      film.disablePictureInPicture = true;
      film.addEventListener("playing", function () { film.classList.add("is-playing"); }, { once: true });
      film.src = site.film;
      view.appendChild(film);
      var start = film.play();
      if (start) start.catch(function () {}); // 省電模式不讓影片自動播：留著定格
    }
    return view;
  }

  function create(options) {
    var motion = options.motion;
    var paper = options.paper;
    var layers = paper ? LAYERS : [];
    var el = make("div", "bwz-theatre" + (layers.length ? "" : " bwz-theatre-plain"), { "data-paper": paper ? paper.name : "plain" });
    var windowEl = make("a", "bwz-window", { draggable: "false" });
    var views = make("div", "bwz-views");
    var sign = make("span", "bwz-window-sign");
    if (paper) {
      windowEl.style.inset = paper.window.map(function (side) { return (side * 100).toFixed(2) + "%"; }).join(" ");
      var mask = "url(" + SCENES + paper.name + "-window.webp) 0 0 / 100% 100% no-repeat";
      windowEl.style.webkitMask = mask;
      windowEl.style.mask = mask;
    }
    windowEl.appendChild(views);
    windowEl.appendChild(sign);
    el.appendChild(windowEl);
    layers.forEach(function (layer) {
      var sheet = make("div", "bwz-paper bwz-paper-" + layer.name, { "aria-hidden": "true" });
      sheet.dataset.depth = layer.depth;
      sheet.style.setProperty("--depth", layer.depth + "px");
      var drift = make("div", "bwz-paper-drift");
      var image = make("img", "", { alt: "", decoding: "async", draggable: "false" });
      image.addEventListener("error", function () { sheet.remove(); });
      image.src = SCENES + paper.name + "-" + layer.name + ".webp";
      drift.appendChild(image);
      sheet.appendChild(drift);
      el.appendChild(sheet);
    });

    var current = null;
    var frame = 0;
    var aim = { x: 0, y: 0 };
    var at = { x: 0, y: 0 };

    function show(site) {
      if (!site || (current && current.key === site.key)) return;
      var first = !current;
      current = site;
      if (site.href) {
        windowEl.href = site.href;
        windowEl.dataset.site = site.key;
        windowEl.setAttribute("aria-label", "進入〈" + site.title + "〉");
        sign.textContent = "進入〈" + site.title + "〉";
      } else {
        windowEl.removeAttribute("href");
        windowEl.removeAttribute("aria-label");
        delete windowEl.dataset.site;
        sign.textContent = "";
      }
      var old = Array.prototype.slice.call(views.children);
      var next = makeView(site, motion);
      views.appendChild(next);
      if (first || !motion) {
        old.forEach(function (view) { view.remove(); });
        return;
      }
      next.animate([{ opacity: 0, transform: "scale(1.06)" }, { opacity: 1, transform: "none" }], { duration: FADE, easing: "cubic-bezier(.3,0,.2,1)" })
        .finished.then(function () { old.forEach(function (view) { view.remove(); }); }, function () {});
      // 換畫面時前景的紙輕輕讓一下
      el.querySelectorAll(".bwz-paper-front .bwz-paper-drift").forEach(function (drift) {
        drift.animate([{ translate: "0 0" }, { translate: "0 7%", offset: 0.35 }, { translate: "0 0" }], { duration: 900, easing: "cubic-bezier(.4,0,.2,1)" });
      });
    }

    function settle(ms) {
      return new Promise(function (resolve) { window.setTimeout(resolve, ms); });
    }

    function fold() {
      if (!motion) return Promise.resolve();
      el.classList.add("is-folding", "is-folded");
      return settle(150);
    }

    function unfold() {
      el.classList.remove("is-folding");
      void el.offsetWidth;
      el.classList.remove("is-folded");
    }

    // 滑鼠帶著景深走：前面的紙動得多，窗裡的畫面往反方向動一點
    function step() {
      at.x += (aim.x - at.x) * 0.09;
      at.y += (aim.y - at.y) * 0.09;
      el.style.setProperty("--px", at.x.toFixed(4));
      el.style.setProperty("--py", at.y.toFixed(4));
      frame = Math.abs(aim.x - at.x) + Math.abs(aim.y - at.y) > 0.002 ? requestAnimationFrame(step) : 0;
    }
    function onMove(event) {
      if (!motion || event.pointerType === "touch") return;
      aim.x = (event.clientX / window.innerWidth) * 2 - 1;
      aim.y = (event.clientY / window.innerHeight) * 2 - 1;
      if (!frame) frame = requestAnimationFrame(step);
    }
    window.addEventListener("pointermove", onMove, { passive: true });

    function setMotion(on) {
      motion = on;
      if (!on) { aim.x = aim.y = 0; at.x = at.y = 0; el.style.removeProperty("--px"); el.style.removeProperty("--py"); }
      var site = current;
      current = null;
      views.replaceChildren();
      show(site);
    }

    function destroy() {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
      el.querySelectorAll("video").forEach(function (film) { film.pause(); film.removeAttribute("src"); film.load(); });
      el.remove();
    }

    show(options.site);
    return { el: el, window: windowEl, show: show, fold: fold, unfold: unfold, setMotion: setMotion, destroy: destroy };
  }

  window.BWZTheatre = { create: create };
})();
