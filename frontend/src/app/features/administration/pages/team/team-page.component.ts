import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdministrationApiService } from '../../../../core/api/administration-api.service';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiTeamUser, CreateTeamUserRequest } from '../../../../core/api/contracts';
import { SessionStore } from '../../../../core/auth/session.store';

@Component({
  selector: 'app-team-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header"><div><p class="op-eyebrow">ADMINISTRACIÓN · ACCESOS</p><h1 class="op-title">Equipo de trabajo</h1><p class="op-lede">Crea cuentas de Caja y Cocina/Barra para que cada persona vea sus herramientas.</p></div><button class="op-button op-button--secondary" type="button" (click)="loadUsers()">Actualizar equipo</button></header>
      @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Inicia sesión como administrador para gestionar cuentas. <a routerLink="/acceso">Ir al acceso</a>.</p> }
      @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
      @if (success()) { <p class="op-info" role="status">{{ success() }}</p> }
      <div class="team-layout"><section class="op-panel" aria-labelledby="create-title"><p class="op-eyebrow">NUEVA CUENTA</p><h2 id="create-title">Añadir integrante</h2><form (ngSubmit)="createUser()"><label class="op-label" for="member-name">Nombre</label><input id="member-name" name="name" class="op-input" type="text" maxlength="100" autocomplete="off" [(ngModel)]="name" required />
        <label class="op-label" for="member-email">Correo electrónico</label><input id="member-email" name="email" class="op-input" type="email" autocomplete="off" [(ngModel)]="email" required />
        <label class="op-label" for="member-role">Perfil</label><select id="member-role" name="role" class="op-input" [(ngModel)]="role"><option value="cashier">Caja</option><option value="kitchen">Cocina y Barra</option></select>
        <label class="op-label" for="member-password">Contraseña inicial</label><input id="member-password" name="password" class="op-input" type="password" minlength="12" autocomplete="new-password" [(ngModel)]="password" required /><small class="password-hint">Mínimo 12 caracteres. Compártela con la persona por un canal seguro.</small>
        <button class="op-button create-button" type="submit" [disabled]="saving() || sessionStore.session()?.source !== 'api'">{{ saving() ? 'Creando…' : 'Crear cuenta' }}</button></form></section>
        <section class="op-panel" aria-labelledby="members-title"><p class="op-eyebrow">CUENTAS REGISTRADAS</p><h2 id="members-title">Integrantes</h2>@if (loading()) { <div class="op-empty">Cargando equipo…</div> } @else if (!users().length) { <div class="op-empty">Aún no hay cuentas registradas.</div> } @else { <div class="members-list">@for (user of users(); track user.id) { <article><div class="member-avatar">{{ initials(user.name) }}</div><div class="member-info"><strong>{{ user.name }}</strong><small>{{ user.email }}</small><span>{{ roleName(user.role) }} · {{ user.active ? 'Activo' : 'Inactivo' }}</span></div>@if (user.role !== 'admin') { <button class="toggle-button" type="button" [disabled]="changingId() === user.id" (click)="toggleActive(user)">{{ changingId() === user.id ? 'Guardando…' : user.active ? 'Desactivar' : 'Activar' }}</button> } @else { <span class="admin-label">Administrador</span> }</article> }</div> }</section></div>
    </section>
  `,
  styleUrl: './team-page.component.scss',
})
export class TeamPageComponent implements OnInit {
  private readonly api = inject(AdministrationApiService);
  readonly sessionStore = inject(SessionStore);
  readonly users = signal<ApiTeamUser[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly changingId = signal<string | number | null>(null);
  readonly error = signal('');
  readonly success = signal('');
  name = '';
  email = '';
  password = '';
  role: CreateTeamUserRequest['role'] = 'cashier';

  ngOnInit(): void { this.loadUsers(); }

  loadUsers(): void {
    if (this.sessionStore.session()?.source !== 'api') { this.loading.set(false); return; }
    this.loading.set(true);
    this.error.set('');
    this.api.teamUsers().subscribe({
      next: (users) => { this.users.set(users); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudo cargar el equipo.')); },
    });
  }

  createUser(): void {
    if (!this.name.trim() || !this.email.trim() || this.password.length < 12 || this.saving() || this.sessionStore.session()?.source !== 'api') { this.error.set('Completa nombre, correo y una contraseña de al menos 12 caracteres.'); return; }
    this.saving.set(true);
    this.error.set('');
    this.success.set('');
    this.api.createTeamUser({ name: this.name.trim(), email: this.email.trim(), password: this.password, role: this.role }).subscribe({
      next: () => { this.saving.set(false); this.success.set('Cuenta creada para el equipo.'); this.name = ''; this.email = ''; this.password = ''; this.role = 'cashier'; this.loadUsers(); },
      error: (error: unknown) => { this.saving.set(false); this.error.set(apiErrorMessage(error, 'No se pudo crear la cuenta.')); },
    });
  }

  toggleActive(user: ApiTeamUser): void {
    if (user.role === 'admin' || this.changingId() || this.sessionStore.session()?.source !== 'api') return;
    this.changingId.set(user.id);
    this.error.set('');
    this.success.set('');
    this.api.setTeamUserActive(user.id, !user.active).subscribe({
      next: () => { this.changingId.set(null); this.success.set(`Cuenta ${user.active ? 'desactivada' : 'activada'}.`); this.loadUsers(); },
      error: (error: unknown) => { this.changingId.set(null); this.error.set(apiErrorMessage(error, 'No se pudo actualizar la cuenta.')); },
    });
  }

  roleName(role: ApiTeamUser['role']): string { return role === 'admin' ? 'Administración' : role === 'kitchen' ? 'Cocina y Barra' : 'Caja'; }
  initials(name: string): string { return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase(); }
}
