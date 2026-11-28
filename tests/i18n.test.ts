import { describe, expect, it } from 'vitest';
import { format, list, t } from '../src/i18n';

describe('文言（i18n）', () => {
  it('入れ子のキーで文言を取り出す', () => {
    expect(t('meta.name')).toBe('年金運用課へようこそ');
    expect(t('title.version', { version: '0.1.0' })).toBe('v0.1.0');
  });

  it('差し込み {name} を置き換える。値がない差し込みはそのまま残す', () => {
    expect(format('{a}と{b}', { a: 1 })).toBe('1と{b}');
  });

  it('記者会見の答えは4つ', () => {
    expect(list('press.answers')).toHaveLength(4);
  });
});
