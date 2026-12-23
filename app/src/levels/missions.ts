// The job on each level's ticket: one line, in plain words. The exact limits stay in `level.specs`.
import type { Localized } from '../i18n';
import { L } from './build';

export interface Mission {
  /** What to do, in one sentence. */
  goal: Localized;
  /** The level needs arithmetic: the ticket points at the calculator. */
  calc?: boolean;
}

export const MISSIONS: Record<string, Mission> = {
  '0-0': { goal: L('把電阻接在電源和地中間，按「模擬」。', 'Put a resistor between the supply and ground, then press Simulate.') },
  '0-1': { goal: L('選一顆電阻，讓 9 V 電池流出 1 mA。', 'Pick one resistor so the 9 V battery gives 1 mA.'), calc: true },
  '0-2': { goal: L('幫 LED 串一顆電阻，電流留在 5 到 15 mA。', 'Give the LED a series resistor. Keep the current between 5 and 15 mA.'), calc: true },
  '0-3': { goal: L('只用 1 kΩ 電阻，讓 1 V 電源流出 1.5 mA。', 'Using only 1 kΩ resistors, draw 1.5 mA from the 1 V supply.'), calc: true },
  '1-1': { goal: L('用兩顆電阻，從 3.3 V 切出 1.2 V 給 out。', 'Use two resistors to cut 1.2 V out of 3.3 V for out.'), calc: true },
  '1-2': { goal: L('讓 out 在 1 ms 時剛好充到 63%。', 'Get out to 63 % at exactly 1 ms.'), calc: true },
  '1-3': { goal: L('讓低音通過、擋掉高音，分界放在 10 kHz。', 'Let the lows through, stop the highs. Put the border at 10 kHz.'), calc: true },
  '1-4': { goal: L('留下 1 kHz 的人聲，壓低 50 Hz 和 20 kHz。', 'Keep the voice at 1 kHz. Turn down 50 Hz and 20 kHz.'), calc: true },
  '2-1': { goal: L('選一顆電阻，讓二極體流過 1 mA。', 'Pick a resistor so 1 mA flows through the diode.'), calc: true },
  '2-2': { goal: L('用電晶體打開 LED，電流留在 8 到 15 mA。', 'Switch the LED on with a transistor. Keep it between 8 and 15 mA.'), calc: true },
  '2-3': { goal: L('L 固定 1 µm。調寬度 W，讓電流剛好 20 µA。', 'L stays at 1 µm. Set the width W so exactly 20 µA flows.'), calc: true },
  '2-4': { goal: L('一樣要 20 µA，換成真的 SKY130 電晶體。', 'Get 20 µA again, now from a real SKY130 transistor.') },
  '3-1': { goal: L('把 10 µA 印成 20 µA，流進 out。', 'Copy 10 µA into 20 µA flowing into out.'), calc: true },
  '3-2': { goal: L('把訊號放大 15 dB 以上，輸出停在 0.5 到 1.3 V。', 'Amplify by 15 dB or more, with the output resting between 0.5 and 1.3 V.'), calc: true },
  '3-3': { goal: L('讓輸出跟著輸入走，中心停在 0.3 到 0.9 V。', 'Make the output follow the input, resting between 0.3 and 0.9 V.') },
  '4-1': { goal: L('只放大兩條線的差，增益 12 dB 以上。', 'Amplify only the difference between the two wires, by 12 dB or more.') },
  '4-2': { goal: L('接一個 5T OTA：增益 30 dB、頻寬 10 MHz 以上。', 'Wire a 5T OTA with at least 30 dB of gain and 10 MHz of bandwidth.') },
  '4-3': { goal: L('30 顆隨機晶片一起算，偏移要壓到 6 mV 以內。', 'Across 30 random chips, keep the offset within 6 mV.') },
  '5-1a': { goal: L('放上 M7 和 M8，讓增益到 30 dB。', 'Place M7 and M8 and reach 30 dB of gain.') },
  '5-1b': { goal: L('在 x1 和 out 之間補上電阻和電容，相位邊限 45° 以上。', 'Put a resistor and a capacitor between x1 and out. Get 45° of phase margin.') },
  '5-1': { goal: L('組出兩級放大器：60 dB、5 MHz、相位邊限 45°。', 'Assemble the two-stage amplifier: 60 dB, 5 MHz, 45° of phase margin.') },
  '5-2': { goal: L('1 kHz 的雜訊壓到 300 nV/√Hz，增益保住 30 dB。', 'Get the noise at 1 kHz under 300 nV/√Hz and keep 30 dB of gain.') },
  '6-1a': { goal: L('給 Q1 一點電流，讓 VEB 落在 0.70 到 0.80 V。', 'Feed Q1 some current so VEB lands between 0.70 and 0.80 V.') },
  '6-1b': { goal: L('給 Q1、Q2 電流，讓兩邊的電壓差落在 54 到 66 mV。', 'Feed Q1 and Q2 so their voltages differ by 54 to 66 mV.') },
  '6-1': { goal: L('挑 R1 和 R2，讓 Vref 從 −40 到 125 °C 都差不多。', 'Choose R1 and R2 so Vref barely moves from −40 to 125 °C.'), calc: true },
  '6-2a': { goal: L('放一顆 PMOS，供 10 mA 時輸出還有 1.5 V。', 'Place one PMOS that still gives 1.5 V while supplying 10 mA.') },
  '6-2b': { goal: L('加上放大器和兩顆電阻，讓 out 停在 1.2 V。', 'Add the amplifier and two resistors so out stays at 1.2 V.'), calc: true },
  '6-2': { goal: L('負載從 1 mA 跳到 10 mA，輸出要留在 1.1 到 1.3 V。', 'When the load jumps from 1 to 10 mA, keep the output between 1.1 and 1.3 V.'), calc: true },
  '7-0': { goal: L('放一顆 NMOS，貼上 d、g、s，按「檢查」。', 'Place an NMOS, label it d, g and s, then press Check.') },
  '7-1': { goal: L('親手畫一顆 W = 1 µm、L = 0.15 µm 的 NMOS。', 'Draw an NMOS by hand: W = 1 µm, L = 0.15 µm.') },
  '7-2': { goal: L('把 d、g、s 都接上 met1，貼好名牌。', 'Bring d, g and s up to met1 and label them.') },
  '7-3': { goal: L('畫一個反相器：PMOS 在上，NMOS 在下。', 'Draw an inverter: PMOS on top, NMOS below.') },
  '8-1': { goal: L('把兩顆電晶體排成 A B B A，差距壓到 0.2 mV。', 'Lay the two transistors out as A B B A and get the mismatch under 0.2 mV.') },
  '8-2': { goal: L('把 N 井畫大，兩顆 PMOS 的偏差都要在 2 mV 內。', 'Draw a bigger N-well so both PMOS stay within 2 mV.') },
  '9-1': { goal: L('把線拉到左右各 100 µm，延遲留在 100 ps 以內。', 'Run wires 100 µm out to each side. Keep the delay under 100 ps.') },
  '9-2': { goal: L('把地線加寬，讓電流留住 97%。', 'Widen the ground wire and keep 97 % of the current.') },
  '10-1': { goal: L('畫 1:4 電流鏡。30 顆晶片，至少九成合格。', 'Draw a 1:4 mirror. Out of 30 chips, nine in ten must pass.') },
};
