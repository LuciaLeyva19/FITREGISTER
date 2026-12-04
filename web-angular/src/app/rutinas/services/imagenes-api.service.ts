import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface RespuestaImagen {
  imagenUrl: string;
  imagenPublicId: string;
}

@Injectable({
  providedIn: 'root'
})
export class ImagenesApiService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    'http://localhost:4000/api/v1/imagenes/ejercicios';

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