// Guided tours in small bites: Ohm shows two or three things, then hands over ("your turn"); the next bite comes
// once the player has done it. Targets are `data-tour` attributes; a step whose target is not on screen is skipped.
import { create } from 'zustand';
import type { Localized } from '../i18n';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });

export interface TourStep { target: string; text: Localized }
export type Course = 'home' | 'bench' | 'layout';
export type TourId = 'home' | 'bench1' | 'bench2' | 'bench3' | 'bench4' | 'results' | 'layout1' | 'layout2' | 'layout3';

export const TOURS: Record<TourId, TourStep[]> = {
  home: [
    { target: 'home-mission', text: L('嗨，我是歐姆！這裡是你現在的任務，按下面的按鈕就開始。', 'Hi, I\'m Ohm! This is your current mission. Press the button below to begin.') },
    { target: 'tree', text: L('這顆晶片就是地圖：一大塊是一章，一小格是一關。過關的會亮起來，橘框的可以玩。可以拖曳，也可以滾輪放大。', 'This chip is the map: each block is a chapter, each cell a level. Passed ones light up, orange frames are playable. Drag it, or scroll to zoom.') },
    { target: 'home-dock', text: L('想先學基本觀念，就去「基礎訓練營」。想換口味，就去「退貨檯」修別人的晶片。其他的，之後慢慢逛。', 'For the basics, visit the Boot camp. For a change, fix broken chips at the Returns desk. Explore the rest whenever you like.') },
  ],
  bench1: [
    { target: 'mission', text: L('歡迎來到工作台！先看任務卡：這一關要做什麼。忘記了就點它。', 'Welcome to the workbench! Start with the mission card: what to build. Click it whenever you forget.') },
    { target: 'guide', text: L('第一關有清單帶路，做到一步就自動打勾。', 'The first level has a checklist. Each step ticks itself when you do it.') },
    { target: 'parts', text: L('零件都在這裡。點一個零件，再點中間的畫布，就放下去了。', 'The parts live here. Click one, then click the canvas in the middle to drop it.') },
  ],
  bench2: [
    { target: 'canvas', text: L('放好了！腳位碰在一起，或用線連起來，就算接上。滾輪可以縮放，拖曳空白處可以移動畫面。', 'Placed! Pins connect when they touch or are joined by a wire. Scroll to zoom, drag empty space to pan.') },
    { target: 'toolbar', text: L('按「拉線」（或 W 鍵），點起點、再點終點。零件方向不對，就選取它按 R 旋轉。', 'Press Wire (or W), click where it starts, then where it ends. If a part faces the wrong way, select it and press R to rotate.') },
  ],
  bench3: [
    { target: 'specs', text: L('都接好了！這裡是過關條件。達成的會變成綠色勾勾。', 'All connected! These are the pass conditions. The ones you meet turn into green ticks.') },
    { target: 'run', text: L('按「模擬」，電腦就會真的算出你的電路會怎樣。', 'Press Simulate and the computer really works out what your circuit does.') },
  ],
  // on a later level, once the basics are familiar
  bench4: [
    { target: 'formulas', text: L('你已經會用工作台了！還有三個幫手。公式小抄：這一關會用到的公式都在這裡，不用背。', 'You know the workbench now! Three more helpers. The formula sheet: everything this level needs, no memorising.') },
    { target: 'calc', text: L('計算機（Ctrl+K）：可以直接打 9/1m 這種帶單位的算式。', 'The calculator (Ctrl+K): type sums with units, like 9/1m.') },
    { target: 'hints', text: L('卡住了就看提示，一次給一點，前三個隨便看。', 'Stuck? Hints come one at a time, and the first three are free.') },
  ],
  results: [
    { target: 'specs', text: L('第一次模擬完成！紅色叉叉是還差一點，旁邊的小條顯示差多少。', 'Your first simulation is done! A red cross means not yet; the little bar shows how far off you are.') },
    { target: 'canvas', text: L('畫布上標出了每個點的電壓和電流。改一改數值，再模擬一次，看看哪裡變了！', 'The canvas now shows voltages and currents. Change a value, simulate again and see what moves!') },
  ],
  layout1: [
    { target: 'mission', text: L('歡迎來到佈局！這裡畫的是晶片真正的樣子：一層一層的長方形，從上面看下去。', 'Welcome to layout! Here you draw what the chip really looks like: layers of rectangles, seen from above.') },
    { target: 'layers', text: L('每種顏色是一種材料。先選圖層再畫，也可以用數字鍵 1–0 切換。', 'Each colour is a material. Pick a layer before drawing, or press 1–0.') },
    { target: 'toolbar', text: L('「矩形」用來畫，「PCell」是現成的電晶體，點一下就能放。', 'Rectangle draws; PCell is a ready-made transistor you can drop in.') },
  ],
  layout2: [
    { target: 'canvas', text: L('畫得不錯！滾輪縮放，按 F 讓整個佈局剛好塞進畫面。', 'Nice! Scroll to zoom, press F to fit the whole layout.') },
    { target: 'run', text: L('「檢查」會看兩件事：DRC 看有沒有違反工廠規則，LVS 看接法對不對。', 'Check looks at two things: DRC for broken factory rules, LVS for correct wiring.') },
  ],
  layout3: [
    { target: 'results', text: L('檢查結果在這裡。點一個錯誤，畫布上就會標出位置。', 'Results appear here. Click an error to see where it is on the canvas.') },
    { target: 'hints', text: L('卡住了一樣可以看提示，最後一層會把參考答案疊在畫面上。', 'Stuck? Hints work here too; the last tier overlays the reference layout.') },
  ],
};

/** "Your turn": what the player does after a bite, and the bite that follows once it is done. */
export const TASKS: Partial<Record<TourId, { text: Localized; target: string; next?: TourId }>> = {
  bench1: { target: 'parts', next: 'bench2', text: L('換你試試：從右邊拿一個零件，放到畫布上。', 'Your turn: take a part from the right and drop it on the canvas.') },
  bench2: { target: 'canvas', next: 'bench3', text: L('換你試試：把零件的每一隻腳都接到電路上。', 'Your turn: connect every pin of your part to the circuit.') },
  bench3: { target: 'run', text: L('換你試試：按「模擬」。', 'Your turn: press Simulate.') },
  layout1: { target: 'canvas', next: 'layout2', text: L('換你試試：在畫布上放一個 PCell，或畫一個矩形。', 'Your turn: drop a PCell or draw a rectangle on the canvas.') },
  layout2: { target: 'run', text: L('換你試試：按「檢查」。', 'Your turn: press Check.') },
};

export const COURSES: Record<Course, TourId[]> = { home: ['home'], bench: ['bench1', 'bench2', 'bench3', 'bench4'], layout: ['layout1', 'layout2', 'layout3'] };
const courseOf = (id: TourId): Course | undefined => (Object.keys(COURSES) as Course[]).find((c) => COURSES[c].includes(id));

const seenKey = (id: string) => `adg.tour.${id}`;
const mark = (id: TourId) => { try { localStorage.setItem(seenKey(id), '1'); } catch { /* ignore */ } };
export function tourSeen(id: TourId): boolean {
  // before the tours were split, one key covered the whole course
  try { return localStorage.getItem(seenKey(id)) === '1' || localStorage.getItem(seenKey(courseOf(id) ?? id)) === '1'; } catch { return true; }
}
export function resetTours() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('adg.tour.')) localStorage.removeItem(k); } catch { /* ignore */ }
}

interface TourState {
  id: TourId | null;
  step: number;
  /** The bite whose "your turn" is waiting to be done. */
  task: TourId | null;
  /** The task was just done: a short cheer before the next bite. */
  cheer: boolean;
  /** Replaying from the "?" button: bites follow one another without tasks. */
  replay: boolean;
  start: (c: Course) => void;
  /** Start only if this bite was never shown. */
  offer: (id: TourId) => void;
  /** Start the first bite of a course the player has not seen yet. */
  offerCourse: (c: Course) => void;
  go: (step: number) => void;
  /** The last step was read: on to the task, or the end. */
  finish: () => void;
  /** Which tasks are done right now; moves on if the waiting one is among them. */
  report: (done: Partial<Record<TourId, boolean>>) => void;
  /** Close, and do not offer the rest of this course again. */
  skip: () => void;
  /** Leaving the screen: forget a waiting task (its next bite is offered on the next visit). */
  leave: () => void;
}

const idle = { id: null, step: 0, task: null, cheer: false, replay: false };
export const useTour = create<TourState>((set, get) => ({
  ...idle,
  start: (c) => set({ ...idle, id: COURSES[c][0], replay: true }),
  offer: (id) => { const s = get(); if (!s.id && !s.task && !tourSeen(id)) set({ ...idle, id }); },
  offerCourse: (c) => { const id = COURSES[c].find((x) => !tourSeen(x)); if (id) get().offer(id); },
  go: (step) => set({ step }),
  finish: () => {
    const { id, replay } = get();
    if (!id) return;
    mark(id);
    const course = courseOf(id), next = course && COURSES[course][COURSES[course].indexOf(id) + 1];
    if (replay) set(next ? { id: next, step: 0 } : idle);
    else set({ ...idle, task: TASKS[id] ? id : null });
  },
  report: (done) => {
    const { task, cheer } = get();
    if (!task || cheer || !done[task]) return;
    const next = TASKS[task]!.next;
    if (!next) { set(idle); return; }
    set({ cheer: true });
    setTimeout(() => { if (get().task === task) set(tourSeen(next) ? idle : { ...idle, id: next }); }, 1100);
  },
  skip: () => {
    const id = get().id ?? get().task;
    if (id) for (const x of COURSES[courseOf(id) ?? 'home'].includes(id) ? COURSES[courseOf(id)!] : [id]) mark(x);
    set(idle);
  },
  leave: () => set(idle),
}));
