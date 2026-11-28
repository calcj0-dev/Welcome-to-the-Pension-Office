// 音のボタン（設計書 1.9・2 S1：右上）。押すたびに音あり・音なしを切り替え、設定は端末に保存する

import { config } from '../../data';
import { isSoundOn, setSoundOn } from '../../audio';
import { t } from '../../i18n';
import { h } from '../dom';

export function soundButton(): HTMLButtonElement {
  const b = h('button', { className: 'btn btn-small btn-sound', attrs: { type: 'button' } });
  const render = () => {
    const on = isSoundOn();
    b.textContent = on ? config.soundIcons.on : config.soundIcons.off;
    b.setAttribute('aria-label', on ? t('mute.on') : t('mute.off'));
    b.title = on ? t('mute.on') : t('mute.off');
  };
  b.addEventListener('click', () => {
    setSoundOn(!isSoundOn());
    render();
  });
  render();
  return b;
}
