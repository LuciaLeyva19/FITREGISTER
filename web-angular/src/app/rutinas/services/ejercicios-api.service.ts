import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface EjercicioApi {
  id: number;
  nombre: string;
  grupoMuscular: string;
  instrucciones: string | null;
  imagenUrl: string | null;
  imagenPublicId: string | null;
  tipo: 'general' | 'personalizado';
}

export interface DatosEjercicioApi {
  nombre: string;
  grupoMuscular: string;
  instrucciones?: string;
  imagenUrl?: string | null;
  imagenPublicId?: string | null;
}

interface RespuestaEjercicios {
  ejercicios: EjercicioApi[];
}

interface RespuestaEjercicio {
  ejercicio: EjercicioApi;
}

@Injectable({
  providedIn: 'root'
})
export class EjerciciosApiService {

  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/ejercicios`;

  // Consultar los ejercicios disponibles.
  async listar(): Promise<EjercicioApi[]> {
    const respuesta = await firstValueFrom(
      this.http.get<RespuestaEjercicios>(
        this.apiUrl
      )
    );

    return respuesta.ejercicios;
  }

  // Crear un ejercicio personalizado.
  async crear(
    datos: DatosEjercicioApi
  ): Promise<EjercicioApi> {
    const respuesta = await firstValueFrom(
      this.http.post<RespuestaEjercicio>(
        this.apiUrl,
        datos
      )
    );

    return respuesta.ejercicio;
  }

  // Modificar un ejercicio propio.
  async editar(
    id: number,
    datos: Partial<DatosEjercicioApi>
  ): Promise<EjercicioApi> {
    const respuesta = await firstValueFrom(
      this.http.put<RespuestaEjercicio>(
        `${this.apiUrl}/${id}`,
        datos
      )
    );

    return respuesta.ejercicio;
  }

  // Archivar un ejercicio propio.
  async archivar(id: number): Promise<void> {
    await firstValueFrom(
      this.http.delete(
        `${this.apiUrl}/${id}`
      )
    );
  }
}
