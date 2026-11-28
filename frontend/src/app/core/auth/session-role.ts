import type { ApiRole } from '../api/contracts';

export type SessionRole = 'caja' | 'cocina_barra' | 'administrador';

export interface DemoSession {
  source: 'demo';
  displayName: string;
  initials: string;
  role: SessionRole;
}

export interface ApiSession {
  source: 'api';
  displayName: string;
  initials: string;
  email: string;
  role: SessionRole;
  token: string;
}

export type WorkSession = DemoSession | ApiSession;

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

export const SESSION_ROLE_BY_API_ROLE: Record<ApiRole, SessionRole> = {
  admin: 'administrador',
  cashier: 'caja',
  kitchen: 'cocina_barra',
};

export function mapApiRoleToSessionRole(role: ApiRole): SessionRole {
  return SESSION_ROLE_BY_API_ROLE[role];
}

export function isSessionRole(value: unknown): value is SessionRole {
  return ROLE_OPTIONS.some((role) => role.id === value);
}
