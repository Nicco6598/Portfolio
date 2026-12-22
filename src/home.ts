import { createShell } from './core/shell';

createShell();

// Scroll-spy: IntersectionObserver on the sections, no scroll math
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.topbar__nav a')];
if (navLinks.length && 'IntersectionObserver' in window) {
  const linkOf = new Map(navLinks.map((link) => [link.hash.slice(1), link]));
  const inside = new Set<string>();
  const spy = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) inside.add(target.id);
        else inside.delete(target.id);
      }
      // On a border two sections qualify: the lower one wins.
      const current = [...linkOf.keys()].findLast((id) => inside.has(id));
      for (const [id, link] of linkOf) {
        if (id === current) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    },
    { rootMargin: '-45% 0px -54% 0px' },
  );
  for (const id of linkOf.keys()) {
    const section = document.getElementById(id);
    if (section) spy.observe(section);
  }
}

// The race: every bar takes exactly as long as the operation it stands for.
const race = document.querySelector<HTMLElement>('[data-race]');
if (race) {
  const bars = [...race.querySelectorAll<HTMLElement>('[data-ms]')];
  const run = (factor: number) => {
    for (const bar of bars) {
      const row = bar.closest('li');
      bar.getAnimations().forEach((animation) => animation.cancel());
      row?.classList.add('is-running');
      bar
        .animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: Number(bar.dataset.ms) * factor, delay: 120, easing: 'linear', fill: 'backwards' })
        .finished.then(() => row?.classList.remove('is-running'), () => {});
    }
  };
  // Plays by itself the first time it is seen, unless someone presses a button before.
  const once = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      once.disconnect();
      run(1);
    },
    { threshold: 0.6 },
  );
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) once.observe(race);
  race.addEventListener('click', (event) => {
    const factor = (event.target as Element).closest<HTMLElement>('[data-race-run]')?.dataset.raceRun;
    if (!factor) return;
    once.disconnect();
    run(Number(factor));
  });
}
