// What Ohm, the mentor, says depending on how things are going. Several lines per situation, picked at random.
import type { Localized } from '../i18n';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });

export type Mood = 'perfect' | 'pass' | 'persist' | 'peeked' | 'chipDone' | 'stuck';

export const LINES: Record<Mood, Localized[]> = {
  perfect: [
    L('滿星。我把這張圖印出來貼在牆上了。', 'Full stars. I printed this one and put it on the wall.'),
    L('找了三分鐘，挑不出毛病。有點不甘心。', 'I looked for three minutes and found nothing wrong. Slightly annoying.'),
    L('滿星。你確定你是新來的？', 'Full stars. Are you sure you\'re new here?'),
  ],
  pass: [
    L('過了。左邊還有星星，要不要是你的事。', 'Passed. There are more stars on the left. Up to you.'),
    L('會動了。每次看到還是覺得很神奇。', 'It works. I still find that amazing every time.'),
    L('過關。晶片又亮了一塊。', 'Passed. One more light on the chip.'),
  ],
  persist: [
    L('試了好幾次吧？我也是這樣做出來的。', 'Took a few tries? That\'s how I do it too.'),
    L('剛剛那幾次失敗，我都沒看到。真的。', 'Those failures just now? Didn\'t see a thing. Honest.'),
  ],
  peeked: [
    L('看過答案了。過幾天自己再做一次，燈泡就會不見。', 'You peeked. Do it again on your own in a few days and the bulb goes away.'),
    L('答案借你看，手感要自己練。', 'You can borrow the answer. The knack you have to grow yourself.'),
  ],
  chipDone: [
    L('這一整區都通電了。去首頁看看。', 'This whole block has power now. Go look at the home screen.'),
    L('一整章做完了。今天可以早點下班。', 'A whole chapter done. You can go home early.'),
  ],
  stuck: [
    L('看了好一陣子了。要不要下一個提示？', 'You\'ve been staring for a while. Next hint?'),
    L('先算出想要的數字，再動電路。', 'Work out the number you want first, then touch the circuit.'),
    L('這關我第一次也卡住。下一個提示有用。', 'I got stuck here too, the first time. The next hint helps.'),
  ],
};

/** A line for this mood; `seed` keeps it stable across re-renders. */
export const mentorLine = (mood: Mood, seed: number): Localized => {
  const lines = LINES[mood];
  return lines[Math.abs(Math.floor(seed)) % lines.length];
};

/** The mood after a pass. */
export function passMood(o: { stars: number; max: number; peeked: boolean; fails: number; chipDone: boolean }): Mood {
  if (o.peeked) return 'peeked';
  if (o.chipDone) return 'chipDone';
  if (o.stars >= o.max) return 'perfect';
  if (o.fails >= 3) return 'persist';
  return 'pass';
}
