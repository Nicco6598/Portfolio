import { escapeHtml } from './media.ts';

/**
 * Build-time word split for headline reveals: no runtime DOM rewriting, so no reflow or flash.
 * Each word is clipped by its own wrapper and slides up in order (--i drives the delay).
 */
export function splitWords(text: string, start = 0): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word, i) => `<span class="w"><span class="w__i" style="--i:${start + i}">${escapeHtml(word)}</span></span>`)
    .join(' ');
}
