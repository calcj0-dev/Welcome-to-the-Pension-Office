// S2 最初の配置・S3 運用画面（設計書 1.1〜1.6・2）。時代はランダムで、画面には出さない。
// 流れ：最初の配置（10秒）→ 運用。1か月ごとに起きたこと（決算 → 記者会見 → ニュース）を順に出し、その間は時間を止める

import { config, gameRules, marketFor, pickScenario, teamColor } from '../../data';
import { Game, type Face, type GameEvent } from '../../core/game';
import { fundText, popText } from '../../core/format';
import { TEAMS, type Team } from '../../core/types';
import { Clock } from '../../game/clock';
import { setLastPlay } from '../../game/lastResult';
import { t } from '../../i18n';
import type { ScreenFactory } from '../app';
import { button, h } from '../dom';
import { newsCard, pressScene, settlementCard } from '../modals/cards';
import { createChart } from '../parts/chart';

const WORKING_TEAMS = TEAMS.filter((x) => x !== 'cash');
const PER_FIGURE = 5;
const LINE_MS = 2200;
/** 20年おわりから結果画面までの間 */
const FINISH_MS = 1200;

type Row = {
  root: HTMLElement;
  count: HTMLElement;
  staff: HTMLElement;
  pops: HTMLElement;
  plus?: HTMLButtonElement;
  minus?: HTMLButtonElement;
  figures: number;
};

export const officeScreen: ScreenFactory = (app) => {
  // 開発用：?scenario=turbulent で時代を決める（公開版では無視する）
  const devScenario = import.meta.env.DEV ? new URLSearchParams(location.search).get('scenario') : null;
  const scenario = devScenario ?? pickScenario();
  const game = new Game(marketFor(scenario), gameRules);
  const units = { oku: t('hud.unitOku'), cho: t('hud.unitCho') };
  const money = (yen: number) => fundText(yen, config.fund.unitLabel);
  let alive = true;
  let lineTimer = 0;
  /** 利用者が押した一時停止 */
  let userPaused = false;
  /** 決算・記者会見・ニュースを出している間 */
  let busy = false;
  let countdown = config.time.startCountdownSec;
  let countdownTimer = 0;

  // ---- 上の表示 ----
  const date = h('span', { className: 'date' });
  const pauseBtn = button('', () => setPaused(!userPaused), 'btn btn-small btn-pause');
  const speedBtns = config.time.speeds.map((n) => {
    const b = button(t('hud.speed', { n }), () => setSpeed(n), 'btn btn-small btn-speed');
    b.dataset.speed = String(n);
    return b;
  });
  const controls = h('div', { className: 'controls' }, [pauseBtn, ...speedBtns]);
  const setupHeading = h('span', { className: 'date', text: t('setup.heading') });
  const countdownText = h('p', { className: 'countdown', attrs: { 'aria-live': 'polite' } });
  const bar = h('div', { className: 'office-bar' }, [setupHeading]);
  const fund = h('span', { className: 'fund' });
  const ghost = h('span', { className: 'ghost' });
  const header = h('header', { className: 'office-head' }, [
    bar,
    countdownText,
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
      row.minus = button(t('hud.minus'), () => press(() => game.minus(team)), 'btn btn-step btn-minus');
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

  // ---- 下：最初の配置では「運用開始」、運用中は折れ線 ----
  const chart = createChart(game.market.months, { self: '#1a1f2b', ghost: '#8a93a3', grid: '#e3e7ed' });
  const leftText = h('p', { className: 'setup-left' });
  const startBox = h('div', { className: 'setup-start' }, [leftText, button(t('setup.start'), () => begin('button'), 'btn btn-primary btn-begin')]);
  const bottom = h('div', { className: 'chart-box' }, [startBox]);
  const dock = h('div', { className: 'dock' });

  const el = h('section', { className: 'screen screen-office is-setup' }, [
    header,
    h('div', { className: 'teams' }, TEAMS.map((x) => rows[x].root)),
    bottom,
    h('p', { className: 'note', text: t('image.note') }),
    dock,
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
    // 最後に働いた月（決算・ニュースの月と合わせる）
    const m = Math.max(0, game.month - 1);
    date.textContent = t('hud.date', { year: Math.floor(m / 12) + 1, month: (m % 12) + 1 });
    fund.textContent = t('hud.fund', { amount: money(game.fund) });
    ghost.textContent = t('hud.ghost', { amount: money(game.ghost) });
    pauseBtn.textContent = userPaused ? t('hud.resume') : t('hud.pause');
    pauseBtn.setAttribute('aria-pressed', String(userPaused));
    for (const b of speedBtns) b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === clock.speed));
    countdownText.textContent = t('setup.countdown', { sec: countdown });
    leftText.textContent = t('setup.left', { n: game.alloc.cash });
    el.classList.toggle('running', game.started && !clock.paused && !game.finished);
  };

  const renderAll = () => {
    for (const team of TEAMS) renderRow(team);
    renderHud();
  };

  const showPops = () => {
    for (const team of WORKING_TEAMS) {
      const tm = game.lastMonth[team];
      if (!tm || game.alloc[team] === 0 || Math.abs(tm.amount) < 1e8) continue;
      const pop = h('span', { className: `pop pop-${tm.face}`, text: t('hud.pop', popText(tm.amount, units)) });
      // 次のポンポンと重ならないよう、1か月の長さに合わせて消す
      pop.style.animationDuration = `${Math.min(1200, (config.time.msPerMonth / clock.speed) * 0.9)}ms`;
      pop.addEventListener('animationend', () => pop.remove());
      rows[team].pops.append(pop);
    }
  };

  // ---- 時間 ----
  const syncClock = () => {
    clock.paused = userPaused || busy || !game.started;
    renderHud();
  };
  const setPaused = (p: boolean) => {
    userPaused = p;
    syncClock();
  };
  const setSpeed = (n: number) => {
    clock.speed = n;
    renderHud();
  };
  const press = (fn: () => boolean) => {
    if (fn()) renderAll();
  };

  const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

  /** 起きたことを順に出す。その間は時間を止める（倍速でも同じ長さ） */
  const playEvents = async (events: GameEvent[]) => {
    busy = true;
    syncClock();
    for (const e of events) {
      if (!alive) return;
      if (e.kind === 'settlement') {
        dock.replaceChildren(settlementCard(e.year, e.pct, e.press));
        await wait(config.time.settlementMs);
        if (e.press && alive) {
          const scene = pressScene();
          el.append(scene);
          await wait(config.time.pressConferenceMs);
          scene.remove();
        }
        dock.replaceChildren();
      } else if (e.kind === 'news') {
        // 閉じる前に配置を変えてよい（設計書 1.3）
        await new Promise<void>((resolve) => dock.replaceChildren(newsCard(e.news, resolve)));
        dock.replaceChildren();
      } else if (e.kind === 'finish') {
        el.classList.add('finished');
        setLastPlay({ scenario, game });
        await wait(FINISH_MS);
        if (alive) app.go('result');
        return;
      }
    }
    busy = false;
    if (alive) syncClock();
  };

  const tick = (): boolean => {
    const events = game.advance();
    showPops();
    renderAll();
    chart.update(game.history, game.ghostHistory);
    if (events.length) void playEvents(events);
    return !game.finished;
  };

  const clock = new Clock(config.time.msPerMonth, tick);

  // ---- 最初の配置（10秒） ----
  const runCountdown = () => {
    clearInterval(countdownTimer);
    countdownTimer = window.setInterval(() => {
      countdown--;
      renderHud();
      if (countdown <= 0) begin('countdown');
    }, 1000);
  };

  /** 運用開始。from は計測（#7）で使う */
  const begin = (_from: 'countdown' | 'button') => {
    if (game.started) return;
    clearInterval(countdownTimer);
    game.start();
    el.classList.remove('is-setup');
    countdownText.remove();
    bar.replaceChildren(date, controls);
    bottom.replaceChildren(chart.el);
    chart.update(game.history, game.ghostHistory);
    syncClock();
    clock.start();
  };

  // 画面が裏に回ったら止める（設計書 5.1）。最初の配置ではカウントダウンを止め、戻ったら続きから
  const onVisibility = () => {
    if (!game.started) {
      if (document.hidden) clearInterval(countdownTimer);
      else runCountdown();
    } else if (document.hidden) setPaused(true);
  };
  document.addEventListener('visibilitychange', onVisibility);

  syncClock();
  renderAll();
  runCountdown();

  return {
    el,
    unmount() {
      alive = false;
      clock.stop();
      chart.dispose();
      clearTimeout(lineTimer);
      clearInterval(countdownTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
};
