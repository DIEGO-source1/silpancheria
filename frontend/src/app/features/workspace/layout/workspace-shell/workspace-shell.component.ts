import { Component, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { DEFAULT_ROUTE_BY_ROLE, SessionRole } from '../../../../core/auth/session-role';
import { SessionStore } from '../../../../core/auth/session.store';
import { RoleSidebarComponent } from '../../../../shared/navigation/role-sidebar/role-sidebar.component';
import { SessionNavbarComponent } from '../../../../shared/navigation/session-navbar/session-navbar.component';

@Component({
  selector: 'app-workspace-shell',
  standalone: true,
  imports: [RouterOutlet, SessionNavbarComponent, RoleSidebarComponent],
  template: `
    @if (sessionStore.session(); as session) {
      <div class="workspace-shell">
        <app-session-navbar
          [session]="session"
          (toggleSidebar)="toggleSidebar()"
          (roleChange)="changeRole($event)"
          (signOut)="endSession()"
        />
        <div class="workspace-region">
          <app-role-sidebar [role]="session.role" [open]="sidebarOpen()" (close)="closeSidebar()" />
          @if (sidebarOpen()) {
            <button class="sidebar-backdrop" type="button" aria-label="Cerrar navegación" (click)="closeSidebar()"></button>
          }
          <main class="workspace-main"><router-outlet /></main>
        </div>
      </div>
    }
  `,
  styleUrl: './workspace-shell.component.scss',
})
export class WorkspaceShellComponent {
  readonly sidebarOpen = signal(false);

  constructor(
    readonly sessionStore: SessionStore,
    private readonly router: Router,
  ) {}

  toggleSidebar(): void {
    this.sidebarOpen.update((isOpen) => !isOpen);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  changeRole(role: SessionRole): void {
    if (this.sessionStore.session()?.source !== 'demo') return;
    this.sessionStore.setDemoRole(role);
    this.closeSidebar();
    void this.router.navigateByUrl(DEFAULT_ROUTE_BY_ROLE[role]);
  }

  endSession(): void {
    this.sessionStore.endSession();
    void this.router.navigateByUrl('/');
  }
}
