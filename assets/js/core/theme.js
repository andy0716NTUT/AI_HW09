import { storage } from './storage.js';

export function applyTheme() {
  const preference = storage.state.preferences.theme;
  const dark = preference === 'dark' || (preference === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  return dark;
}

export function toggleTheme() {
  storage.setPreference('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  return applyTheme();
}
