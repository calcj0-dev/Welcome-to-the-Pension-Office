// 効果音（設計書 1.9・決定 #11）。素材ファイルは使わず Web Audio で合成する（前作と同じ作り）。
// どのきっかけでどの音を鳴らすかは config.sounds（null なら鳴らさない）。最初から鳴り、音のボタンで消せる。
// iOS は利用者が触ったときに AudioContext を作る・再開する必要がある

import { config } from './data';
import { loadSaved, saveSaved } from './storage';

export type Tone = {
  freq: number;
  /** 終わりの周波数（音の高さを動かすとき） */
  to?: number;
  type?: OscillatorType;
  /** 開始までの遅れ（秒） */
  at?: number;
  dur: number;
  gain?: number;
  /** 雑音（シャッターの音） */
  noise?: boolean;
};

/** 音の名前（config.sounds の値）→ 鳴らす音 */
export const SOUNDS: Record<string, Tone[]> = {
  /** 職員が稼いだ（1か月に1回）：小さくチャリン */
  chalin: [
    { freq: 2093, type: 'triangle', dur: 0.09, gain: 0.035 },
    { freq: 2637, type: 'triangle', dur: 0.14, at: 0.06, gain: 0.03 },
  ],
  /** ＋1・−1：ピッ */
  pi: [{ freq: 1320, type: 'square', dur: 0.05, gain: 0.04 }],
  /** 突然のニュース：ピンポンパンポーン */
  pinponpanpon: [
    { freq: 784, dur: 0.22, gain: 0.12 },
    { freq: 988, dur: 0.22, at: 0.2, gain: 0.12 },
    { freq: 1175, dur: 0.22, at: 0.4, gain: 0.12 },
    { freq: 1568, dur: 0.45, at: 0.6, gain: 0.12 },
  ],
  /** 予告のニュース：ポロン */
  poron: [
    { freq: 880, type: 'triangle', dur: 0.18, gain: 0.12 },
    { freq: 1319, type: 'triangle', dur: 0.35, at: 0.1, gain: 0.1 },
  ],
  /** 記者会見：カシャカシャ */
  shutter: [
    { freq: 0, noise: true, dur: 0.06, gain: 0.2 },
    { freq: 0, noise: true, dur: 0.06, at: 0.12, gain: 0.2 },
    { freq: 0, noise: true, dur: 0.06, at: 0.45, gain: 0.18 },
    { freq: 0, noise: true, dur: 0.06, at: 0.57, gain: 0.18 },
  ],
  /** 20年おわり：チャラララーン */
  fanfare: [
    { freq: 523.25, dur: 0.12, gain: 0.12 },
    { freq: 659.25, dur: 0.12, at: 0.1, gain: 0.12 },
    { freq: 783.99, dur: 0.12, at: 0.2, gain: 0.12 },
    { freq: 1046.5, type: 'triangle', dur: 0.9, at: 0.3, gain: 0.14 },
    { freq: 783.99, type: 'triangle', dur: 0.9, at: 0.3, gain: 0.08 },
  ],
};

export type SoundEvent = keyof typeof config.sounds;

let ctx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let soundOn = loadSaved().sound;

export const isSoundOn = (): boolean => soundOn;

/** 音のボタン。設定は端末に保存する */
export function setSoundOn(on: boolean): void {
  soundOn = on;
  saveSaved({ ...loadSaved(), sound: on });
  if (on) unlockAudio();
}

/** 最初のタッチ・クリック・キーで呼ぶ。以後は鳴らせるようになる */
export function unlockAudio(): void {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function noise(c: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    noiseBuffer = c.createBuffer(1, Math.round(c.sampleRate * 0.1), c.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function play(tones: Tone[]): void {
  if (!soundOn || !ctx || ctx.state !== 'running') return;
  const c = ctx;
  const now = c.currentTime;
  for (const tone of tones) {
    const t0 = now + (tone.at ?? 0);
    const g = c.createGain();
    const peak = tone.gain ?? 0.12;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + tone.dur);
    g.connect(c.destination);
    if (tone.noise) {
      const src = c.createBufferSource();
      src.buffer = noise(c);
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2500;
      src.connect(hp).connect(g);
      src.start(t0);
      src.stop(t0 + tone.dur + 0.02);
    } else {
      const osc = c.createOscillator();
      osc.type = tone.type ?? 'sine';
      osc.frequency.setValueAtTime(tone.freq, t0);
      if (tone.to) osc.frequency.exponentialRampToValueAtTime(tone.to, t0 + tone.dur);
      osc.connect(g);
      osc.start(t0);
      osc.stop(t0 + tone.dur + 0.02);
    }
  }
}

/** きっかけ（earn・move など）の音を鳴らす。config.sounds が null なら鳴らさない */
export function sfx(event: SoundEvent): void {
  try {
    const name = config.sounds[event];
    const tones = name ? SOUNDS[name] : undefined;
    if (tones) play(tones);
  } catch {
    // 音の失敗で遊びを止めない
  }
}
