import './style.css';
import { setLocale } from './i18n';
import { titleScreen } from './ui/screens/title';

setLocale('ja');

const root = document.querySelector<HTMLElement>('#app');
root?.replaceChildren(titleScreen());
