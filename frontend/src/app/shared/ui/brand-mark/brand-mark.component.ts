import { Component, Input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-brand-mark',
  standalone: true,
  host: { '[class.is-compact]': 'compact' },
  imports: [IconComponent],
  template: `
    <span class="brand-icon" aria-hidden="true"><app-icon name="store" /></span>
    <span class="brand-copy">
      <strong>El Valle</strong>
      <small>Silpanchería cochabambina</small>
    </span>
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: .72rem; color: inherit; }
    :host(.is-compact) .brand-icon { width: 2.35rem; height: 2.35rem; }
    :host(.is-compact) .brand-copy { display: none; }
    .brand-icon {
      display: grid;
      width: 2.65rem;
      height: 2.65rem;
      place-items: center;
      border: 1px solid rgb(255 255 255 / 18%);
      border-radius: .9rem;
      background: var(--color-forest);
      color: #fffdf8;
    }
    .brand-copy { display: grid; gap: .08rem; line-height: 1.15; }
    strong { font-size: .98rem; letter-spacing: -.025em; }
    small { color: var(--color-muted); font-size: .67rem; letter-spacing: .015em; }
  `,
})
export class BrandMarkComponent {
  @Input() compact = false;
}
