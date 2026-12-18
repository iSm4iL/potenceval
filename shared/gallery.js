import { lang, setLang } from './i18n.js?v=ui-20261029';

const languages = document.querySelector('.languages');
for (const button of languages.querySelectorAll('button')) {
  const next = button.dataset.lang;
  button.setAttribute('aria-pressed', String(next === lang));
  if (next !== lang) button.addEventListener('click', () => setLang(next));
}
languages.hidden = false;

// Keep the three main cards, the quick menu and the shuffle pool in sync.
// Navigation and all eight game links are usable even before JS is ready.
const games = [...document.querySelectorAll('a.card, a.row')];
const shuffle = document.querySelector('.random');
shuffle.addEventListener('click', () => {
  const index = Math.floor(Math.random() * games.length);
  location.assign(games[index].href);
});
shuffle.hidden = false;

const trigger = document.querySelector('.catalogue-link');
const menu = document.createElement('div');
menu.id = 'quick-menu';
menu.hidden = true;
for (const game of games) {
  const link = document.createElement('a');
  link.href = game.href;
  link.textContent = game.querySelector('h3, span').textContent;
  menu.append(link);
}
trigger.after(menu);
trigger.setAttribute('aria-controls', menu.id);
trigger.setAttribute('aria-expanded', 'false');
trigger.setAttribute('role', 'button');

function toggle(open) {
  menu.hidden = !open;
  trigger.setAttribute('aria-expanded', String(open));
}
trigger.addEventListener('click', event => {
  event.preventDefault();
  toggle(menu.hidden);
});
trigger.addEventListener('keydown', event => {
  if (event.key === ' ') {
    event.preventDefault();
    toggle(menu.hidden);
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    toggle(true);
    menu.firstElementChild.focus();
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) {
    toggle(false);
    trigger.focus();
  }
});
function closeOutside(event) {
  if (!menu.hidden && !trigger.parentElement.contains(event.target)) toggle(false);
}
document.addEventListener('pointerdown', closeOutside);
document.addEventListener('focusin', closeOutside);
