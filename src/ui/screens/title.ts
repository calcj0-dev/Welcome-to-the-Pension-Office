// S1 タイトル（設計書 2）。時代は選ばない（オーナー 2026-11-28）。音・遊び方・リンクは #5・#7 で足す

import { t } from '../../i18n';
import { APP_VERSION } from '../../version';
import type { ScreenFactory } from '../app';
import { button, h } from '../dom';

export const titleScreen: ScreenFactory = (app) => ({
  el: h('section', { className: 'screen screen-title' }, [
    h('div', { className: 'top-bar' }, [
      h('span', { className: 'version', text: t('title.version', { version: APP_VERSION }) }),
    ]),
    h('h1', { className: 'title', text: t('meta.name') }),
    h('p', { className: 'tagline', text: t('meta.tagline') }),
    button(t('title.start'), () => app.go('office'), 'btn btn-primary btn-start'),
    h('p', { className: 'disclaimer', text: t('title.disclaimer') }),
  ]),
});
