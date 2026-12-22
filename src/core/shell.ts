import { initLine } from './line';
import { initMotion } from './motion';

export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && !!target.closest('input, textarea, select, [contenteditable]');

export const hasModifier = (event: KeyboardEvent) => event.metaKey || event.ctrlKey || event.altKey;

function initClock() {
  const clocks = document.querySelectorAll<HTMLTimeElement>('[data-clock]');
  if (!clocks.length) return;
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Rome',
    hour: '2-digit',
    minute: '2-digit',
  });
  const tick = () => {
    const time = format.format(new Date());
    clocks.forEach((clock) => {
      if (clock.textContent !== time) clock.textContent = time;
    });
  };
  tick();
  const toNextMinute = 60_000 - (Date.now() % 60_000);
  window.setTimeout(() => {
    tick();
    window.setInterval(tick, 60_000);
  }, toNextMinute);
}

/** The address is never in the page source or DOM: decoded in memory, copied silently, and passed to mailto. */
async function openMail() {
  const button = document.querySelector<HTMLButtonElement>('[data-mail-open]');
  const note = document.querySelector<HTMLElement>('[data-mail-note]');
  if (!button?.dataset.m) return;

  const address = [...atob(button.dataset.m)].reverse().join('');
  let copied = false;
  try {
    await navigator.clipboard.writeText(address);
    copied = true;
  } catch {
    /* clipboard blocked: still proceed with mail client */
  }

  const link = document.createElement('a');
  link.href = `mailto:${address}`;
  link.style.display = 'none';
  document.body.append(link);
  link.click();
  link.remove();

  // The headline stays as it is; feedback lives in the small note under it.
  if (note) {
    note.textContent = copied ? 'Address copied · opening your mail app' : 'Opening your mail app';
    window.clearTimeout(Number(note.dataset.timer));
    note.dataset.timer = String(window.setTimeout(() => (note.textContent = 'I reply within 72 hours.'), 5000));
  }
}

/** Mobile menu: one toggle, inert while closed, closes on link, Escape or when the viewport grows. */
function initMenu() {
  const button = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  if (!button || !menu) return;
  const root = document.documentElement;
  const set = (open: boolean) => {
    root.classList.toggle('menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Close' : 'Menu';
    menu.inert = !open;
  };
  set(false);
  button.addEventListener('click', () => set(!root.classList.contains('menu-open')));
  menu.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) set(false);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root.classList.contains('menu-open')) {
      set(false);
      button.focus();
    }
  });
  window.matchMedia('(min-width: 900px)').addEventListener('change', (event) => {
    if (event.matches) set(false);
  });
}

/** Shared by home and case pages: Milan clock, year, motion engine. */
export function createShell() {
  initClock();
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
  initMotion();
  initMenu();
  // The page is readable without it: the line waits for the first paint.
  const draw = () => requestAnimationFrame(() => setTimeout(initLine, 0));
  if ((document as Document & { prerendering?: boolean }).prerendering) document.addEventListener('prerenderingchange', draw, { once: true });
  else draw();
  document.addEventListener('click', (event) => {
    if ((event.target as Element).closest('[data-mail-open]')) void openMail();
  });
}
