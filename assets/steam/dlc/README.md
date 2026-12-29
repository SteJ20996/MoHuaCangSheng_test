# 第二章「紙背」的 DLC 商店頁（草稿，2026-12-29）

為什麼這樣寫、Valve 的說明裡有寫與沒寫的：`docs/DAILY.md`〈二百九十八〉。上架的步驟：`docs/STEAM-RELEASE.md` §5.3b 與清單 E。

- `copy/`：四種語言的 Short Description（300 字元以內）與 About This DLC（BBCode）。簡體由繁體用 OpenCC tw2s 轉，再把鼠標、界面、雲存檔照大陸用語改；改了繁體要重轉。
- `screenshots/`：1920×1080，九張，照檔名的順序上傳；檔名尾巴是 Steam 的語言名。庫裡只收繁體那一套，另外三種語言照 `scenes.mjs` 檔頭的用法（`SHOT_LANG=en|hans|ja`）重拍就有。遊戲引擎自己畫的實機畫面，不加宣傳字。
- `scenes.mjs`：九個場景，給 `../capture-shots.mjs` 用（`SCENES=` 指到這個檔），從「剛斃共工」的存檔（`scripts/test-saves/make-winter.cjs … gong`）順地維下去再擺；用法在檔頭。

**不劇透**：根下那個人（連假名）、紙會怎樣、有哪幾種結局都不寫、不入鏡；四凶停在出招那一刻，不演怎麼破。**不寫價錢與日期。**

還沒做：DLC 自己的圖（頁首、直式這些）。要哪幾種，公開的說明沒寫清楚，建好 DLC 以後照後台的欄位做。
