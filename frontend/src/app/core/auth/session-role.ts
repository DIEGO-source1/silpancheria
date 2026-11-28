export type SessionRole = 'caja' | 'cocina_barra' | 'administrador';

export interface DemoSession {
  displayName: string;
  initials: string;
  role: SessionRole;
}

export interface RoleOption {
  id: SessionRole;
  label: string;
  description: string;
}

export const ROLE_OPTIONS: readonly RoleOption[] = [
  { id: 'caja', label: 'Caja', description: 'Pedidos y cobros' },
  { id: 'cocina_barra', label: 'Cocina y barra', description: 'Comandas por área' },
  { id: 'administrador', label: 'Administración', description: 'Control del negocio' },
];

export const ROLE_LABELS: Record<SessionRole, string> = {
  caja: 'Caja',
  cocina_barra: 'Cocina y barra',
  administrador: 'Administración',
};

export const DEFAULT_ROUTE_BY_ROLE: Record<SessionRole, string> = {
  caja: '/app/caja/nueva-venta',
  cocina_barra: '/app/cocina',
  administrador: '/app/administracion',
};

export function isSessionRole(value: unknown): value is SessionRole {
  return ROLE_OPTIONS.some((role) => role.id === value);
}
