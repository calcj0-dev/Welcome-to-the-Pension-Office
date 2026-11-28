// 画面の切り替え。ページの読み込みは起こさない

export type ScreenName = 'title' | 'office' | 'result';
export type ScreenView = { el: HTMLElement; unmount?: () => void };
export type App = { go(screen: ScreenName): void };
export type ScreenFactory = (app: App) => ScreenView;

export function createApp(root: HTMLElement, screens: Record<ScreenName, ScreenFactory>): App {
  let current: ScreenView | null = null;
  const app: App = {
    go(next) {
      current?.unmount?.();
      current = screens[next](app);
      root.replaceChildren(current.el);
      root.dataset.screen = next;
      window.scrollTo(0, 0);
    },
  };
  return app;
}
