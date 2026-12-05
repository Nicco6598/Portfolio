import { createShell } from './core/shell';

createShell();

/** The address is never in the page source or DOM: decoded in memory only when opening the mail client. */
function openMail() {
  const button = document.querySelector<HTMLButtonElement>('[data-mail-open]');
  if (!button?.dataset.m) return;
  const address = [...atob(button.dataset.m)].reverse().join('');
  location.href = `mailto:${address}`;
}

document.addEventListener('click', (event) => {
  if ((event.target as Element).closest('[data-mail-open]')) {
    openMail();
  }
});

// Scroll-spy: highlight the active section in the floating nav dock
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.nav-dock a[href^="#"]')];
if (navLinks.length) {
  const sections = navLinks
    .map((link) => document.querySelector<HTMLElement>(link.getAttribute('href')!))
    .filter((el): el is HTMLElement => el !== null);

  const setActive = (id: string | null) => {
    for (const link of navLinks) {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
    }
  };

  let raf = 0;
  const updateNav = () => {
    raf = 0;
    if (window.scrollY < 200) {
      setActive(null);
      return;
    }
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 48) {
      setActive('contact');
      return;
    }
    const trigger = window.innerHeight * 0.42;
    let activeId: string | null = null;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= trigger) activeId = section.id;
    }
    setActive(activeId);
  };

  const scheduleNav = () => {
    if (!raf) raf = requestAnimationFrame(updateNav);
  };

  updateNav();
  window.addEventListener('scroll', scheduleNav, { passive: true });
  window.addEventListener('resize', scheduleNav, { passive: true });
}
