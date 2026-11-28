import { Routes } from '@angular/router';
import { sessionGuard } from '../../core/auth/session.guard';

export const workspaceRoutes: Routes = [
  {
    path: '',
    canActivate: [sessionGuard],
    loadComponent: () =>
      import('./layout/workspace-shell/workspace-shell.component').then(
        (layout) => layout.WorkspaceShellComponent,
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pages/workspace-overview/workspace-overview-page.component').then(
            (page) => page.WorkspaceOverviewPageComponent,
          ),
      },
      {
        path: 'caja',
        loadChildren: () =>
          import('../cashier/cashier.routes').then((routes) => routes.cashierRoutes),
      },
      {
        path: '',
        loadChildren: () =>
          import('../service/service.routes').then((routes) => routes.serviceRoutes),
      },
      {
        path: 'administracion',
        loadChildren: () =>
          import('../administration/administration.routes').then(
            (routes) => routes.administrationRoutes,
          ),
      },
      { path: '**', redirectTo: '' },
    ],
  },
];
