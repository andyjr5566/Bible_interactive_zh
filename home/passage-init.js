(function () {
  // 換頁時由瀏覽器把兩邊的畫面接起來；動態關掉時整個不用（home.js 切換開關時也會改它）
  var join = document.createElement("style");
  join.id = "bwz-page-join";
  join.textContent = "@view-transition { navigation: auto; }";
  document.head.appendChild(join);
  try { join.disabled = localStorage.getItem("bible-interactive:motion") === "off"; } catch (e) { /* 照預設 */ }

  // 從網站回到總覽：第一格就蓋上那一站的畫面，之後由 passage.js 把它收回書頁裡。
  var record = null;
  try {
    if (localStorage.getItem("bible-interactive:motion") === "off") return;
    var raw = sessionStorage.getItem("bible-interactive:passage");
    sessionStorage.removeItem("bible-interactive:passage");
    record = JSON.parse(raw);
  } catch (e) { return; }
  if (!record || record.dir !== "out" || Date.now() - record.at > 30000) return;
  var site = JSON.parse(document.getElementById("bwz-data").textContent).sites[record.site];
  if (!site) return;
  var tall = innerWidth / innerHeight < 0.75;
  var layer = document.createElement("div");
  layer.className = "bwz-dive";
  layer.style.background = site.tone;
  var image = document.createElement("img");
  image.className = "bwz-dive-still";
  image.alt = "";
  image.setAttribute("decoding", "sync");
  image.setAttribute("fetchpriority", "high");
  image.src = tall ? site.stillTall : site.still;
  layer.appendChild(image);
  document.documentElement.appendChild(layer);
  // 後面的程式萬一沒載到，不能讓定格一直蓋著；接手後由 home.js 取消
  var limit = setTimeout(function () { layer.remove(); }, 5000);
  window.BWZReturn = { site: record.site, layer: layer, limit: limit };
})();
