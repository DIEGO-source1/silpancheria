import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/role.guard';

const administratorRole = ['administrador'] as const;

function sectionRoute(path: string, title: string, description: string, icon: string) {
  return {
    path,
    canActivate: [roleGuard],
    data: { roles: administratorRole, title, description, icon },
    loadComponent: () =>
      import('../workspace/pages/workspace-section/workspace-section-page.component').then(
        (page) => page.WorkspaceSectionPageComponent,
      ),
  };
}

export const administrationRoutes: Routes = [
  {
    path: '',
    canActivate: [roleGuard],
    data: { roles: administratorRole, title: 'Panel de administración', icon: 'chart' },
    loadComponent: () =>
      import('./pages/dashboard/dashboard-page.component').then((page) => page.DashboardPageComponent),
  },
  {
    path: 'ventas',
    canActivate: [roleGuard],
    data: { roles: administratorRole, title: 'Ventas', icon: 'chart' },
    loadComponent: () =>
      import('../cashier/pages/orders/orders-page.component').then((page) => page.OrdersPageComponent),
  },
  {
    path: 'inventario',
    canActivate: [roleGuard],
    data: { roles: administratorRole, title: 'Inventario', icon: 'package' },
    loadComponent: () =>
      import('../inventory/pages/inventory/inventory-page.component').then(
        (page) => page.InventoryPageComponent,
      ),
  },
  {
    path: 'precios',
    canActivate: [roleGuard],
    data: { roles: administratorRole, title: 'Proveedores y precios', icon: 'price' },
    loadComponent: () =>
      import('./pages/prices/prices-page.component').then((page) => page.PricesPageComponent),
  },
  {
    path: 'margenes',
    canActivate: [roleGuard],
    data: { roles: administratorRole, title: 'Costos y márgenes', icon: 'chart' },
    loadComponent: () =>
      import('./pages/margins/margins-page.component').then((page) => page.MarginsPageComponent),
  },
  {
    path: 'recomendaciones',
    canActivate: [roleGuard],
    data: { roles: administratorRole, title: 'Recomendaciones IA', icon: 'sparkles' },
    loadComponent: () =>
      import('./pages/recommendations/recommendations-page.component').then(
        (page) => page.RecommendationsPageComponent,
      ),
  },
  sectionRoute('mermas', 'Mermas', 'Consulta las pérdidas de insumos registradas durante la operación.', 'waste'),
];
