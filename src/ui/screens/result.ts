// S4 結果（設計書 5.5）。時代は出さない（オーナー 2026-11-28）。
// 一番の見どころ（称号と勝ち負け）を上に置き、称号は一拍おいて出す（オーナー 2026-11-28）。
// 異動の回数は出さない。「ほかの時代で」はなく「もう一回」だけ。
// シェア（#6）：スマホは画像つきで共有、PC は X の投稿画面。画像は見本を出し、保存もできる

import { config, teamColor } from '../../data';
import { fundText, pctVars, roundAlloc, vsGhost } from '../../core/format';
import { TEAMS } from '../../core/types';
import { getLastPlay } from '../../game/lastResult';
import { t } from '../../i18n';
import type { ScreenFactory } from '../app';
import { button, externalLink, h } from '../dom';
import { createChart } from '../parts/chart';
import { postText } from '../../share/postText';
import { resultImage } from '../../share/resultImage';
import { canShareImage, isTouch, openXIntent, saveImage, shareWithImage, toDataUrl } from '../../share/share';

export const resultScreen: ScreenFactory = (app) => {
  const play = getLastPlay();
  if (!play) {
    queueMicrotask(() => app.go('title'));
    return { el: h('section', { className: 'screen' }) };
  }
  const { game } = play;
  const r = game.result();
  const money = (yen: number) => fundText(yen, config.fund.unitLabel);

  // 放っておく課長との差は金額で言う（オーナー 2026-11-28）
  const { outcome, diff } = vsGhost(game.fund, game.ghost, game.rules.fundStart);
  const vs =
    outcome === 'draw' ? t('result.vsGhostDraw') : t(outcome === 'win' ? 'result.vsGhostWin' : 'result.vsGhostLose', { diff: money(diff) });

  // 折れ線：自分（実線）・放っておいた場合（点線）。凡例は線の見本と最後の額
  const chart = createChart(game.market.months);
  const legend = h('div', { className: 'legend' }, [
    h('p', {}, [h('span', { className: 'swatch swatch-self', attrs: { 'aria-hidden': 'true' } }), t('hud.fund', { amount: money(game.fund) })]),
    h('p', {}, [h('span', { className: 'swatch swatch-ghost', attrs: { 'aria-hidden': 'true' } }), t('hud.ghost', { amount: money(game.ghost) })]),
  ]);

  // 平均の配置（帯グラフ）。色だけに頼らないよう、下に名前と人数を並べる
  const bar = h('div', { className: 'alloc-bar', attrs: { role: 'img' } });
  const keys = h('ul', { className: 'alloc-keys' });
  const labels: string[] = [];
  // 合計がちょうど20人になるように丸める（結果画像の人型と同じ）
  const people = roundAlloc(r.avg, game.rules.staffTotal, TEAMS);
  for (const team of TEAMS) {
    const n = people[team];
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

  // ---- 結果画像とシェア（画像は先に作っておき、押したときにすぐ共有できるようにする） ----
  const text = postText(r);
  let imageBlob: Blob | null = null;
  const thumb = h('img', { className: 'share-image', attrs: { alt: t('image.alt'), width: '1200', height: '630' } });
  const shareBtn = button(t('result.share'), () => {
    if (isTouch() && imageBlob && canShareImage(imageBlob)) void shareWithImage(text, imageBlob);
    else openXIntent(text);
  }, 'btn btn-primary btn-share');
  const saveBtn = button(t('result.save'), () => {
    if (imageBlob) void saveImage(imageBlob);
  }, 'btn btn-save');
  saveBtn.disabled = true;
  void resultImage(play).then(async (b) => {
    imageBlob = b;
    if (!b) return;
    saveBtn.disabled = false;
    thumb.src = await toDataUrl(b);
  });

  const worst = pctVars(r.worstYear.pct);
  const el = h('section', { className: 'screen screen-result' }, [
    h('h1', { className: 'result-heading', text: t('result.heading') }),
    h('section', { className: 'result-title' }, [
      h('p', { className: 'result-title-name', text: t('result.title', { title: t(`titles.${r.title}` as 'titles.t_rookie') }) }),
      h('p', { className: 'result-title-line', text: t(`titleLines.${r.title}` as 'titleLines.t_rookie') }),
    ]),
    h('p', { className: 'result-fund', text: t('result.fund', { start: money(game.rules.fundStart), end: money(game.fund), mult: r.multiple.toFixed(2) }) }),
    h('p', { className: `result-vs result-${outcome}`, text: vs }),
    h('div', { className: 'chart-box' }, [chart.el]),
    legend,
    h('ul', { className: 'result-facts' }, [
      h('li', { text: t('result.worstYear', { year: r.worstYear.year, pct: `${worst.sign}${worst.pct}` }) }),
      h('li', { text: t('result.apologies', { n: r.apologies }) }),
    ]),
    h('section', { className: 'result-alloc' }, [h('h2', { text: t('result.avgAlloc') }), bar, keys]),
    h('section', { className: 'result-share' }, [
      thumb,
      h('div', { className: 'share-actions' }, [shareBtn, saveBtn]),
      h('p', { className: 'note', text: t('image.longPress') }),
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
