// M1 ニュース・M2 決算・M3 記者会見（設計書 1.5・1.6・2）

import { scenarioData } from '../../data';
import { pctVars } from '../../core/format';
import type { News } from '../../core/types';
import { list, t } from '../../i18n';
import { button, h } from '../dom';


/** M1 ニュースのカード。配置の操作をじゃましないよう、画面の下に出す */
export function newsCard(news: News, onClose: () => void): HTMLElement {
  const kind = scenarioData.eventTypes[news.type]?.kind ?? 'sudden';
  return h('div', { className: `dock-card news-card news-${kind}`, attrs: { role: 'dialog', 'aria-live': 'assertive' } }, [
    h('span', { className: 'news-kind', text: kind === 'sudden' ? t('news.kindSudden') : t('news.kindNotice') }),
    h('p', { className: 'news-headline', text: t(`news.${news.type}` as 'news.recession') }),
    h('div', { className: 'news-foot' }, [
      h('span', { className: 'news-note', text: t('news.note') }),
      button(t('news.close'), onClose, 'btn btn-primary btn-close'),
    ]),
  ]);
}

/** M2 決算（2秒）。増えた年・少し減った年・−10％以下の年で一言が変わる */
export function settlementCard(year: number, pct: number, press: boolean): HTMLElement {
  const voice = press ? t('settlement.downHeadline') : pct >= 0 ? t('settlement.upVoice') : t('settlement.smallDownVoice');
  const tone = press ? 'press' : pct >= 0 ? 'up' : 'down';
  return h('div', { className: `dock-card settlement-card settlement-${tone}`, attrs: { role: 'status' } }, [
    h('p', { className: 'settlement-heading', text: t('settlement.heading', { year }) }),
    h('p', { className: 'settlement-result', text: t('settlement.result', pctVars(pct)) }),
    h('p', { className: press ? 'settlement-headline' : 'settlement-voice', text: voice }),
  ]);
}

/** 20年の終わりの区切り（オーナー 2026-11-28）。このあと結果画面へ移る */
export function finishCard(): HTMLElement {
  return h('div', { className: 'dock-card finish-card', attrs: { role: 'status' } }, [
    h('p', { className: 'finish-heading', text: t('finish.heading') }),
    h('p', { className: 'finish-sub', text: t('finish.sub') }),
  ]);
}

// 記者会見の絵：図形だけ。あなた（新人課長）と、ハヤミミ記者（大きなウサギ耳のヘッドホンとメモ帳）。
// 実在の人に似せない（キャラクター設定のデザインのルール）
const PRESS_ART = `
<svg viewBox="0 0 320 170" class="press-art" aria-hidden="true">
  <rect x="0" y="128" width="320" height="42" fill="#2a2f3d"/>
  <g class="me">
    <rect x="196" y="100" width="28" height="30" rx="8" fill="#6b7a99"/>
    <g class="me-top">
      <rect x="196" y="70" width="28" height="36" rx="10" fill="#6b7a99"/>
      <rect x="206" y="72" width="8" height="22" fill="#e8ecf3"/>
      <circle cx="210" cy="56" r="14" fill="#f2d3b3"/>
      <rect x="198" y="42" width="24" height="7" rx="3.5" fill="#3a3f4d"/>
    </g>
  </g>
  <rect x="150" y="104" width="120" height="30" rx="4" fill="#4b5263"/>
  <g class="mic"><rect x="176" y="84" width="4" height="22" fill="#9aa3b5"/><circle cx="178" cy="82" r="5" fill="#9aa3b5"/></g>
  <g class="reporter">
    <ellipse cx="62" cy="22" rx="7" ry="22" fill="#f6c6dd" transform="rotate(-12 62 22)"/>
    <ellipse cx="86" cy="22" rx="7" ry="22" fill="#f6c6dd" transform="rotate(12 86 22)"/>
    <path d="M58 58 Q74 30 90 58" fill="none" stroke="#f6c6dd" stroke-width="5"/>
    <circle cx="74" cy="62" r="14" fill="#f2d3b3"/>
    <rect x="55" y="56" width="8" height="14" rx="4" fill="#f6c6dd"/>
    <rect x="85" y="56" width="8" height="14" rx="4" fill="#f6c6dd"/>
    <rect x="58" y="78" width="32" height="50" rx="10" fill="#9fd8c8"/>
    <rect x="88" y="88" width="16" height="20" rx="2" fill="#ffffff" stroke="#c9d2de"/>
    <line x1="91" y1="94" x2="101" y2="94" stroke="#c9d2de"/><line x1="91" y1="99" x2="101" y2="99" stroke="#c9d2de"/>
  </g>
</svg>`;

/** M3 記者会見（3秒）。答えは4つからランダム */
export function pressScene(rand: () => number = Math.random): HTMLElement {
  const answers = list('press.answers');
  const answer = answers[Math.floor(rand() * answers.length)] ?? '';
  const art = h('div', { className: 'press-stage' });
  art.innerHTML = PRESS_ART;
  return h('div', { className: 'press', attrs: { role: 'dialog', 'aria-live': 'assertive' } }, [
    h('div', { className: 'press-flash', attrs: { 'aria-hidden': 'true' } }),
    h('p', { className: 'press-headline', text: t('settlement.downHeadline') }),
    art,
    h('p', { className: 'press-question', text: t('press.question') }),
    h('p', { className: 'press-bow', text: t('press.bow') }),
    h('p', { className: 'press-answer', text: answer }),
  ]);
}
