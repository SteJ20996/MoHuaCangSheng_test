# 紙背聲景試聽稿（v0.10.75，`docs/DAILY.md`〈二百二十九〉）

〈一百七十四〉說好紙背自己的背景聲先做試聽、聽過再放進遊戲；在那之前紙背借用地上的「洞窟」。

- 五種候選（甲 地道、乙 黑水邊、丙 若木根下、丁 塊尖的大廳、戊 透以後的白天）原本寫在這裡的 `scenes.js`；v0.10.76 使用者「跟著你的建議走」五種全收，搬到 `ch2/amb.js`（第二章的 depot），在哪裡放哪一處由 `ch2/back.js` 的 `ambScene()` 挑。試聽頁與量響度照舊用這裡的版型與腳本，讀的是 `ch2/amb.js`。
- `page.tpl.html`：照 `scripts/ambience/page.tpl.html` 改的版型，只列紙背幾處與洞窟（對照）。
- `build.py`：寫出 `dist/ambience-ch2.html`（發佈到試聽頁的 Artifact https://claude.ai/artifact/9McpQ4Gdg8HnSGji5xiMVa ）。
- `render.mjs`：照 `scripts/ambience/render.mjs`，多載 `ch2/amb.js`，用 OfflineAudioContext 算成 WAV、量 RMS 與峰值（在這個資料夾裡跑：`NODE_PATH=$(npm root -g) node render.mjs 40 '' wav`）；響度另用 `ffmpeg -i x.wav -af ebur128 -f null -` 量，照它調 `trim`，跟洞窟差不多響。
