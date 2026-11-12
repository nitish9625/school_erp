import { Injectable, signal, computed, effect } from '@angular/core';

export type AppTheme = 'light' | 'dark' | 'system';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly storageKey = 'erp_theme';

  // Current selected theme mode: 'light', 'dark', or 'system'
  readonly currentTheme = signal<AppTheme>('dark');

  // Resolved active theme boolean: true if dark, false if light
  readonly isDarkMode = signal<boolean>(true);

  private mediaQuery: MediaQueryList | null = null;

  constructor() {
    this.initTheme();
  }

  private initTheme(): void {
    if (typeof window === 'undefined') return;

    this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    // Listen to OS theme changes if user has system setting
    this.mediaQuery.addEventListener('change', (e) => {
      if (this.currentTheme() === 'system') {
        this.applyTheme(e.matches);
      }
    });

    const savedTheme = localStorage.getItem(this.storageKey) as AppTheme | null;
    if (savedTheme && ['light', 'dark', 'system'].includes(savedTheme)) {
      this.setTheme(savedTheme);
    } else {
      // Default to clean light mode matching institutional design
      this.setTheme('light');
    }
  }

  setTheme(theme: AppTheme): void {
    this.currentTheme.set(theme);
    if (typeof window !== 'undefined') {
      localStorage.setItem(this.storageKey, theme);
    }

    let isDark = true;
    if (theme === 'system') {
      isDark = !!this.mediaQuery?.matches;
    } else {
      isDark = theme === 'dark';
    }

    this.applyTheme(isDark);
  }

  toggleTheme(): void {
    const nextTheme: AppTheme = this.isDarkMode() ? 'light' : 'dark';
    this.setTheme(nextTheme);
  }

  private applyTheme(isDark: boolean): void {
    this.isDarkMode.set(isDark);

    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    const body = document.body;

    if (isDark) {
      root.classList.add('dark');
      body.classList.add('dark');
      root.style.colorScheme = 'dark';
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      body.classList.remove('dark');
      root.style.colorScheme = 'light';
      root.setAttribute('data-theme', 'light');
    }
  }
}
