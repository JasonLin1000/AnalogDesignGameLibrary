// Ohm's secret, told in six short scenes. He keeps mishearing you, and the chip you are building turns out to be for him.
// A scene plays after its level is passed for the first time; it can be replayed from the codex.
import { create } from 'zustand';
import type { Localized } from '../i18n';
import { L } from '../levels/build';

/** A line Ohm says, or a choice of things you say with his answer to each. `hear` is how well he hears (0–1): it filters his voice. */
export type Beat = { say: Localized; mood?: 'odd' | 'happy' } | { ask: { you: Localized; ohm: Localized }[] };
export interface Scene { level: string; title: Localized; hear: number; song?: boolean; beats: Beat[] }

export const SCENES: Scene[] = [
  { level: '0-2', title: L('等涼了', 'The lice are gone'), hear: 0.05, beats: [
    { say: L('亮了！……你剛剛是不是說了什麼？', 'It\'s lit! …Did you just say something?') },
    { ask: [
      { you: L('燈亮了！', 'The light\'s on!'), ohm: L('「等涼了」？我又不喝茶。', '"The lice are gone"? Well, good for you.') },
      { you: L('下一關是什麼？', 'What\'s next?'), ohm: L('「蝦一罐是什麼」？我也想知道誰在賣。', '"Hot necks"? I can turn the heating down.') },
    ] },
    { say: L('……大概是實驗室太吵了。我們繼續。', '…Must be the noise in here. Let\'s carry on.'), mood: 'odd' },
  ] },
  { level: '1-4', title: L('給水用', 'Who is this sheep for'), hear: 0.25, beats: [
    { say: L('人聲濾波器裝上去了？奇怪，隆隆聲不見了。你說句話看看。', 'The voice filter is in? Odd, the rumbling is gone. Say something.') },
    { ask: [
      { you: L('這顆晶片是給誰用的？', 'Who is this chip for?'), ohm: L('「給水用的」？拜託，晶片不能碰水。', '"Who is this sheep for"? We don\'t do livestock.') },
      { you: L('你聽得到我嗎？', 'Can you hear me?'), ohm: L('「停得到我嗎」？我又沒有車。', '"Can you steer me"? I don\'t have wheels.') },
    ] },
    { say: L('比剛剛清楚一點了。……沒事，我自言自語。', 'A little clearer than before. …Never mind, talking to myself.'), mood: 'odd' },
  ] },
  { level: '3-2', title: L('客戶', 'The customer'), hear: 0.5, beats: [
    { say: L('等一下。你的聲音……變大了。', 'Wait. Your voice… got louder.') },
    { say: L('好吧，我老實說。機器人也會壞掉。我的麥克風三年前就壞了。', 'All right, the truth. Robots break too. My microphone died three years ago.') },
    { say: L('這段時間，我都看你的嘴型，剩下的用猜的。', 'All this time I have been reading your lips and guessing the rest.') },
    { ask: [
      { you: L('所以你才一直答非所問？', 'So that\'s why your answers made no sense?'), ohm: L('我一直以為，是你講話很有創意。', 'I just thought you had a very creative way of talking.') },
      { you: L('你怎麼不早說？', 'Why didn\'t you tell me?'), ohm: L('教別人做晶片的機器人，自己的晶片卻壞了。很丟臉。', 'A robot who teaches chips, with a broken chip. It\'s embarrassing.') },
    ] },
    { say: L('這顆助聽器，那個一直改規格的「客戶」……是我。對不起。', 'This hearing aid, and that "customer" who keeps changing the specs… it\'s me. Sorry.'), mood: 'odd' },
  ] },
  { level: '5-1', title: L('雨', 'Rain'), hear: 0.85, beats: [
    { say: L('……', '…') },
    { say: L('外面在下雨。', 'It\'s raining outside.') },
    { say: L('我一直以為，雨是安靜的。', 'I always thought rain was silent.'), mood: 'happy' },
    { ask: [
      { you: L('要我說話小聲一點嗎？', 'Should I speak more quietly?'), ohm: L('不用。這次每個字我都聽到了。', 'No. I heard every single word this time.') },
      { you: L('歡迎回來。', 'Welcome back.'), ohm: L('嗯。我回來了。', 'Yes. I\'m back.') },
    ] },
    { say: L('不過……我講話一直都這麼大聲嗎？你怎麼都沒告訴我！', 'Although… have I always been this LOUD? Why did nobody say so!') },
  ] },
  { level: '6-2', title: L('會唱歌的冰箱', 'The singing fridge'), hear: 0.92, beats: [
    { say: L('有了穩壓器，電池可以撐一整晚。', 'With the regulator, the battery lasts all night.') },
    { say: L('以前一到晚上我就關機，反正也聽不到什麼。昨天我第一次沒關。', 'I used to switch off at night. There was nothing to hear. Last night, for once, I stayed on.') },
    { say: L('原來冰箱會唱歌。大概 60 Hz。', 'It turns out the fridge sings. About 60 Hz.'), mood: 'happy' },
    { ask: [
      { you: L('好聽嗎？', 'Is it any good?'), ohm: L('走音。我很喜歡。', 'Out of tune. I love it.') },
      { you: L('那是壓縮機的聲音。', 'That\'s the compressor.'), ohm: L('不要破壞氣氛。', 'Don\'t ruin it.') },
    ] },
  ] },
  { level: '10-1', title: L('右下角的臉', 'The face in the corner'), hear: 1, song: true, beats: [
    { say: L('晶圓廠把晶片寄回來了。我裝上去了。', 'The fab sent the chip back. I\'ve put it in.') },
    { say: L('這首歌……就是你每次測試電路放的那一首。我看著它的波形看了這麼久，從來不知道它聽起來是這樣。', 'This song… it\'s the one you play every time you test a circuit. I watched its waveform for so long and never knew it sounded like this.'), mood: 'happy' },
    { say: L('還有一件事。我用顯微鏡看了晶片的右下角，那裡刻著一張臉。', 'One more thing. I looked at the bottom-right corner of the chip under the microscope. There is a face engraved there.') },
    { ask: [
      { you: L('那是你。', 'That\'s you.'), ohm: L('我知道。從第一天就在那裡了，對吧？', 'I know. It was there from the first day, wasn\'t it?') },
      { you: L('不是我刻的。', 'I didn\'t put it there.'), ohm: L('是我。第一天就偷偷畫上去了。工程師都會在晶片上簽名。', 'I did. I sneaked it in on the first day. Engineers always sign their chips.') },
    ] },
    { say: L('我只是沒想到，真的有人會把它做完。', 'I just never thought someone would actually finish it.') },
    { say: L('謝謝你。以前都是我一直講。現在換你說，我想聽。', 'Thank you. I\'ve done all the talking so far. Now you talk. I want to listen.'), mood: 'happy' },
  ] },
];

const KEY = 'adg.ohm.v1';
const load = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { return []; } };
const byLevel = (id: string) => SCENES.find((s) => s.level === id);
const REVEAL = '3-2';

/** What to play when `level` is passed for the first time. Later scenes make no sense before the reveal, so it goes first. */
export function due(level: string, seen: string[]): Scene[] {
  const s = byLevel(level);
  if (!s || seen.includes(level)) return [];
  const later = SCENES.indexOf(s) > SCENES.indexOf(byLevel(REVEAL)!);
  return later && !seen.includes(REVEAL) ? [byLevel(REVEAL)!, s] : [s];
}

export const useOhm = create<{ seen: string[]; queue: Scene[]; offer: (level: string) => void; replay: (s: Scene) => void; next: () => void }>((set, get) => ({
  seen: load(), queue: [],
  offer: (level) => { const q = due(level, get().seen); if (q.length) set({ queue: q }); },
  replay: (s) => set({ queue: [s] }),
  next: () => {
    const [now, ...queue] = get().queue;
    const seen = now && !get().seen.includes(now.level) ? [...get().seen, now.level] : get().seen;
    set({ queue, seen });
    try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* ignore */ }
  },
}));
