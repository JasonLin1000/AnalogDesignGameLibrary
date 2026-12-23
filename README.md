# Analog Design Game

一款開源的類比電路設計學習遊戲：從「電是什麼」一路玩到類比 IP 設計、pre-sim、layout 與 post-sim。
An open-source learning game for analog IC design — from "what is electricity" to analog IP design, layout and post-layout simulation.

**[▶ 直接在瀏覽器玩 / Play in your browser](https://jasonlin1000.github.io/AnalogDesignGameLibrary/)**

![晶片首頁：每過一關，晶片就通電一塊 / The home screen is your chip: every level you pass powers one more cell](docs/images/home.jpg)

- **整個遊戲在做同一顆晶片 / The whole game builds one chip**：37 關是一顆助聽器晶片的 37 個零件，做好一個就通電一塊。37 levels, 37 parts of one hearing-aid chip.
- **你的設計會一直用下去 / Your designs carry on**：過關的電路會存進零件庫，後面的關卡可以直接拿來組裝。Circuits you pass go into a library that later levels can build with.
- **聽見你的晶片 / Hear your chip**：把你做的五級電路接起來一起模擬，用算出來的頻率響應播放音樂。Your five signal circuits are simulated together and music is played through the result.
- **退貨檯 / Returns desk**：壞掉的晶片寄回來了，用最少次量測找出兇手。每天一題。Find the broken part in as few measurements as you can, with a new case every day.
- **實驗室會感受到你的電路 / The lab feels your circuit**：放大器不穩，整個畫面跟著晃。An unstable amplifier shakes the whole screen.
- **真的模擬、真的製程 / Real simulation, real process**：ngspice（WebAssembly）+ SKY130，從歐姆定律一路做到 layout 與良率。From Ohm's law to layout and yield.

| 過關，零件通電 / Pass a level, power its part | 聽整顆晶片 / Hear the whole chip |
|---|---|
| ![過關畫面 / Win screen](docs/images/win.jpg) | ![整顆晶片 / The whole chip](docs/images/chip.jpg) |

## 下載 / Download

**[⬇ 下載 Windows 安裝檔（最新版）/ Download the Windows installer (latest)](https://github.com/JasonLin1000/AnalogDesignGameLibrary/releases/latest)**

- 一般電腦（Intel / AMD）：`AnalogDesignLab_<版本>_x64-setup.exe`
- ARM 電腦（Snapdragon 等）：`AnalogDesignLab_<版本>_arm64-setup.exe`

雙擊安裝，可從「設定 → 應用程式」解除安裝。安裝檔未簽章，SmartScreen 若出現警告請按「其他資訊 → 仍要執行」。
Not code-signed: if SmartScreen warns, choose "More info" → "Run anyway".

## 專案 / Project

- 模擬核心：ngspice（WebAssembly）+ SkyWater SKY130 真實元件模型
- 規劃：[docs/PLAN.md](docs/PLAN.md)
- 類似專案調查與改進清單：[docs/IMPROVEMENTS.md](docs/IMPROVEMENTS.md)
- 模擬引擎：[engine/README.md](engine/README.md)
- 內容：11 章 37 關——電路基礎、半導體、放大器、差動與運放、Bandgap / LDO、layout（DRC / LVS）、匹配佈局、寄生抽取與 post-sim、tape-out 良率；外加沙盒、關卡編輯器與圖鑑
- 遊戲本體：[app/README.md](app/README.md)（`cd app && npm install && npm run dev`）

- 桌面版：[app/src-tauri/README.md](app/src-tauri/README.md)（Tauri 2；`npm run tauri build` 產生 Windows 安裝檔，含解除安裝）

License: Apache-2.0（程式碼）；SKY130 模型依其原始 Apache-2.0 授權。
