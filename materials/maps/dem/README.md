# 約書亞記 24 章：高程圖（DEM）

三張經緯度裁切的高程圖，來源為 AWS Open Data「Terrain Tiles」（Tilezen／Joerd，Terrarium 編碼）。

## 檔案

| 名稱 | 範圍（東經／北緯） | zoom | 像素 | 每像素約 |
|---|---|---|---|---|
| `shechem_valley` | 35.20–35.36 / 32.16–32.27 | 13 | 933 x 758 | 16 m |
| `canaan` | 34.0–36.6 / 31.0–33.0 | 10 | 1894 x 1718 | 130 m |
| `wide` | 28.5–48.0 / 26.5–38.5 | 7 | 1776 x 1301 | 1040 m（北）至 1100 m（南） |

每張三個檔：`<name>_height.png`（16 位元灰階）、`<name>_hillshade.png`（8 位元暈渲）、`<name>_meta.json`。
另附 `<name>_preview_color.png`（高度著色加暈渲，只供肉眼檢查，不是正式資料）。

## 怎麼讀高程

`height.png` 是 uint16，像素值 = 高程公尺 + `elevation_offset`（11000，三張相同）。讀回來：`elevation_m = value - 11000`。1 單位 = 1 公尺（四捨五入）。

## 投影與像素對應

圖是 Web Mercator（EPSG:3857）瓦片像素直接裁切，沒有重新投影。zoom z 時世界寬 N = 256 x 2^z 像素。每張 meta 的 `origin_world_px` 是裁切左上角在世界像素座標的位置。

- 經緯度轉圖上像素：`X = (lon+180)/360*N - origin_x`；`Y = (0.5 - ln((1+sin lat)/(1-sin lat))/(4π))*N - origin_y`
- 反推：`lon = (X+origin_x)/N*360-180`；`lat = atan(sinh(π*(1-2*(Y+origin_y)/N)))`

裁切取整數像素邊界（向外取整），所以 `actual_bbox` 比要求的範圍略大不到一個像素。X 軸和經度成線性；Y 軸不是緯度的線性函數，要用上式。地面每像素公尺數隨緯度為 `2πR cos(lat) / N`（meta 內有南北端數值）。

## 重新產生

```
python -I scripts/make_dem.py <新的空暫存資料夾> <本資料夾>     # 下載瓦片、裁切、輸出三種檔
python -I scripts/make_preview.py <本資料夾>                      # 彩色預覽
python -I scripts/check_dem.py <本資料夾>                         # 自我檢查
```

瓦片網址：`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`；高程 = `(R*256 + G + B/256) - 32768` 公尺。下載的瓦片只當資料讀，不執行。下載日期見 meta。

暈渲：方位 315 度、高度角 45 度，垂直誇大（shechem 1.5、canaan 3、wide 6），坡度用每列實際地面像素大小計算。

## 署名

官方要求見 Tilezen/Joerd：<https://github.com/tilezen/joerd/blob/master/docs/attribution.md>（資料來源清單：<https://github.com/tilezen/joerd/blob/master/docs/data-sources.md>；託管於 <https://registry.opendata.aws/terrain-tiles/>）。官方要求依使用的資料來源列出署名，並放在「對該媒介合理的位置」。本區域（以色列、約旦、埃及、敘利亞、兩河流域）實際用到 SRTM、GMTED2010（陸地）與 ETOPO1（海底），請在網站頁尾或資料來源處寫：

> Terrain data: Mapzen / Tilezen Terrain Tiles (AWS Open Data). SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration.

中文版可寫：「地形資料：Terrain Tiles（Tilezen，AWS 開放資料）；SRTM 與 GMTED2010 資料由美國地質調查局（USGS）提供；ETOPO1 資料來自美國國家海洋暨大氣總署（NOAA）。」並附連結 <https://github.com/tilezen/joerd/blob/master/docs/attribution.md>。同一段文字已寫入每張 meta 的 `license_and_attribution`。

註：官方文件對各來源另有「正式致謝」措辭（例如 ETOPO1：DOC/NOAA/NESDIS/NCEI），需要更完整時照該文件。我沒有逐瓦片核對每個區域實際用了哪個來源；wide 範圍較大，發布前建議再對一次官方 data-sources 文件。

## 自我檢查結果

- 以巴路山（搜尋 35.2865E 32.2325N 周圍 ±0.02 度）：最高 949 m，位置約 35.2732E 32.2341N。文獻約 940 m，差 9 m，屬 SRTM 精度內。
- 基利心山（搜尋 35.2745E 32.2000N 周圍）：最高 879 m，位置約 35.2732E 32.2004N。文獻約 881 m，差 2 m。
- shechem_valley 全圖高程 24–949 m；示劍（Nablus）市區約 541 m。
- canaan 負高程：死海北岸 -383、死海中段 -415、加利利海 -216、耶利哥附近約旦谷 -236；死海一帶方框（35.3–35.7E, 31.0–31.8N）最低 -570（位置約 35.509E 31.195N，湖心），多數死海像素約 -400（中位數）；地中海外海最深約 -1731。
- 目視：三張 hillshade 與彩色預覽均已看過。canaan 的海岸線、約但河谷（加利利海至死海）清楚；wide 的地中海岸、尼羅河谷與三角洲、蘇伊士灣、亞喀巴灣、敘利亞—黎巴嫩裂谷、托羅斯山脈可辨認。灰階 hillshade 在平地與海面都是中灰，海岸線與尼羅河谷在灰階圖上較不明顯，彩色預覽上清楚。

## 已知限制

- Terrarium 在此區陸地多半是 SRTM（約 30 m）；shechem_valley 用 zoom 13（約 16 m/像素）是內插放大，細節不會比 30 m 更細。
- 海面在 SRTM 區為 0 m，外海由 ETOPO1 補成負值（解析度粗，海底看起來平滑模糊）。
- 死海、加利利海等湖面在資料裡是水面高程（SRTM 取湖面），湖底深度不一定反映真實。
