import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { DEFAULT_ROUTE_BY_ROLE, SessionRole } from './session-role';
import { SessionStore } from './session.store';

export const roleGuard: CanActivateFn = (route) => {
  const sessionStore = inject(SessionStore);
  const router = inject(Router);
  const session = sessionStore.session();

  if (!session) {
    return router.createUrlTree(['/acceso']);
  }

  const allowedRoles = route.data['roles'] as readonly SessionRole[] | undefined;
  if (!allowedRoles || allowedRoles.includes(session.role)) {
    return true;
  }

  return router.createUrlTree([DEFAULT_ROUTE_BY_ROLE[session.role]]);
};
