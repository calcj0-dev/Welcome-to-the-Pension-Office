// S1 タイトル（設計書 2）。#1 では名前・一言・右上のバージョンだけ。中身は #3〜#5 で足す

import { t } from '../../i18n';
import { APP_VERSION } from '../../version';
import { h } from '../dom';

export function titleScreen(): HTMLElement {
  return h('section', { className: 'screen screen-title' }, [
    h('div', { className: 'top-bar' }, [
      h('span', { className: 'version', text: t('title.version', { version: APP_VERSION }) }),
    ]),
    h('h1', { className: 'title', text: t('meta.name') }),
    h('p', { className: 'tagline', text: t('meta.tagline') }),
    h('p', { className: 'disclaimer', text: t('title.disclaimer') }),
  ]);
}
