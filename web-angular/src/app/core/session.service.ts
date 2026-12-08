/**
 * Servicio encargado de gestionar el registro, inicio y cierre
 * de sesión de los entrenadores de FITREGISTER.
 */
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

// Estructura de los datos del usuario.
export interface Usuario {
  id: number;
  nombre: string;
  apellidos: string;
  correo: string;
  rol: 'entrenador' | 'cliente';
}

// Datos que devuelve la API después de la autenticación.
interface RespuestaAuth {
  token: string;
  usuario: Usuario;
}

// Datos requeridos por la API para registrar un entrenador.
interface DatosRegistro {
  nombre: string;
  apellidos: string;
  correo: string;
  contrasena: string;
  rol: 'entrenador';
}

// Permite utilizar el servicio en toda la aplicación.
@Injectable({
  providedIn: 'root'
})
export class SessionService {

  // Inyección de HttpClient para realizar solicitudes a la API.
  private readonly http = inject(HttpClient);

  private readonly apiUrl = environment.apiUrl;

  // Claves para almacenar los datos de la sesión en el navegador.
  private readonly tokenKey = 'fitregister-token';
  private readonly userKey = 'fitregister-usuario';


  // Señales que mantienen actualizado el estado de la sesión.
  readonly active = signal(
    this.obtenerToken() !== null
  );

  readonly name = signal(
    this.obtenerUsuario()?.nombre || ''
  );

  // Devuelve el token almacenado para realizar solicitudes autenticadas.
  getToken(): string | null {
    return this.obtenerToken();
  }

  // Obtener el ID del usuario entrenador autenticado.
  getEntrenadorId(): number | null {
    const usuario = this.obtenerUsuario();

    if (!usuario || !this.puedeUsarModoOffline()) {
      return null;
    }

    return usuario.id;
  }

  // Envía las credenciales a la API para iniciar sesión.
  async login(
    email: string,
    password: string
  ): Promise<void> {

    // Convierte el Observable en una promesa para utilizar await.
    const respuesta = await firstValueFrom(
      this.http.post<RespuestaAuth>(
        `${this.apiUrl}/auth/login`,
        {
          correo: email.trim().toLowerCase(),
          contrasena: password
        }
      )
    );

    // Restringe el acceso a la PWA únicamente a entrenadores.
    if (respuesta.usuario.rol !== 'entrenador') {
      throw new Error(
        'Esta aplicación es exclusiva para entrenadores.'
      );
    }

    this.guardarSesion(respuesta);
  }

  // Registra un nuevo entrenador mediante la API.
  async register(
    name: string,
    email: string,
    password: string
  ): Promise<void> {

    // Divide el nombre completo en palabras.
    const partes = name.trim().split(/\s+/);

    // Considera dos apellidos si hay tres o más palabras;
    // de lo contrario, considera uno.
    const cantidadApellidos = partes.length >= 3 ? 2 : 1;

    const nombre = partes
      .slice(0, -cantidadApellidos)
      .join(' ');

    const apellidos = partes
      .slice(-cantidadApellidos)
      .join(' ');

    // Organiza los datos según la estructura que requiere la API.
    const datos: DatosRegistro = {
      nombre,
      apellidos,
      correo: email.trim().toLowerCase(),
      contrasena: password,
      rol: 'entrenador'
    };

    const respuesta = await firstValueFrom(
      this.http.post<RespuestaAuth>(
        `${this.apiUrl}/auth/registro`,
        datos
      )
    );

    this.guardarSesion(respuesta);
  }

  // Consultar los datos actuales del entrenador.
  async consultarPerfil(): Promise<Usuario> {

    const respuesta = await firstValueFrom(
      this.http.get<{ usuario: Usuario }>(
        `${this.apiUrl}/auth/perfil`
      )
    );

    this.actualizarUsuarioLocal(respuesta.usuario);

    return respuesta.usuario;
  }

  // Actualizar la información personal.
  async editarPerfil(datos: {
    nombre: string;
    apellidos: string;
    correo: string;
    contrasenaActual?: string;
  }): Promise<Usuario> {

    const respuesta = await firstValueFrom(
      this.http.patch<{ usuario: Usuario }>(
        `${this.apiUrl}/auth/perfil`,
        datos
      )
    );

    this.actualizarUsuarioLocal(respuesta.usuario);

    return respuesta.usuario;
  }

  // Cambiar la contraseña de la cuenta.
  async cambiarContrasena(
    contrasenaActual: string,
    contrasenaNueva: string
  ): Promise<void> {

    await firstValueFrom(
      this.http.patch(
        `${this.apiUrl}/auth/contrasena`,
        {
          contrasenaActual,
          contrasenaNueva
        }
      )
    );
  }

  // Solicitar la desactivación de la cuenta.
  async eliminarCuenta(contrasena: string): Promise<void> {

    await firstValueFrom(
      this.http.delete(
        `${this.apiUrl}/auth/cuenta`,
        {
          body: { contrasena }
        }
      )
    );

    this.logout();
  }

  // Actualizar los datos de la sesión local.
  private actualizarUsuarioLocal(usuario: Usuario): void {

    if (this.obtenerUsuario()?.id !== usuario.id) {
      throw new Error('La sesión del usuario cambió.');
    }

    sessionStorage.setItem(
      this.userKey,
      JSON.stringify(usuario)
    );

    this.name.set(usuario.nombre);
  }

  // Consultar el perfil almacenado durante la sesión.
  getUsuarioActual(): Usuario | null {
    return this.obtenerUsuario();
  }

  // Elimina los datos almacenados y desactiva la sesión.
  logout(): void {
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.userKey);

    this.active.set(false);
    this.name.set('');
  }

  // Guarda el token y los datos del usuario durante la sesión.
  private guardarSesion(
    respuesta: RespuestaAuth
  ): void {

    sessionStorage.setItem(
      this.tokenKey,
      respuesta.token
    );

    // Convierte los datos del usuario a texto para poder almacenarlos.
    sessionStorage.setItem(
      this.userKey,
      JSON.stringify(respuesta.usuario)
    );

    this.name.set(respuesta.usuario.nombre);
    this.active.set(true);
  }

  // Recupera el token almacenado en el navegador.
  private obtenerToken(): string | null {
    return sessionStorage.getItem(this.tokenKey);
  }

  // Recupera los datos del usuario y los convierte nuevamente en un objeto.
  private obtenerUsuario(): Usuario | null {
    const guardado = sessionStorage.getItem(this.userKey);

    if (!guardado) {
      return null;
    }

    try {
      return JSON.parse(guardado) as Usuario;
    } catch {
      // Evita errores si los datos almacenados tienen un formato incorrecto.
      return null;
    }
  }


  // Comprueba si existe una sesión local apta para modo offline.
  puedeUsarModoOffline(): boolean {
    const token = this.obtenerToken();
    const usuario = this.obtenerUsuario();

    if (!token || !usuario || usuario.rol !== 'entrenador') {
      return false;
    }

    try {
      const partes = token.split('.');

      if (partes.length !== 3) {
        return false;
      }

      const base64 = partes[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/');

      const payload = JSON.parse(
        atob(base64.padEnd(
          Math.ceil(base64.length / 4) * 4,
          '='
        ))
      );

      return (
        typeof payload.exp === 'number' &&
        payload.exp * 1000 > Date.now() &&
        payload.id === usuario.id
      );

    } catch {
      return false;
    }
  }

}