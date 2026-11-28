// 計測（オーナー 2026-11-28：Vercel Analytics だけ。GA4 は入れず、遊ばれ方のイベントも送らない）。
// ページの表示を数えるだけ。読み込めなくても（広告ブロックなど）遊べるようにする

import { inject } from '@vercel/analytics';

/** 起動時に1回呼ぶ。公開版だけ */
export function initAnalytics(): void {
  if (!import.meta.env.PROD) return;
  try {
    inject({ mode: 'production', framework: 'vanilla' });
  } catch {
    // 読み込めなくても遊べる
  }
}
