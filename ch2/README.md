# ch2：第二章（地下、地維之後）

第二章在 Steam 上是 DLC，內容要能另放一個 depot（只有買了的人會下載；`docs/DAILY.md`〈一百四十五〉）。所以第二章的東西都放在這個資料夾，跟本體分得開：

- 程式（`ch2/*.js`）、資料表、聲音、圖都放這裡，本體（`src/`）不直接引用裡面的東西。
- 本體只留一個載入點：桌面版看 `ch2/` 在不在、Steam 說有沒有這個 DLC（`isDlcInstalled`），都有才載進來；網頁版的正式服新連結只帶第二章的頭一段（下地維、到第一處地方為止，〈一百四十七〉，使用者 2026-11-23 定）。
- 本體裡跟第二章有關、但不算內容的（例如走到天柱下時地維開不開、存檔記「走過地維」、沒有 DLC 時送回天柱下），寫在 `src/`，不放這裡。
- 版號：第二章這條線寫 v0.10.x，v0.10.0 是地維；第二章上架那天改 1.0（2026-11-23 使用者定）。

## 現在有的（v0.10.0）

- `back.js`：紙背（`BackWorld`、紙背的字與生成）、接上本體的 `CH2.attach(game)`（地縫、換面、燈帽升級、黃獸、低頭看紙、存讀）。
- `descent.js`：下去與上來的過場（`CH2_CUT`，由 `scripts/mock/descent.html` 搬來）。
- `descent-audio.js`：過場的聲音（`CH2_AUDIO`，由 `scripts/mock/descent-audio.html` 搬來）。

`index.html` 在 `src/game.js` 前載這三個檔；沒有它們，`game.ch2` 是 `null`，遊戲照舊只有地上。

設計與樣張：`docs/DAILY.md`〈一百三十〉–〈一百四十九〉、`docs/mock/`、`scripts/mock/`。
