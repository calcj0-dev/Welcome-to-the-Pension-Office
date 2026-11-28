// #6 結果画像とシェア（設計書 5.5・6。時代は入れない：オーナー 2026-11-28）
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { config, siteUrl } from '../src/data';
import { roundAlloc, X_LIMIT, xLength } from '../src/core/format';
import { TEAMS } from '../src/core/types';
import { postText } from '../src/share/postText';
import { xIntentUrl } from '../src/share/share';

describe('投稿文', () => {
  it('何倍・謝罪会見・称号・ハッシュタグ。時代は入れない', () => {
    expect(postText({ multiple: 2.4512, apologies: 3, title: 't_balance' })).toBe(
      '年金運用課で20年。2.45倍、謝罪会見は3回でした。称号：分散の達人 #年金運用課へようこそ',
    );
  });

  it('倍率が一番大きく、称号が一番長くても、X の上限（全角2・URL 23・280）に収まる', () => {
    for (const { id } of config.titles) {
      const text = postText({ multiple: 99.99, apologies: 20, title: id });
      expect(xLength(text)).toBeLessThanOrEqual(X_LIMIT);
    }
  });

  it('X の文字数の数え方：日本語は2、英数字は1、URL は23', () => {
    expect(xLength('あa', false)).toBe(3);
    expect(xLength('あa')).toBe(3 + 1 + 23);
  });
});

describe('X の投稿画面', () => {
  it('投稿文と作品のURLを付ける。空白は %20', () => {
    const u = new URL(xIntentUrl('a b', 'https://example.com/'));
    expect(`${u.origin}${u.pathname}`).toBe(config.links.xIntent);
    expect(u.searchParams.get('text')).toBe('a b');
    expect(u.searchParams.get('url')).toBe('https://example.com/');
    expect(xIntentUrl('a b', 'https://example.com/')).toContain('text=a%20b');
  });

  it('作品のURLは VITE_SITE_URL（OGP の画像の URL を作るため / で終わる）', () => {
    expect(siteUrl()).toMatch(/^https:\/\/.+\/$/);
  });
});

describe('平均の配置を20人の人型にする', () => {
  it('合計がちょうど20人', () => {
    const cases = [
      { domStock: 5.5, forStock: 5.5, domBond: 4.5, forBond: 4.5, cash: 0 },
      { domStock: 6.6, forStock: 6.6, domBond: 3.4, forBond: 3.4, cash: 0 },
      { domStock: 4.25, forStock: 4.25, domBond: 4.25, forBond: 4.25, cash: 3 },
      { domStock: 0, forStock: 0, domBond: 0, forBond: 0, cash: 20 },
    ];
    for (const avg of cases) {
      const out = roundAlloc(avg, 20, TEAMS);
      expect(TEAMS.reduce((s, t) => s + out[t], 0)).toBe(20);
      for (const t of TEAMS) expect(Math.abs(out[t] - avg[t])).toBeLessThan(1);
    }
  });

  it('端数の大きいほうに1人足す', () => {
    const out = roundAlloc({ domStock: 6.6, forStock: 6.6, domBond: 3.4, forBond: 3.4, cash: 0 }, 20, TEAMS);
    expect(out).toEqual({ domStock: 7, forStock: 7, domBond: 3, forBond: 3, cash: 0 });
  });
});

describe('URL を貼ったときのカード（OGP）', () => {
  it('og-default.png は 1200×630', () => {
    const png = readFileSync(new URL('../public/og-default.png', import.meta.url));
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  });

  it('index.html が og-default.png を指している', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf-8');
    expect(html).toContain('content="%VITE_SITE_URL%og-default.png"');
  });
});
