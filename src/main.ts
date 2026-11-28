import './style.css';
import { setLocale } from './i18n';
import { createApp } from './ui/app';
import { officeScreen } from './ui/screens/office';
import { titleScreen } from './ui/screens/title';

setLocale('ja');

const root = document.querySelector<HTMLElement>('#app');
if (root) {
  const app = createApp(root, { title: titleScreen, office: officeScreen });
  app.go('title');
  // 開発用：?screen=office で運用画面を直接開く（公開版では無視する）
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('screen') === 'office') app.go('office');
}
