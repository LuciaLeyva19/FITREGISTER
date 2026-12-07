import type { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'tabs/inicio', pathMatch: 'full' },

  // Acceso y alta
  { path: 'login', loadComponent: () => import('./pages/login/login.page').then(m => m.LoginPage) },
  { path: 'registro', loadComponent: () => import('./pages/registro/registro.page').then(m => m.RegistroPage) },
  { path: 'vinculacion', canActivate: [authGuard], loadComponent: () => import('./pages/vinculacion/vinculacion.page').then(m => m.VinculacionPage) },
  { path: 'cuestionario', canActivate: [authGuard], loadComponent: () => import('./pages/cuestionario/cuestionario.page').then(m => m.CuestionarioPage) },

  // Detalle de sesión (sin barra de pestañas)
  { path: 'sesion/:id', canActivate: [authGuard], loadComponent: () => import('./pages/sesion/sesion.page').then(m => m.SesionPage) },

  // Pestañas principales
  {
    path: 'tabs',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/tabs/tabs.page').then(m => m.TabsPage),
    children: [
      { path: 'inicio', loadComponent: () => import('./pages/inicio/inicio.page').then(m => m.InicioPage) },
      { path: 'rutina', loadComponent: () => import('./pages/rutina/rutina.page').then(m => m.RutinaPage) },
      { path: 'historial', loadComponent: () => import('./pages/historial/historial.page').then(m => m.HistorialPage) },
      { path: 'solicitudes', loadComponent: () => import('./pages/solicitudes/solicitudes.page').then(m => m.SolicitudesPage) },
      { path: 'perfil', loadComponent: () => import('./pages/perfil/perfil.page').then(m => m.PerfilPage) },
      { path: '', redirectTo: 'inicio', pathMatch: 'full' },
    ],
  },
];