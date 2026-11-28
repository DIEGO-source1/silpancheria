import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'acceso',
    loadChildren: () =>
      import('./features/access/access.routes').then((feature) => feature.accessRoutes),
  },
  {
    path: 'app',
    loadChildren: () =>
      import('./features/workspace/workspace.routes').then(
        (feature) => feature.workspaceRoutes,
      ),
  },
  {
    path: '',
    pathMatch: 'full',
    loadChildren: () =>
      import('./features/public/public.routes').then((feature) => feature.publicRoutes),
  },
  { path: '**', redirectTo: '' },
];
