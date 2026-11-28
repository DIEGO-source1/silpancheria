import type { IconName } from '../../shared/ui/icon/icon.component';
import type { SessionRole } from '../auth/session-role';

export type NavigationGroup = 'Trabajo diario' | 'Control del negocio';

export interface WorkspaceNavigationItem {
  label: string;
  path: string;
  icon: IconName;
  group: NavigationGroup;
  roles: readonly SessionRole[];
}

const ALL_ROLES: readonly SessionRole[] = ['caja', 'cocina_barra', 'administrador'];
const FRONT_OF_HOUSE_ROLES: readonly SessionRole[] = ['caja', 'administrador'];
const SERVICE_ROLES: readonly SessionRole[] = ['cocina_barra', 'administrador'];
const ADMIN_ROLE: readonly SessionRole[] = ['administrador'];

export const WORKSPACE_NAVIGATION: readonly WorkspaceNavigationItem[] = [
  { label: 'Inicio', path: '/app', icon: 'home', group: 'Trabajo diario', roles: ALL_ROLES },
  { label: 'Nueva venta', path: '/app/caja/nueva-venta', icon: 'orders', group: 'Trabajo diario', roles: FRONT_OF_HOUSE_ROLES },
  { label: 'Pedidos', path: '/app/caja/pedidos', icon: 'orders', group: 'Trabajo diario', roles: FRONT_OF_HOUSE_ROLES },
  { label: 'Cocina', path: '/app/cocina', icon: 'chef', group: 'Trabajo diario', roles: SERVICE_ROLES },
  { label: 'Barra', path: '/app/barra', icon: 'cup', group: 'Trabajo diario', roles: SERVICE_ROLES },
  { label: 'Inventario', path: '/app/inventario', icon: 'package', group: 'Trabajo diario', roles: ['cocina_barra'] },
  { label: 'Panel', path: '/app/administracion', icon: 'chart', group: 'Control del negocio', roles: ADMIN_ROLE },
  { label: 'Ventas', path: '/app/administracion/ventas', icon: 'chart', group: 'Control del negocio', roles: ADMIN_ROLE },
  { label: 'Inventario', path: '/app/administracion/inventario', icon: 'package', group: 'Control del negocio', roles: ADMIN_ROLE },
  { label: 'Menú y recetas', path: '/app/administracion/recetas', icon: 'chef', group: 'Control del negocio', roles: ADMIN_ROLE },
  { label: 'Proveedores y precios', path: '/app/administracion/precios', icon: 'price', group: 'Control del negocio', roles: ADMIN_ROLE },
  { label: 'Costos y márgenes', path: '/app/administracion/margenes', icon: 'chart', group: 'Control del negocio', roles: ADMIN_ROLE },
  { label: 'Recomendaciones IA', path: '/app/administracion/recomendaciones', icon: 'sparkles', group: 'Control del negocio', roles: ADMIN_ROLE },
  { label: 'Mermas', path: '/app/administracion/mermas', icon: 'waste', group: 'Control del negocio', roles: ADMIN_ROLE },
  { label: 'Equipo', path: '/app/administracion/equipo', icon: 'users', group: 'Control del negocio', roles: ADMIN_ROLE },
];
