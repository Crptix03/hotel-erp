import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// Housekeeping starts on the rooms; everyone else starts on the dashboard
export const homeGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const page = auth.hasRole('Housekeeping') ? '/tasks' : '/dashboard';
  return inject(Router).createUrlTree([page]);
};