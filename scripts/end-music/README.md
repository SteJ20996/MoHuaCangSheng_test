# 結局音樂試聽稿（還沒進遊戲）

第二章三種結局（`ch2/ending.js` 的翻、斷、透）各配一段音樂，給使用者試聽、挑（`docs/DAILY.md`〈二百二十九〉四、〈二百三十一〉）。挑定以後再搬進 `ch2/`，由 `CH2_END.play()` 開演時一起放。

- `scores.js`：`END_MUSIC`（`SCENES` 每段的長度、畫面上的點、遊戲原有的提示聲；`SCORES` 三段各兩份：甲照畫面配滿、乙疏；`TRIM` 量過響度後的大小；`play(ctx, dest, kind, v, { offset })`）。樂器借 `src/fightmusic.js` 的 `FIGHT_MUSIC.bank()`，所以要先載它。
- `capture.cjs`：從遊戲裡把三段結局一格一格截下來（`CH2_END.seek()`），用 ffmpeg 接成不帶聲音的 mp4：`node scripts/end-music/capture.cjs http://127.0.0.1:8131/ 資料夾`（要先開 `python3 -m http.server 8131`）。
- `render.mjs`：離線算成 WAV 量響度：`NODE_PATH=$(npm root -g) node scripts/end-music/render.mjs 資料夾 [cues]`，再 `ffmpeg -i x.wav -af ebur128=peak=true -f null -`。
- `build.py`：`python3 scripts/end-music/build.py 錄好的畫面所在的資料夾` → `dist/end-music.html`（發佈到 Artifact）。
