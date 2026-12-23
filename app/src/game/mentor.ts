// What Ohm, the mentor, says depending on how things are going. Several lines per situation, picked at random.
import type { Localized } from '../i18n';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });

export type Mood = 'perfect' | 'pass' | 'persist' | 'peeked' | 'chipDone' | 'stuck';

export const LINES: Record<Mood, Localized[]> = {
  perfect: [
    L('滿分！這個設計我會拿去給其他工程師看。', 'Full marks! I\'m showing this design to the other engineers.'),
    L('滿星，乾淨俐落。你有當類比設計師的天分。', 'Full stars, clean and tidy. You have a knack for analog design.'),
    L('完美。連我都挑不出毛病。', 'Perfect. Even I can\'t find a flaw.'),
  ],
  pass: [
    L('過關了！想挑戰更多星星的話，左邊還有進階規格。', 'Passed! If you want more stars, the bonus specs are on the left.'),
    L('做得好！電路動起來的感覺很棒吧？', 'Well done! Doesn\'t it feel great when a circuit comes alive?'),
    L('成功！每過一關，你的晶片就更完整一點。', 'Success! Every level makes your chip a bit more complete.'),
  ],
  persist: [
    L('試了好幾次終於成功，這才是真正的工程師。', 'It took a few tries, and you got there. That\'s real engineering.'),
    L('沒有放棄，很好！模擬失敗本來就是設計的一部分。', 'You didn\'t give up! Failed simulations are part of designing.'),
  ],
  peeked: [
    L('看了答案也沒關係，重要的是看懂為什麼。下次試試自己做！', 'Peeking is fine; what matters is understanding why. Try it on your own next time!'),
    L('現在你知道答案了，隔幾天再自己做一次，就會真的記住。', 'Now you know the answer. Redo it yourself in a few days and it will really stick.'),
  ],
  chipDone: [
    L('這一章負責的部分完成了！去首頁看看它在晶片上的位置。', 'This chapter\'s section is finished! See where it sits on the chip.'),
    L('這一整區都亮起來了，你又往前走了一大步。', 'The whole section lights up. That\'s a big step forward.'),
  ],
  stuck: [
    L('卡住了嗎？看看下一個提示，或回去翻翻教學卡。', 'Stuck? Try the next hint, or flip back through the tutorial cards.'),
    L('換個角度想想：先算出需要的數值，再動手改電路。', 'Try another angle: work out the value you need first, then change the circuit.'),
    L('這關確實不簡單。下一個提示會給你一點方向。', 'This one is tricky. The next hint will point you the right way.'),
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
