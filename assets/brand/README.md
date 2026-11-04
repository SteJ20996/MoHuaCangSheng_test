# 標誌原檔（v0.9.42）

《墨畫蒼生》（InkWild）的標誌 E「山鷹離峰」：一隻展翅的墨鷹，從手寫的「山」字中峰起飛。使用者定稿，2026-11-04。

| 檔案 | 是什麼 |
|---|---|
| `InkWild-E-Shan-Icon.svg` | 圖示：只有鷹與「山」，1024 見方 |
| `InkWild-E-Shan-TC.svg` | 字標：圖示＋直排「墨畫／蒼生」（墨畫在右、蒼生在左）＋ InkWild ＋朱印「寫意」 |

- 「墨畫蒼生」「寫意」是霞鶩文楷 TC Bold（SIL OFL 1.1）轉成的外框；「InkWild」的西文字型與授權還沒記，要問使用者。
- 墨色 `#26231f`、朱印 `#b4392a`、紙色 `#efe5cf`。
- 桌面版的圖示由 `scripts/make-icons.mjs` 從 `InkWild-E-Shan-Icon.svg` 產生（`desktop/icon.ico`、`desktop/icon.png`），換了原檔重跑一次。
- 起始頁標題右邊的標誌是這兩條 path 直接寫進 `index.html` 的 `#title-mark`，換了原檔要一起換。
- 直排字標 `InkWild-E-Shan-TC.svg` 從 v0.9.44 起就是起始頁的標題（`index.html` 的 `#title-logo`，內嵌向量）；改了原檔要另抄進 `index.html`。
- 為什麼墊紙色方塊、小尺寸為什麼描粗，見 `docs/DAILY.md`〈二十八〉；48 以下貼著圖裁、24 以下不畫細邊（v0.9.43，16 點看得清楚），見〈二十九〉。
