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
    { target: 'home-mission', text: L('嗨，我是歐姆。這是你現在的工作，按下面就開始。', 'Hi, I\'m Ohm. This is your job right now. Press below to start.') },
    { target: 'tree', text: L('這顆晶片就是地圖。亮的做完了，橘框的可以做。可以拖，也可以滾輪放大。', 'This chip is the map. Lit parts are done, orange ones are open. Drag it, scroll to zoom.') },
    { target: 'home-dock', text: L('沒學過電，去「基礎訓練營」。想抓兇手，去「退貨檯」。', 'Never studied electricity? Boot camp. Want to catch a culprit? Returns desk.') },
  ],
  bench1: [
    { target: 'mission', text: L('這關要做什麼，寫在這裡。忘了就點它。', 'What to make is written here. Click it if you forget.') },
    { target: 'guide', text: L('照著清單做，做到會自己打勾。', 'Follow the list. It ticks itself.') },
    { target: 'parts', text: L('零件在這裡。點一個，再點畫布，就放下去了。', 'Parts are here. Click one, then click the canvas to drop it.') },
  ],
  bench2: [
    { target: 'canvas', text: L('放好了。滾輪縮放，按住右鍵拖動畫面。', 'It\'s in. Scroll to zoom, hold the right button and drag to move around.') },
    { target: 'toolbar', text: L('按「拉線」或 W，點起點，再點終點。零件方向不對就按 R。', 'Press Wire or W, click the start, then the end. Part facing the wrong way? Press R.') },
  ],
  bench3: [
    { target: 'specs', text: L('接好了。這裡要全部變成綠色勾勾。', 'Connected. All of these need to turn into green ticks.') },
    { target: 'run', text: L('按「模擬」，看它活不活。', 'Press Simulate and see if it lives.') },
  ],
  // on a later level, once the basics are familiar
  bench4: [
    { target: 'formulas', text: L('今天多認識三個幫手。這關的公式都在這裡，不用背。', 'Three more helpers today. This level\'s formulas are here. Don\'t memorise them.') },
    { target: 'calc', text: L('計算機（Ctrl+K）。9/1m 這種算式可以直接打。', 'The calculator (Ctrl+K). You can type sums like 9/1m.') },
    { target: 'hints', text: L('卡住就看提示。前三個不扣分。', 'Stuck? Take a hint. The first three are free.') },
  ],
  results: [
    { target: 'specs', text: L('算完了。紅色叉叉還沒過，小條是還差多少。', 'Done. Red crosses haven\'t passed. The little bar is how far off they are.') },
    { target: 'canvas', text: L('每個點的電壓和電流都標在圖上。改個數字，再按一次。', 'Voltages and currents are on the drawing. Change a number and run it again.') },
  ],
  layout1: [
    { target: 'mission', text: L('現在是從正上方看晶片。你畫的長方形，工廠會照著做。', 'You\'re looking at the chip from straight above. The factory builds the rectangles you draw.') },
    { target: 'layers', text: L('一種顏色是一種材料。先選顏色再畫，或按 1–0。', 'One colour, one material. Pick a colour and draw, or press 1–0.') },
    { target: 'toolbar', text: L('「矩形」自己畫。「PCell」是現成的電晶體。', 'Rectangle is for drawing. PCell is a ready-made transistor.') },
  ],
  layout2: [
    { target: 'canvas', text: L('畫下去了。滾輪縮放，按 F 看全部。', 'It\'s down. Scroll to zoom, F to see everything.') },
    { target: 'run', text: L('「檢查」會看合不合規矩，還有接得對不對。', 'Check looks at the rules, and at whether it\'s wired right.') },
  ],
  layout3: [
    { target: 'results', text: L('結果在這裡。點一個錯誤，畫布會指給你看。', 'Results are here. Click an error and the canvas points at it.') },
    { target: 'hints', text: L('卡住就看提示。最後一個會把答案疊上來。', 'Stuck? Take a hint. The last one overlays the answer.') },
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
/** Count these bites as seen. */
export const markTours = (ids: TourId[]) => ids.forEach(mark);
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
