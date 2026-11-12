import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionService } from '../services';

export const permissionGuard = (permissionCode: string): CanActivateFn => {
  return () => {
    const permService = inject(PermissionService);
    const router = inject(Router);

    if (permService.canView(permissionCode)) {
      return true;
    }

    console.warn(`Access denied for module permission: ${permissionCode}`);
    router.navigate(['/']);
    return false;
  };
};
