import { createShell, hasModifier, isTyping } from './core/shell';

createShell();

const go = (selector: string) => {
  const link = document.querySelector<HTMLAnchorElement>(selector);
  if (link) location.href = link.href;
};

const back = () => {
  const slug = document.querySelector<HTMLElement>('main[data-slug]')?.dataset.slug;
  location.href = slug ? `/#w-${slug}` : '/#work';
};

document.addEventListener('click', (event) => {
  const act = (event.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act;
  if (act === 'back') back();
  else if (act === 'prev') go('[data-prev]');
  else if (act === 'next') go('[data-next]');
});

window.addEventListener('keydown', (event) => {
  if (hasModifier(event) || isTyping(event.target)) return;
  switch (event.key.toLowerCase()) {
    case 'arrowleft':
    case 'escape':
    case 'backspace':
      back();
      break;
    case 'n':
    case 'arrowright':
      go('[data-next]');
      break;
    case 'p':
      go('[data-prev]');
      break;
    default:
      return;
  }
  event.preventDefault();
});
