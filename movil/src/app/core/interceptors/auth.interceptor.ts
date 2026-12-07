import type { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

// ✅ CAMBIO AQUÍ: Quitamos el .prod
import { environment } from '../../../environments/environment'; 
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const esNuestraApi = req.url.startsWith(environment.apiUrl);
  const token = auth.getToken();
  const peticion = esNuestraApi && token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(peticion).pipe(
    catchError((e: HttpErrorResponse) => {
      const esAcceso = req.url.includes('/auth/login') || req.url.includes('/auth/registro');
      if (e.status === 401 && esNuestraApi && !esAcceso) {
        auth.logout().then(() => router.navigateByUrl('/login', { replaceUrl: true }));
      }
      return throwError(() => e);
    }),
  );
};