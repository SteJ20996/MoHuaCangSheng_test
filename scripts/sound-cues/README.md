# 提示聲試聽稿（v0.9.122 起，還沒進遊戲）

- `cues.js`：魄的低語（`Whisper`，照距離與方位）、獸撲上來前的一聲（`pounceWarn`，長度照 `src/entities.js` 的 `POUNCE_WARN`）、燈帽的蠟燭快燒完（`candleLow`）、灶火快熄（`fireLow`），以及背景聲一處「遠洋」（`OPEN_SEA`，照 `src/amb.js` 的 `SCENES` 寫法）。全用 Web Audio 合成，沒有錄音檔。
- `page.tpl.html`：試聽頁版型；`python3 build.py 輸出路徑` 把 `src/sfx.js`、`src/amb.js`、`cues.js` 填進去，就是發佈到 Artifact 的那一頁。
- `measure.mjs`：無頭 Chromium 的 OfflineAudioContext 照遊戲的路（`SFX.out` 0.45、背景聲照預設音量）算成 WAV，再用 ffmpeg 的 ebur128 量響度（`NODE_PATH=$(npm root -g) node measure.mjs 輸出資料夾`，在這個資料夾裡跑）。對照：虎嘯瞬時最大 −27 LUFS、海邊整體 −39。

使用者聽過、說要放進遊戲，再定：低語跟著哪一隻魄、屋裡有燈時要不要小聲；預警聲接在 `maul()` 記下 `warnT` 的那一刻；蠟燭、灶火在剩多少時響；遠洋照 `world.openSea()` 或方圓十五格沒有陸地挑。
