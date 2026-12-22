/* 進出網站的鏡頭：穿過紙雕的窗，走進那個網站。
 *
 *   BWZPassage.enter({ site, from }) → 鏡頭推進書頁裡的畫面，推滿螢幕後才換頁
 *   BWZPassage.arrive({ site, to })  → 反過來，把整個螢幕的畫面收回書頁
 *   BWZPassage.rehearse({ site, from }) → 趁讀者還在看書頁時彩排一次（看不出來）
 *
 * 換頁的那一刻，兩邊的網頁畫的是同一張圖、同樣的標題，所以看不出接縫。
 * 網站那一側在 shared/passage.js，兩邊的標題字級要一致。
 */
(function () {
  "use strict";

  var KEY = "bible-interactive:passage";
  var STEPS = 40;
  var FAINT = 0.004;
  var running = null;
  var rehearsal = null;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function ramp(t, a, b) { var p = clamp((t - a) / (b - a)); return p * p * (3 - 2 * p); }

  function frames(at) {
    var list = [];
    for (var i = 0; i <= STEPS; i += 1) list.push(at(i / STEPS));
    return list;
  }

  function buildLayer(site) {
    var layer = document.createElement("div");
    layer.className = "bwz-dive";
    var image = document.createElement("img");
    image.className = "bwz-dive-still";
    image.alt = "";
    image.decoding = "sync";
    image.src = window.innerWidth / window.innerHeight < 0.75 ? site.stillTall : site.still;
    layer.appendChild(image);
    return layer;
  }

  function addTitle(layer, site) {
    var shade = document.createElement("div");
    shade.className = "bwz-dive-shade";
    var caption = document.createElement("div");
    caption.className = "bwz-dive-caption";
    caption.style.color = site.ink;
    [["bwz-dive-title", site.title], ["bwz-dive-ref", site.ref]].forEach(function (line) {
      var el = document.createElement("div");
      el.className = line[0];
      el.textContent = line[1];
      caption.appendChild(el);
    });
    layer.append(shade, caption);
    return [shade, caption];
  }

  // 鏡頭怎麼走：整本書以同一個定點放大，書頁裡的窗就會正好停在螢幕中央。
  // 窗的形狀不規則，要多推一點，紙框才會完全退到螢幕外。
  function travel(from, room) {
    var vw = document.documentElement.clientWidth;
    var vh = window.innerHeight;
    var r = from.getBoundingClientRect();
    var zoom = Math.max(vw / r.width, vh / r.height) * room;
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;
    var fx = (vw / 2 - zoom * cx) / (1 - zoom);
    var fy = (vh / 2 - zoom * cy) / (1 - zoom);
    return {
      zoom: zoom, vw: vw, vh: vh, w: r.width, h: r.height, fx: fx, fy: fy,
      // 途中窗的中心離螢幕中央多遠
      offset: function (scale) {
        return { x: fx + scale * (cx - fx) - vw / 2, y: fy + scale * (cy - fy) - vh / 2 };
      },
      // 途中看得見的窗有多大，定格就鋪多大：一開始剛好蓋滿整扇窗，推到底剛好是整個螢幕。
      // 回傳螢幕座標（中心離螢幕中央、佔螢幕的比例），以及換算回窗裡的位置。
      fill: function (e) {
        var s = Math.pow(zoom, e);
        var at = this.offset(s);
        var left = Math.max(-vw / 2, at.x - s * r.width / 2);
        var right = Math.min(vw / 2, at.x + s * r.width / 2);
        var top = Math.max(-vh / 2, at.y - s * r.height / 2);
        var bottom = Math.min(vh / 2, at.y + s * r.height / 2);
        var x = (left + right) / 2;
        var y = (top + bottom) / 2;
        return {
          x: x, y: y, scale: Math.max((right - left) / vw, (bottom - top) / vh),
          innerX: (x - at.x) / s, innerY: (y - at.y) / s, zoom: s
        };
      }
    };
  }

  // 做到一半出錯時，已經改掉的樣式要全部還原，不能讓首頁停在按不到的狀態
  function choreograph(site, from, layer, reversed, withTitle, faint) {
    var undo = [];
    var animations = [];
    function clean() {
      animations.forEach(function (a) { a.cancel(); });
      undo.forEach(function (step) { step(); });
      layer.remove();
    }
    try {
      direct(site, from, layer, reversed, withTitle, faint, animations, undo);
    } catch (error) { clean(); throw error; }
    return {
      animations: animations,
      done: Promise.all(animations.map(function (a) { return a.finished; })).catch(function () {}),
      clean: clean
    };
  }

  function direct(site, from, layer, reversed, withTitle, faint, animations, restore) {
    if (!from.getBoundingClientRect().width) throw new Error("畫面沒有顯示，算不出鏡頭");
    var small = !from.classList.contains("bwz-window");
    var theatre = small ? null : from.closest(".bwz-theatre");
    var shaped = theatre && !theatre.classList.contains("bwz-theatre-plain");
    var go = travel(from, shaped ? 1.42 : 1.02);
    var book = document.getElementById("bwz-book");
    var duration = reversed ? 1200 : small ? 1000 : 1400;

    function play(el, at, options) {
      var list = frames(at);
      if (reversed) list.reverse();
      // 彩排時完全透明的圖不會真的畫，留一點點
      if (faint) list.forEach(function (frame) { if ("opacity" in frame) frame.opacity = Math.max(FAINT, frame.opacity); });
      animations.push(el.animate(list, Object.assign({ duration: duration, easing: "linear", fill: "both" }, options)));
    }
    function pin(el, name, value) {
      var old = el.style[name];
      el.style[name] = value;
      restore.push(function () { el.style[name] = old; });
    }

    if (!faint) {
      document.body.classList.add("is-diving");
      restore.push(function () { document.body.classList.remove("is-diving"); });
    }

    // 書：從小縮圖進去時只放大到合理的倍數，主要是那張圖在長大
    var bookZoom = Math.min(go.zoom, small ? 5 : 9);
    var b = book.getBoundingClientRect();
    pin(book, "willChange", "transform");
    pin(book, "transformOrigin", (go.fx - b.left) + "px " + (go.fy - b.top) + "px");
    play(book, function (t) { return { transform: "scale(" + Math.pow(bookZoom, ease(t)).toFixed(5) + ")" }; });
    try {
      play(document.body, function (t) { return { transform: "scale(" + (1.32 + 0.3 * ease(t)).toFixed(5) + ")" }; }, { pseudoElement: "::before" });
    } catch (error) { /* 瀏覽器不能動背景那一層就讓它不動 */ }

    var start = small ? Math.max(go.w / go.vw, go.h / go.vh) : go.fill(0).scale;

    if (!small) {
      // 窗裡先由短片換成進站的定格
      var inner = document.createElement("img");
      inner.className = "bwz-window-still";
      inner.alt = "";
      inner.decoding = "sync";
      inner.src = layer.querySelector(".bwz-dive-still").src;
      inner.style.width = (go.vw * start).toFixed(2) + "px";
      inner.style.height = (go.vh * start).toFixed(2) + "px";
      from.appendChild(inner);
      restore.push(function () { inner.remove(); });
      play(inner, function (t) {
        var f = go.fill(ease(t));
        return {
          transform: "translate(-50%,-50%) translate(" + f.innerX.toFixed(2) + "px," + f.innerY.toFixed(2) + "px) scale(" + (f.scale / start / f.zoom).toFixed(5) + ")",
          opacity: ramp(t, 0.04, 0.72).toFixed(3) // 慢慢溶過去，才不像突然換景
        };
      });
      // 前景的紙離鏡頭最近：放大得更快，往下掠過去
      theatre.querySelectorAll(".bwz-paper-front").forEach(function (paper) {
        var p = paper.getBoundingClientRect();
        pin(paper, "transition", "none");
        pin(paper, "transformOrigin", "50% 0");
        play(paper, function (t) {
          var e = ease(t);
          return { transform: "translate3d(0," + (p.height * 0.62 * e).toFixed(2) + "px,0) scale(" + (1 + 0.9 * e).toFixed(4) + ")" };
        });
      });
    }

    // 蓋在最上面的同一張定格，原寸、清楚；和窗裡那張一路重疊，最後才淡進來
    play(layer.querySelector(".bwz-dive-still"), function (t) {
      var e = ease(t);
      var f = go.fill(e);
      var scale = small ? Math.pow(start, 1 - e) : f.scale;
      var at = small ? go.offset(Math.pow(go.zoom, e)) : f;
      var cutX = small ? Math.max(0, (go.vw - go.w / start) / 2) * (1 - e) : 0;
      var cutY = small ? Math.max(0, (go.vh - go.h / start) / 2) * (1 - e) : 0;
      return {
        transform: "translate(" + at.x.toFixed(2) + "px," + at.y.toFixed(2) + "px) scale(" + scale.toFixed(5) + ")",
        clipPath: "inset(" + cutY.toFixed(1) + "px " + cutX.toFixed(1) + "px)",
        opacity: small ? 1 : ramp(t, 0.74, 0.97).toFixed(3)
      };
    });
    if (withTitle) addTitle(layer, site).forEach(function (el) {
      play(el, function (t) { return { opacity: ramp(t, 0.6, 0.92).toFixed(3) }; });
    });
  }

  function endRehearsal() {
    if (!rehearsal) return;
    rehearsal.clean();
    rehearsal = null;
  }

  // 顯示晶片第一次畫這些動作要先準備 0.3 秒，按下去才準備就會先頓一下。
  // 所以先用極慢的速度起個步，再收掉。
  function rehearse(options) {
    if (running || rehearsal || document.hidden || !options.from.getBoundingClientRect().width) return false;
    var layer = buildLayer(options.site);
    layer.style.pointerEvents = "none";
    layer.setAttribute("aria-hidden", "true");
    document.documentElement.appendChild(layer);
    try { rehearsal = choreograph(options.site, options.from, layer, false, options.site.joined, true); } catch (error) { return false; }
    rehearsal.done.catch(function () {});
    // 要真的在播，瀏覽器才會走和進站時一樣的路；放慢到五十分之一，只動不到一個像素
    rehearsal.animations.forEach(function (a) { a.playbackRate = 0.02; });
    var shot = rehearsal;
    window.setTimeout(function () { if (rehearsal === shot) endRehearsal(); }, 350);
    return true;
  }

  function enter(options) {
    if (running) return;
    endRehearsal();
    var site = options.site;
    var layer = buildLayer(site);
    var target = new URL(site.href, location.href);
    document.documentElement.appendChild(layer);
    var image = layer.querySelector("img");
    var left = false;

    function leave() {
      if (left) return;
      left = true;
      if (site.joined) {
        try { sessionStorage.setItem(KEY, JSON.stringify({ dir: "in", to: target.pathname, at: Date.now() })); } catch (e) { /* 存不了就直接進站 */ }
      }
      location.href = target.href;
    }

    // 推進途中轉了手機或改了視窗大小，鏡頭的位置就不對了：直接進站
    var width = window.innerWidth;
    window.addEventListener("resize", function turned() {
      if (left) window.removeEventListener("resize", turned);
      else if (window.innerWidth !== width) leave();
    });

    running = { site: site, from: options.from, shot: null, cancel: function () { left = true; } };
    var ready = image.decode ? image.decode().catch(function () {}) : Promise.resolve();
    Promise.race([ready, new Promise(function (resolve) { window.setTimeout(resolve, 260); })]).then(function () {
      if (left) return;
      try {
        running.shot = choreograph(site, options.from, layer, false, site.joined);
        running.shot.done.then(leave);
      } catch (error) { leave(); }
      window.setTimeout(leave, 2600);
    });
  }

  // 從網站回來：畫面收回書頁裡的窗
  function arrive(options) {
    var layer = options.layer || buildLayer(options.site);
    if (!layer.isConnected) document.documentElement.appendChild(layer);
    layer.style.background = "transparent";
    var shot;
    try { shot = choreograph(options.site, options.to, layer, true, false); } catch (error) { return Promise.resolve(); }
    var turned;
    var early = new Promise(function (resolve) {
      window.setTimeout(resolve, 2400);
      var width = window.innerWidth;
      turned = function () { if (window.innerWidth !== width) resolve(); };
      window.addEventListener("resize", turned);
    });
    return Promise.race([shot.done, early]).then(function () {
      window.removeEventListener("resize", turned);
      shot.clean();
    });
  }

  // 瀏覽器的「上一頁」把停在推進完成那一刻的首頁叫回來：從那裡倒著收回
  window.addEventListener("pageshow", function (event) {
    if (!event.persisted) return;
    try { sessionStorage.removeItem(KEY); } catch (e) { /* 沒有就算了 */ }
    if (!running) return;
    var last = running;
    running = null;
    // 沿用原本那張已經解碼的定格；重新建一張會慢幾格，底下的短片就先閃出來
    var seen = document.querySelector(".bwz-dive .bwz-dive-still");
    clear(last);
    var layer = buildLayer(last.site);
    if (seen) {
      seen.removeAttribute("style");
      layer.querySelector(".bwz-dive-still").replaceWith(seen);
    }
    layer.querySelector(".bwz-dive-still").setAttribute("decoding", "sync");
    arrive({ site: last.site, layer: layer, to: last.from.isConnected ? last.from : document.querySelector(".bwz-window") });
  });

  function clear(last) {
    if (last.shot) last.shot.clean();
    else document.querySelectorAll(".bwz-dive").forEach(function (el) { el.remove(); });
  }

  // 推進途中讀者按了上一頁：不進站了，回到書頁
  function cancel() {
    if (!running) return;
    running.cancel();
    clear(running);
    running = null;
  }

  window.BWZPassage = { enter: enter, arrive: arrive, rehearse: rehearse, cancel: cancel };
})();
