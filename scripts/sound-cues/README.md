# 提示聲試聽稿（v0.9.122 起；v0.9.123 放進遊戲）

- 聲音本身（v0.9.123 起搬進遊戲，原本的 `cues.js` 拿掉）：`src/sfx.js` 的 `SFX.cue`——魄的低語（`Whisper`，照距離與方位）、獸撲上來前的一聲（`pounceWarn`，長度照 `src/entities.js` 的 `POUNCE_WARN`）、燈帽的蠟燭快燒完（`candleLow`）、灶火快熄（`fireLow`），以及 `src/amb.js` 的 `SCENES` 裡背景聲一處「遠洋」（`opensea`）。全用 Web Audio 合成，沒有錄音檔。
- `page.tpl.html`：試聽頁版型；`python3 build.py 輸出路徑` 把 `src/sfx.js`、`src/amb.js` 填進去（另墊一行把 `SFX.cue` 與遠洋接成頁面用的 `CUES`），就是發佈到 Artifact 的那一頁。
- `measure.mjs`：無頭 Chromium 的 OfflineAudioContext 照遊戲的路（`SFX.out` 0.45、背景聲照預設音量）算成 WAV，再用 ffmpeg 的 ebur128 量響度（`NODE_PATH=$(npm root -g) node measure.mjs 輸出資料夾`，在這個資料夾裡跑）。對照：虎嘯瞬時最大 −27 LUFS、海邊整體 −39。

使用者聽過（「聲音都可以，放進遊戲」），v0.9.123 這樣接：低語跟著十格內最近的那隻魄（`game.whisperTick()`，暫停、開著介面、倒下時收起）；預警聲接在 `entities.js` 的 `maul()` 記下 `warnT` 的那一刻（`game.pounceCue()`）；燈帽的蠟燭剩六十、二十息各響一聲（`candleCue()`），十格內點著的灶鼎剩三十息響一聲（`fireCue()`）；遠洋照 `world.deepSea()`（淼、方圓十八格沒有陸地與灘），船上、水裡才放。
