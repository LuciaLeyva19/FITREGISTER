import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';

import { SessionService } from './session.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const session = inject(SessionService);

  const apiUrl = environment.apiUrl;

  const token = session.getToken();

  const esPeticionApi = req.url.startsWith(`${apiUrl}/`);

  const esAutenticacion =
    req.url === `${apiUrl}/auth/login` ||
    req.url === `${apiUrl}/auth/registro`;

  if (!token || !esPeticionApi || esAutenticacion) {
    return next(req);
  }

  const peticionConToken = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(peticionConToken);
};
