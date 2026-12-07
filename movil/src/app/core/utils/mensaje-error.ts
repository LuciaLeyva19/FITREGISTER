import { HttpErrorResponse } from '@angular/common/http';

export function mensajeDeError(e: unknown, porDefecto = 'Ocurrió un error. Intenta de nuevo.'): string {
  if (e instanceof HttpErrorResponse) {
    // Estado 0: la petición ni siquiera llegó (API apagada, URL incorrecta, CORS o sin internet)
    if (e.status === 0) return 'No se pudo conectar con el servidor. Revisa tu conexión.';

    // AJUSTAR: usa la clave que devuelva api/middlewares/errores.js
    const detalle = e.error?.mensaje ?? e.error?.message;
    if (typeof detalle === 'string') return detalle;

    if (e.status === 401) return 'Correo o contraseña incorrectos.';
    if (e.status === 400) return 'Revisa los datos que escribiste.';
    if (e.status >= 500) return 'El servidor tuvo un problema. Intenta más tarde.';
  }
  if (e instanceof Error) return e.message; // errores que lanzamos nosotros (por ejemplo, el rol)
  return porDefecto;
}