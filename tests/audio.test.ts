// #7 効果音・音の設定の保存・計測（設計書 1.9・5.3。計測は Vercel Analytics だけ：オーナー 2026-11-28）
import { describe, expect, it } from 'vitest';
import { config } from '../src/data';
import { SOUNDS } from '../src/audio';
import { loadSaved, saveSaved } from '../src/storage';
import { initAnalytics } from '../src/analytics';
import { t } from '../src/i18n';

/** 試験用の保存場所 */
function memoryStorage(init: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(init));
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } } as unknown as Storage;

describe('効果音（決定 #11）', () => {
  it('設定の音の名前は、どれも合成のしかたがある', () => {
    for (const name of Object.values(config.sounds)) if (name) expect(SOUNDS[name], name).toBeDefined();
  });

  it('6つのきっかけで鳴り、増えた年の決算だけは静か', () => {
    expect(config.sounds.settlementUp).toBeNull();
    for (const k of ['earn', 'move', 'newsSudden', 'newsNotice', 'press', 'finish'] as const) expect(config.sounds[k]).toBeTruthy();
  });

  it('音の長さと大きさがほどほど（稼いだ音は1か月ごとに鳴るので小さく短く）', () => {
    for (const tones of Object.values(SOUNDS)) {
      for (const tone of tones) {
        expect((tone.at ?? 0) + tone.dur).toBeLessThanOrEqual(1.5);
        expect(tone.gain ?? 0.12).toBeLessThanOrEqual(0.2);
      }
    }
    const earn = SOUNDS[config.sounds.earn ?? ''] ?? [];
    expect(Math.max(...earn.map((x) => (x.at ?? 0) + x.dur))).toBeLessThan(0.3);
    expect(Math.max(...earn.map((x) => x.gain ?? 0.12))).toBeLessThanOrEqual(0.05);
  });
});

describe('端末への保存（音の設定だけ）', () => {
  it('キーは baka109.v1 の1つ', () => {
    expect(config.storageKey).toBe('baka109.v1');
  });

  it('最初は音あり', () => {
    expect(loadSaved(memoryStorage())).toEqual({ sound: true });
  });

  it('保存して読み直せる', () => {
    const s = memoryStorage();
    saveSaved({ sound: false }, s);
    expect(s.getItem('baka109.v1')).toBe('{"sound":false}');
    expect(loadSaved(s)).toEqual({ sound: false });
  });

  it('壊れた値・保存できない環境でも止まらず、音ありで動く', () => {
    expect(loadSaved(memoryStorage({ 'baka109.v1': '{oops' }))).toEqual({ sound: true });
    expect(loadSaved(memoryStorage({ 'baka109.v1': '{"sound":"no"}' }))).toEqual({ sound: true });
    expect(loadSaved(broken)).toEqual({ sound: true });
    expect(() => saveSaved({ sound: false }, broken)).not.toThrow();
  });
});

describe('計測（Vercel Analytics だけ）', () => {
  it('開発中・テストでは何も読み込まない', () => {
    expect(import.meta.env.PROD).toBe(false);
    expect(() => initAnalytics()).not.toThrow();
  });

  it('プライバシーの文は Vercel Analytics だけで、保存は音の設定だけ', () => {
    expect(t('privacy.p1')).toContain('Vercel Analytics');
    expect(t('privacy.p1')).not.toMatch(/Google|GA4/);
    expect(t('privacy.p3')).toContain('音の設定だけ');
  });
});
