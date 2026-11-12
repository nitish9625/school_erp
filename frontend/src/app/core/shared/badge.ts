import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'app-badge',
  standalone: true,
  template: `
    <span [class]="badgeClasses()">
      @if (dot()) {
        <span [class]="dotClasses()"></span>
      }
      {{ label() }}
    </span>
  `
})
export class Badge {
  label = input.required<string>();
  color = input<'emerald' | 'sky' | 'amber' | 'rose' | 'indigo' | 'purple' | 'slate'>('indigo');
  variant = input<'solid' | 'subtle' | 'outline'>('subtle');
  size = input<'sm' | 'md' | 'lg'>('md');
  dot = input<boolean>(false);

  badgeClasses = computed(() => {
    const base = 'inline-flex items-center font-medium rounded-full transition-colors';
    
    // Size classes
    const sizeMap = {
      sm: 'px-2 py-0.5 text-xs',
      md: 'px-2.5 py-1 text-xs',
      lg: 'px-3 py-1.5 text-sm font-semibold'
    };

    // Color maps
    const colorStyles: Record<string, Record<string, string>> = {
      indigo: {
        subtle: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-700/10',
        solid: 'bg-indigo-600 text-white',
        outline: 'border border-indigo-400 text-indigo-600'
      },
      emerald: {
        subtle: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
        solid: 'bg-emerald-600 text-white',
        outline: 'border border-emerald-400 text-emerald-600'
      },
      sky: {
        subtle: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20',
        solid: 'bg-sky-600 text-white',
        outline: 'border border-sky-400 text-sky-600'
      },
      amber: {
        subtle: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20',
        solid: 'bg-amber-600 text-white',
        outline: 'border border-amber-400 text-amber-600'
      },
      rose: {
        subtle: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
        solid: 'bg-rose-600 text-white',
        outline: 'border border-rose-400 text-rose-600'
      },
      purple: {
        subtle: 'bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-600/20',
        solid: 'bg-purple-600 text-white',
        outline: 'border border-purple-400 text-purple-600'
      },
      slate: {
        subtle: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/10',
        solid: 'bg-slate-700 text-white',
        outline: 'border border-slate-300 text-slate-600'
      }
    };

    const variantStyles = colorStyles[this.color()] || colorStyles['indigo'];
    return `${base} ${sizeMap[this.size()]} ${variantStyles[this.variant()]}`;
  });

  dotClasses = computed(() => {
    const dots: Record<string, string> = {
      indigo: 'w-1.5 h-1.5 mr-1.5 rounded-full bg-indigo-500',
      emerald: 'w-1.5 h-1.5 mr-1.5 rounded-full bg-emerald-500',
      sky: 'w-1.5 h-1.5 mr-1.5 rounded-full bg-sky-500',
      amber: 'w-1.5 h-1.5 mr-1.5 rounded-full bg-amber-500',
      rose: 'w-1.5 h-1.5 mr-1.5 rounded-full bg-rose-500',
      purple: 'w-1.5 h-1.5 mr-1.5 rounded-full bg-purple-500',
      slate: 'w-1.5 h-1.5 mr-1.5 rounded-full bg-slate-500'
    };
    return dots[this.color()] || dots['indigo'];
  });
}
