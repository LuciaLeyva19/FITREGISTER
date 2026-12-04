import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { SessionService } from '../../core/session.service';
import { environment } from '../../../environments/environment';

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
  desdeCache?: boolean;
  actualizadoEnCache?: string;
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

interface CachePerfilCliente {
  entrenadorId: number;
  clienteId: number;
  perfil: DetalleCliente;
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
  private readonly almacenPerfiles = 'perfiles';

  private readonly apiUrl = environment.apiUrl;

  // Abrir la base de datos local de clientes.
  private abrirBD(): Promise<IDBDatabase> {

    return new Promise((resolve, reject) => {

      const solicitud = indexedDB.open(
        this.nombreBD,
        2
      );

      solicitud.onupgradeneeded = () => {

        const bd = solicitud.result;

        // Conservar el almacén de clientes.
        if (!bd.objectStoreNames.contains(this.almacen)) {

          bd.createObjectStore(this.almacen, {
            keyPath: 'entrenadorId'
          });

        }

        // Crear el almacén de perfiles.
        if (
          !bd.objectStoreNames.contains(
            this.almacenPerfiles
          )
        ) {

          bd.createObjectStore(
            this.almacenPerfiles,
            {
              keyPath: ['entrenadorId', 'clienteId']
            }
          );

        }

      };

      solicitud.onsuccess = () => {

        const bd = solicitud.result;

        bd.onversionchange = () => bd.close();

        resolve(bd);

      };

      solicitud.onerror = () =>
        reject(
          solicitud.error ??
          new Error(
            'No se pudo abrir la base de datos local.'
          )
        );

      solicitud.onblocked = () =>
        reject(
          new Error(
            'Cierra las otras ventanas de FITREGISTER e inténtalo nuevamente.'
          )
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
          [this.almacen, this.almacenPerfiles],
          'readwrite'
        );

        const registro: CacheClientes = {
          entrenadorId,
          clientes,
          actualizadoEn: new Date().toISOString()
        };

        tx.objectStore(this.almacen).put(registro);

        // Retirar perfiles de clientes que ya no están vinculados.
        const idsVinculados = new Set(
          clientes.map(cliente => cliente.id)
        );

        const perfiles = tx.objectStore(
          this.almacenPerfiles
        );
        const solicitud = perfiles.openCursor();
        solicitud.onsuccess = () => {
          const cursor = solicitud.result;
          if (!cursor) return;
          const perfil = cursor.value as CachePerfilCliente;
          if (
            perfil.entrenadorId === entrenadorId &&
            !idsVinculados.has(perfil.clienteId)
          ) {
            cursor.delete();
          }
          cursor.continue();
        };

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

  // Guardar el perfil del cliente en IndexedDB.
  private async guardarPerfilCache(
    entrenadorId: number,
    perfil: DetalleCliente
  ): Promise<void> {

    const bd = await this.abrirBD();

    try {

      await new Promise<void>((resolve, reject) => {

        const tx = bd.transaction(
          this.almacenPerfiles,
          'readwrite'
        );

        const registro: CachePerfilCliente = {
          entrenadorId,
          clienteId: perfil.id,
          perfil: structuredClone(perfil),
          actualizadoEn: new Date().toISOString()
        };

        tx.objectStore(this.almacenPerfiles).put(registro);

        tx.oncomplete = () => resolve();

        tx.onabort = () => reject(
          tx.error ??
          new Error('No se pudo guardar el perfil localmente.')
        );

      });

    } finally {
      bd.close();
    }

  }

  // Recuperar un perfil almacenado localmente.
  private async leerPerfilCache(
    entrenadorId: number,
    clienteId: number
  ): Promise<CachePerfilCliente | null> {

    const bd = await this.abrirBD();

    try {

      return await new Promise<CachePerfilCliente | null>(
        (resolve, reject) => {

          const tx = bd.transaction(
            [this.almacen, this.almacenPerfiles],
            'readonly'
          );

          const solicitudClientes = tx
            .objectStore(this.almacen)
            .get(entrenadorId);

          const solicitudPerfil = tx
            .objectStore(this.almacenPerfiles)
            .get([entrenadorId, clienteId]);

          tx.oncomplete = () => {

            const registroClientes =
              solicitudClientes.result as
              CacheClientes | undefined;

            const vinculado = registroClientes?.clientes.some(
              cliente => cliente.id === clienteId
            );

            if (!vinculado) {
              resolve(null);
              return;
            }

            const registro = solicitudPerfil.result as
              CachePerfilCliente | undefined;

            resolve(registro ?? null);

          };

          tx.onabort = () => reject(
            tx.error ??
            new Error('No se pudo consultar el perfil local.')
          );

        }
      );

    } finally {
      bd.close();
    }

  }

  // Retirar el perfil almacenado de un cliente.
  private async eliminarPerfilCache(
    entrenadorId: number,
    clienteId: number
  ): Promise<void> {

    const bd = await this.abrirBD();

    try {

      await new Promise<void>((resolve, reject) => {

        const tx = bd.transaction(
          this.almacenPerfiles,
          'readwrite'
        );

        tx.objectStore(this.almacenPerfiles)
          .delete([entrenadorId, clienteId]);

        tx.oncomplete = () => resolve();

        tx.onabort = () => reject(
          tx.error ??
          new Error('No se pudo retirar el perfil local.')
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

  // Consultar el perfil con o sin conexión.
  async obtenerDetalle(
    id: number
  ): Promise<DetalleCliente> {

    const entrenadorId =
      this.sessionService.getEntrenadorId();

    const token = this.sessionService.getToken();

    if (
      entrenadorId === null ||
      !token ||
      !this.sessionService.puedeUsarModoOffline()
    ) {
      throw new Error(
        'No hay una sesión válida del entrenador.'
      );
    }

    // Comprobar que la sesión no haya cambiado.
    const verificarSesion = () => {

      if (
        this.sessionService.getEntrenadorId() !== entrenadorId ||
        this.sessionService.getToken() !== token ||
        !this.sessionService.puedeUsarModoOffline()
      ) {
        throw new Error(
          'La sesión del entrenador ha cambiado.'
        );
      }

    };

    // Recuperar un perfil previamente consultado.
    const recuperarLocal = async (): Promise<DetalleCliente> => {

      verificarSesion();

      const registro = await this.leerPerfilCache(
        entrenadorId,
        id
      );

      verificarSesion();

      if (!registro) {
        throw new Error(
          'Este perfil aún no está disponible sin conexión. ' +
          'Consúltalo cuando tengas internet.'
        );
      }

      return {
        ...registro.perfil,
        desdeCache: true,
        actualizadoEnCache: registro.actualizadoEn
      };

    };

    // Consultar IndexedDB cuando no hay internet.
    if (!navigator.onLine) {
      return recuperarLocal();
    }

    try {

      // Consultar el perfil real desde la API.
      const respuesta = await firstValueFrom(
        this.http.get<RespuestaDetalle>(
          `${this.apiUrl}/clientes/${id}`
        )
      );

      verificarSesion();

      if (respuesta.cliente.id !== id) {
        throw new Error(
          'No se pudo verificar el perfil solicitado.'
        );
      }

      // Actualizar la copia local del perfil.
      try {

        await this.guardarPerfilCache(
          entrenadorId,
          respuesta.cliente
        );

      } catch (error) {

        console.error(
          'No se pudo guardar la copia local del perfil:',
          error
        );

      }

      verificarSesion();

      return respuesta.cliente;

    } catch (error) {

      verificarSesion();

      if (error instanceof HttpErrorResponse) {

        // Utilizar IndexedDB si falla la conexión.
        if (error.status === 0 || error.status === 504) {
          return recuperarLocal();
        }

        // Retirar el perfil cuando ya no exista acceso.
        if (error.status === 403 || error.status === 404) {

          await this.eliminarPerfilCache(
            entrenadorId,
            id
          );

        }

      }

      throw error;

    }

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

  // Desvincular un cliente y retirar su información local.
  async desvincular(id: number): Promise<void> {

    const entrenadorId =
      this.sessionService.getEntrenadorId();

    const token = this.sessionService.getToken();

    if (entrenadorId === null || !token) {
      throw new Error(
        'No hay una sesión válida del entrenador.'
      );
    }

    if (!navigator.onLine) {
      throw new Error(
        'Necesitas conexión para desvincular al cliente.'
      );
    }

    await firstValueFrom(
      this.http.delete(
        `${this.apiUrl}/clientes/${id}`
      )
    );

    // Actualizar la información almacenada del entrenador.
    await this.eliminarPerfilCache(
      entrenadorId,
      id
    );

    const clientes = await this.leerCache(
      entrenadorId
    );

    await this.guardarCache(
      entrenadorId,
      clientes.filter(cliente => cliente.id !== id)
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
