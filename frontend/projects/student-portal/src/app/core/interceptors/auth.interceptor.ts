import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('sp_token') : null;
  const orgId = typeof localStorage !== 'undefined' ? localStorage.getItem('sp_org_id') : null;

  let headers = req.headers;
  if (token) headers = headers.set('Authorization', `Bearer ${token}`);
  if (orgId) headers = headers.set('X-Organization-ID', orgId);

  return next(req.clone({ headers }));
};

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && typeof localStorage !== 'undefined') {
        localStorage.removeItem('sp_token');
        router.navigate(['/auth']);
      }
      return throwError(() => error);
    })
  );
};
