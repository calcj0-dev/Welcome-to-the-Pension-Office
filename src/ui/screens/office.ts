// S3 運用画面（設計書 1.2・1.3・2）。時代はランダムで、画面には出さない。
// 最初の配置（10秒）・ニュース・決算・記者会見は #4 で足す。今は止まらずに進む

import { config, gameRules, marketFor, pickScenario, teamColor } from '../../data';
import { Game, type Face } from '../../core/game';
import { fundText, popText } from '../../core/format';
import { TEAMS, type Team } from '../../core/types';
import { Clock } from '../../game/clock';
import { t } from '../../i18n';
import type { ScreenFactory } from '../app';
import { button, h } from '../dom';
import { createChart } from '../parts/chart';

const WORKING_TEAMS = TEAMS.filter((x) => x !== 'cash');
const PER_FIGURE = 5;
const LINE_MS = 2200;

type Row = {
  root: HTMLElement;
  count: HTMLElement;
  staff: HTMLElement;
  pops: HTMLElement;
  plus?: HTMLButtonElement;
  minus?: HTMLButtonElement;
  figures: number;
};

export const officeScreen: ScreenFactory = () => {
  const scenario = pickScenario();
  const game = new Game(marketFor(scenario), gameRules);
  const units = { oku: t('hud.unitOku'), cho: t('hud.unitCho') };
  const money = (yen: number) => fundText(yen, config.fund.unitLabel);
  let lineTimer = 0;

  // ---- 上の表示 ----
  const date = h('span', { className: 'date' });
  const pauseBtn = button('', () => setPaused(!clock.paused), 'btn btn-small btn-pause');
  const speedBtns = config.time.speeds.map((n) => {
    const b = button(t('hud.speed', { n }), () => setSpeed(n), 'btn btn-small btn-speed');
    b.dataset.speed = String(n);
    return b;
  });
  const fund = h('span', { className: 'fund' });
  const ghost = h('span', { className: 'ghost' });
  const header = h('header', { className: 'office-head' }, [
    h('div', { className: 'office-bar' }, [date, h('div', { className: 'controls' }, [pauseBtn, ...speedBtns])]),
    h('p', { className: 'fund-line' }, [h('span', { className: 'swatch swatch-self', attrs: { 'aria-hidden': 'true' } }), fund]),
    h('p', { className: 'ghost-line' }, [h('span', { className: 'swatch swatch-ghost', attrs: { 'aria-hidden': 'true' } }), ghost]),
  ]);

  // ---- チーム ----
  const bubble = h('div', { className: 'bubble', attrs: { role: 'status' } });
  const showLine = (team: Team, row: Row) => {
    bubble.textContent = t(`teamLines.${team}`);
    bubble.style.setProperty('--team', teamColor(team));
    row.staff.parentElement?.append(bubble);
    bubble.classList.remove('show');
    void bubble.offsetWidth;
    bubble.classList.add('show');
    clearTimeout(lineTimer);
    lineTimer = window.setTimeout(() => bubble.classList.remove('show'), LINE_MS);
  };

  const rows = {} as Record<Team, Row>;
  for (const team of TEAMS) {
    const count = h('span', { className: 'count' });
    const staff = h('div', { className: 'staff', attrs: { role: 'button', tabindex: '0' } });
    const pops = h('div', { className: 'pops', attrs: { 'aria-hidden': 'true' } });
    const row: Row = { root: h('section', { className: `team team-${team}` }), count, staff, pops, figures: -1 };
    row.root.style.setProperty('--team', teamColor(team));
    const head = h('div', { className: 'team-head' }, [h('span', { className: 'team-name', text: t(`teams.${team}`) }), count]);
    if (team !== 'cash') {
      row.minus = button(t('hud.minus'), () => press(() => game.minus(team)), 'btn btn-step');
      row.plus = button(t('hud.plus'), () => press(() => game.plus(team)), 'btn btn-step btn-plus');
      head.append(h('div', { className: 'steps' }, [row.minus, row.plus]));
    }
    staff.addEventListener('click', () => showLine(team, row));
    staff.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') showLine(team, row);
    });
    row.root.append(head, h('div', { className: 'staff-wrap' }, [staff, pops]));
    rows[team] = row;
  }

  // ---- 折れ線 ----
  const chart = createChart(game.market.months, { self: '#1a1f2b', ghost: '#8a93a3', grid: '#e3e7ed' });

  const el = h('section', { className: 'screen screen-office' }, [
    header,
    h('div', { className: 'teams' }, TEAMS.map((x) => rows[x].root)),
    h('div', { className: 'chart-box' }, [chart.el]),
    h('p', { className: 'note', text: t('image.note') }),
  ]);

  // ---- 描く ----
  const faceOf = (team: Team): Face => game.lastMonth[team]?.face ?? 'flat';
  const renderRow = (team: Team) => {
    const row = rows[team];
    const n = game.alloc[team];
    row.count.textContent = t('hud.count', { n });
    const figures = Math.ceil(n / PER_FIGURE);
    if (figures !== row.figures) {
      row.staff.replaceChildren(
        ...Array.from({ length: figures }, (_, i) =>
          h('span', { className: 'figure', attrs: { style: `--i:${i % 5}` } }, [h('span', { className: 'face' }), h('span', { className: 'body' })]),
        ),
      );
      row.figures = figures;
    }
    const face = config.faces[faceOf(team)];
    for (const f of row.staff.querySelectorAll<HTMLElement>('.face')) f.textContent = face;
    row.staff.setAttribute('aria-label', `${t(`teams.${team}`)} ${t('hud.count', { n })} ${face}`);
    if (row.plus) row.plus.disabled = !game.canPlus(team);
    if (row.minus) row.minus.disabled = !game.canMinus(team);
  };

  const renderHud = () => {
    const m = Math.min(game.month, game.market.months - 1);
    date.textContent = t('hud.date', { year: Math.floor(m / 12) + 1, month: (m % 12) + 1 });
    fund.textContent = t('hud.fund', { amount: money(game.fund) });
    ghost.textContent = t('hud.ghost', { amount: money(game.ghost) });
    pauseBtn.textContent = clock.paused ? t('hud.resume') : t('hud.pause');
    pauseBtn.setAttribute('aria-pressed', String(clock.paused));
    for (const b of speedBtns) b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === clock.speed));
    el.classList.toggle('running', !clock.paused && !game.finished);
  };

  const renderAll = () => {
    for (const team of TEAMS) renderRow(team);
    renderHud();
  };

  const showPops = () => {
    for (const team of WORKING_TEAMS) {
      const tm = game.lastMonth[team];
      if (!tm || game.alloc[team] === 0 || Math.abs(tm.amount) < 1e8) continue;
      const p = popText(tm.amount, units);
      const pop = h('span', { className: `pop pop-${tm.face}`, text: t('hud.pop', p) });
      // 次のポンポンと重ならないよう、1か月の長さに合わせて消す
      pop.style.animationDuration = `${Math.min(1200, (config.time.msPerMonth / clock.speed) * 0.9)}ms`;
      pop.addEventListener('animationend', () => pop.remove());
      rows[team].pops.append(pop);
    }
  };

  // ---- 操作 ----
  const press = (fn: () => boolean) => {
    if (fn()) renderAll();
  };
  const setPaused = (p: boolean) => {
    clock.paused = p;
    renderHud();
  };
  const setSpeed = (n: number) => {
    clock.speed = n;
    renderHud();
  };

  const tick = (): boolean => {
    game.advance(); // ニュース・決算・記者会見は #4
    showPops();
    renderAll();
    chart.update(game.history, game.ghostHistory);
    return !game.finished;
  };

  const clock = new Clock(config.time.msPerMonth, tick);
  // 画面が裏に回ったら止める（設計書 5.1）
  const onVisibility = () => {
    if (document.hidden) setPaused(true);
  };
  document.addEventListener('visibilitychange', onVisibility);

  game.start();
  renderAll();
  requestAnimationFrame(() => chart.update(game.history, game.ghostHistory));
  clock.start();

  return {
    el,
    unmount() {
      clock.stop();
      chart.dispose();
      clearTimeout(lineTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
};
