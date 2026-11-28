import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrandMarkComponent } from '../../ui/brand-mark/brand-mark.component';
import { IconComponent } from '../../ui/icon/icon.component';

@Component({
  selector: 'app-public-navbar',
  standalone: true,
  imports: [RouterLink, BrandMarkComponent, IconComponent],
  template: `
    <header class="public-header">
      <div class="header-inner">
        <a class="brand-link" routerLink="/" aria-label="El Valle, inicio">
          <app-brand-mark />
        </a>

        <button
          class="menu-toggle"
          type="button"
          [attr.aria-expanded]="menuOpen()"
          aria-controls="public-navigation"
          [attr.aria-label]="menuOpen() ? 'Cerrar menú' : 'Abrir menú'"
          (click)="toggleMenu()"
        >
          <app-icon [name]="menuOpen() ? 'close' : 'menu'" />
        </button>

        <nav id="public-navigation" class="navigation" [class.is-open]="menuOpen()" aria-label="Navegación principal">
          <a routerLink="/" fragment="solucion" (click)="closeMenu()">La solución</a>
          <a routerLink="/" fragment="flujo" (click)="closeMenu()">Cómo funciona</a>
          <a class="access-link" routerLink="/acceso" (click)="closeMenu()">
            Entrar a la demo
            <app-icon name="arrow-right" />
          </a>
        </nav>
      </div>
    </header>
  `,
  styleUrl: './public-navbar.component.scss',
})
export class PublicNavbarComponent {
  readonly menuOpen = signal(false);

  toggleMenu(): void {
    this.menuOpen.update((isOpen) => !isOpen);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }
}
