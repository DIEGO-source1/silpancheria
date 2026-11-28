import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ROLE_LABELS, SessionRole } from '../../../core/auth/session-role';
import { NavigationGroup, WORKSPACE_NAVIGATION, WorkspaceNavigationItem } from '../../../core/navigation/workspace-navigation';
import { IconComponent } from '../../ui/icon/icon.component';

interface VisibleNavigationGroup {
  name: NavigationGroup;
  items: WorkspaceNavigationItem[];
}

@Component({
  selector: 'app-role-sidebar',
  standalone: true,
  host: { '[class.is-open]': 'open' },
  imports: [RouterLink, RouterLinkActive, IconComponent],
  template: `
    <aside class="sidebar" [class.is-open]="open" aria-label="Navegación del espacio de trabajo">
      <div class="sidebar-profile">
        <span class="sidebar-label">PERFIL ACTIVO</span>
        <span class="profile-chip"><span></span>{{ roleLabel }}</span>
      </div>

      <nav class="sidebar-nav">
        @for (group of visibleGroups; track group.name) {
          <section class="nav-group" [attr.aria-label]="group.name">
            <h2>{{ group.name }}</h2>
            @for (item of group.items; track item.path) {
              <a
                class="nav-link"
                [routerLink]="item.path"
                routerLinkActive="is-active"
                [routerLinkActiveOptions]="{ exact: item.path === '/app' }"
                ariaCurrentWhenActive="page"
                (click)="close.emit()"
              >
                <app-icon [name]="item.icon" />
                <span>{{ item.label }}</span>
              </a>
            }
          </section>
        }
      </nav>

      <div class="sidebar-footer">
        <span class="footer-mark"><app-icon name="store" /></span>
        <span><strong>El Valle</strong><small>Silpanchería · Cochabamba</small></span>
      </div>
    </aside>
  `,
  styleUrl: './role-sidebar.component.scss',
})
export class RoleSidebarComponent {
  @Input({ required: true }) role!: SessionRole;
  @Input() open = false;
  @Output() readonly close = new EventEmitter<void>();

  get roleLabel(): string {
    return ROLE_LABELS[this.role];
  }

  get visibleGroups(): VisibleNavigationGroup[] {
    const visibleItems = WORKSPACE_NAVIGATION.filter((item) => item.roles.includes(this.role));
    const groups: NavigationGroup[] = ['Trabajo diario', 'Control del negocio'];

    return groups
      .map((name) => ({
        name,
        items: visibleItems.filter((item) => item.group === name),
      }))
      .filter((group) => group.items.length > 0);
  }
}
