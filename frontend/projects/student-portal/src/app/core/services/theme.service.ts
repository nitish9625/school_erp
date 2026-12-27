import { Injectable, signal } from '@angular/core';

export type AppTheme = 'light' | 'dark' | 'system';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly storageKey = 'sp_theme';
  readonly currentTheme = signal<AppTheme>('light');
  readonly isDarkMode = signal<boolean>(false);

  constructor() {
    this.initTheme();
  }

  private initTheme(): void {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem(this.storageKey) as AppTheme | null;
    if (saved && ['light', 'dark'].includes(saved)) {
      this.setTheme(saved);
    } else {
      this.setTheme('light');
    }
  }

  setTheme(theme: AppTheme): void {
    this.currentTheme.set(theme);
    if (typeof window !== 'undefined') localStorage.setItem(this.storageKey, theme);
    const isDark = theme === 'dark';
    this.isDarkMode.set(isDark);
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      const body = document.body;
      root.classList.toggle('dark', isDark);
      body.classList.toggle('dark', isDark);
      root.style.colorScheme = isDark ? 'dark' : 'light';
    }
  }

  toggleTheme(): void {
    this.setTheme(this.isDarkMode() ? 'light' : 'dark');
  }
}
