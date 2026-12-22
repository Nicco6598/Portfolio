/** The line, off the main thread: draws a frame when asked and hands it back with the place it belongs to. */
import { createRenderer, type Input, type View } from './render';

export type ToWorker = { view: View } | { mask: string } | { input: Input };
export type FromWorker = { state: 'none' | 'ready' } | { top: number; busy: boolean; bitmap: ImageBitmap | null };

const post = (message: FromWorker, transfer: Transferable[] = []) => self.postMessage(message, { transfer });
const canvas = new OffscreenCanvas(1, 1);
const renderer = createRenderer(canvas, () => post({ state: 'ready' }));
if (!renderer) post({ state: 'none' });

self.addEventListener('message', async ({ data }: MessageEvent<ToWorker>) => {
  if (!renderer) return;
  if ('view' in data) renderer.setView(data.view);
  else if ('mask' in data) {
    const blob = await (await fetch(data.mask)).blob();
    renderer.setMask(await createImageBitmap(blob));
    post({ state: 'ready' });
  } else {
    const { top, busy, painted } = renderer.frame(data.input);
    const bitmap = painted ? canvas.transferToImageBitmap() : null;
    post({ top, busy, bitmap }, bitmap ? [bitmap] : []);
  }
});
