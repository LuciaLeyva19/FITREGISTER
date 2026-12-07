import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

import {
  CrearRutinaApi,
  DatosRutinaApi,
  RutinaResumenApi,
  RutinaDetalleApi,
  RespuestaRutinas,
  RespuestaRutina
} from '../models/rutina-api.model';

@Injectable({
  providedIn: 'root'
})
export class RutinasApiService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/rutinas`;

  // Consultar las rutinas del entrenador.
  async listar(clienteId?: number): Promise<RutinaResumenApi[]> {

    const respuesta = await firstValueFrom(
      this.http.get<RespuestaRutinas>(
        this.apiUrl,
        {
          params: clienteId !== undefined
            ? { clienteId: clienteId.toString() }
            : {}
        }
      )
    );

    return respuesta.rutinas;
  }

  // Consultar una rutina completa.
  async obtener(id: number): Promise<RutinaDetalleApi> {

    const respuesta = await firstValueFrom(
      this.http.get<RespuestaRutina>(
        `${this.apiUrl}/${id}`
      )
    );

    return respuesta.rutina;
  }

  // Crear y asignar una rutina.
  async crear(datos: CrearRutinaApi): Promise<RutinaDetalleApi> {

    const respuesta = await firstValueFrom(
      this.http.post<RespuestaRutina>(
        this.apiUrl,
        datos
      )
    );

    return respuesta.rutina;
  }

  // Editar una rutina existente.
  async editar(
    id: number,
    datos: DatosRutinaApi
  ): Promise<RutinaDetalleApi> {

    const respuesta = await firstValueFrom(
      this.http.put<RespuestaRutina>(
        `${this.apiUrl}/${id}`,
        datos
      )
    );

    return respuesta.rutina;
  }

  // Archivar una rutina.
  async archivar(id: number): Promise<void> {

    await firstValueFrom(
      this.http.delete(
        `${this.apiUrl}/${id}`
      )
    );
  }
}