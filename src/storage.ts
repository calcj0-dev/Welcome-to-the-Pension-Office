// 端末への保存（設計書 5.3）。保存するのは音の設定だけ。キーは config.storageKey（baka109.v1）の1つに JSON でまとめる。
// 保存できない環境（プライベートブラウズなど）では初期値で動く

import { config } from './data';

export type Saved = { sound: boolean };

const DEFAULTS: Saved = { sound: true };

export function loadSaved(storage: Storage | undefined = globalThis.localStorage): Saved {
  try {
    const raw = storage?.getItem(config.storageKey);
    if (!raw) return { ...DEFAULTS };
    const v = JSON.parse(raw) as Partial<Saved>;
    return { sound: typeof v.sound === 'boolean' ? v.sound : DEFAULTS.sound };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSaved(value: Saved, storage: Storage | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(config.storageKey, JSON.stringify(value));
  } catch {
    // 保存できなくても遊べる
  }
}
