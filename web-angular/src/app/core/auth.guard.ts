import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

import { SessionService } from './session.service';

interface RespuestaPerfil {
  usuario: {
    id: number;
    nombre: string;
    apellidos: string;
    correo: string;
    rol: 'entrenador' | 'cliente';
  };
}

export const authGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  const http = inject(HttpClient);

  const token = session.getToken();

  const irAlLogin = () =>
    router.createUrlTree(['/login']);

  if (!token) {
    session.logout();
    return irAlLogin();
  }

  // Acceso local limitado cuando no hay conexión.
  if (!navigator.onLine) {
    if (session.puedeUsarModoOffline()) {
      return true;
    }

    session.logout();
    return irAlLogin();
  }

  try {
    const respuesta = await firstValueFrom(
      http.get<RespuestaPerfil>(
        `${environment.apiUrl}/auth/perfil`
      )
    );

    if (respuesta.usuario.rol !== 'entrenador') {
      session.logout();
      return irAlLogin();
    }

    return true;

  } catch (error) {
    if (error instanceof HttpErrorResponse) {

      // Sesión rechazada por el servidor.
      if (error.status === 401) {
        session.logout();
        return irAlLogin();
      }

      // Acceso prohibido.
      if (error.status === 403) {
        return irAlLogin();
      }

      // La conexión se perdió durante la solicitud.
      if (
        !navigator.onLine &&
        (error.status === 0 || error.status === 504) &&
        session.puedeUsarModoOffline()
      ) {
        return true;
      }
    }

    // Otros errores no deben borrar la sesión.
    console.error(
      'No se pudo verificar la sesión:',
      error
    );

    return irAlLogin();
  }
};
