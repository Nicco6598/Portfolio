import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import { currentTheme, initTheme, THEME_LABEL, toggleTheme } from './theme';

export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && !!target.closest('input, textarea, select, [contenteditable]');

export const hasModifier = (event: KeyboardEvent) => event.metaKey || event.ctrlKey || event.altKey;

export { toggleTheme };

/** Shared across home and case pages: theme state, Milan clock, `T` shortcut, and 120fps reveals. */
export function createShell() {
  initTheme();

  const syncLabels = () => {
    const theme = currentTheme();
    document.querySelectorAll<HTMLElement>('[data-label="theme"]').forEach((el) => {
      el.textContent = THEME_LABEL[theme];
    });
    document.querySelectorAll<HTMLElement>('[data-act="theme"]').forEach((el) => {
      el.setAttribute('aria-pressed', String(theme === 'dark'));
    });
  };
  syncLabels();
  window.addEventListener('themechange', syncLabels);

  const clocks = document.querySelectorAll<HTMLTimeElement>('[data-clock]');
  if (clocks.length) {
    const format = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Rome',
      hour: '2-digit',
      minute: '2-digit',
    });
    const tick = () => {
      const time = format.format(new Date());
      clocks.forEach((clock) => {
        clock.textContent = time;
      });
    };
    tick();
    setInterval(tick, 15_000);
  }

  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  document.addEventListener('click', (event) => {
    const act = (event.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'theme') toggleTheme();
  });

  window.addEventListener('keydown', (event) => {
    if (hasModifier(event) || isTyping(event.target)) return;
    if (event.key.toLowerCase() === 't') toggleTheme();
  });

  // 120fps GPU-composited entrance & scroll-reveal choreography
  requestAnimationFrame(() => {
    document.documentElement.dataset.ready = '';
  });

  const reveals = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
  if (!reveals.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-in'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.1, rootMargin: '0px 0px -32px 0px' },
  );

  for (const el of reveals) observer.observe(el);
}
