// M4 遊び方・プライバシー（設計書 2）。<dialog> で重ねて出す

import { config } from '../data';
import { list, t } from '../i18n';
import { button, externalLink, h } from './dom';

export function openModal(heading: string, body: (Node | string)[]): void {
  const dialog = h('dialog', { className: 'modal' }, [
    h('h2', { className: 'modal-heading', text: heading }),
    h('div', { className: 'modal-body' }, body),
    button(t('news.close'), () => dialog.close(), 'btn btn-primary btn-close'),
  ]);
  dialog.addEventListener('close', () => dialog.remove());
  // 外側を押しても閉じる
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  document.body.append(dialog);
  dialog.showModal();
}

/** はい・いいえで聞く。はいのときだけ onYes */
export function openConfirm(text: string, yes: string, no: string, onYes: () => void): void {
  const dialog = h('dialog', { className: 'modal modal-confirm' }, [
    h('p', { className: 'modal-body', text }),
    h('div', { className: 'confirm-actions' }, [
      button(no, () => dialog.close(), 'btn btn-close'),
      button(yes, () => {
        dialog.close();
        onYes();
      }, 'btn btn-primary btn-close'),
    ]),
  ]);
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}

export function openHow(): void {
  const sec = config.time.msPerMonth / 1000;
  openModal(t('title.how'), [
    h('p', { text: t('how.body', { sec }) }),
    h('ul', { className: 'how-list' }, list('how.more').map((line) => h('li', { text: line }))),
  ]);
}

export function openPrivacy(): void {
  openModal(t('privacy.title'), [
    ...(['privacy.p1', 'privacy.p2', 'privacy.p3'] as const).map((k) => h('p', { text: t(k) })),
    h('p', {}, [externalLink(t('privacy.vercelPolicy'), config.links.vercelPrivacy)]),
  ]);
}
