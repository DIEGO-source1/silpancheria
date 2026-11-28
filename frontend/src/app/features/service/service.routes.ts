import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/role.guard';

const serviceRoles = ['cocina_barra', 'administrador'] as const;

export const serviceRoutes: Routes = [
  {
    path: 'inventario',
    canActivate: [roleGuard],
    data: { roles: serviceRoles, title: 'Inventario', icon: 'package' },
    loadComponent: () =>
      import('../inventory/pages/inventory/inventory-page.component').then(
        (page) => page.InventoryPageComponent,
      ),
  },
  {
    path: 'cocina',
    canActivate: [roleGuard],
    data: {
      roles: serviceRoles,
      title: 'Comandas de cocina',
      description: 'Revisa los platos pendientes y actualiza su avance de preparación.',
      icon: 'chef',
      area: 'Cocina',
    },
    loadComponent: () =>
      import('./pages/comandas/comandas-page.component').then(
        (page) => page.ComandasPageComponent,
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
      area: 'Barra',
    },
    loadComponent: () =>
      import('./pages/comandas/comandas-page.component').then(
        (page) => page.ComandasPageComponent,
      ),
  },
];
