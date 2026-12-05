import { read, write } from './store';

/**
 * Two hardware finishes: matte obsidian (dark, default) and gallery white (light).
 * The storage key is bumped to `nicco:theme:v4` so dark mode is the default for all visitors.
 */
export const THEMES = ['dark', 'light'] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_LABEL: Record<Theme, string> = {
  dark: 'Dark',
  light: 'Light',
};

const THEME_KEY = 'nicco:theme:v4';
const root = document.documentElement;

const isTheme = (value: string | null | undefined): value is Theme => THEMES.includes(value as Theme);

export const currentTheme = (): Theme => {
  const value = root.dataset.theme;
  return isTheme(value) ? value : 'dark';
};

export function setTheme(theme: Theme) {
  root.dataset.theme = theme;
  write(THEME_KEY, theme);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--canvas').trim());
  window.dispatchEvent(new CustomEvent('themechange'));
}

export function toggleTheme() {
  setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
}

/** Restores the saved theme. The inline script in <head> already did, before first paint. */
export function initTheme() {
  const saved = read(THEME_KEY);
  if (isTheme(saved)) {
    if (root.dataset.theme !== saved) root.dataset.theme = saved;
  } else {
    root.dataset.theme = 'dark';
  }
}
