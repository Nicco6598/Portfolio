import { createShell } from './core/shell';

createShell();

// Scroll-spy: IntersectionObserver on the sections, no scroll math
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.topbar__nav a[href*="#"], .menu__link')];
if (navLinks.length && 'IntersectionObserver' in window) {
  const idOf = (link: HTMLAnchorElement) => new URL(link.href, location.href).hash.slice(1);
  const sections = ['work', 'semantics', 'engineering', 'method', 'contact']
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => el !== null);
  let current: string | null = null;
  const setActive = (id: string | null) => {
    if (id === current) return;
    current = id;
    for (const link of navLinks) {
      const on = idOf(link) === id;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };
  const visible = new Set<string>();
  const spy = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      }
      setActive(sections.find((s) => visible.has(s.id))?.id ?? null);
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sections.forEach((s) => spy.observe(s));
}
