// Results at the returns desk (stored per viewer), and the words around each case: what the customer says
// happened, and what was really wrong inside.
import { create } from 'zustand';
import type { Localized } from '../i18n';
import { L } from '../levels/build';
import type { FaultKind } from './cases';

export interface Result { caseId: string; probes: number; wrong: number; stars: number; solved: boolean }
interface Saved { solved: number; days: Record<string, Result> }
const KEY = 'adg.returns.v1';
const load = (): Saved => { try { return { solved: 0, days: {}, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { solved: 0, days: {} }; } };

export const useReturns = create<Saved & { finish: (r: Result, day?: string) => void }>((set, get) => ({
  ...load(),
  finish: (r, day) => {
    const next: Saved = { solved: get().solved + (r.solved ? 1 : 0), days: day && !get().days[day] ? { ...get().days, [day]: r } : get().days };
    set(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  },
}));

export const COMPLAINTS: Localized[] = [
  L('我只是把它放在口袋裡，跟牛仔褲一起洗了。洗完它就不說話了。', 'I only left it in my jeans. The jeans came out great. The hearing aid stopped talking.'),
  L('我家的貓很喜歡它。太喜歡了。', 'My cat loves it. A bit too much.'),
  L('我拿它當鑰匙圈用了一個禮拜，現在只聽得到自己的心跳。', 'I used it as a keyring for a week. Now all I hear is my own heartbeat.'),
  L('它掉進泡麵。我有馬上撈起來，湯也喝完了。', 'It fell into my noodles. I fished it out at once, and finished the soup.'),
  L('我孫子說他「升級」了它。', 'My grandson says he "upgraded" it.'),
  L('昨天打雷，我正好在屋頂上修天線。人沒事，謝謝關心。', 'There was lightning while I was on the roof fixing the antenna. I am fine, thanks for asking.'),
  L('我照網路上的教學，用微波爐幫它消毒。', 'I followed an online guide and sterilised it in the microwave.'),
  L('它本來好好的，直到我踩到它。兩次。', 'It worked perfectly until I stepped on it. Twice.'),
  L('我沒有對它做任何事。（附註：請不要檢查咖啡漬。）', 'I did nothing to it. (P.S. Please ignore the coffee stains.)'),
  L('我把電池裝反了，然後用力按。它就變安靜了。', 'I put the battery in backwards, then pushed harder. It went quiet.'),
];
export const CAUSES: Record<FaultKind, { what: Localized; why: Localized[] }> = {
  open: { what: L('斷路：裡面斷了一條線，電流過不去。', 'Open circuit: a wire inside is broken and no current gets through.'), why: [L('顯微鏡下有一道裂痕，形狀剛好是鞋跟。', 'Under the microscope there is a crack in the exact shape of a heel.'), L('有東西把接線咬斷了。齒痕很小，很整齊。', 'Something bit through the wire. Small teeth. Very tidy.')] },
  short: { what: L('短路：兩端黏在一起，電流不受控制地衝過去。', 'Short circuit: both ends are joined and current rushes straight through.'), why: [L('一根貓毛，剛好搭在兩個接點上。', 'One cat hair, lying exactly across two contacts.'), L('乾掉的泡麵湯。海鮮口味，導電性很好。', 'Dried noodle soup. Seafood flavour, excellent conductor.')] },
  gate: { what: L('閘極擊穿：閘極和源極通了，電晶體再也關不住、也開不了。', 'Gate breakdown: gate and source are connected, so the transistor no longer listens.'), why: [L('靜電。有人穿著毛衣，在地毯上滑著過來開箱。', 'Static. Somebody slid across a carpet in a wool jumper to open the box.'), L('閘極氧化層只有幾奈米厚。它撐過了微波爐的前三秒。', 'The gate oxide is a few nanometres thick. It survived the first three seconds of the microwave.')] },
  drift: { what: L('數值漂移：電阻變成原來的 6 倍，還能動，但全部都不準了。', 'Value drift: the resistor is now 6 times larger. It works, just wrongly.'), why: [L('它泡過咖啡。加了糖。', 'It has been in coffee. With sugar.'), L('有人用鉛筆在上面簽名，又用橡皮擦擦掉，連電阻也擦掉一些。', 'Someone signed it in pencil, then rubbed it out, along with part of the resistor.')] },
};
export const INNOCENT: Localized[] = [
  L('{p} 是無辜的。它現在不想跟你說話。', '{p} is innocent. It is not speaking to you now.'),
  L('不是 {p}。它有不在場證明：電壓都很正常。', 'Not {p}. It has an alibi: its voltages add up.'),
  L('{p} 請了律師。再量幾個點吧。', '{p} has hired a lawyer. Measure a few more points.'),
];
