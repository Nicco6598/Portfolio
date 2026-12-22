const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
/** Parallax only where a fine pointer drives it: on phones the compositor scroll outruns any scroll-linked image. */
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const VT_KEY = 'vt-media';

type VTEvent = Event & { viewTransition?: { ready: Promise<void>; finished: Promise<void> } };

/** True when this page is arriving through a same-origin view transition. Safari has no Navigation API, so fall back to the referrer. */
function incomingTransition(): boolean {
  // Touch devices never run the cross-document transition (motion.css), so nothing to wait for.
  if (!('startViewTransition' in document) || !finePointer.matches) return false;
  const nav = (window as unknown as { navigation?: { activation?: { from?: unknown } } }).navigation;
  if (nav?.activation) return Boolean(nav.activation.from);
  try {
    return Boolean(document.referrer) && new URL(document.referrer).origin === location.origin;
  } catch {
    return false;
  }
}

/**
 * Only one image may carry a view-transition-name at a time: naming every card made the browser
 * snapshot all of them (off-screen too), which is what stalls iOS. The clicked card is named on the way out;
 * on the way back the card is named only if it lands on screen, after an instant jump to the anchor.
 */
function initSharedMedia() {
  const caseSlug = document.querySelector<HTMLElement>('main.case')?.dataset.slug;
  if (caseSlug) {
    try {
      sessionStorage.setItem(VT_KEY, caseSlug);
    } catch {
      // storage blocked (private mode): the page still cross-fades
    }
    return;
  }
  const figs = [...document.querySelectorAll<HTMLElement>('.work__fig[data-vt]')];
  if (!figs.length) return;
  const name = (fig: HTMLElement | null) => {
    for (const f of figs) {
      if (f === fig) continue;
      f.style.removeProperty('view-transition-name');
      f.style.removeProperty('view-transition-class');
    }
    if (fig) {
      fig.style.setProperty('view-transition-name', fig.dataset.vt ?? '');
      fig.style.setProperty('view-transition-class', 'media');
    }
  };
  document.addEventListener('click', (e) => {
    const link = (e.target as Element | null)?.closest?.('a.work');
    if (link) name(link.querySelector<HTMLElement>('.work__fig'));
  });
  window.addEventListener('pagereveal', (e) => {
    const vt = (e as VTEvent).viewTransition;
    let slug: string | null = null;
    try {
      slug = sessionStorage.getItem(VT_KEY);
      sessionStorage.removeItem(VT_KEY);
    } catch {
      // storage blocked (private mode): the page still cross-fades
    }
    if (!vt) return name(null);
    // Land on the card at once: a smooth scroll during the transition moves the target mid-flight.
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: 'instant', block: 'start' });
    const fig = slug ? figs.find((f) => f.dataset.vt === `media-${slug}`) ?? null : null;
    const r = fig?.getBoundingClientRect();
    const onScreen = fig && r && r.bottom > 0 && r.top < window.innerHeight ? fig : null;
    name(onScreen);
    onScreen?.classList.add('is-in', 'is-vt');
    vt.finished.finally(() => name(null));
  });
}

/** Fallback for browsers without scroll-driven animations: one rAF-throttled listener, cached geometry. */
function initParallaxFallback() {
  if (CSS.supports('animation-timeline: view()') || !finePointer.matches) return;
  const imgs = [...document.querySelectorAll<HTMLElement>('img[data-parallax]')];
  if (!imgs.length) return;
  type Box = { top: number; h: number };
  const boxes = new Map<HTMLElement, Box>();
  const visible = new Set<HTMLElement>();
  const measure = () => {
    const sy = window.scrollY;
    for (const img of imgs) {
      const host = img.parentElement;
      if (!host) continue;
      const r = host.getBoundingClientRect();
      boxes.set(img, { top: r.top + sy, h: r.height });
    }
  };
  let ticking = false;
  const update = () => {
    ticking = false;
    const sy = window.scrollY;
    const vh = window.innerHeight;
    for (const img of visible) {
      const b = boxes.get(img);
      if (!b) continue;
      const p = Math.min(1, Math.max(0, (sy + vh - b.top) / (vh + b.h)));
      img.style.translate = `0 ${(-4 + 8 * p).toFixed(3)}%`;
    }
  };
  const schedule = () => {
    if (!ticking && visible.size) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target as HTMLElement);
        else visible.delete(e.target as HTMLElement);
      }
      schedule();
    },
    { rootMargin: '10% 0px' },
  );
  measure();
  for (const img of imgs) {
    io.observe(img);
    img.addEventListener('load', () => {
      measure();
      schedule();
    });
  }
  new ResizeObserver(() => {
    measure();
    schedule();
  }).observe(document.body);
  window.addEventListener('scroll', schedule, { passive: true });
}

function initTopbar() {
  const root = document.documentElement;
  let lastY = window.scrollY;
  let hidden = false;
  let scrolled = false;
  let ticking = false;
  const update = () => {
    ticking = false;
    // Clamp: iOS rubber-banding reports negative and past-the-end offsets that would flick the bar.
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const y = Math.min(Math.max(window.scrollY, 0), max);
    const delta = y - lastY;
    const nowScrolled = y > 40;
    if (nowScrolled !== scrolled) {
      scrolled = nowScrolled;
      root.classList.toggle('is-scrolled', scrolled);
    }
    if (!hidden && delta > 8 && y > 120) {
      hidden = true;
      root.classList.add('is-scrolled-down');
      lastY = y;
    } else if (hidden && (delta < -8 || y <= 120)) {
      hidden = false;
      root.classList.remove('is-scrolled-down');
      lastY = y;
    } else if (Math.abs(delta) > 8) {
      lastY = y;
    }
  };
  update();
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
}

/** Elements that morph through a view transition must not also fade in. */
function markTransitionTargets() {
  const mark = () => {
    document.querySelectorAll<HTMLElement>('[style*="view-transition-name"]').forEach((el) => {
      el.classList.add('is-in', 'is-vt');
      el.querySelectorAll('[data-reveal], [data-media]').forEach((c) => c.classList.add('is-in'));
    });
  };
  if (incomingTransition()) mark();
  window.addEventListener('pagereveal', (e) => {
    if ((e as VTEvent).viewTransition) mark();
  });
}

/** Resolves once an incoming view transition is under way (or at once when there is none). */
function transitionSettled(): Promise<void> {
  if (!incomingTransition()) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, 700);
    window.addEventListener(
      'pagereveal',
      (e) => {
        const vt = (e as VTEvent).viewTransition;
        if (!vt) return resolve();
        vt.ready.then(
          () => window.setTimeout(resolve, 140),
          () => resolve(),
        );
        window.clearTimeout(timer);
      },
      { once: true },
    );
  });
}

export function initMotion() {
  const root = document.documentElement;
  root.dataset.js = '';
  initTopbar();

  const targets = [...document.querySelectorAll<HTMLElement>('[data-reveal], [data-media]')];
  const intro = [...document.querySelectorAll<HTMLElement>('[data-intro]')];

  if (reduceQuery.matches || !('IntersectionObserver' in window)) {
    for (const el of [...targets, ...intro]) el.classList.add('is-in');
    root.dataset.ready = '';
    return;
  }

  initSharedMedia();
  markTransitionTargets();
  initParallaxFallback();

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        el.classList.add('is-in');
        observer.unobserve(el);
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
  );
  const introSet = new Set(intro);
  for (const el of targets) if (!introSet.has(el) && !el.classList.contains('is-in')) observer.observe(el);

  // Safety net: never leave something in view hidden if the observer fires late.
  window.setTimeout(() => {
    for (const el of targets) {
      if (el.classList.contains('is-in')) continue;
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
    }
  }, 2500);

  const fontsReady = document.fonts?.ready ?? Promise.resolve();
  const fonts = Promise.race([fontsReady, new Promise((r) => setTimeout(r, 250))]);
  void Promise.all([fonts, transitionSettled()]).then(() => {
    requestAnimationFrame(() => {
      root.dataset.ready = '';
      for (const el of intro) el.classList.add('is-in');
    });
  });
}
