import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { EjercicioApi, EjerciciosApiService } from './ejercicios-api.service';
import { SessionService } from '../../core/session.service';

interface CacheCatalogo {
  entrenadorId: number;
  ejercicios: EjercicioApi[];
  actualizadoEn: string;
}

@Injectable({
  providedIn: 'root'
})
export class CatalogoRemotoService {

  private readonly api = inject(EjerciciosApiService);
  private readonly nombreBD = 'fitregister-catalogo-api';
  private readonly almacen = 'catalogos';
  private readonly sessionService = inject(SessionService);

  private obtenerEntrenadorId(): number {

    const entrenadorId =
      this.sessionService.getEntrenadorId();

    if (
      entrenadorId === null ||
      !Number.isSafeInteger(entrenadorId) ||
      entrenadorId <= 0
    ) {
      throw new Error(
        'No hay una sesión válida del entrenador.'
      );
    }

    return entrenadorId;
  }
  private abrirBD(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const solicitud = indexedDB.open(
        this.nombreBD,
        1
      );
      solicitud.onupgradeneeded = () => {
        const bd = solicitud.result;

        if (!bd.objectStoreNames.contains(this.almacen)) {
          bd.createObjectStore(this.almacen, {
            keyPath: 'entrenadorId'
          });
        }
      };
      solicitud.onsuccess = () =>
        resolve(solicitud.result);

      solicitud.onerror = () =>
        reject(solicitud.error);
    });
  }
  private async guardarCache(
    registro: CacheCatalogo
  ): Promise<void> {
    const bd = await this.abrirBD();

    try {
      await new Promise<void>((resolve, reject) => {
        const transaccion = bd.transaction(
          this.almacen,
          'readwrite'
        );

        transaccion.objectStore(this.almacen)
          .put(registro);

        transaccion.oncomplete = () => resolve();

        transaccion.onabort = () =>
          reject(transaccion.error);
      });
    } finally {
      bd.close();
    }
  }

  private async leerCache(
    entrenadorId: number
  ): Promise<EjercicioApi[]> {
    const bd = await this.abrirBD();

    try {
      return await new Promise<EjercicioApi[]>(
        (resolve, reject) => {
          const transaccion = bd.transaction(
            this.almacen,
            'readonly'
          );

          const solicitud = transaccion
            .objectStore(this.almacen)
            .get(entrenadorId);

          transaccion.oncomplete = () => {
            const registro = solicitud.result as
              CacheCatalogo | undefined;

            resolve(registro?.ejercicios ?? []);
          };

          transaccion.onabort = () =>
            reject(transaccion.error);
        }
      );
    } finally {
      bd.close();
    }
  }

  async cargar(): Promise<EjercicioApi[]> {
    const entrenadorId = this.obtenerEntrenadorId();

    if (!navigator.onLine) {
      return this.leerCache(entrenadorId);
    }

    try {
      const ejercicios = await this.api.listar();

      await this.guardarCache({
        entrenadorId,
        ejercicios,
        actualizadoEn: new Date().toISOString()
      });

      return ejercicios;
    } catch (error) {
      // Solo usamos caché si falla la conexión.
      if (
        error instanceof HttpErrorResponse &&
        (error.status === 0 || error.status === 504)
      ) {
        return this.leerCache(entrenadorId);
      }

      throw error;
    }
  }
}
