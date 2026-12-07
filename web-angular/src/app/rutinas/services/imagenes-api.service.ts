import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RespuestaImagen {
  imagenUrl: string;
  imagenPublicId: string;
}

@Injectable({
  providedIn: 'root'
})
export class ImagenesApiService {

  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/imagenes/ejercicios`;

  // Subir una imagen a Cloudinary mediante la API.
  async subirImagen(archivo: File): Promise<RespuestaImagen> {

    const formData = new FormData();

    formData.append('imagen', archivo);

    return await firstValueFrom(
      this.http.post<RespuestaImagen>(
        this.apiUrl,
        formData
      )
    );
  }
}