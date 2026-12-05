import { createShell } from './core/shell';

createShell();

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

  const original = button.dataset.label ?? button.textContent ?? 'Send an email ↗';
  button.dataset.label = original;
  button.textContent = copied ? 'Copied · Opening mail ↗' : 'Opening mail ↗';

  if (note) {
    note.textContent = copied
      ? 'Opening your mail client — address also copied to clipboard. Paste it in the To field if your client didn’t open.'
      : 'Opening your mail client.';
    note.hidden = false;
  }

  window.setTimeout(() => {
    button.textContent = original;
  }, 5000);
}

document.addEventListener('click', (event) => {
  if ((event.target as Element).closest('[data-mail-open]')) {
    void openMail();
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
