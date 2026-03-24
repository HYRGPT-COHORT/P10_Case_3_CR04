import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { Role } from '../../enums/role.enum';

/**
 * Usage: canActivate: [roleGuard(Role.PROJECT_OWNER)]
 * Restricts a route to users whose role matches the required role.
 */
export function roleGuard(requiredRole: Role): CanActivateFn {
  return () => {
    const router = inject(Router);
    try {
      const stored = localStorage.getItem('user');
      if (stored) {
        const user = JSON.parse(stored);
        if (user?.role === requiredRole) return true;
      }
    } catch { /* ignore */ }
    router.navigate(['/']);
    return false;
  };
}
