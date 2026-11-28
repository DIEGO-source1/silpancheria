import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStore } from './session.store';

export const sessionGuard: CanActivateFn = () => {
  const sessionStore = inject(SessionStore);

  return sessionStore.session() ? true : inject(Router).createUrlTree(['/acceso']);
};
