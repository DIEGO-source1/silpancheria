import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/role.guard';

const administratorRole = ['administrador'] as const;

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
    path: 'recetas',
    canActivate: [roleGuard],
    data: { roles: administratorRole, title: 'Menú y recetas', icon: 'chef' },
    loadComponent: () =>
      import('./pages/recipes/recipes-page.component').then((page) => page.RecipesPageComponent),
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
  {
    path: 'mermas',
    canActivate: [roleGuard],
    data: { roles: administratorRole, title: 'Mermas', icon: 'waste' },
    loadComponent: () =>
      import('./pages/waste/waste-page.component').then((page) => page.WastePageComponent),
  },
  {
    path: 'equipo',
    canActivate: [roleGuard],
    data: { roles: administratorRole, title: 'Equipo', icon: 'users' },
    loadComponent: () =>
      import('./pages/team/team-page.component').then((page) => page.TeamPageComponent),
  },
];
