# 背景聲試聽稿（v0.9.109；v0.9.116 起進了遊戲）

- 合成在 `src/amb.js`（v0.9.116 從這裡的 `ambience.js` 搬過去；`window.AMB`：`SCENES`、`Runner`，遊戲用的 `want()`／`halt()`／`dim()`／`setVol()`）。全用 Web Audio，沒有錄音檔，接在 `src/sfx.js` 的 `SFX.out` 後面。
- `page.tpl.html`：試聽頁的版型，`/*AMBIENCE*/` 換成 `src/amb.js` 的內容就是發佈到 Artifact 的那一頁（https://claude.ai/artifact/CeTHMvpACv3ZEUr46gHdvR ）。
- `render.mjs`：用無頭 Chromium 的 OfflineAudioContext 算成 WAV、量峰值（`NODE_PATH=$(npm root -g) node render.mjs 秒數 [id,id] 輸出資料夾`，在這個資料夾裡跑）；響度另用 `ffmpeg -i x.wav -af ebur128 -f null -` 量，`SCENES[].trim` 照它調到差不多響。

v0.9.116 使用者定放進遊戲：哪一格算哪一處在 `src/game.js` 的 `ambScene()`，見 `docs/DAILY.md`〈一百一十〉。
