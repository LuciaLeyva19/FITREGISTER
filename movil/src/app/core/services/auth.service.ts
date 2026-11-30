import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import type{ AuthResponse, LoginRequest, RegistroRequest } from '../models/auth.models';

const TOKEN_KEY = 'fr_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/auth`;
  private token: string | null = null;

  async cargarSesion(): Promise<void> {
    this.token = (await Preferences.get({ key: TOKEN_KEY })).value;
  }

  get autenticado(): boolean {
    return !!this.token;
  }

  getToken(): string | null {
    return this.token;
  }

  async login(datos: LoginRequest): Promise<AuthResponse> {
    const r = environment.usarMock
      ? await this.simular(datos.correo)
      : await firstValueFrom(this.http.post<AuthResponse>(`${this.base}/login`, datos));
    await this.guardarToken(r.token);
    return r;
  }

  async registro(datos: RegistroRequest): Promise<AuthResponse> {
    const r = environment.usarMock
      ? await this.simular(datos.correo, datos.nombre)
      : await firstValueFrom(this.http.post<AuthResponse>(`${this.base}/registro`, datos));
    await this.guardarToken(r.token);
    return r;
  }

  async logout(): Promise<void> {
    this.token = null;
    await Preferences.remove({ key: TOKEN_KEY });
  }

  private async guardarToken(t: string) {
    this.token = t;
    await Preferences.set({ key: TOKEN_KEY, value: t });
  }

  private async simular(correo: string, nombre = 'Cliente demo'): Promise<AuthResponse> {
    await new Promise(r => setTimeout(r, 600));
    return { token: 'token-demo', usuario: { id: 1, nombre, correo, rol: 'cliente' } };
  }
}