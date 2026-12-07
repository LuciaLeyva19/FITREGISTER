/** 
 * FITREGISTER - Punto de entrada de la aplicación web.
 * Este archivo es responsable de inicializar la aplicación Angular y configurar
 * los servicios globales necesarios para su funcionamiento:
 * - Detección de cambios.
 * - Comunicación HTTP con la API REST.
 * - Navegación entre componentes.
 * - Soporte de la aplicación web progresiva (PWA).
 * - Manejo de errores durante la inicialización de la aplicación.
 */

import { bootstrapApplication } from '@angular/platform-browser';

import {
  provideRouter,
  withInMemoryScrolling
} from '@angular/router';

import {
  provideZoneChangeDetection,
  isDevMode
} from '@angular/core';

import {
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';

import {
  provideServiceWorker
} from '@angular/service-worker';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';

import {
  authInterceptor
} from './app/core/auth.interceptor';

bootstrapApplication(AppComponent, {
  providers: [
    provideZoneChangeDetection({
      eventCoalescing: true
    }),

    provideHttpClient(
      withInterceptors([authInterceptor])
    ),

    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled'
      })
    ),

    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    })
  ]
}).catch(console.error);
