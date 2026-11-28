import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/role.guard';

const cashierRoles = ['caja', 'administrador'] as const;

export const cashierRoutes: Routes = [
  {
    path: 'nueva-venta',
    canActivate: [roleGuard],
    data: {
      roles: cashierRoles,
      title: 'Nueva venta',
      description: 'Registra un pedido para mesa o para llevar y revisa el total antes de enviarlo.',
      icon: 'orders',
    },
    loadComponent: () =>
      import('../workspace/pages/workspace-section/workspace-section-page.component').then(
        (page) => page.WorkspaceSectionPageComponent,
      ),
  },
  {
    path: 'pedidos',
    canActivate: [roleGuard],
    data: {
      roles: cashierRoles,
      title: 'Pedidos',
      description: 'Consulta el estado de los pedidos registrados durante el servicio.',
      icon: 'orders',
    },
    loadComponent: () =>
      import('../workspace/pages/workspace-section/workspace-section-page.component').then(
        (page) => page.WorkspaceSectionPageComponent,
      ),
  },
];
