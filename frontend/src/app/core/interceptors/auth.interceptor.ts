import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('erp_token');
  const orgId = localStorage.getItem('erp_org_id');

  let headers = req.headers;

  if (token) {
    headers = headers.set('Authorization', `Bearer ${token}`);
  }

  if (orgId) {
    headers = headers.set('X-Organization-ID', orgId);
  }

  const cloned = req.clone({ headers });
  return next(cloned);
};
