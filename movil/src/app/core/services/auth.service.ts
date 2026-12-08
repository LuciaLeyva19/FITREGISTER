import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { AuthResponse, LoginRequest, RegistroRequest } from '../models/auth.models';

import { NotificationService } from './notification.service';

const TOKEN_KEY = 'fr_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private notificationService = inject(NotificationService);
  private base = `${environment.apiUrl}/auth`;
  private token: string | null = null;

  async cargarSesion(): Promise<void> {
    this.token = (await Preferences.get({ key: TOKEN_KEY })).value;
    if (this.token) {
      await this.notificationService.initPush();
    }
  }

  get autenticado(): boolean { return !!this.token; }
  getToken(): string | null { return this.token; }

  async login(datos: LoginRequest): Promise<AuthResponse> {
    const respuesta = environment.usarMock
      ? await this.simular(datos.correo)
      : this.adaptar(await firstValueFrom(this.http.post<unknown>(`${this.base}/login`, this.cuerpoLogin(datos))));
    
    const sesion = await this.iniciarSesion(respuesta);
    await this.notificationService.initPush();
    return sesion;
  }

  async registro(datos: RegistroRequest): Promise<AuthResponse> {
    const respuesta = environment.usarMock
      ? await this.simular(datos.correo, datos.nombre)
      : this.adaptar(await firstValueFrom(this.http.post<unknown>(`${this.base}/registro`, this.cuerpoRegistro(datos))));
    
    const sesion = await this.iniciarSesion(respuesta);
    await this.notificationService.initPush();
    return sesion;
  }

  async logout(): Promise<void> {
    await this.notificationService.eliminarToken();
    this.token = null;
    await Preferences.remove({ key: TOKEN_KEY });
  }

  private async iniciarSesion(r: AuthResponse): Promise<AuthResponse> {
    if (r.usuario.rol !== 'cliente') {
      throw new Error('Esta aplicación es para clientes. Si eres entrenador, entra desde la versión web.');
    }
    this.token = r.token;
    await Preferences.set({ key: TOKEN_KEY, value: r.token });
    return r;
  }

  private cuerpoLogin(d: LoginRequest) {
    return { correo: d.correo, contrasena: d.contrasena };
  }

  private cuerpoRegistro(d: RegistroRequest) {
    return { nombre: d.nombre, correo: d.correo, contrasena: d.contrasena, rol: d.rol, apellidos: d.apellidos };
  }

  private adaptar(raw: any): AuthResponse {
    return { token: raw.token, usuario: raw.usuario };
  }

  private async simular(correo: string, nombre = 'Cliente demo'): Promise<AuthResponse> {
    await new Promise(r => setTimeout(r, 600));
    return { token: 'token-demo', usuario: { id: 1, nombre, correo, rol: 'cliente' } };
  }
}