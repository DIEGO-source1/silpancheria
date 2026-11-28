import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { AuthService } from '../../../../core/auth/auth.service';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { PublicNavbarComponent } from '../../../../shared/navigation/public-navbar/public-navbar.component';
import { DEFAULT_ROUTE_BY_ROLE, ROLE_OPTIONS, RoleOption, SessionRole, mapApiRoleToSessionRole } from '../../../../core/auth/session-role';
import { SessionStore } from '../../../../core/auth/session.store';

@Component({
  selector: 'app-access-page',
  standalone: true,
  imports: [RouterLink, FormsModule, PublicNavbarComponent, IconComponent],
  template: `
    <app-public-navbar />
    <main class="access-layout">
      <section class="access-intro">
        <p class="eyebrow"><span></span> Acceso al negocio</p>
        <h1>El servicio empieza con una buena coordinación.</h1>
        <p>Ingresa con tu cuenta para registrar pedidos, preparar comandas y revisar el estado real del negocio.</p>
        <div class="demo-note"><app-icon name="store" /><span>Silpanchería El Valle<br /><strong>Cochabamba · Operación conectada</strong></span></div>
      </section>

      <section class="access-card" aria-labelledby="login-title">
        <p class="step-label">CUENTA DEL EQUIPO</p>
        <h2 id="login-title">Iniciar sesión</h2>
        <form (ngSubmit)="login()">
          <label class="field-label" for="email">Correo electrónico</label>
          <input id="email" name="email" type="email" autocomplete="username" [(ngModel)]="email" placeholder="nombre@elvalle.bo" required />
          <label class="field-label" for="password">Contraseña</label>
          <input id="password" name="password" type="password" autocomplete="current-password" [(ngModel)]="password" placeholder="Tu contraseña" required />
          @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
          <button class="enter-button" type="submit" [disabled]="loading() || !email.trim() || !password">
            {{ loading() ? 'Verificando acceso…' : 'Entrar al espacio de trabajo' }} <app-icon name="arrow-right" />
          </button>
        </form>
        <p class="session-copy">Tu perfil y los permisos se cargan desde el backend.</p>
        <details class="demo-details">
          <summary>Explorar la navegación en modo demostración</summary>
          <p>La demo permite recorrer las vistas sin enviar operaciones al servidor.</p>
          <div class="demo-controls">
            <label for="demo-role">Perfil de demostración</label>
            <select id="demo-role" [value]="selectedRole()" (change)="selectRole($event)">
              @for (role of roles; track role.id) { <option [value]="role.id">{{ role.label }} · {{ role.description }}</option> }
            </select>
            <button class="demo-button" type="button" (click)="enterDemo()">Abrir demo</button>
          </div>
        </details>
        <a class="back-link" routerLink="/">Volver al inicio</a>
      </section>
    </main>
  `,
  styleUrl: './access-page.component.scss',
})
export class AccessPageComponent {
  readonly roles: readonly RoleOption[] = ROLE_OPTIONS;
  readonly selectedRole = signal<SessionRole>('caja');
  readonly loading = signal(false);
  readonly error = signal('');
  email = '';
  password = '';

  constructor(
    private readonly authService: AuthService,
    private readonly sessionStore: SessionStore,
    private readonly router: Router,
  ) {}

  selectRole(event: Event): void {
    this.selectedRole.set((event.target as HTMLSelectElement).value as SessionRole);
  }

  enterDemo(): void {
    const role = this.selectedRole();
    this.sessionStore.startDemo(role);
    void this.router.navigateByUrl(DEFAULT_ROUTE_BY_ROLE[role]);
  }

  login(): void {
    if (this.loading() || !this.email.trim() || !this.password) return;
    this.error.set('');
    this.loading.set(true);
    this.authService.login(this.email.trim(), this.password).subscribe({
      next: (user) => {
        this.loading.set(false);
        void this.router.navigateByUrl(DEFAULT_ROUTE_BY_ROLE[mapApiRoleToSessionRole(user.role)]);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(error, 'No se pudo validar el acceso. Inténtalo de nuevo.'));
      },
    });
  }
}
