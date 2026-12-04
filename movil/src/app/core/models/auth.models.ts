export type Rol = 'entrenador' | 'cliente';

export interface Usuario {
  id: number | string;
  nombre: string;
  correo: string;
  rol: Rol;
}

export interface LoginRequest {
  correo: string;
  contrasena: string;
}

export interface RegistroRequest {
  nombre: string;
  apellidos: string;
  correo: string;
  contrasena: string;
  rol: Rol;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}