# 背景聲試聽稿（v0.9.109，還沒進遊戲）

- `ambience.js`：十二處背景聲的合成（`window.AMB`：`SCENES`、`Runner`）。全用 Web Audio，沒有錄音檔；要進遊戲時接在 `src/sfx.js` 的 `SFX.out` 後面。
- `page.tpl.html`：試聽頁的版型，`/*AMBIENCE*/` 換成 `ambience.js` 的內容就是發佈到 Artifact 的那一頁（https://claude.ai/artifact/CeTHMvpACv3ZEUr46gHdvR ）。
- `render.mjs`：用無頭 Chromium 的 OfflineAudioContext 算成 WAV、量峰值（`NODE_PATH=$(npm root -g) node render.mjs 秒數 [id,id] 輸出資料夾`，在這個資料夾裡跑）；響度另用 `ffmpeg -i x.wav -af ebur128 -f null -` 量，`SCENES[].trim` 照它調到差不多響。

使用者聽過、決定要放進去再談：哪一格算哪一處、交界怎麼淡入淡出、音量另一條、手機耗電。見 `docs/DAILY.md`〈一百零二〉。
