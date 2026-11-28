import { Component, Input } from '@angular/core';

export type IconName =
  | 'arrow-right'
  | 'chart'
  | 'chef'
  | 'close'
  | 'cup'
  | 'home'
  | 'menu'
  | 'orders'
  | 'package'
  | 'price'
  | 'sparkles'
  | 'store'
  | 'users'
  | 'waste';

const ICON_PATHS: Record<IconName, readonly string[]> = {
  'arrow-right': ['M5 12h14', 'm12 5 7 7-7 7'],
  chart: ['M3 3v18h18', 'm19 9-5 5-4-4-5 5', 'M19 9h-5', 'M19 9v5'],
  chef: [
    'M6 13a4 4 0 1 1 1-7.9A5 5 0 0 1 17 7a3.5 3.5 0 1 1 1 6',
    'M6 13h12v6H6z',
    'M9 16v3',
    'M15 16v3',
  ],
  close: ['m18 6-12 12', 'm6 6 12 12'],
  cup: ['M4 4h12l-1 16H5L4 4Z', 'M16 7h2a2 2 0 0 1 0 4h-2', 'M7 2v2', 'M13 2v2'],
  home: ['m3 10 9-7 9 7', 'M5 9v11h14V9', 'M9 20v-6h6v6'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  orders: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
  package: [
    'm12 3 9 5-9 5-9-5 9-5Z',
    'M3 8v8l9 5 9-5V8',
    'M12 13v8',
    'm7.5 5.5 9 5',
  ],
  price: ['M20 13 11 22l-9-9V4h9l9 9Z', 'M7 8h.01'],
  sparkles: [
    'm12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z',
    'm19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z',
  ],
  store: ['M3 10h18', 'm5 10 1-6h12l1 6', 'M5 10v10h14V10', 'M9 20v-6h6v6'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  waste: ['M3 6h18', 'M8 6V4h8v2', 'm19 6-1 14H6L5 6', 'M10 11v5', 'M14 11v5'],
};

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      height="20"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="1.7"
      viewBox="0 0 24 24"
      width="20"
    >
      @for (path of paths; track path) {
        <path [attr.d]="path" />
      }
    </svg>
  `,
  styles: `
    :host { display: inline-flex; width: 1.25rem; height: 1.25rem; flex: 0 0 auto; }
    svg { display: block; }
  `,
})
export class IconComponent {
  @Input({ required: true }) name!: IconName;

  get paths(): readonly string[] {
    return ICON_PATHS[this.name];
  }
}
