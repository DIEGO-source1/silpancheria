import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

export const sessionGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AuthService).restoreSession().pipe(
    map((valid) => valid ? true : router.createUrlTree(['/acceso'])),
  );
};
