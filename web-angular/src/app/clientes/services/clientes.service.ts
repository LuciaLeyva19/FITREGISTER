import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { SessionService } from '../../core/session.service';

export interface ClienteApi {
  id: number;
  nombre: string;
  apellidos: string;
  correo: string;
  telefono: string | null;
  fotoUrl: string | null;
  vinculadoEn: string;
}

export interface CuestionarioCliente {
  objetivo: string | null;
  experiencia: string | null;
  disponibilidad: string | null;
  equipo: string | null;
  lesiones: string | null;
  limitaciones: string | null;
  observaciones: string | null;
}

export interface DetalleCliente extends ClienteApi {
  fechaNacimiento: string | null;
  sexo: string | null;
  estaturaCm: number | null;
  pesoKg: number | null;
  cuestionario: CuestionarioCliente | null;
}

interface RespuestaClientes {
  clientes: ClienteApi[];
}

interface RespuestaCliente {
  cliente: ClienteApi;
}

interface RespuestaDetalle {
  cliente: DetalleCliente;
}

interface RespuestaCodigo {
  codigo: string;
}

interface CacheClientes {
  entrenadorId: number;
  clientes: ClienteApi[];
  actualizadoEn: string;
}

@Injectable({
  providedIn: 'root'
})
export class ClientesService {

  private readonly http = inject(HttpClient);
  private readonly sessionService = inject(SessionService);
  private readonly nombreBD = 'fitregister-clientes-api';
  private readonly almacen = 'clientes';

  private readonly apiUrl =
    'http://localhost:4000/api/v1';

  // Abrir la base de datos local de clientes.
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
        reject(
          solicitud.error ??
          new Error('No se pudo abrir la base de datos local.')
        );
    });
  }
  // Guardar la lista de clientes en IndexedDB.
  private async guardarCache(
    entrenadorId: number,
    clientes: ClienteApi[]
  ): Promise<void> {

    const bd = await this.abrirBD();

    try {
      await new Promise<void>((resolve, reject) => {

        const tx = bd.transaction(
          this.almacen,
          'readwrite'
        );

        const registro: CacheClientes = {
          entrenadorId,
          clientes,
          actualizadoEn: new Date().toISOString()
        };

        tx.objectStore(this.almacen).put(registro);

        tx.oncomplete = () => resolve();

        tx.onabort = () => reject(
          tx.error ??
          new Error('No se pudieron guardar los clientes.')
        );
      });

    } finally {
      bd.close();
    }
  }

  // Recuperar los clientes guardados en IndexedDB.
  private async leerCache(
    entrenadorId: number
  ): Promise<ClienteApi[]> {

    const bd = await this.abrirBD();

    try {
      return await new Promise<ClienteApi[]>((resolve, reject) => {

        const tx = bd.transaction(
          this.almacen,
          'readonly'
        );

        const solicitud = tx
          .objectStore(this.almacen)
          .get(entrenadorId);

        tx.oncomplete = () => {

          const registro = solicitud.result as
            CacheClientes | undefined;

          resolve(registro?.clientes ?? []);
        };

        tx.onabort = () => reject(
          tx.error ??
          new Error('No se pudieron consultar los clientes locales.')
        );
      });

    } finally {
      bd.close();
    }
  }

  async listar(): Promise<ClienteApi[]> {

    const entrenadorId =
      this.sessionService.getEntrenadorId();

    const token = this.sessionService.getToken();

    if (entrenadorId === null || !token) {
      throw new Error(
        'No hay una sesión válida del entrenador.'
      );
    }

    // Verificar que la sesión no haya cambiado.
    const verificarSesion = () => {
      if (
        this.sessionService.getEntrenadorId() !== entrenadorId ||
        this.sessionService.getToken() !== token
      ) {
        throw new Error('La sesión del entrenador cambió.');
      }
    };

    // Consultar los clientes almacenados localmente.
    if (!navigator.onLine) {
      const clientes = await this.leerCache(entrenadorId);

      verificarSesion();

      return clientes;
    }

    try {

      // Consultar los clientes reales mediante la API.
      const respuesta = await firstValueFrom(
        this.http.get<RespuestaClientes>(
          `${this.apiUrl}/clientes`
        )
      );

      verificarSesion();

      // Actualizar la copia local.
      await this.guardarCache(
        entrenadorId,
        respuesta.clientes
      );

      verificarSesion();

      return respuesta.clientes;

    } catch (error) {

      // Utilizar la copia local si falla la conexión.
      if (
        error instanceof HttpErrorResponse &&
        (error.status === 0 || error.status === 504)
      ) {
        verificarSesion();

        const clientes = await this.leerCache(entrenadorId);

        verificarSesion();

        return clientes;
      }

      throw error;
    }
  }

  async obtenerDetalle(
    id: number
  ): Promise<DetalleCliente> {
    const respuesta = await firstValueFrom(
      this.http.get<RespuestaDetalle>(
        `${this.apiUrl}/clientes/${id}`
      )
    );

    return respuesta.cliente;
  }

  async vincularPorCorreo(
    correo: string
  ): Promise<ClienteApi> {
    const respuesta = await firstValueFrom(
      this.http.post<RespuestaCliente>(
        `${this.apiUrl}/clientes`,
        { correo: correo.trim().toLowerCase() }
      )
    );

    return respuesta.cliente;
  }

  async desvincular(id: number): Promise<void> {
    await firstValueFrom(
      this.http.delete(
        `${this.apiUrl}/clientes/${id}`
      )
    );
  }

  async obtenerCodigo(): Promise<string> {
    const respuesta = await firstValueFrom(
      this.http.get<RespuestaCodigo>(
        `${this.apiUrl}/vinculos/codigo`
      )
    );

    return respuesta.codigo;
  }

  async regenerarCodigo(): Promise<string> {
    const respuesta = await firstValueFrom(
      this.http.post<RespuestaCodigo>(
        `${this.apiUrl}/vinculos/codigo`,
        {}
      )
    );

    return respuesta.codigo;
  }
}
