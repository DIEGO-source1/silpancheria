export type SessionRole = 'caja' | 'cocina' | 'barra' | 'administrador';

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
  { id: 'cocina', label: 'Cocina', description: 'Comandas de platos' },
  { id: 'barra', label: 'Barra', description: 'Comandas de bebidas' },
  { id: 'administrador', label: 'Administración', description: 'Control del negocio' },
];

export const ROLE_LABELS: Record<SessionRole, string> = {
  caja: 'Caja',
  cocina: 'Cocina',
  barra: 'Barra',
  administrador: 'Administración',
};

export const DEFAULT_ROUTE_BY_ROLE: Record<SessionRole, string> = {
  caja: '/app/caja/nueva-venta',
  cocina: '/app/cocina',
  barra: '/app/barra',
  administrador: '/app/administracion',
};

export function isSessionRole(value: unknown): value is SessionRole {
  return ROLE_OPTIONS.some((role) => role.id === value);
}
