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
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reveals.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-in'));
    } else {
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
  }

  // 120fps GPU-composited scroll progress, proportional parallax & depth drift
  if (reduce) return;
  const parallaxNodes = [...document.querySelectorAll<HTMLElement>('[data-parallax]')];
  const driftNodes = [...document.querySelectorAll<HTMLElement>('[data-drift]')];
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  let scrollRaf = 0;

  const updateScrollMotion = () => {
    scrollRaf = 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    document.documentElement.style.setProperty('--scroll', progress.toFixed(4));

    const vh = window.innerHeight;
    const halfVh = vh * 0.5;
    const factor = coarse ? 0.6 : 1;

    for (const node of parallaxNodes) {
      const parent = node.parentElement;
      if (!parent) continue;
      const rect = parent.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) continue;
      const p = Math.min(1, Math.max(-1, (rect.top + rect.height * 0.5 - halfVh) / (halfVh + rect.height * 0.5)));
      const travel = rect.height * (Number(node.dataset.parallax) || 0.1) * factor;
      node.style.setProperty('--py', `${(-p * travel).toFixed(2)}px`);
    }

    if (!coarse) {
      for (const node of driftNodes) {
        const rect = node.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) continue;
        const p = Math.min(1, Math.max(-1, (rect.top + rect.height * 0.5 - halfVh) / (halfVh + rect.height * 0.5)));
        const range = Number(node.dataset.drift) || 18;
        node.style.setProperty('--dy', `${(p * range).toFixed(2)}px`);
      }
    }
  };

  const scheduleScrollMotion = () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScrollMotion);
  };

  updateScrollMotion();
  window.addEventListener('scroll', scheduleScrollMotion, { passive: true });
  window.addEventListener('resize', scheduleScrollMotion, { passive: true });
}
