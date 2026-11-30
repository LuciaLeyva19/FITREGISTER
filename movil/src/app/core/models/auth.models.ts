export type Rol = 'entrenador' | 'cliente';

export interface Usuario {
  id: number | string;
  nombre: string;
  correo: string;
  rol: Rol;
}

export interface LoginRequest {
  correo: string;
  password: string;
}

export interface RegistroRequest {
  nombre: string;
  correo: string;
  password: string;
  rol: Rol;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}