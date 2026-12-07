import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export type EstadoSolicitud =
  'pendiente' | 'atendida' | 'rechazada';

export interface PersonaSolicitud {
  id: number;
  nombre: string;
  apellidos: string;
}

export interface NotificacionApi {
  id: number;
  tipo: string;
  titulo: string;
  mensaje: string;
  fecha: string;
  leida: boolean;
  estadoAtencion: EstadoSolicitud;
  clienteId: number | null;
  cliente: PersonaSolicitud | null;
}

export interface SolicitudApi {
  id: number;
  tipo: string;
  mensaje: string;
  estadoAtencion: EstadoSolicitud;
  respuesta: string | null;
  atendidaEn: string | null;
  creadaEn: string;
  leida: boolean;
  entrenador: PersonaSolicitud;
  cliente: PersonaSolicitud | null;
}

interface RespuestaNotificaciones {
  noLeidas: number;
  notificaciones: NotificacionApi[];
}

@Injectable({
  providedIn: 'root'
})
export class NotificacionesApiService {

  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  // Consultar las notificaciones del entrenador.
  listarNotificaciones(): Promise<RespuestaNotificaciones> {
    return firstValueFrom(
      this.http.get<RespuestaNotificaciones>(
        `${this.apiUrl}/notificaciones`
      )
    );
  }

  // Marcar una notificación como leída.
  async marcarLeida(id: number): Promise<void> {
    await firstValueFrom(
      this.http.patch(
        `${this.apiUrl}/notificaciones/${id}/leer`,
        {}
      )
    );
  }

  // Marcar todas las notificaciones como leídas.
  async marcarTodasLeidas(): Promise<void> {
    await firstValueFrom(
      this.http.patch(
        `${this.apiUrl}/notificaciones/leer-todas`,
        {}
      )
    );
  }

  // Consultar las solicitudes de los clientes.
  async listarSolicitudes(): Promise<SolicitudApi[]> {
    const respuesta = await firstValueFrom(
      this.http.get<{ solicitudes: SolicitudApi[] }>(
        `${this.apiUrl}/solicitudes`
      )
    );

    return respuesta.solicitudes;
  }

  // Atender o rechazar una solicitud.
  async responderSolicitud(
    id: number,
    estado: 'atendida' | 'rechazada',
    respuesta?: string
  ): Promise<SolicitudApi> {

    const texto = respuesta?.trim();

    const resultado = await firstValueFrom(
      this.http.patch<{ solicitud: SolicitudApi }>(
        `${this.apiUrl}/solicitudes/${id}`,
        {
          estado,
          ...(texto ? { respuesta: texto } : {})
        }
      )
    );

    return resultado.solicitud;
  }
}