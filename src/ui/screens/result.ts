// S4 結果（設計書 5.5）。今回の時代はここで明かす（オーナー 2026-11-28）。
// 異動の回数は出さない。「ほかの時代で」はなく「もう一回」だけ。シェア・画像は #6

import { config, teamColor } from '../../data';
import { fundText } from '../../core/format';
import { TEAMS } from '../../core/types';
import { getLastPlay } from '../../game/lastResult';
import { t } from '../../i18n';
import type { ScreenFactory } from '../app';
import { button, externalLink, h } from '../dom';
import { pctVars } from '../modals/cards';
import { createChart } from '../parts/chart';

/** 放っておく課長との差がこれ未満なら引き分け（設計書 1.8） */
const DRAW_DIFF = 0.01;

export const resultScreen: ScreenFactory = (app) => {
  const play = getLastPlay();
  if (!play) {
    queueMicrotask(() => app.go('title'));
    return { el: h('section', { className: 'screen' }) };
  }
  const { game, scenario } = play;
  const r = game.result();
  const money = (yen: number) => fundText(yen, config.fund.unitLabel);
  const scenarioName = t(`scenarios.${scenario}` as 'scenarios.normal');

  const diff = r.multiple - r.ghostMultiple;
  const vs =
    Math.abs(diff) < DRAW_DIFF
      ? t('result.vsGhostDraw')
      : t(diff > 0 ? 'result.vsGhostWin' : 'result.vsGhostLose', { diff: Math.abs(diff).toFixed(2) });
  const outcome = Math.abs(diff) < DRAW_DIFF ? 'draw' : diff > 0 ? 'win' : 'lose';

  // 折れ線：自分（実線）・放っておいた場合（点線）。凡例は線の見本と最後の額
  const chart = createChart(game.market.months, { self: '#1a1f2b', ghost: '#8a93a3', grid: '#e3e7ed' });
  const legend = h('div', { className: 'legend' }, [
    h('p', {}, [h('span', { className: 'swatch swatch-self', attrs: { 'aria-hidden': 'true' } }), t('hud.fund', { amount: money(game.fund) })]),
    h('p', {}, [h('span', { className: 'swatch swatch-ghost', attrs: { 'aria-hidden': 'true' } }), t('hud.ghost', { amount: money(game.ghost) })]),
  ]);

  // 平均の配置（帯グラフ）。色だけに頼らないよう、下に名前と人数を並べる
  const bar = h('div', { className: 'alloc-bar', attrs: { role: 'img' } });
  const keys = h('ul', { className: 'alloc-keys' });
  const labels: string[] = [];
  for (const team of TEAMS) {
    const n = Math.round(r.avg[team]);
    const label = `${t(`teams.${team}`)} ${t('hud.count', { n })}`;
    labels.push(label);
    if (r.avg[team] > 0) {
      const seg = h('span', { className: 'alloc-seg' });
      seg.style.flexGrow = String(r.avg[team]);
      seg.style.background = teamColor(team);
      bar.append(seg);
    }
    const key = h('li', {}, [h('span', { className: 'alloc-dot', attrs: { 'aria-hidden': 'true' } }), label]);
    (key.firstChild as HTMLElement).style.background = teamColor(team);
    keys.append(key);
  }
  bar.setAttribute('aria-label', labels.join(', '));

  const el = h('section', { className: 'screen screen-result' }, [
    h('header', { className: 'result-head' }, [
      h('h1', { className: 'result-heading', text: t('result.heading', { scenario: scenarioName }) }),
      h('p', { className: 'result-scenario-line', text: t(`scenarioLines.${scenario}` as 'scenarioLines.normal') }),
    ]),
    h('p', { className: 'result-fund', text: t('result.fund', { start: money(game.rules.fundStart), end: money(game.fund), mult: r.multiple.toFixed(2) }) }),
    h('p', { className: `result-vs result-${outcome}`, text: vs }),
    h('div', { className: 'chart-box' }, [chart.el]),
    legend,
    h('ul', { className: 'result-facts' }, [
      h('li', { text: t('result.worstYear', { year: r.worstYear.year, pct: `${pctVars(r.worstYear.pct).sign}${pctVars(r.worstYear.pct).pct}` }) }),
      h('li', { text: t('result.apologies', { n: r.apologies }) }),
    ]),
    h('section', { className: 'result-alloc' }, [h('h2', { text: t('result.avgAlloc') }), bar, keys]),
    h('section', { className: 'result-title' }, [
      h('p', { className: 'result-title-name', text: t('result.title', { title: t(`titles.${r.title}` as 'titles.t_rookie') }) }),
      h('p', { className: 'result-title-line', text: t(`titleLines.${r.title}` as 'titleLines.t_rookie') }),
    ]),
    button(t('result.retry'), () => app.go('office'), 'btn btn-primary btn-wide'),
    button(t('nav.toTitle'), () => app.go('title'), 'btn btn-wide'),
    h('section', { className: 'result-apps' }, [
      h('p', { className: 'result-closing', text: t('result.closing') }),
      h('p', { className: 'result-tameru-body', text: t('result.tameruBody') }),
      h('a', { className: 'btn btn-wide btn-tameru', text: t('result.tameru'), attrs: { href: config.links.tameru, target: '_blank', rel: 'noopener' } }),
      h('p', {}, [externalLink(t('result.portal'), config.links.portal)]),
      h('p', {}, [externalLink(t('result.follow'), config.links.follow)]),
    ]),
    h('p', { className: 'disclaimer', text: t('title.disclaimer') }),
  ]);

  requestAnimationFrame(() => chart.update(game.history, game.ghostHistory));
  return { el, unmount: () => chart.dispose() };
};
