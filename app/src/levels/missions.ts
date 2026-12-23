// Mission cards: each level's task in plain words for someone who has never studied electronics.
// Shown as the last tutorial card, then pinned at the top of the brief. The exact specs stay in `level.specs`;
// the card adds an everyday reading of each one (see game/specText.ts).
import type { Localized } from '../i18n';
import { L } from './build';

export interface Mission {
  /** What to do, in one or two plain sentences. */
  goal: Localized;
  /** Why it matters: where this shows up in a real chip or gadget. */
  why?: Localized;
  /** The level needs arithmetic: the card points at the calculator. */
  calc?: boolean;
}

export const MISSIONS: Record<string, Mission> = {
  '0-0': {
    goal: L('先認識工具：放一顆電阻，把它接在電池和「地」之間，然後按「模擬」。左邊的清單會帶你一步一步做。', 'Get to know the tools: place a resistor, connect it between the battery and "ground", then press Simulate. The checklist on the left walks you through it.'),
    why: L('之後每一關都是用這些工具：放零件、接線、模擬、看結果。', 'Every later level uses these same tools: place, wire, simulate, read the result.'),
  },
  '0-1': {
    goal: L('電池是 9 V，你要選一顆電阻，讓流出來的電流剛好是 1 mA（千分之一安培）。', 'The battery is 9 V. Pick one resistor so exactly 1 mA (a thousandth of an amp) flows.'),
    why: L('電阻就像水管裡的窄口：越窄，流過的水越少。', 'A resistor is like a narrow spot in a pipe: the narrower it is, the less water gets through.'),
    calc: true,
  },
  '0-2': {
    goal: L('把 LED 點亮，但不能燒掉它：串一顆電阻，讓 LED 的電流在 5 到 15 mA 之間。', 'Light the LED without burning it out: put a resistor in series so its current is between 5 and 15 mA.'),
    why: L('手機、遙控器上每一顆小燈旁邊，幾乎都有一顆這樣的限流電阻。', 'Almost every little light on a phone or remote has a current-limiting resistor like this next to it.'),
    calc: true,
  },
  '0-3': {
    goal: L('只有 1 kΩ 的電阻可以用，你要把它們串起來、並起來，拼出剛好的大小，讓電流是 1.5 mA。', 'You only have 1 kΩ resistors. Join them in series and in parallel to build just the right value so 1.5 mA flows.'),
    why: L('晶片裡常常只有一種標準大小的電阻，要靠組合拼出需要的值。', 'Chips often offer one standard resistor size; designers combine them to get the value they need.'),
    calc: true,
  },
  '1-1': {
    goal: L('電源是 3.3 V，但你需要 1.2 V。用兩顆電阻把電壓「切一塊」出來，送到 out。', 'The supply is 3.3 V but you need 1.2 V. Use two resistors to cut out a slice of the voltage and send it to out.'),
    why: L('晶片裡到處都需要不同的電壓，分壓器是最簡單的做法。', 'Chips need many different voltages; a divider is the simplest way to make one.'),
    calc: true,
  },
  '1-2': {
    goal: L('電容像一個水塔，電阻像水龍頭。調整它們，讓水塔剛好在 1 毫秒時裝到 63%。', 'A capacitor is like a water tank and a resistor like the tap. Tune them so the tank is 63% full at exactly 1 millisecond.'),
    why: L('這種「充電需要多久」決定了計時器、閃爍燈和觸控按鍵的速度。', 'How long it takes to charge sets the speed of timers, blinking lights and touch buttons.'),
    calc: true,
  },
  '1-3': {
    goal: L('做一個「低通濾波器」：讓低音（低頻）通過、把高音（高頻）擋掉。分界線要在 10 kHz。', 'Build a low-pass filter: let low notes (low frequencies) through and block high ones. The dividing line goes at 10 kHz.'),
    why: L('耳機和喇叭裡會用濾波器去掉刺耳的高頻雜音。', 'Headphones and speakers use filters like this to remove harsh high-pitched noise.'),
    calc: true,
  },
  '1-4': {
    goal: L('只讓 1 kHz 附近的聲音通過：太低（50 Hz 的嗡嗡聲）和太高（20 kHz）都要被壓小。', 'Let only sounds near 1 kHz through: both the low 50 Hz hum and the high 20 kHz must be turned way down.'),
    why: L('收音機選台、心電圖去雜訊，都是同樣的「只留中間」技巧。', 'Tuning a radio or cleaning up a heart monitor uses the same keep-the-middle trick.'),
    calc: true,
  },
  '2-1': {
    goal: L('二極體是單向門，而且要先「推過門檻」電流才流得過去。選一顆電阻，讓流過的電流是 1 mA。', 'A diode is a one-way door, and current only flows once it is pushed past a threshold. Pick a resistor so 1 mA flows.'),
    why: L('充電器、電源轉換器裡都靠二極體決定電流的方向。', 'Chargers and power adapters rely on diodes to decide which way current flows.'),
    calc: true,
  },
  '2-2': {
    goal: L('電晶體是一個用電壓控制的開關。用它把 LED 打開，讓電流在 8 到 15 mA 之間。', 'A transistor is a switch controlled by a voltage. Use it to turn the LED on with 8 to 15 mA flowing.'),
    why: L('一顆手機晶片裡有上百億個這樣的開關。', 'A phone chip contains tens of billions of switches like this one.'),
    calc: true,
  },
  '2-3': {
    goal: L('電晶體越寬，能流過的電流越多。在長度固定時，選一個寬度 W，讓電流剛好是 20 µA（百萬分之 20 安培）。', 'The wider a transistor, the more current it passes. With its length fixed, choose a width W so exactly 20 µA flows.'),
    why: L('類比設計師每天都在做這件事：用尺寸決定電流。', 'Analog designers do this every day: set a current by choosing a size.'),
    calc: true,
  },
  '2-4': {
    goal: L('同樣要 20 µA，但這次是真實工廠的電晶體，公式不會完全準。先試一次，再依結果調整寬度。', 'Again 20 µA, but this time with a real foundry transistor, so the formula is not exact. Try once, then adjust the width from the result.'),
    why: L('真正的晶片設計就是這樣：先估算，再用模擬修正。', 'Real chip design works this way: estimate first, then correct with simulation.'),
  },
  '3-1': {
    goal: L('做一台「電流影印機」：輸入 10 µA，輸出要複製成兩倍，也就是 20 µA。', 'Build a current copier: 10 µA goes in, and twice that, 20 µA, must come out.'),
    why: L('晶片裡很多電路需要一樣穩的電流，電流鏡負責把一份電流分送出去。', 'Many circuits on a chip need the same steady current; a current mirror hands out copies of one.'),
    calc: true,
  },
  '3-2': {
    goal: L('做一個放大器：把小小的輸入訊號放大至少 5.6 倍，而且輸出的中心點要在 0.5 到 1.3 V 之間，波形才不會被切掉。', 'Build an amplifier: make the small input signal at least 5.6 times bigger, with the output centred between 0.5 and 1.3 V so the wave is not clipped.'),
    why: L('麥克風的聲音太小，要先放大才能錄音。', 'A microphone signal is tiny and must be amplified before it can be recorded.'),
    calc: true,
  },
  '3-3': {
    goal: L('做一個「跟屁蟲」電路：輸出跟著輸入走，大小幾乎不變，但能推動比較重的負載。輸出中心點要在 0.3 到 0.9 V。', 'Build a follower: the output tracks the input at almost the same size but can drive a heavier load. Centre the output between 0.3 and 0.9 V.'),
    why: L('像是放大器的「司機」，負責把訊號送到下一站。', 'It is the amplifier\'s driver, delivering the signal to the next stage.'),
  },
  '4-1': {
    goal: L('做一個「差動放大器」：它只放大兩個輸入之間的差，兩邊一起變的雜訊會被抵消。差要放大至少 4 倍。', 'Build a differential amplifier: it amplifies only the difference between two inputs, so noise that hits both cancels. The difference must grow at least 4 times.'),
    why: L('就像拔河，只有兩邊力氣不一樣，繩子才會動。', 'Like a tug of war: the rope only moves when the two sides pull differently.'),
  },
  '4-2': {
    goal: L('用五顆電晶體組出一個小運算放大器：放大倍數至少約 32 倍，而且要夠快（10 MHz 以上）。', 'Build a small op-amp from five transistors: a gain of at least about 32, and fast enough (10 MHz or more).'),
    why: L('運算放大器是類比電路的萬用積木，幾乎每顆晶片都有。', 'The op-amp is the all-purpose building block of analog circuits, found on almost every chip.'),
  },
  '4-3': {
    goal: L('工廠做出來的電晶體每顆都有一點不一樣。把放大器接成「輸出等於輸入」，在 30 顆隨機晶片裡，誤差都要夠小（≤ 6 mV）。', 'No two transistors from the factory are identical. Wire the amplifier so output equals input, and keep the error small (≤ 6 mV) across 30 random chips.'),
    why: L('賣出去的上百萬顆晶片都要能用，不是只有運氣好的那一顆。', 'Every one of the millions of chips sold must work, not just a lucky one.'),
  },
  '5-1a': {
    goal: L('幫放大器加第二級，讓它放大更多倍（至少約 32 倍）。照著說明把兩顆電晶體放好就可以。', 'Give the amplifier a second stage so it amplifies more (at least about 32 times). Place the two transistors as described.'),
    why: L('一級不夠大，就再接一級，倍數會相乘。', 'When one stage is not enough, add another: the gains multiply.'),
  },
  '5-1b': {
    goal: L('兩級放大器太大太快就會「晃個不停」。加一顆電容和一顆電阻當避震器，讓它穩下來（相位邊限 ≥ 45°）。', 'A two-stage amplifier can ring and wobble. Add a capacitor and a resistor as a shock absorber to calm it (phase margin ≥ 45°).'),
    why: L('就像腳踏車的避震器：太硬會彈、太軟會沉，要調到剛好。', 'Like a bike\'s suspension: too stiff and it bounces, too soft and it sinks; it has to be just right.'),
  },
  '5-1': {
    goal: L('把前面學的組起來：自己做一個完整的兩級運算放大器，要放大很多倍、夠快，而且不會晃。', 'Put it all together: build a complete two-stage op-amp that has lots of gain, is fast, and does not ring.'),
    why: L('這就是教科書上最經典的類比電路之一。', 'This is one of the most classic analog circuits in the textbooks.'),
  },
  '5-2': {
    goal: L('電晶體會發出像收音機沙沙聲的「雜訊」。調整電晶體的大小，讓雜訊夠小，同時放大倍數還在。', 'Transistors hiss like a badly tuned radio. Resize them so the noise is low enough while keeping the gain.'),
    why: L('助聽器、醫療儀器要聽見很微弱的訊號，雜訊越小越好。', 'Hearing aids and medical instruments must hear very weak signals, so less noise is better.'),
  },
  '6-1a': {
    goal: L('有一種電壓天氣越熱就越低。給電晶體一個小電流，讓這個電壓在室溫時落在 0.70 到 0.80 V，然後看它怎麼隨溫度變。', 'One kind of voltage drops as it gets hotter. Feed the transistor a small current so this voltage is 0.70 to 0.80 V at room temperature, then watch how it changes with temperature.'),
    why: L('這是做「不怕溫度的電壓」的第一塊拼圖。', 'This is the first piece of a voltage that ignores temperature.'),
  },
  '6-1b': {
    goal: L('再做一種相反的電壓：天氣越熱就越高。讓兩顆電晶體的電壓差落在 54 到 66 mV。', 'Now the opposite kind: a voltage that rises with heat. Make the difference between two transistors 54 to 66 mV.'),
    why: L('一個往下、一個往上，加起來就能互相抵消。', 'One goes down, one goes up: added together, they cancel.'),
  },
  '6-1': {
    goal: L('把「越熱越低」和「越熱越高」的電壓加在一起，做出一個不管冷熱都差不多是 1.2 V 的參考電壓。', 'Add the falls-with-heat and rises-with-heat voltages to make a reference that stays near 1.2 V whether it is hot or cold.'),
    why: L('幾乎每一顆晶片都需要一把「不會熱脹冷縮的尺」，這就是它。', 'Almost every chip needs a ruler that does not stretch with temperature; this is it.'),
    calc: true,
  },
  '6-2a': {
    goal: L('放一顆大電晶體當水閥，讓 10 mA 的電流流出去時，輸出電壓還有 1.5 V 以上。', 'Place a big transistor as a valve so the output stays above 1.5 V while 10 mA flows out.'),
    why: L('手機電池電壓會慢慢下降，穩壓器的閥門要讓晶片一直拿到夠的電壓。', 'A phone battery slowly runs down; the regulator\'s valve keeps the chip supplied with enough voltage.'),
  },
  '6-2b': {
    goal: L('加一個會自動調整的「管理員」：它一直比較輸出和目標，太高就關小、太低就開大，讓輸出穩在 1.2 V。', 'Add a manager that adjusts by itself: it keeps comparing the output with the target, closing the valve when too high and opening it when too low, so the output stays at 1.2 V.'),
    why: L('冷氣的恆溫器也是這樣運作：量、比較、修正。', 'An air conditioner\'s thermostat works the same way: measure, compare, correct.'),
    calc: true,
  },
  '6-2': {
    goal: L('做一個完整的穩壓器：輸出穩在 1.2 V。就算用電量突然從 1 mA 跳到 10 mA，電壓也不能掉出 1.1 到 1.3 V。', 'Build a complete regulator: the output holds at 1.2 V, and even when the load suddenly jumps from 1 mA to 10 mA it must stay within 1.1 to 1.3 V.'),
    why: L('手機一開相機，用電量就會暴增；穩壓器要撐住，晶片才不會當機。', 'When a phone opens its camera the power draw spikes; the regulator must hold or the chip crashes.'),
    calc: true,
  },
  '7-0': {
    goal: L('換到真正的晶片「平面圖」了。照著清單放一顆現成的電晶體，在它的三個接點貼上 d、g、s 名牌，然後按「檢查」。', 'Now for the chip\'s actual floor plan. Follow the checklist: place a ready-made transistor, label its three terminals d, g and s, then press Check.'),
    why: L('電路圖說「接什麼」，佈局（layout）說「在晶片上怎麼擺」。', 'A schematic says what connects; a layout says how it is drawn on the chip.'),
  },
  '7-1': {
    goal: L('不用現成的元件，自己一層一層畫出一顆電晶體（寬 1 µm、長 0.15 µm），再貼上 d、g、s 名牌。', 'No ready-made parts this time: draw a transistor yourself, layer by layer (1 µm wide, 0.15 µm long), then label d, g and s.'),
    why: L('電晶體其實就是幾層不同材料疊起來的長方形。', 'A transistor really is just rectangles of different materials stacked up.'),
  },
  '7-2': {
    goal: L('把電晶體的三個接點，用「接觸窗」往上接到金屬層（met1），並在金屬上貼名牌。', 'Connect the transistor\'s three terminals up to the metal layer (met1) through contacts, and label them on the metal.'),
    why: L('金屬層就像晶片裡的電線，元件之間都靠它連起來。', 'Metal layers are the chip\'s wiring; everything connects through them.'),
  },
  '7-3': {
    goal: L('畫出最基本的數位積木「反相器」：一顆 NMOS 在下、一顆 PMOS 在上，閘極接在一起，四個接腳都放在金屬層上。', 'Draw the most basic digital building block, the inverter: an NMOS below, a PMOS above, gates joined, all four pins on metal.'),
    why: L('電腦裡的每個 0 和 1，都是由這種電路翻來翻去做出來的。', 'Every 0 and 1 in a computer comes from circuits like this flipping back and forth.'),
  },
  '8-1': {
    goal: L('晶片上的材料從一邊到另一邊會慢慢變，像一塊烤不均勻的蛋糕。把兩顆電晶體交錯排成 A B B A，讓這個影響互相抵消。', 'Chip material drifts from one side to the other, like an unevenly baked cake. Interleave the two transistors as A B B A so the effect cancels.'),
    why: L('差動放大器要兩顆電晶體一模一樣，這種擺法是專業佈局的必備技巧。', 'A differential amplifier needs its two transistors to match exactly; this placement is a must-know layout trick.'),
  },
  '8-2': {
    goal: L('電晶體離「井」的邊緣太近會變得不一樣。做一個電流鏡，把井畫得夠大，讓兩顆電晶體都離邊緣夠遠。', 'Transistors too close to the edge of their well behave differently. Build a current mirror and draw the well big enough to keep both well away from the edge.'),
    why: L('像蛋糕的邊緣比中間硬：好的設計會避開邊邊。', 'Like the crust of a cake being harder than the middle: good designs stay away from the edge.'),
  },
  '9-1': {
    goal: L('反相器的輸入和輸出要接到很遠的地方（左右各 100 µm）。長導線會拖慢訊號，想辦法讓延遲還是在 100 ps 以內。', 'The inverter\'s input and output must reach far away (100 µm to each side). Long wires slow the signal; keep the delay within 100 ps anyway.'),
    why: L('晶片越大、線越長，速度就越受導線拖累。', 'The bigger the chip and the longer the wires, the more they slow things down.'),
  },
  '9-2': {
    goal: L('大電流流過細細的地線，電壓會「掉」一點，電晶體就沒那麼有力。把地線畫得夠寬，讓電流還有原本的 97% 以上。', 'A big current through a thin ground wire loses some voltage, weakening the transistor. Draw the ground wide enough to keep at least 97% of the current.'),
    why: L('就像水管太細，水壓到遠處就不夠了。', 'Like a hose that is too thin: by the far end the pressure is gone.'),
  },
  '10-1': {
    goal: L('最後一關：畫出一個電流鏡，輸出 190 到 210 µA，而且在 30 顆隨機晶片中至少九成合格，然後交給工廠！', 'The final level: lay out a current mirror whose output is 190 to 210 µA, with at least 90% of 30 random chips passing, then send it to the factory!'),
    why: L('這就是「下線（tape-out）」：設計師最緊張也最開心的一天。', 'This is tape-out: the most nerve-racking and happiest day of a designer\'s year.'),
  },
};
