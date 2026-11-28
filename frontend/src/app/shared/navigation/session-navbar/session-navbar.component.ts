import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../ui/icon/icon.component';
import { BrandMarkComponent } from '../../ui/brand-mark/brand-mark.component';
import { DemoSession, ROLE_OPTIONS, SessionRole } from '../../../core/auth/session-role';

@Component({
  selector: 'app-session-navbar',
  standalone: true,
  imports: [RouterLink, BrandMarkComponent, IconComponent],
  template: `
    <header class="session-header">
      <button class="menu-button" type="button" aria-label="Mostrar navegación" (click)="toggleSidebar.emit()">
        <app-icon name="menu" />
      </button>
      <a class="brand-link" routerLink="/app" aria-label="El Valle, panel de trabajo"><app-brand-mark [compact]="true" /></a>
      <span class="workspace-label">OPERACIÓN DEL RESTAURANTE</span>
      <span class="demo-pill"><span></span> Modo demo</span>

      <div class="session-actions">
        <label class="role-select-wrap">
          <span class="sr-only">Cambiar perfil de demostración</span>
          <select [value]="session.role" (change)="onRoleChange($event)">
            @for (role of roles; track role.id) {
              <option [value]="role.id">{{ role.label }}</option>
            }
          </select>
        </label>
        <span class="avatar" aria-hidden="true">{{ session.initials }}</span>
        <span class="user-name">{{ session.displayName }}</span>
        <button class="exit-button" type="button" aria-label="Salir de la demostración" (click)="endDemo.emit()">
          <app-icon name="arrow-right" />
        </button>
      </div>
    </header>
  `,
  styleUrl: './session-navbar.component.scss',
})
export class SessionNavbarComponent {
  @Input({ required: true }) session!: DemoSession;
  @Output() readonly toggleSidebar = new EventEmitter<void>();
  @Output() readonly roleChange = new EventEmitter<SessionRole>();
  @Output() readonly endDemo = new EventEmitter<void>();

  readonly roles = ROLE_OPTIONS;

  onRoleChange(event: Event): void {
    const role = (event.target as HTMLSelectElement).value as SessionRole;
    this.roleChange.emit(role);
  }
}
