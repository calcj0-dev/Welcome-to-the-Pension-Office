// S1 タイトル（設計書 2）。時代は選ばない（オーナー 2026-11-28）。右上にバージョンと音のボタン

import { config } from '../../data';
import { t } from '../../i18n';
import { APP_VERSION } from '../../version';
import type { ScreenFactory } from '../app';
import { button, externalLink, h, linkButton } from '../dom';
import { openHow, openPrivacy } from '../modal';
import { soundButton } from '../parts/soundButton';
import { titleArt } from '../parts/titleArt';

export const titleScreen: ScreenFactory = (app) => ({
  el: h('section', { className: 'screen screen-title' }, [
    h('div', { className: 'top-bar' }, [
      h('span', { className: 'version', text: t('title.version', { version: APP_VERSION }) }),
      soundButton(),
    ]),
    h('h1', { className: 'title', text: t('meta.name') }),
    h('p', { className: 'tagline', text: t('meta.tagline') }),
    titleArt(),
    button(t('title.start'), () => app.go('office'), 'btn btn-primary btn-start'),
    h('nav', { className: 'link-row' }, [linkButton(t('title.how'), openHow), linkButton(t('privacy.title'), openPrivacy)]),
    h('div', { className: 'title-links' }, [
      // まとめサイト（共通の決まり C2）とフォロー（新しいタブ）
      h('p', {}, [externalLink(t('title.portal'), config.links.portal)]),
      h('p', { className: 'credit' }, [externalLink(t('title.credit'), config.links.follow)]),
    ]),
    h('p', { className: 'disclaimer', text: t('title.disclaimer') }),
  ]),
});
