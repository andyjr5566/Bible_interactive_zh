/* 首頁書本的翻頁動作。
 *
 *   BWZBookMotion.transition(book, { from, to, direction, commit, onSettling }) → Promise
 *
 * 做法：先複製舊畫面，馬上 commit，再把紙層疊在新畫面上翻過去。
 * 內容在動作開始前就已經是新的，所以動作被打斷只需要清掉紙層，不會蓋回舊狀態。
 * 紙層不接收操作，翻頁途中下面的連結照常可按。
 * 動態只看 data-motion，不看作業系統的「減少動態」。
 */
(function () {
  "use strict";

  var VIEWS = { cover: 1, index: 1, book: 1 };
  var NARROW = "(max-width: 760px)";
  var EDGE = 17; // 合起來時頁疊露出的寬度，和 book.css 相同
  var active = null;

  /* ── 小工具 ── */

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function ease(t) {
    return 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1));
  }

  function px(n) {
    return n.toFixed(2) + "px";
  }

  function div(className, style) {
    var el = document.createElement("div");
    el.className = className;
    if (style) Object.assign(el.style, style);
    return el;
  }

  // 用整頁座標量，commit 前後捲動位置不同也對得起來
  function pageRect(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
  }

  function child(book, className) {
    return book.querySelector(":scope > ." + className);
  }

  // 腳本用來認按鈕和頁面的屬性；複製品拿掉，才不會被當成真的
  var HOOKS = ["name", "autofocus", "data-open-book", "data-panel", "data-select",
    "data-pick", "data-enter", "data-site", "data-replay-cover"];

  // 書頁上的立體紙雕翻頁前已經收平，不必複製（裡面還有影片）
  function flat(el) {
    return el.tagName === "TEMPLATE" || el.tagName === "VIDEO" || el.hasAttribute("hidden") || el.classList.contains("bwz-theatre");
  }

  // 只複製畫面上的東西：收起的頁和模板整棵跳過，裡面的圖才不會被拉去下載。
  // 複製品也不可帶 id，免得跟真正的內容撞在一起。
  function copy(el) {
    if (el.nodeType === 3) return el.cloneNode(false);
    if (el.nodeType !== 1 || flat(el)) return null;
    var node = el.cloneNode(false);
    // 上百個網站的清單：畫面外的那些只留高度，不複製內容
    if (el.tagName === "LI" && el.parentNode.children.length > 24) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -240 || r.top > window.innerHeight + 240) {
        node.style.height = px(r.height);
        return node;
      }
    }
    if (node.id && !node.ownerSVGElement) node.removeAttribute("id");
    HOOKS.forEach(function (name) { node.removeAttribute(name); });
    if (node.tagName === "IMG") {
      node.setAttribute("loading", "eager");
      node.setAttribute("decoding", "sync");
    }
    for (var child = el.firstChild; child; child = child.nextSibling) {
      var twin = copy(child);
      if (twin) node.appendChild(twin);
    }
    return node;
  }

  function without(spread, sides) {
    var node = spread.cloneNode(true);
    sides.forEach(function (side) {
      var page = node.querySelector(".bwz-book-page-" + side);
      if (page) page.textContent = "";
    });
    return node;
  }

  function place(spread, w, h, x, y, bare) {
    var node = spread.cloneNode(true);
    if (bare) node.classList.add("bwz-turn-sheet");
    Object.assign(node.style, { left: px(x), top: px(y), width: px(w), height: px(h) });
    return node;
  }

  /* ── 時間軸：每段動作先算成關鍵影格，交給瀏覽器的合成器播 ── */

  function Timeline(duration, reversed) {
    this.duration = duration;
    this.reversed = reversed;
    this.steps = 36;
    this.queue = [];
  }

  Timeline.prototype.add = function (el, frameAt) {
    var frames = [];
    for (var k = 0; k <= this.steps; k += 1) {
      var u = k / this.steps;
      frames.push(frameAt(this.reversed ? 1 - u : u));
    }
    this.queue.push([el, frames]);
  };

  Timeline.prototype.play = function () {
    var options = { duration: this.duration, easing: "linear", fill: "both" };
    return this.queue.map(function (item) {
      return item[0].animate(item[1], options);
    });
  };

  /* ── 會彎的紙 ──
   * 一張紙切成幾條直的窄片，一片接在前一片的邊上，各自多轉一點就成了弧面。
   * angleAt(s, t)：離書溝比例 s 的地方，在時間 t 轉了幾度（0 在右、180 在左）。
   */
  function buildLeaf(tl, o) {
    var root = div("bwz-turn-leaf", { left: px(o.x), top: "0", width: px(o.w), height: px(o.h) });
    var sw = o.w / o.strips;
    var parent = root;

    function angle(i, t) {
      return i < 0 ? 0 : o.angleAt(o.strips > 1 ? i / (o.strips - 1) : 0, t);
    }

    function addFace(strip, i, back) {
      // 相鄰兩片重疊不到 1px，遮住接縫
      var lap = i === o.strips - 1 ? 0 : 0.7;
      var face = div("bwz-turn-face bwz-turn-face--" + (back ? "back" : "front"), { width: px(sw + lap) });
      var sheet = back ? o.back : o.front;
      if (sheet) {
        var from = back ? o.backX + o.w - (i + 1) * sw - lap : o.frontX + i * sw;
        face.appendChild(place(sheet, o.sheetW, o.h, -from, 0, true));
      } else {
        face.classList.add("bwz-turn-face--blank");
      }
      addShade(face, i, back);
      strip.appendChild(face);
    }

    // 影子在一片之內由一邊漸變到另一邊，相鄰兩片交界的深淺相同，看不出一格一格
    function addShade(face, i, back) {
      var strength = back ? 0.25 : 0.36;

      function dark(k, t) {
        return strength * Math.sin((angle(clamp(k, 0, o.strips - 1), t) * Math.PI) / 180);
      }

      // 靠書溝和靠書口兩邊的深淺
      function edges(t) {
        var here = dark(i, t);
        return [(dark(i - 1, t) + here) / 2, (here + dark(i + 1, t)) / 2];
      }

      function layer(className, opacityAt) {
        var el = div(className);
        face.appendChild(el);
        tl.add(el, function (t) {
          var e = edges(t);
          return { opacity: clamp(opacityAt(e[0], e[1]), 0, 1).toFixed(3) };
        });
      }

      // 背面左右相反
      var nearGutter = back ? "r" : "l";
      var nearEdge = back ? "l" : "r";
      layer("bwz-turn-shade", function (a, b) { return Math.min(a, b); });
      layer("bwz-turn-shade bwz-turn-ramp--" + nearGutter, function (a, b) {
        return (a - b) / (1 - Math.min(a, b));
      });
      layer("bwz-turn-shade bwz-turn-ramp--" + nearEdge, function (a, b) {
        return (b - a) / (1 - Math.min(a, b));
      });
    }

    function addStrip(i) {
      var strip = div("bwz-turn-strip", { left: px(i ? sw : 0), width: px(sw), height: px(o.h) });
      addFace(strip, i, false);
      addFace(strip, i, true);
      tl.add(strip, function (t) {
        return { transform: "rotateY(" + (angle(i - 1, t) - angle(i, t)).toFixed(3) + "deg)" };
      });
      parent.appendChild(strip);
      parent = strip;
    }

    for (var i = 0; i < o.strips; i += 1) addStrip(i);
    return root;
  }

  // 手先掀起紙邊，過了中線換成紙邊落後、最後貼平
  function curl(s, t, bend) {
    return clamp(180 * ease(t) + bend * Math.pow(s, 1.15) * Math.sin(2 * Math.PI * t), 0, 180);
  }

  // 透視的視點跟著讀者的畫面走，長頁才不會歪向一邊。
  // 視點偏上、焦距拉長，翻起的紙往上凸得少，不會壓到頂部導覽。
  function buildScene(originPageY, h, narrow) {
    var eye = clamp(window.scrollY + window.innerHeight * 0.3 - originPageY, 0, h);
    return div("bwz-turn-scene", {
      perspective: narrow ? "4200px" : "5200px",
      perspectiveOrigin: "50% " + px(eye)
    });
  }

  function addCast(tl, holder, side, style, opacityAt) {
    var cast = div("bwz-turn-cast bwz-turn-cast--" + side, style);
    holder.appendChild(cast);
    tl.add(cast, function (t) {
      return { opacity: clamp(opacityAt(t), 0, 1).toFixed(3) };
    });
  }

  /* ── 換頁 ── */

  function stageTurn(book, turn, shot, forward) {
    var spread = child(book, "bwz-book-spread");
    var area = pageRect(spread);
    var base = pageRect(book);
    if (!area.w || !area.h) return null;

    var narrow = window.matchMedia(NARROW).matches;
    var fresh = copy(spread);
    var earlier = forward ? shot.spread : fresh;
    var later = forward ? fresh : shot.spread;
    var tl = new Timeline(narrow ? 700 : 860, !forward);
    var ghost = div("bwz-turn-ghost", {
      left: px(area.x - base.x),
      top: px(area.y - base.y),
      width: px(area.w),
      height: px(area.h)
    });
    var half = area.w / 2;
    var scene = buildScene(area.y, area.h, narrow);

    if (narrow) {
      // 單張紙：往前翻是舊頁掀走，往回翻是上一頁蓋回來
      if (!forward) {
        var under = div("bwz-turn-half", { overflow: "hidden" });
        under.appendChild(place(shot.spread, area.w, area.h, 0, 0, true));
        ghost.appendChild(under);
      }
      addCast(tl, ghost, "right", { left: "0", right: "0" }, function (t) {
        return 0.95 * Math.sin(Math.PI * t) * (1.2 - t);
      });
      scene.appendChild(buildLeaf(tl, {
        x: 0, w: area.w, h: area.h, sheetW: area.w, strips: 5,
        front: earlier, frontX: 0, back: null, backX: 0,
        angleAt: function (s, t) { return curl(s, t, 40); }
      }));
      tl.add(scene, function (t) {
        return { opacity: clamp((1 - t) / 0.16, 0, 1).toFixed(3) };
      });
    } else {
      // 紙還沒蓋過去的那一側，先留著舊頁
      var stay = div("bwz-turn-half", {
        clipPath: forward ? "inset(0 50% 0 0)" : "inset(0 0 0 50%)"
      });
      stay.appendChild(place(without(shot.spread, [forward ? "right" : "left"]), area.w, area.h, 0, 0, true));
      ghost.appendChild(stay);

      addCast(tl, ghost, "right", { left: px(half), width: px(half) }, function (t) {
        return 1.5 * Math.sin(Math.PI * t) * (1 - t);
      });
      addCast(tl, ghost, "left", { left: "0", width: px(half) }, function (t) {
        return 1.5 * Math.sin(Math.PI * t) * t;
      });
      scene.appendChild(buildLeaf(tl, {
        x: half, w: half, h: area.h, sheetW: area.w, strips: 7,
        front: without(earlier, ["left"]), frontX: half,
        back: without(later, ["right"]), backX: 0,
        angleAt: function (s, t) { return curl(s, t, 46); }
      }));
    }

    ghost.appendChild(scene);
    turn.appendChild(ghost);
    return tl;
  }

  /* ── 開書、合書（同一段動作正放、倒放） ── */

  function buildBoard(tl, o) {
    var leaf = div("bwz-turn-leaf", { left: px(o.x), top: px(o.y), width: px(o.w), height: px(o.h) });
    var board = div("bwz-turn-board", { left: "0", width: "100%", height: "100%" });
    var front = div("bwz-turn-face bwz-turn-face--front", { width: "100%" });
    var back = div("bwz-turn-face bwz-turn-face--back", { width: "100%" });

    var cover = o.cover;
    Object.assign(cover.style, {
      width: px(o.coverW),
      height: px(o.coverH),
      transform: "scale(" + (o.w / o.coverW).toFixed(5) + "," + (o.h / o.coverH).toFixed(5) + ")",
      transition: "none"
    });
    front.appendChild(cover);

    if (o.lining) {
      back.classList.add("bwz-turn-face--lining");
      back.appendChild(o.lining);
    } else {
      back.classList.add("bwz-turn-face--blank");
    }

    [front, back].forEach(function (face, i) {
      var shade = div("bwz-turn-shade");
      // 襯裡的面比書板大，影子會多蓋到桌面，只壓在正面
      if (i === 1 && o.lining) return;
      face.appendChild(shade);
      tl.add(shade, function (t) {
        return { opacity: (0.5 * Math.sin((o.angleAt(t) * Math.PI) / 180)).toFixed(3) };
      });
    });

    board.appendChild(front);
    board.appendChild(back);
    board.appendChild(div("bwz-turn-edge"));
    leaf.appendChild(board);
    tl.add(board, function (t) {
      return { transform: "rotateY(" + (-o.angleAt(t)).toFixed(3) + "deg)" };
    });
    return leaf;
  }

  function stageBinding(book, turn, shot, opening) {
    var base = pageRect(book);
    var closed = opening ? shot.closed : base;
    var area = opening ? pageRect(child(book, "bwz-book-spread")) : shot.area;
    if (!area.w || !area.h || !closed.w || !closed.h) return null;

    var spread = opening ? copy(child(book, "bwz-book-spread")) : shot.spread;
    var cover = opening ? shot.cover : copy(child(book, "bwz-book-cover"));
    var narrow = window.matchMedia(NARROW).matches;
    var tl = new Timeline(opening ? (narrow ? 950 : 1200) : (narrow ? 800 : 1000), !opening);
    var ghost = div("bwz-turn-ghost", {
      left: px(area.x - base.x),
      top: px(area.y - base.y),
      width: px(area.w),
      height: px(area.h)
    });
    var scene = buildScene(area.y, area.h, narrow);
    var tilt = opening ? shot.tilt : 0;
    var block = div("bwz-turn-block");

    function coverAngle(t) {
      return Math.max(tilt * (1 - t), 180 * ease(t / (narrow ? 1 : 0.8)));
    }

    tl.add(block, function (t) {
      return { opacity: clamp(1 - t / 0.3, 0, 1).toFixed(3) };
    });

    if (narrow) {
      // 書紙從封面大小往外展開，封面往左掀出畫面；頁面不縮放，字不會變形
      var cx = closed.x - area.x;
      var cy = closed.y - area.y;
      var gaps = [cy, area.w - cx - closed.w, area.h - cy - closed.h, cx];
      Object.assign(block.style, {
        left: px(cx), top: px(cy), width: px(closed.w + EDGE), height: px(closed.h + EDGE)
      });
      ghost.appendChild(block);

      var sheet = div("bwz-turn-half");
      sheet.appendChild(place(spread, area.w, area.h, 0, 0, false));
      ghost.appendChild(sheet);
      tl.add(sheet, function (t) {
        var p = ease((t - 0.12) / 0.7);
        return {
          clipPath: "inset(" + gaps.map(function (g) {
            return px(g + (-50 - g) * p);
          }).join(" ") + ")"
        };
      });
      addCast(tl, sheet, "right", { left: "0", right: "0" }, function (t) {
        return Math.sin(Math.PI * t) * (1.3 - t);
      });
      scene.appendChild(buildBoard(tl, {
        x: cx, y: cy, w: closed.w, h: closed.h,
        cover: cover, coverW: closed.w, coverH: closed.h,
        lining: null, angleAt: coverAngle
      }));
      tl.add(scene, function (t) {
        return { opacity: clamp((1 - t) / 0.18, 0, 1).toFixed(3) };
      });
    } else {
      var css = getComputedStyle(book);
      var bx = parseFloat(css.getPropertyValue("--bk-board-x")) || 0;
      var bt = parseFloat(css.getPropertyValue("--bk-board-t")) || 0;
      var bb = parseFloat(css.getPropertyValue("--bk-board-b")) || 0;
      var half = area.w / 2;
      var bw = half + bx;
      var bh = area.h + bt + bb;
      // 合起來時，整本書縮到右半邊剛好等於封面，再一路放到展開的位置
      var sx = closed.w / bw;
      var sy = closed.h / bh;
      var tx = closed.x - area.x - sx * half;
      var ty = closed.y - area.y + sy * bt;
      var blank = without(spread, ["left", "right"]);
      // 翻開時那張空白扉頁印一枚藏書印；印在整張頁面上，窄片各取一段，拼起來只有一枚
      var flyleaf = blank;
      if (opening) {
        flyleaf = blank.cloneNode(true);
        var recto = flyleaf.querySelector(".bwz-book-page-right");
        if (recto) recto.appendChild(div("bwz-turn-bookplate"));
      }

      tl.add(ghost, function (t) {
        var p = ease(t / 0.92);
        var q = 1 - p;
        return {
          transform: "translate(" + px(tx * q) + "," + px(ty * q) + ") scale(" +
            (sx + (1 - sx) * p).toFixed(5) + "," + (sy + (1 - sy) * p).toFixed(5) + ")"
        };
      });

      Object.assign(block.style, {
        left: px(half), top: px(-bt), width: px(bw + EDGE), height: px(bh + EDGE)
      });
      ghost.appendChild(block);

      var right = div("bwz-turn-half", { clipPath: "inset(-70px -70px -70px 50%)" });
      right.appendChild(place(without(spread, ["left"]), area.w, area.h, 0, 0, false));
      ghost.appendChild(right);
      addCast(tl, ghost, "right", { left: px(half), width: px(half) }, function (t) {
        return 1.4 * Math.sin(Math.PI * t) * (1 - t);
      });

      scene.appendChild(buildBoard(tl, {
        x: half, y: -bt, w: bw, h: bh,
        cover: cover, coverW: closed.w, coverH: closed.h,
        lining: place(blank, area.w, area.h, bx, bt, false),
        angleAt: coverAngle
      }));
      // 封面後面跟著翻過去的第一張紙，背面就是左頁；角度不超過封面，才不會穿出去
      scene.appendChild(buildLeaf(tl, {
        x: half, w: half, h: area.h, sheetW: area.w, strips: 6,
        front: flyleaf, frontX: half,
        back: without(spread, ["right"]), backX: 0,
        angleAt: function (s, t) {
          var limit = coverAngle(t);
          var a = curl(s, clamp((t - 0.2) / 0.8, 0, 1), 42);
          return limit > 179.5 ? a : Math.min(a, Math.max(0, limit - 1));
        }
      }));
    }

    ghost.appendChild(scene);
    turn.appendChild(ghost);
    book.classList.add("bwz-is-binding");
    return tl;
  }

  /* ── 播放與收尾 ── */

  function clear(book, turn) {
    turn.textContent = "";
    book.classList.remove("bwz-is-binding");
  }

  function run(book, turn, tl, onSettling) {
    var animations = tl.play();
    // 往前翻的紙過了中線，右頁就露出來了：通知首頁可以讓紙雕立起來
    var settling = onSettling ? setTimeout(onSettling, tl.duration * 0.5) : 0;
    return new Promise(function (resolve) {
      var ended = false;
      var width = window.innerWidth;
      var me = { cancel: end };
      var watcher = new MutationObserver(function () {
        if (book.getAttribute("data-motion") === "off") end();
      });
      var timer = setTimeout(end, tl.duration + 500);

      // 手機網址列收放只改高度，不算版面改變
      function onResize() {
        if (window.innerWidth !== width) end();
      }

      function end() {
        if (ended) return;
        ended = true;
        clearTimeout(timer);
        clearTimeout(settling);
        watcher.disconnect();
        window.removeEventListener("resize", onResize);
        if (active === me) active = null;
        clear(book, turn);
        animations.forEach(function (a) { a.cancel(); });
        resolve();
      }

      active = me;
      watcher.observe(book, { attributes: true, attributeFilter: ["data-motion"] });
      window.addEventListener("resize", onResize);
      Promise.all(animations.map(function (a) { return a.finished; })).then(end, end);
    });
  }

  function canPlay(book, turn, from, to) {
    if (!turn || typeof turn.animate !== "function") return false;
    if (book.getAttribute("data-motion") === "off" || document.hidden) return false;
    if (!VIEWS[from] || !VIEWS[to] || (from === "cover" && to === "cover")) return false;
    var r = book.getBoundingClientRect();
    // 上百個網站的清單有好幾個螢幕高，整張翻會頓住：直接換頁
    if (r.height > window.innerHeight * 6) return false;
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
  }

  function takeShot(book, from) {
    if (from === "cover") {
      var cover = child(book, "bwz-book-cover");
      return {
        closed: pageRect(book),
        cover: copy(cover),
        // 滑鼠停在按鈕上時封面已微微掀起，從那個角度接著翻
        tilt: getComputedStyle(cover).transform === "none" ? 0 : 6
      };
    }
    var spread = child(book, "bwz-book-spread");
    return { area: pageRect(spread), spread: copy(spread) };
  }

  function transition(book, options) {
    var o = options || {};
    var turn = null;
    var shot = null;

    if (active) {
      // 上一段還在翻就又換頁：收掉紙層，直接到新畫面
      active.cancel();
    } else {
      try {
        turn = child(book, "bwz-book-turn");
        if (canPlay(book, turn, o.from, o.to)) shot = takeShot(book, o.from);
      } catch (error) {
        shot = null;
      }
    }

    // 全程只有這裡呼叫 commit
    try {
      if (typeof o.commit === "function") o.commit();
    } catch (error) {
      return Promise.reject(error);
    }
    if (!shot) return Promise.resolve();

    try {
      turn.setAttribute("inert", "");
      turn.textContent = "";
      var binding = o.from === "cover" || o.to === "cover";
      var tl = binding
        ? stageBinding(book, turn, shot, o.from === "cover")
        : stageTurn(book, turn, shot, o.direction !== "backward");
      if (tl) return run(book, turn, tl, !binding && o.direction !== "backward" ? o.onSettling : null);
    } catch (error) {
      // 動作做不出來就停在已經換好的新畫面
    }
    clear(book, turn);
    return Promise.resolve();
  }

  window.BWZBookMotion = { transition: transition };
})();
