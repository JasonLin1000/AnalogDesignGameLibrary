// What a level shows besides its circuit. On the first visit: one toy to play with (`play`), then the job ticket.
// `notes` are cheat cards for later, one picture and one line each; players open them when they want to.
// Keep them short: text.test.ts limits their length.
import type { Localized } from '../i18n';
import type { Layout } from '../layout/types';
import type { Schematic } from '../schematic/types';
import { L } from './build';
import * as F from './figures';

export type Figure =
  | { sch: Schematic; values?: boolean; height?: number }
  | { lay: Layout; height?: number }
  | { keys: [string, Localized][] }
  | { widget: WidgetName };

export type WidgetName = 'bode-rc' | 'prefix' | 'power' | 'sine' | 'db' | 'rc-step'
  | 'diode' | 'mos-iv' | 'cs-amp' | 'ringing' | 'tempco' | 'mos-top'
  | 'game-plumber' | 'game-cake' | 'game-tower' | 'game-door' | 'game-gate' | 'game-copier'
  | 'game-seesaw' | 'game-tug' | 'game-pole'
  | 'game-thermo' | 'game-parking' | 'game-symmetry' | 'game-line'
  | 'toy-led' | 'toy-lanes' | 'toy-hiss' | 'toy-voice' | 'toy-lamps' | 'toy-shadow' | 'toy-batch' | 'toy-radio'
  | 'toy-hold' | 'toy-stairs' | 'toy-wall' | 'toy-race' | 'toy-yield';

/** A multiple-choice concept check; the explanation shows after any answer. */
export interface Quiz { options: Localized[]; answer: number; explain: Localized }

export interface Slide { title: Localized; body?: Localized; fig?: Figure; quiz?: Quiz }

export interface Deck {
  /** The toy shown before the job ticket, with a dare for a title. */
  play?: { dare: Localized; widget: WidgetName };
  notes: Slide[];
}

const k = (key: string, zh: string, en: string): [string, Localized] => [key, L(zh, en)];
const play = (zh: string, en: string, widget: WidgetName) => ({ dare: L(zh, en), widget });
const note = (tzh: string, ten: string, bzh: string, ben: string, fig: Figure): Slide => ({ title: L(tzh, ten), body: L(bzh, ben), fig });

export const INTROS: Record<string, Deck> = {
  // ---------------- chapter 0 ----------------
  '0-0': { notes: [
    note('快捷鍵', 'Shortcuts', '不用背。按鈕上都有寫。', 'No need to memorise these. The buttons show them.', { keys: [
      k('W', '拉線', 'Draw a wire'), k('R', '旋轉', 'Rotate'), k('E', '鏡像', 'Mirror'),
      k('Q / 雙擊', '改參數', 'Edit parameters'), k('L', '網路標籤', 'Net label'), k('P', '探針看波形', 'Probe a waveform'),
      k('Del', '刪除', 'Delete'), k('Ctrl+Z', '復原', 'Undo'), k('F', '縮放到全圖', 'Fit to view'),
      k('Ctrl+Enter', '模擬', 'Simulate'), k('Ctrl+C / V', '複製 / 貼上', 'Copy / paste'), k('框選 / Shift+點', '一次選很多個', 'Select several'),
    ] }),
  ] },
  '0-1': { play: play('讓水車轉到剛剛好', 'Spin the wheel just right', 'game-plumber'), notes: [
    note('V = I × R', 'V = I × R', '5 V 接 1 kΩ，流出 5 mA。你那題數字不一樣，自己除。', '5 V across 1 kΩ gives 5 mA. Your numbers differ, so do the division.', { sch: F.figOhm, height: 170 }),
    note('數字後面的小尾巴', 'The little letters after numbers', '百萬要寫 meg。寫 M，它會當成千分之一。', 'A million is meg. Type M and it means a thousandth.', { keys: [
      k('k', '× 1000', '× 1000'), k('meg', '× 1000000', '× 1000000'), k('m', '÷ 1000', '÷ 1000'), k('u', '÷ 1000000', '÷ 1000000'), k('n', '再 ÷ 1000', '÷ 1000 again'), k('p', '再 ÷ 1000', '÷ 1000 again'),
    ] }),
  ] },
  '0-2': { play: play('讓它亮，別讓它冒煙', 'Light it. Don\'t smoke it.', 'toy-led'), notes: [
    note('一顆擋在前面', 'One resistor in front', '電源 → 電阻 → LED → 地。5 V 扣掉 LED 的 1.8 V，剩的給電阻。', 'Supply → resistor → LED → ground. Take the LED\'s 1.8 V off the 5 V; the rest is the resistor\'s.', { sch: F.figLed, values: false, height: 170 }),
  ] },
  '0-3': { play: play('怎麼接，燈最亮？', 'Which wiring is brightest?', 'toy-lanes'), notes: [] },
  // ---------------- chapter 1 ----------------
  '1-1': { play: play('蛋糕切準一點', 'Cut the cake. Precisely.', 'game-cake'), notes: [
    note('刀子落在哪裡', 'Where the knife lands', 'Vout = Vin × R2 ÷ (R1 + R2)', 'Vout = Vin × R2 ÷ (R1 + R2)', { sch: F.figDivider, values: false, height: 190 }),
  ] },
  '1-2': { play: play('鈴響時，剛好裝到 63%', 'Hit 63 % when the bell rings', 'game-tower'), notes: [
    note('R × C 就是時間', 'R × C is a time', '1 kΩ × 1 µF = 1 ms。到了這個時間，裝到 63%。', '1 kΩ × 1 µF = 1 ms. By then it is 63 % full.', { sch: F.figRc, values: false, height: 170 }),
  ] },
  '1-3': { play: play('趕走嘶嘶，留住說話', 'Kick out the hiss, keep the voice', 'toy-hiss'), notes: [
    note('同一個 RC，換個用法', 'The same RC, a new job', '分界 f = 1 ÷ (2πRC)。', 'The border: f = 1 ÷ (2πRC).', { sch: F.figRc, values: false, height: 170 }),
    note('dB 用加的', 'dB just adds up', '每大 10 倍，加 20 dB。剩七成是 −3 dB，分界就定在那裡。', 'Ten times bigger adds 20 dB. −3 dB means 70 % is left, and that\'s where the border goes.', { widget: 'db' }),
    note('拖拖看頻率', 'Drag the frequency', '越往右，藍色越小、也越慢半拍。', 'Go right and the blue wave shrinks and lags.', { widget: 'bode-rc' }),
  ] },
  '1-4': { play: play('只留下說話的那個', 'Keep only the one who talks', 'toy-voice'), notes: [] },
  // ---------------- chapter 2 ----------------
  '2-1': { play: play('推得開那扇門嗎？', 'Can you push that door open?', 'game-door'), notes: [
    note('過了 0.6 V 就暴衝', 'Past 0.6 V it bolts', '慢慢往右拉，看它什麼時候翻臉。', 'Drag right slowly and see when it loses its temper.', { widget: 'diode' }),
  ] },
  '2-2': { play: play('當一下水閘管理員', 'Run the floodgate for a day', 'game-gate'), notes: [
    note('三支腳', 'Three legs', '閘極（gate）是把手。夠高，汲極（drain）就被拉到地。', 'The gate is the handle. High enough, and the drain gets pulled to ground.', { sch: F.figNmosSwitch, values: false, height: 180 }),
    note('彎的跟平的', 'The bend and the flat', '左邊會彎，像電阻，當開關用。右邊拉平，放大器用。', 'The bend on the left acts like a resistor: good for switches. The flat part is for amplifiers.', { widget: 'mos-iv' }),
  ] },
  '2-3': { play: play('閘極推幾格，才會亮 9 盞？', 'How far to push for 9 lamps?', 'toy-lamps'), notes: [
    note('平的那一段', 'The flat part', '把 VGS 超過門檻的部分加倍，線會跳到四倍高。', 'Push VGS twice as far past the threshold and the line jumps four times higher.', { widget: 'mos-iv' }),
  ] },
  '2-4': { notes: [] },
  // ---------------- chapter 3 ----------------
  '3-1': { play: play('電流影印店開張', 'The current copy shop is open', 'game-copier'), notes: [
    note('左邊讀，右邊印', 'Left reads, right prints', 'M1 的閘極接自己的汲極。兩顆共用閘極，電流就照寬度比例走。', 'M1\'s gate is tied to its own drain. They share a gate, so current follows the width ratio.', { sch: F.figMirror, values: false, height: 200 }),
  ] },
  '3-2': { play: play('翹大一點，別撞到地板', 'Swing big, don\'t hit the floor', 'game-seesaw'), notes: [
    note('進去往上，出來往下', 'Up goes in, down comes out', '增益 ≈ −gm × RD', 'Gain ≈ −gm × RD', { sch: F.figCsAmp, values: false, height: 180 }),
    note('把 RD 拉到太大看看', 'Make RD too big', '底部被切平，就是撞到地板了。', 'A flattened bottom means it hit the floor.', { widget: 'cs-amp' }),
  ] },
  '3-3': { play: play('換一個扛得動的人', 'Find someone who can carry it', 'toy-shadow'), notes: [
    note('從腳底拿輸出', 'Take the output from below', 'out 接在源極，下面放一顆電流源。基極也接源極，會更像。', 'out is at the source, with a current source below. Tie the body to the source for a closer copy.', { sch: F.figFollower, values: false, height: 220 }),
  ] },
  // ---------------- chapter 4 ----------------
  '4-1': { play: play('拔河，旗子只看差', 'Tug of war: only the difference counts', 'game-tug'), notes: [
    note('兩邊分同一份電流', 'Two sides, one current', 'inp 高一點，左邊就多拿一點，outn 往下、outp 往上。', 'Raise inp and the left takes more: outn drops, outp climbs.', { sch: F.figDiffPair, values: false, height: 210 }),
  ] },
  '4-2': { notes: [
    note('照這張接', 'Wire it like this', 'M5、M6 閘極都接 nbias。M3 閘極接自己的汲極。PFET 基極接 vdd，NFET 基極接地。', 'M5 and M6 gates go to nbias. M3\'s gate goes to its own drain. PFET bodies to vdd, NFET bodies to ground.', { sch: F.figOta, values: false, height: 320 }),
  ] },
  '4-3': { play: play('做 30 顆，看有幾顆能賣', 'Make 30. How many can you sell?', 'toy-batch'), notes: [] },
  // ---------------- chapter 5 ----------------
  '5-1a': { notes: [
    note('第二級長這樣', 'Stage two', 'M7 負責放大，M8 站在下面當電流源。', 'M7 amplifies. M8 stands below as a current source.', { sch: F.figSecondStage, values: false, height: 220 }),
  ] },
  '5-1b': { play: play('站穩，別晃', 'Stand still. Don\'t wobble.', 'game-pole'), notes: [
    note('補在中間', 'It goes in the middle', 'x1 → Rz → Cc → out。', 'x1 → Rz → Cc → out.', { sch: F.figTwoStage, values: false, height: 280 }),
    note('相位邊限有多重要', 'What phase margin does', '拉到 20° 看它發抖，再拉到 60°。', 'Drag it to 20° and watch it shiver, then to 60°.', { widget: 'ringing' }),
  ] },
  '5-1': { notes: [
    note('全家福', 'The family portrait', '第二級會翻一次，所以 vp 接 M2、vn 接 M1。', 'Stage two flips the signal, so vp goes to M2 and vn to M1.', { sch: F.figTwoStage, values: false, height: 300 }),
  ] },
  '5-2': { play: play('電台在說什麼？', 'What is the radio saying?', 'toy-radio'), notes: [] },
  // ---------------- chapter 6 ----------------
  '6-1a': { notes: [] },
  '6-1b': { notes: [
    note('先偷看下一關', 'A peek at the next level', '調 K，讓往下的和往上的加起來變平。', 'Turn K until the falling line and the rising line add up to flat.', { widget: 'tempco' }),
  ] },
  '6-1': { play: play('冷熱都不准動', 'Hot or cold, hold still', 'game-thermo'), notes: [
    note('K 就是 R2 ÷ R1', 'K is R2 ÷ R1', '在這裡找到變平的 K，回去照著挑電阻。', 'Find the K that goes flat here, then pick resistors to match.', { widget: 'tempco' }),
  ] },
  '6-2a': { notes: [
    note('先做右上角那顆', 'Just the top-right one', '這關只放 MPASS。其他的下一關再說。', 'Only MPASS this time. The rest can wait.', { sch: F.figLdo, values: false, height: 240 }),
  ] },
  '6-2b': { play: play('用手把電壓撐在 1.2 V', 'Hold 1.2 V by hand', 'toy-hold'), notes: [
    note('接法', 'How it connects', '+ 接 fb，− 接 vref。接反了，它會越修越歪。', '+ goes to fb, − to vref. Swap them and it corrects the wrong way.', { sch: F.figLdo, values: false, height: 240 }),
  ] },
  '6-2': { notes: [
    note('全部裝上去', 'All of it together', 'Vout = Vref × (1 + R1 ÷ R2)', 'Vout = Vref × (1 + R1 ÷ R2)', { sch: F.figLdo, values: false, height: 260 }),
  ] },
  // ---------------- chapter 7 ----------------
  '7-0': { notes: [
    note('現成的電晶體', 'A ready-made transistor', '上面是閘極，左右兩條紫色是源極和汲極。', 'The gate is on top. The two purple strips are source and drain.', { lay: F.figPcell, height: 220 }),
    note('快捷鍵', 'Shortcuts', '不用背。數字鍵照右邊圖層的順序。', 'No need to memorise these. The number keys follow the layer list on the right.', { keys: [
      k('1–0', '選圖層', 'Pick a layer'), k('R', '畫矩形', 'Draw a rectangle'), k('I', '放 PCell', 'Place a PCell'),
      k('O', '接觸窗堆疊', 'Contact stack'), k('L', '標籤', 'Label'), k('K', '量尺', 'Ruler'),
      k('N', '看網路', 'Show a net'), k('Q / 雙擊', '改座標、參數', 'Edit values'), k('C', '複製', 'Copy'),
      k('U', '復原', 'Undo'), k('F', '縮放到全圖', 'Fit to view'),
    ] }),
  ] },
  '7-1': { play: play('停滿它，但別貼太近', 'Fill the lot, mind the gap', 'game-parking'), notes: [
    note('一條跨過一塊', 'A strip across a block', '紅色上下要多伸出 0.13 µm，綠色兩側各留 0.25 µm。', 'The red sticks out 0.13 µm at each end. The green keeps 0.25 µm on each side.', { lay: F.figHandFet, height: 220 }),
    note('拉拉看 W 和 L', 'Drag W and L', '越寬電流越大，越長電流越小。', 'Wider means more current, longer means less.', { widget: 'mos-top' }),
  ] },
  '7-2': { play: play('從一樓爬到三樓', 'From the ground floor to the third', 'toy-stairs'), notes: [
    note('一支腳的完整樓梯', 'One leg with all its stairs', '按 O 切到 mcon，點在 li1 上。另外兩支照做。', 'Press O, switch to mcon, click on the li1. Do the same for the other two.', { lay: F.figContacts, height: 220 }),
  ] },
  '7-3': { notes: [
    note('別忘了接井', 'Don\'t forget the well', 'ntap 把 N 井接到 vdd，ptap 把基板接到 gnd。', 'ntap ties the N-well to vdd. ptap ties the substrate to gnd.', { lay: F.figWell, height: 220 }),
  ] },
  // ---------------- chapter 8 ----------------
  '8-1': { play: play('排到兩邊打平', 'Arrange them until it\'s a draw', 'game-symmetry'), notes: [
    note('A B B A', 'A B B A', 'A 站兩邊，B 站中間，平均位置就疊在一起。', 'A on the outside, B inside: same average position.', { lay: F.figAbba, height: 180 }),
  ] },
  '8-2': { play: play('離牆多遠才正常？', 'How far from the wall is far enough?', 'toy-wall'), notes: [
    note('自己畫一口大井', 'Draw a roomier well', 'PCell 附的井太小。用 nwell 再包一圈大的。', 'The PCell\'s own well is too tight. Draw a bigger nwell around it.', { lay: F.figWell, height: 200 }),
  ] },
  // ---------------- chapter 9 ----------------
  '9-1': { play: play('三條路，押哪一條？', 'Three roads. Which one wins?', 'toy-race'), notes: [
    note('細的、寬的', 'Thin and wide', '寬線電阻小，可是要裝的電也多。', 'A wide wire has less resistance but takes more charge to fill.', { lay: F.figWires, height: 160 }),
  ] },
  '9-2': { play: play('把電送到遠方', 'Send the power far away', 'game-line'), notes: [
    note('ΔV = I × R', 'ΔV = I × R', '線短一點、寬一點，或多疊幾層金屬。', 'Shorter, wider, or stack more metal.', { lay: F.figWires, height: 160 }),
  ] },
  // ---------------- chapter 10 ----------------
  '10-1': { play: play('先試產一批', 'Run a trial batch first', 'toy-yield'), notes: [
    note('參考管坐中間', 'The reference sits in the middle', 'O O R O O。兩邊的偏差就互相抵消。', 'O O R O O. The errors on each side cancel.', { lay: F.figRatio, height: 180 }),
  ] },
};
