import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { PermissionService } from '../services/permission.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  if (authService.isAuthenticated()) return true;
  router.navigate(['/auth'], { queryParams: { returnUrl: state.url } });
  return false;
};

export const permissionGuard = (permissionCode: string): CanActivateFn => {
  return () => {
    const permService = inject(PermissionService);
    const router = inject(Router);
    if (permService.canView(permissionCode)) return true;
    router.navigate(['/dashboard']);
    return false;
  };
};
