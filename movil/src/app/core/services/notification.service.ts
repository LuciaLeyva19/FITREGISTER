import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { PushNotifications } from '@capacitor/push-notifications';

import { environment } from '../../../environments/environment';

const FCM_TOKEN_KEY = 'fcm_token';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private baseUrl = environment.apiUrl;
  
  private iniciado = false;

  async initPush(): Promise<void> {
    if (Capacitor.getPlatform() === 'web') return;
    if (this.iniciado) return; // Evita duplicar listeners

    const perm = await PushNotifications.requestPermissions();
    if (perm.receive !== 'granted') {
      console.warn('Permiso de notificaciones denegado');
      return;
    }

    // 1. Listeners ANTES de register()
    PushNotifications.addListener('registration', async (token) => {
      console.log('Token FCM:', token.value);
      await Preferences.set({ key: FCM_TOKEN_KEY, value: token.value });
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

    // 2. Register después de los listeners
    await PushNotifications.register();
    
    this.iniciado = true;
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

  async eliminarToken(): Promise<void> {
    const { value } = await Preferences.get({ key: FCM_TOKEN_KEY });
    if (!value) return;

    this.http.delete(`${this.baseUrl}/dispositivos`, {
      body: { token: value }
    }).subscribe({
      next: () => console.log('Token eliminado del backend'),
      error: (err) => console.error('Error al eliminar token:', err)
    });
    
    await Preferences.remove({ key: FCM_TOKEN_KEY });
  }
}