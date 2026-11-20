# Steam 商店與遊戲庫的圖

2026-11-20 收進來；尺寸照 `docs/STEAM-RELEASE.md` 4.2。「定」是使用者看過說可以的，「候選」是做了、使用者還沒點頭的。

## store/（商店頁）

| 檔 | 欄位 | 尺寸 | 狀態 |
|---|---|---|---|
| `header_capsule_920x430.png` | Header Capsule（也當 Library Header Capsule） | 920×430 | 定：夜裡一盞燈、四周是字，魄在光外（使用者：「這張圖可以保留」） |
| `main_capsule_1232x706.png` | Main Capsule | 1232×706 | 定：「蜃」字為主、孤帆在字海裡（使用者：「這張作為輪播大封面可以」） |
| `main_capsule_1232x706_zh.png` | Main Capsule 的繁中在地化版（字標中文在上） | 1232×706 | 候選 |
| `small_capsule_462x174.png` | Small Capsule | 462×174 | 候選（標誌要縮小也看得清，所以幾乎只放字標） |
| `vertical_capsule_748x896.png` | Vertical Capsule | 748×896 | 候選 |
| `page_background_1438x810.png` | Page Background（選填） | 1438×810 | 定：使用者的海景（`source/sea-highview_1671x941.png`）縮小 |

## library/（遊戲庫）

| 檔 | 欄位 | 尺寸 | 狀態 |
|---|---|---|---|
| `library_hero_3840x1240.png` | Library Hero | 3840×1240 | 定：使用者的海景，取原圖第 300–840 列放大 2.3 倍。整張沒有字（遊戲庫大圖不能有任何字） |
| `library_logo_en_1280.png` | Library Logo（英文） | 1280×282，透明底 | 候選；位置建議選上方正中，壓在天際線那一帶 |
| `library_logo_zh_1280.png` | Library Logo（繁中在地化） | 1280×401，透明底 | 候選 |
| `library_capsule_600x900.png` | Library Capsule | 600×900 | 候選 |

## screenshots/（截圖）

九張都是遊戲引擎畫的實機畫面（一格 56 點，在遊戲裡能調到的放大範圍內；留著遊戲介面、沒加宣傳字），1920×1080，存成 JPG（品質 92，PSNR 36–48 dB，看不出跟 PNG 的差別）。共 6.5MB——Steam 截圖加 GIF 總共要在 15MB 以下，原本的 PNG 九張是 23MB，超了。

1. `01-night-lamp.jpg` 夜裡點燈
2. `02-stargazing.jpg` 觀星（星官連線）
3. `03-farming.jpg` 種田（作物字一筆一筆長）
4. `04-thunderstorm.jpg` 雷雨
5. `05-sea-shen.jpg` 海上遇蜃
6. `06-fengxi-charge.jpg` 封豨衝撞
7. `07-xiushe.jpg` 修蛇
8. `08-gonggong.jpg` 共工
9. `09-bifang.jpg` 畢方

## source/

- `sea-highview_1671x941.png`：使用者 2026-11-20 給的海景原圖（高處看海、天際線約在第 381 列）。頁面背景與遊戲庫大圖都從它出。

## 還缺的、要注意的

- **解析度**：海景原圖 1671 寬，遊戲庫大圖要放大 2.3 倍，4K 螢幕上偏軟。有 3840 寬以上的原圖就照同一個裁法重出。
- **AI 申報**：圖若是用 AI 繪圖工具做的，Content Survey 的「Pre-Generated」要勾（`docs/STEAM-RELEASE.md` 4.3）。
- **在地化**：Header 的中文版還沒做；Small、Vertical、Library Capsule 目前只有一版（字標中英並列）。
- 做法：頁首與輪播封面是 canvas 程式畫的（字的透視、夜色、燈光），截圖是照 SteJoy 庫錄影的辦法寫的擷取腳本；兩者的程式在當時的工作區，沒收進庫。
