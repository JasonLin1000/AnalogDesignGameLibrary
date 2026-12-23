# 交接筆記(30 行內,每次結束前更新)
- 目標:類比 IC 學習遊戲,37 關合成一顆助聽器晶片。規劃與各版說明在 docs/PLAN.md(7.7–7.11 是最近的)。
- 已完成:0.7.0 已發布(main aba9db0,Windows x64/ARM64 安裝檔 + 網頁版)。
- 已完成(2026-12-23):文字與圖改寫(PLAN 7.11);過關不打斷、路口、逐步教學(PLAN 7.12)。已提交並更新網頁版。
- 下一步(依順序):
  1. 收集玩家對路口(2-2、0-2、4-1)和第一關教學的回饋。
  2. 使用者要的話,再打包新的 Windows 安裝檔(目前安裝檔還是 0.7.0,沒有這些改動)。
- 已決定:先玩再說明;同一件事只說一次;歐姆語氣冷冷的、句子短;小測驗改成「跟歐姆打賭」。
- 已否決:抽象方塊的概念動畫、靜態插圖卡(玩家看不懂,已刪除)。
- 不可更動:過關條件與 localStorage 的 adg.* 鍵名(會弄壞舊存檔)。
- 使用者沒說就不要提交、推送或發布。
- 重要檔案:app/src/levels/(ch*.ts 關卡、missions.ts 工單、intros.ts 小抄、bets.ts 打賭、forks.ts 路口)、
  app/src/ui/Toys.tsx + game/toys.ts(玩具)、app/src/i18n/(中英文要一起改)、levels/text.test.ts(文字規則)。
- 指令(在 app/):npx tsc --noEmit;npm run build;測試分兩份同時跑:
  npx vitest run --exclude "**/riddles.test.ts" --exclude "**/levels.test.ts"
  npx vitest run src/game/riddles.test.ts src/levels/levels.test.ts
- 更新網頁版:npm run build → 把 app/dist 內容加 .nojekyll 放到 gh-pages 分支 → 推送,約 35 秒生效。
- 打包安裝檔:看 app/src-tauri/README.md(要設 RC,兩個 target 各跑一次)。
- 已知陷阱:
  - localhost:5174 是使用者在玩的,不要動它的存檔;測試用 app-preview(5175,要先 build)。
  - 部分檔案是 CRLF,腳本取代前先轉 LF,否則會默默失敗。
  - ch7.ts 用 tr( 不是 L(。
  - requestAnimationFrame 第一個時間可能早於起點,要 Math.max(0, …)。
