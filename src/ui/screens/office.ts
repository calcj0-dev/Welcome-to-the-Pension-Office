// S2 最初の配置・S3 運用画面（設計書 1.1〜1.6・2）。時代はランダムで、画面には出さない。
// 画面は事務所の見取り図（四隅に4つの部屋、真ん中に待機の部屋。オーナー 2026-11-28）。
// 流れ：最初の配置（「運用開始」を押すまで待つ。カウントダウンはなし：オーナー 2026-11-28）→ 運用。1か月ごとに起きたこと（決算 → 記者会見 → ニュース）を順に出し、その間は時間を止める

import { config, gameRules, marketFor, pickScenario, scenarioData, teamColor } from '../../data';
import { Game, type Face, type GameEvent } from '../../core/game';
import { fundText, popText } from '../../core/format';
import { TEAMS, type Team } from '../../core/types';
import { sfx } from '../../audio';
import { Clock } from '../../game/clock';
import { setLastPlay } from '../../game/lastResult';
import { t } from '../../i18n';
import type { ScreenFactory } from '../app';
import { button, h } from '../dom';
import { finishCard, newsCard, pressScene, settlementCard } from '../modals/cards';
import { openConfirm } from '../modal';
import { createChart } from '../parts/chart';
import { createFloor } from '../parts/floor';
import { soundButton } from '../parts/soundButton';

const WORKING_TEAMS = TEAMS.filter((x) => x !== 'cash');
/** 20年おわりの区切りを出してから結果画面へ移るまで */
const FINISH_MS = 2200;

export const officeScreen: ScreenFactory = (app) => {
  // 開発用：?scenario=turbulent で時代を決める（公開版では無視する）
  const devScenario = import.meta.env.DEV ? new URLSearchParams(location.search).get('scenario') : null;
  const scenario = devScenario ?? pickScenario();
  const game = new Game(marketFor(scenario), gameRules);
  const units = { oku: t('hud.unitOku'), cho: t('hud.unitCho') };
  const money = (yen: number) => fundText(yen, config.fund.unitLabel);
  let alive = true;
  /** 利用者が押した一時停止 */
  let userPaused = false;
  /** 決算・記者会見・ニュースを出している間 */
  let busy = false;

  // ---- 上の表示（2行） ----
  const date = h('span', { className: 'date' });
  // めくれる小さなカレンダー（見た目だけ）
  const calNum = h('span', { className: 'cal-num' });
  const cal = h('span', { className: 'cal', attrs: { 'aria-hidden': 'true' } }, [h('span', { className: 'cal-top' }), calNum]);
  const dateBox = h('span', { className: 'date-box' }, [cal, date]);
  const pauseBtn = button('', () => setPaused(!userPaused), 'btn btn-small btn-pause');
  const speedBtns = config.time.speeds.map((n) => {
    const b = button(t('hud.speed', { n }), () => setSpeed(n), 'btn btn-small btn-speed');
    b.dataset.speed = String(n);
    return b;
  });
  // タイトルへ戻る：最初の配置の間と一時停止中だけ出す。押したら確かめる（オーナー 2026-11-28）
  const titleBtn = button(t('nav.toTitle'), () => openConfirm(t('nav.confirm'), t('nav.yes'), t('nav.no'), () => app.go('title')), 'btn btn-small btn-title');
  // 音のボタン：上の段に余裕がないので、タイトルへ戻ると同じく最初の配置の間と一時停止中だけ出す
  const soundBtn = soundButton();
  const controls = h('div', { className: 'controls' }, [pauseBtn, ...speedBtns]);
  const setupHeading = h('span', { className: 'date', text: t('setup.heading') });
  const bar = h('div', { className: 'office-bar' }, [setupHeading, h('div', { className: 'controls' }, [soundBtn, titleBtn])]);
  const fund = h('span', { className: 'fund' });
  const ghost = h('span', { className: 'ghost' });
  const header = h('header', { className: 'office-head' }, [
    bar,
    h('p', { className: 'money-line' }, [
      h('span', { className: 'fund-line' }, [h('span', { className: 'swatch swatch-self', attrs: { 'aria-hidden': 'true' } }), fund]),
      h('span', { className: 'ghost-line' }, [h('span', { className: 'swatch swatch-ghost', attrs: { 'aria-hidden': 'true' } }), ghost]),
    ]),
  ]);

  // ---- 事務所 ----
  const floor = createFloor({
    name: (team) => t(`teams.${team}`),
    count: (n) => t('hud.count', { n }),
    line: (team) => t(`teamLines.${team}`),
    color: teamColor,
    faceChar: (face) => config.faces[face],
    plusLabel: t('hud.plus'),
    minusLabel: t('hud.minus'),
    onPlus: (team) => {
      if (game.plus(team)) {
        sfx('move');
        floor.move(team, 'plus');
        renderAll();
      }
    },
    onMinus: (team) => {
      if (game.minus(team)) {
        sfx('move');
        floor.move(team, 'minus');
        renderAll();
      }
    },
  });

  // ---- 最初の配置では下に「運用開始」の帯。運用中は上の金額の下に折れ線（オーナー 2026-11-28） ----
  const chart = createChart(game.market.months);
  const leftText = h('span', { className: 'setup-left' });
  const startBox = h('div', { className: 'setup-start' }, [leftText, button(t('setup.start'), () => begin(), 'btn btn-primary btn-begin')]);
  const strip = h('div', { className: 'strip' }, [startBox]);
  const dock = h('div', { className: 'dock' });

  const el = h('section', { className: 'screen screen-office is-setup' }, [
    header,
    floor.el,
    strip,
    h('p', { className: 'note', text: t('image.note') }),
    dock,
  ]);

  // ---- 描く ----
  const faceOf = (team: Team): Face => game.lastMonth[team]?.face ?? 'flat';
  const renderHud = () => {
    // 最後に働いた月（決算・ニュースの月と合わせる）
    const m = Math.max(0, game.month - 1);
    date.textContent = t('hud.date', { year: Math.floor(m / 12) + 1, month: (m % 12) + 1 });
    const calText = String((m % 12) + 1);
    if (calNum.textContent !== calText) {
      calNum.textContent = calText;
      cal.classList.remove('flip');
      void cal.offsetWidth;
      cal.classList.add('flip');
    }
    fund.textContent = t('hud.fund', { amount: money(game.fund) });
    ghost.textContent = t('hud.ghost', { amount: money(game.ghost) });
    pauseBtn.textContent = userPaused ? t('hud.resume') : t('hud.pause');
    pauseBtn.setAttribute('aria-pressed', String(userPaused));
    for (const b of speedBtns) b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === clock.speed));
    leftText.textContent = t('setup.left', { n: game.alloc.cash });
    floor.setRunning(game.started && !clock.paused && !game.finished);
    el.classList.toggle('is-paused', userPaused);
  };

  const renderAll = () => {
    floor.render(game.alloc, faceOf, (x) => game.canPlus(x), (x) => game.canMinus(x));
    renderHud();
  };

  const showPops = () => {
    // 次のポンポンと重ならないよう、1か月の長さに合わせて消す
    const ms = Math.min(1200, (config.time.msPerMonth / clock.speed) * 0.9);
    for (const team of WORKING_TEAMS) {
      const tm = game.lastMonth[team];
      if (!tm || game.alloc[team] === 0 || Math.abs(tm.amount) < 1e8) continue;
      floor.pop(team, t('hud.pop', popText(tm.amount, units)), tm.face, ms);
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

  const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

  /** 起きたことを順に出す。その間は時間を止める（倍速でも同じ長さ） */
  const playEvents = async (events: GameEvent[]) => {
    busy = true;
    syncClock();
    for (const e of events) {
      if (!alive) return;
      if (e.kind === 'settlement') {
        dock.replaceChildren(settlementCard(e.year, e.pct, e.press));
        // 増えた年は静か（settlementUp は null）。少し減った年も音なし（オーナー 2026-11-28）
        if (e.pct >= 0) sfx('settlementUp');
        await wait(config.time.settlementMs);
        if (e.press && alive) {
          sfx('press');
          const scene = pressScene();
          el.append(scene);
          await wait(config.time.pressConferenceMs);
          scene.remove();
        }
        dock.replaceChildren();
      } else if (e.kind === 'news') {
        const r = config.reactions[e.news.type];
        if (r) floor.react(r.teams, r.kind, r.months);
        sfx(scenarioData.eventTypes[e.news.type]?.kind === 'notice' ? 'newsNotice' : 'newsSudden');
        // 閉じる前に配置を変えてよい（設計書 1.3）
        await new Promise<void>((resolve) => dock.replaceChildren(newsCard(e.news, resolve)));
        dock.replaceChildren();
      } else if (e.kind === 'finish') {
        setLastPlay({ scenario, game });
        dock.replaceChildren(finishCard());
        sfx('finish');
        await wait(FINISH_MS);
        if (alive) app.go('result');
        return;
      }
    }
    busy = false;
    if (alive) syncClock();
  };

  /** 季節と事務所の育ち具合（見た目だけ） */
  const officeLevel = () => config.officeGrowth.reduce((lv, g) => (game.fund >= g.atLeast ? Math.max(lv, g.level) : lv), 0);
  const seasonOf = (m: number) => config.seasons[m % 12] ?? 'spring';

  const tick = (): boolean => {
    const events = game.advance();
    // 職員が稼いだ月は小さくチャリン（1か月に1回まとめて）
    const [before, after] = game.history.slice(-2);
    if (before !== undefined && after !== undefined && after > before) sfx('earn');
    floor.month(seasonOf(game.month - 1), officeLevel());
    showPops();
    renderAll();
    chart.update(game.history, game.ghostHistory);
    if (events.length) void playEvents(events);
    return !game.finished;
  };

  const clock = new Clock(config.time.msPerMonth, tick);

  /** 運用開始（「運用開始」を押したとき） */
  const begin = () => {
    if (game.started) return;
    game.start();
    el.classList.remove('is-setup');
    controls.append(soundBtn, titleBtn); // 最初の配置では上の段に出していたので、一時停止の隣へ移す
    bar.replaceChildren(dateBox, controls);
    strip.remove();
    header.append(h('div', { className: 'head-chart' }, [chart.el]));
    chart.update(game.history, game.ghostHistory);
    syncClock();
    clock.start();
  };

  // 画面が裏に回ったら止める（設計書 5.1）
  const onVisibility = () => {
    if (game.started && document.hidden) setPaused(true);
  };
  document.addEventListener('visibilitychange', onVisibility);

  floor.month(seasonOf(0), officeLevel());
  syncClock();
  renderAll();

  return {
    el,
    unmount() {
      alive = false;
      clock.stop();
      chart.dispose();
      floor.dispose();
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
};
