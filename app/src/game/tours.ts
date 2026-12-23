// Guided tours: a spotlight moves from one part of the screen to the next while Ohm, the mentor, explains it.
// Targets are `data-tour` attributes; a step whose target is not on screen is skipped.
import { create } from 'zustand';
import type { Localized } from '../i18n';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });

export interface TourStep { target: string | null; text: Localized }
export type TourId = 'home' | 'bench' | 'results' | 'layout';

export const TOURS: Record<TourId, TourStep[]> = {
  home: [
    { target: null, text: L('嗨，我是歐姆！我來帶你看一下這個實驗室怎麼用，只要一分鐘。隨時可以按「跳過」。', 'Hi, I\'m Ohm! Let me show you around the lab. It takes a minute, and you can skip any time.') },
    { target: 'home-mission', text: L('這裡是你目前的任務：哪一關、要做什麼。', 'This is your current mission: which level, and what to build.') },
    { target: 'home-start', text: L('按這個按鈕就會進入關卡，開始動手。', 'Press this to enter the level and start building.') },
    { target: 'tree', text: L('這顆晶片就是你的地圖：一大塊是一章，一小格是一關。過關的格子會通電發亮，橘框的可以玩，有鎖的要先完成前面的關卡。可以拖曳、滾輪放大，走近一點看。', 'This chip is your map: each block is a chapter, each cell a level. Passed cells light up, orange frames are playable, and locked ones need earlier levels first. Drag, or scroll to look closer.') },
    { target: 'nav-basics', text: L('完全沒學過電學也沒關係！「基礎訓練營」用小遊戲教你電壓、電流這些基本觀念。', 'Never studied electricity? No problem: the Boot camp teaches voltage, current and the other basics with small games.') },
    { target: 'nav-codex', text: L('每過一關就會解鎖一張圖鑑卡，忘記了可以回來翻。', 'Every level you pass unlocks a codex card you can look back at.') },
    { target: 'nav-settings', text: L('字太小、想換語言或深色模式，都在設定裡。每個頁面右上角的「?」可以重看這段導覽。', 'Text too small, another language, or dark mode? It\'s all in Settings. The "?" button at the top right replays this tour.') },
  ],
  bench: [
    { target: null, text: L('這是你的工作台。我們一格一格看，每一區都有自己的工作。', 'This is your workbench. Let\'s go through it one area at a time.') },
    { target: 'cards', text: L('教學小卡：用圖和小遊戲講解這一關的觀念，隨時可以再看。', 'Tutorial cards: the level\'s idea explained with pictures and small games. Reopen them any time.') },
    { target: 'formulas', text: L('公式小抄：這一關會用到的公式，一直放在這裡，不用背。', 'The formula sheet: the formulas this level needs, always here, no memorising.') },
    { target: 'mission', text: L('任務卡：這一關要做什麼、怎樣算成功。忘記了就點它打開。下面的規格表就是過關條件。', 'The mission card: what to build and how to win. Click it whenever you forget; the specs below it are the pass conditions.') },
    { target: 'parts', text: L('零件庫：點一個零件，再點中間的畫布就能放下。數字是這一關最多能用幾個。', 'The parts panel: click a part, then click the canvas to drop it. The number is how many you may use.') },
    { target: 'canvas', text: L('畫布：在這裡擺零件、拉線。腳位碰在一起就算接上。滾輪縮放，拖曳空白處可以移動畫面。', 'The canvas: place parts and draw wires here. Touching pins connect. Scroll to zoom and drag empty space to pan.') },
    { target: 'toolbar', text: L('工具列：拉線、旋轉、刪除、復原……把滑鼠停在按鈕上會顯示快捷鍵。', 'The toolbar: wire, rotate, delete, undo… Hover a button to see its shortcut key.') },
    { target: 'calc', text: L('計算機（Ctrl+K）：可以直接打 9/1m 這種帶單位的算式，也有這一關公式的填空計算。', 'The calculator (Ctrl+K): type sums with units like 9/1m, or use fill-in versions of this level\'s formulas.') },
    { target: 'run', text: L('接好了就按「模擬」！電腦會真的計算你的電路。', 'When it\'s wired, press Simulate! The computer really works out your circuit.') },
    { target: 'specs', text: L('規格表：模擬後，達成的會變成綠色勾勾。全部打勾就過關，拿到星星。', 'The specs: after simulating, the ones you meet turn into green ticks. Tick them all to pass and earn stars.') },
    { target: 'results', text: L('下方會畫出波形和數值，看看電路實際上做了什麼。', 'Waveforms and numbers show up down here, so you can see what your circuit actually did.') },
    { target: 'hints', text: L('卡住了？右下角的提示一次給一點，前三個隨便看。卡太久的話，提示按鈕會慢慢發亮提醒你。', 'Stuck? The hints in the bottom-right corner come one at a time, and the first three are free. If you\'re stuck for a while, the hint button glows.') },
    { target: 'redo', text: L('想從頭再來，就按「重做這一關」。好了，開始動手吧！', 'To start over, press "Redo this level". Now go build something!') },
  ],
  results: [
    { target: 'specs', text: L('你的第一次模擬完成了！看規格表：綠色勾勾是達成，紅色叉叉是還差一點，旁邊的小條顯示差多少。', 'Your first simulation is done! In the specs, green ticks are met and red crosses are not yet; the little bar shows how far off you are.') },
    { target: 'results', text: L('這裡是模擬結果。波形可以放大、移動，看看電壓和電流怎麼變。', 'Here are the results. Zoom and pan the waveform to see how voltages and currents behave.') },
    { target: 'canvas', text: L('畫布上也會標出每個點的電壓和電流。改一改數值，再模擬一次，看看哪裡變了！', 'The canvas now shows voltages and currents too. Change a value, simulate again and see what moves!') },
  ],
  layout: [
    { target: null, text: L('歡迎來到佈局（layout）！這裡畫的是晶片真正的樣子：一層一層的長方形，從上面看下去。', 'Welcome to layout! Here you draw what the chip really looks like: layers of rectangles, seen from above.') },
    { target: 'mission', text: L('一樣先看任務卡：這一關要畫什麼。', 'As before, start with the mission card: what to draw.') },
    { target: 'layers', text: L('圖層：每種顏色是一種材料（多晶矽、金屬……）。先選圖層再畫，也可以用數字鍵 1–0 切換。', 'Layers: each colour is a material (polysilicon, metal…). Pick a layer before drawing, or press 1–0.') },
    { target: 'toolbar', text: L('工具：畫矩形、放現成的電晶體（PCell）、接觸窗、量尺。', 'Tools: draw rectangles, drop ready-made transistors (PCells), contacts and a ruler.') },
    { target: 'canvas', text: L('畫布：滾輪縮放，按 F 讓整個佈局剛好塞進畫面。', 'The canvas: scroll to zoom, press F to fit the whole layout.') },
    { target: 'run', text: L('畫好了就按「檢查」：DRC 檢查有沒有違反工廠規則，LVS 檢查接法對不對。', 'When done, press Check: DRC looks for broken factory rules and LVS checks the wiring.') },
    { target: 'results', text: L('檢查結果在這裡。有錯誤的話，點一下就會在畫布上標出位置。', 'Results appear here. Click an error to see where it is on the canvas.') },
    { target: 'hints', text: L('卡住了一樣可以看右下角的提示，最後一層會把參考答案疊在畫面上。', 'Hints in the bottom-right corner work the same way; the last tier overlays the reference layout on the canvas.') },
  ],
};

const seenKey = (id: TourId) => `adg.tour.${id}`;
export function tourSeen(id: TourId): boolean {
  try { return localStorage.getItem(seenKey(id)) === '1'; } catch { return true; }
}
export function resetTours() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('adg.tour.')) localStorage.removeItem(k); } catch { /* ignore */ }
}

interface TourState {
  id: TourId | null;
  step: number;
  start: (id: TourId) => void;
  /** Start only if this tour was never shown. */
  offer: (id: TourId) => void;
  go: (step: number) => void;
  stop: () => void;
}

export const useTour = create<TourState>((set, get) => ({
  id: null,
  step: 0,
  start: (id) => set({ id, step: 0 }),
  offer: (id) => { if (!get().id && !tourSeen(id)) set({ id, step: 0 }); },
  go: (step) => set({ step }),
  stop: () => {
    const id = get().id;
    if (id) try { localStorage.setItem(seenKey(id), '1'); } catch { /* ignore */ }
    set({ id: null, step: 0 });
  },
}));
