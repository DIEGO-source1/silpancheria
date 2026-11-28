import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/role.guard';

const serviceRoles = ['cocina_barra', 'administrador'] as const;

export const serviceRoutes: Routes = [
  {
    path: 'cocina',
    canActivate: [roleGuard],
    data: {
      roles: serviceRoles,
      title: 'Comandas de cocina',
      description: 'Revisa los platos pendientes y actualiza su avance de preparación.',
      icon: 'chef',
    },
    loadComponent: () =>
      import('../workspace/pages/workspace-section/workspace-section-page.component').then(
        (page) => page.WorkspaceSectionPageComponent,
      ),
  },
  {
    path: 'barra',
    canActivate: [roleGuard],
    data: {
      roles: serviceRoles,
      title: 'Comandas de barra',
      description: 'Revisa las bebidas pendientes y actualiza su estado hasta que estén listas.',
      icon: 'cup',
    },
    loadComponent: () =>
      import('../workspace/pages/workspace-section/workspace-section-page.component').then(
        (page) => page.WorkspaceSectionPageComponent,
      ),
  },
];
