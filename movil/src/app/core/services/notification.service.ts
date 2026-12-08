import { HttpClient } from '@angular/common/http'; // <-- Movido arriba
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

import { environment } from '../../../environments/environment'; // <-- Separado por línea en blanco

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private baseUrl = environment.apiUrl;
  private currentToken: string | null = null;

  // Agregamos : Promise<void>
  async initPush(): Promise<void> {
    if (Capacitor.getPlatform() === 'web') return;

    const perm = await PushNotifications.requestPermissions();
    if (perm.receive !== 'granted') {
      console.warn('Permiso de notificaciones denegado');
      return;
    }

    await PushNotifications.register();

    PushNotifications.addListener('registration', (token) => {
      this.currentToken = token.value;
      console.log('Token FCM:', token.value);
      this.enviarTokenAlBackend(token.value);
    });

    PushNotifications.addListener('registrationError', (error) => {
      console.error('Error al registrar push:', error);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
      const data = notification.notification.data;
      switch (data?.tipo) {
        case 'rutina_asignada':
        case 'rutina_actualizada':
          this.router.navigateByUrl('/tabs/rutina');
          break;
        case 'solicitud_respondida':
          this.router.navigateByUrl('/tabs/solicitudes');
          break;
        case 'entrenador_desvinculado':
          this.router.navigateByUrl('/tabs/perfil');
          break;
      }
    });
  }

  private enviarTokenAlBackend(token: string): void {
    this.http.post(`${this.baseUrl}/dispositivos`, {
      token: token,
      plataforma: 'android'
    }).subscribe({
      next: () => console.log('Token enviado al backend'),
      error: (err) => console.error('Error al enviar token:', err)
    });
  }

  // Agregamos : Promise<void>
  async eliminarToken(): Promise<void> {
    if (!this.currentToken) return;
    this.http.delete(`${this.baseUrl}/dispositivos`, {
      body: { token: this.currentToken }
    }).subscribe({
      next: () => console.log('Token eliminado del backend'),
      error: (err) => console.error('Error al eliminar token:', err)
    });
    this.currentToken = null;
  }
}