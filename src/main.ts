import './style.css';
import { initAnalytics } from './analytics';
import { unlockAudio } from './audio';
import { gameRules, marketFor } from './data';
import { Game } from './core/game';
import { setLastPlay } from './game/lastResult';
import { setLocale } from './i18n';
import { createApp } from './ui/app';
import { officeScreen } from './ui/screens/office';
import { resultScreen } from './ui/screens/result';
import { titleScreen } from './ui/screens/title';

setLocale('ja');
initAnalytics();

// iOS などは、利用者が触るまで音を出せない。触るたびに再開を試す（軽い処理）
for (const type of ['pointerdown', 'keydown'] as const) document.addEventListener(type, unlockAudio, { capture: true, passive: true });

const root = document.querySelector<HTMLElement>('#app');
if (root) {
  const app = createApp(root, { title: titleScreen, office: officeScreen, result: resultScreen });
  app.go('title');

  // 開発用：?screen=office / ?screen=result&scenario=turbulent で直接開く（公開版では無視する）
  if (import.meta.env.DEV) {
    const q = new URLSearchParams(location.search);
    const screen = q.get('screen');
    if (screen === 'office') app.go('office');
    if (screen === 'result') {
      const scenario = q.get('scenario') ?? 'turbulent';
      const game = new Game(marketFor(scenario, 1), gameRules);
      for (const team of ['domStock', 'forStock', 'domBond', 'forBond'] as const) for (let i = 0; i < 5; i++) game.plus(team);
      game.start();
      while (!game.finished) game.advance();
      setLastPlay({ scenario, game });
      app.go('result');
    }
  }
}
