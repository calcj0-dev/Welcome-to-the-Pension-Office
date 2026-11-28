// 投稿文（設計書 5.5）。時代は入れない（オーナー 2026-11-28）。文面は i18n の share.text、ここでは差し込む値を決めるだけ

import { config } from '../data';
import type { GameResult } from '../core/game';
import { t } from '../i18n';

/** 投稿文（URL は含めない。X の投稿画面・Web Share には URL を別に渡す） */
export function postText(r: Pick<GameResult, 'multiple' | 'apologies' | 'title'>): string {
  return t('share.text', {
    mult: r.multiple.toFixed(2),
    n: r.apologies,
    title: t(`titles.${r.title}` as 'titles.t_rookie'),
    hashtag: config.hashtag,
  });
}
