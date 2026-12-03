import type { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // El token solo se manda a NUESTRA API, nunca a otros sitios
  const esNuestraApi = req.url.startsWith(environment.apiUrl);
  const token = auth.getToken();
  const peticion = esNuestraApi && token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(peticion).pipe(
    catchError((e: HttpErrorResponse) => {
      // En login/registro un 401 significa "credenciales incorrectas", no "sesión vencida"
      const esAcceso = req.url.includes('/auth/login') || req.url.includes('/auth/registro');
      if (e.status === 401 && esNuestraApi && !esAcceso) {
        auth.logout().then(() => router.navigateByUrl('/login', { replaceUrl: true }));
      }
      return throwError(() => e); // el error sigue su camino hacia la pantalla
    }),
  );
};