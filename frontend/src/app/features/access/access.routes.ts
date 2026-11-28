import { Routes } from '@angular/router';

export const accessRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/access-page/access-page.component').then(
        (page) => page.AccessPageComponent,
      ),
  },
];
