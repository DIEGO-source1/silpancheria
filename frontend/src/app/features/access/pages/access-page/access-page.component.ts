import { Component, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IconComponent, IconName } from '../../../../shared/ui/icon/icon.component';
import { PublicNavbarComponent } from '../../../../shared/navigation/public-navbar/public-navbar.component';
import { DEFAULT_ROUTE_BY_ROLE, ROLE_OPTIONS, RoleOption, SessionRole } from '../../../../core/auth/session-role';
import { SessionStore } from '../../../../core/auth/session.store';

const ROLE_ICONS: Record<SessionRole, IconName> = {
  caja: 'orders',
  cocina_barra: 'chef',
  administrador: 'chart',
};

@Component({
  selector: 'app-access-page',
  standalone: true,
  imports: [RouterLink, PublicNavbarComponent, IconComponent],
  template: `
    <app-public-navbar />
    <main class="access-layout">
      <section class="access-intro">
        <p class="eyebrow"><span></span> Acceso de demostración</p>
        <h1>Elige desde dónde quieres ver la operación.</h1>
        <p>La demo cambia la navegación según el perfil. Los datos del negocio y los cálculos vienen de la API.</p>
        <div class="demo-note"><app-icon name="sparkles" /><span>Modo de demostración<br /><strong>No usa credenciales ni cuentas reales.</strong></span></div>
      </section>

      <section class="role-picker" aria-labelledby="role-title">
        <p class="step-label">PERFIL DE TRABAJO</p>
        <h2 id="role-title">¿Qué necesitas revisar?</h2>
        <div class="role-list">
          @for (role of roles; track role.id) {
            <button
              class="role-option"
              type="button"
              [class.is-selected]="selectedRole() === role.id"
              [attr.aria-pressed]="selectedRole() === role.id"
              (click)="selectRole(role.id)"
            >
              <span class="role-icon"><app-icon [name]="iconFor(role.id)" /></span>
              <span class="role-text"><strong>{{ role.label }}</strong><small>{{ role.description }}</small></span>
              <span class="radio-mark" aria-hidden="true"></span>
            </button>
          }
        </div>
        <button class="enter-button" type="button" (click)="enterDemo()">
          Entrar como {{ selectedLabel() }} <app-icon name="arrow-right" />
        </button>
        <a class="back-link" routerLink="/">Volver al inicio</a>
      </section>
    </main>
  `,
  styleUrl: './access-page.component.scss',
})
export class AccessPageComponent {
  readonly roles: readonly RoleOption[] = ROLE_OPTIONS;
  readonly selectedRole = signal<SessionRole>('caja');

  constructor(
    private readonly sessionStore: SessionStore,
    private readonly router: Router,
  ) {}

  selectRole(role: SessionRole): void {
    this.selectedRole.set(role);
  }

  iconFor(role: SessionRole): IconName {
    return ROLE_ICONS[role];
  }

  selectedLabel(): string {
    return ROLE_OPTIONS.find((role) => role.id === this.selectedRole())?.label ?? 'Caja';
  }

  enterDemo(): void {
    const role = this.selectedRole();
    this.sessionStore.startDemo(role);
    void this.router.navigateByUrl(DEFAULT_ROUTE_BY_ROLE[role]);
  }
}
