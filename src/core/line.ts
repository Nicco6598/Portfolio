/**
 * The line: 64 filaments drawn in raw WebGL2 (render.ts) that take a different shape for every project (shapes.ts).
 * This file is the page's side of it: where the shapes go, when to draw, and showing the result.
 *
 * - The canvas is taller than the viewport and is moved to follow the scroll, so shapes are locked to the
 *   document and never slide against the text, not even while the compositor scrolls ahead of JavaScript.
 * - It is drawn in a worker: starting WebGL there takes nothing from the page. Each frame comes back as a
 *   bitmap together with its position, and both are applied at once, so the picture and its place always match.
 *   Where a worker cannot do WebGL2 (Safari 16) the same code draws on the main thread.
 * - Wide screens with a mouse: the line travels from shape to shape with the scroll, and fades under any text.
 *   Phones and touch: it never follows the scroll. Each shape assembles once in its own slot and stays put.
 * - Any element with data-line="<shape>" is an anchor: CSS decides where and how big a shape is.
 */
import type { FromWorker, ToWorker } from './line.worker';
import type { Input, Output, View } from './render';
import type { ShapeName } from './shapes';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const calm = matchMedia('(max-width: 899px), (hover: none)');

/** Where the drawing happens. ask() may answer later; the answer reaches show(). */
type Painter = { view: (view: View) => void; mask: (image: HTMLImageElement) => void; ask: (input: Input) => void };

export function initLine() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-line]')];
  if (!els.length) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'line';
  canvas.setAttribute('aria-hidden', 'true');
  const portrait = document.querySelector<HTMLImageElement>('[data-line-mask]');

  let painter: Painter;
  let vw = 0, vh = 0, tall = 0;
  let raf = 0, asked = 0, busy = false, started = false;
  const pointer = { x: 0, y: 0 };

  function wake() {
    if (started && !raf && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function tick(now: number) {
    raf = 0;
    // Two frames may be on their way at once, so a round trip never halves the frame rate.
    if (asked < 2) {
      asked++;
      painter.ask({ now, scroll: window.scrollY, x: pointer.x, y: pointer.y });
    }
    if (busy) wake();
  }
  function show(out: Output) {
    asked--;
    if (out.painted) canvas.style.transform = `translate3d(0,${out.top}px,0)`;
    busy = out.busy;
    if (busy) wake();
  }

  /** Layout is read here, once per change, and never inside a frame. */
  function layout() {
    const scroll = window.scrollY;
    const width = document.documentElement.clientWidth;
    // The iOS URL bar changes the height alone: keep the canvas, no reallocation mid-scroll.
    if (width !== vw || Math.abs(window.innerHeight - vh) > 140) {
      vw = width;
      vh = window.innerHeight;
      tall = Math.round(vh * 1.3);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${tall}px`;
    }
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top + scroll, w: r.width, h: r.height };
    };
    painter.view({
      vw, vh, tall, scroll,
      docH: document.documentElement.scrollHeight,
      dpr: window.devicePixelRatio || 1,
      calm: calm.matches,
      reduce: reduce.matches,
      slots: els.flatMap((el, slot) => {
        const { x, y, w, h } = box(el);
        return w > 0 ? [{ slot, name: el.dataset.line as ShapeName, x: x + w / 2, y: y + h / 2, w, h }] : [];
      }),
      tones: [...document.querySelectorAll('[class*="tone-"]')].map((el) => {
        const edge = el.querySelector(':scope > .seam');
        return [box(el).y, /tone-(day|sky)/.test(el.className) ? 1 : 0, edge ? box(edge).h / 2 : 0];
      }),
      quiet: [...document.querySelectorAll('[data-quiet]')].map(box).map(({ x, y, w, h }) => [x, y, x + w, y + h]),
      mask: portrait ? box(portrait) : { x: 0, y: 0, w: 0, h: 0 },
    });
    wake();
  }

  /** Called when the painter can draw, and again when it recovers from a lost context. */
  function ready() {
    if (started) return wake();
    started = true;
    document.body.prepend(canvas);
    document.documentElement.dataset.line = '';
    layout();
    if (portrait) {
      const send = () => painter.mask(portrait);
      if (portrait.complete) send();
      else portrait.addEventListener('load', send, { once: true });
    }
    let queued = 0;
    calm.addEventListener('change', layout);
    new ResizeObserver(() => {
      window.clearTimeout(queued);
      queued = window.setTimeout(layout, 60);
    }).observe(document.body);
    window.addEventListener('resize', layout, { passive: true });
    window.addEventListener('scroll', wake, { passive: true });
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      raf = 0;
      wake();
    });
    if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce.matches)
      window.addEventListener(
        'pointermove',
        (e) => {
          pointer.x = (e.clientX / vw) * 2 - 1;
          pointer.y = (e.clientY / vh) * 2 - 1;
        },
        { passive: true },
      );
  }

  function inWorker() {
    const worker = new Worker(new URL('./line.worker.ts', import.meta.url), { type: 'module' });
    const post = (message: ToWorker) => worker.postMessage(message);
    let screen: ImageBitmapRenderingContext | null = null;
    const fallBack = () => {
      worker.terminate();
      if (!started) void onMainThread();
    };
    worker.addEventListener('error', fallBack, { once: true });
    painter = { view: (view) => post({ view }), mask: (image) => post({ mask: image.currentSrc || image.src }), ask: (input) => post({ input }) };
    worker.addEventListener('message', ({ data }: MessageEvent<FromWorker>) => {
      if ('state' in data) {
        if (data.state === 'ready') ready();
        else fallBack();
        return;
      }
      if (data.bitmap) (screen ??= canvas.getContext('bitmaprenderer'))?.transferFromImageBitmap(data.bitmap);
      show({ top: data.top, busy: data.busy, painted: !!data.bitmap });
    });
  }

  async function onMainThread() {
    const { createRenderer } = await import('./render');
    const renderer = createRenderer(canvas, () => ready());
    if (!renderer) return;
    painter = {
      view: renderer.setView,
      mask: (image) => {
        renderer.setMask(image);
        wake();
      },
      ask: (input) => show(renderer.frame(input)),
    };
  }

  if ('OffscreenCanvas' in window) inWorker();
  else void onMainThread();
}
