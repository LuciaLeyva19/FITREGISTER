import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { App } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { AlertController } from '@ionic/angular';
import { Subject, firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { Rutina } from '../models/app.models';

const RUTINA_VISTA_KEY = 'fr_rutina_vista';
const INTERVALO_MS = 60_000;

// Avisa con una ventana emergente cuando el entrenador asigna una rutina nueva.
// Revisa la rutina activa al abrir la app, al volver a ella y cada minuto mientras está abierta;
// si su id es distinto al último que el cliente ya vio, muestra el aviso.
@Injectable({ providedIn: 'root' })
export class AvisoRutinaService {
  private http = inject(HttpClient);
  private alertas = inject(AlertController);
  private router = inject(Router);

  private temporizador: ReturnType<typeof setInterval> | null = null;
  private escucha: PluginListenerHandle | null = null;
  private revisando = false;

  // Avisa a las pantallas (Inicio, Rutina) que hay una rutina nueva para que se recarguen solas
  readonly rutinaNueva$ = new Subject<Rutina>();

  async iniciar(): Promise<void> {
    if (this.temporizador) return;

    this.revisar();
    this.temporizador = setInterval(() => this.revisar(), INTERVALO_MS);
    this.escucha = await App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) this.revisar();
    });
  }

  detener(): void {
    if (this.temporizador) clearInterval(this.temporizador);
    this.temporizador = null;
    this.escucha?.remove();
    this.escucha = null;
  }

  private async revisar(): Promise<void> {
    if (this.revisando) return;
    this.revisando = true;

    try {
      const { rutina } = await firstValueFrom(
        this.http.get<{ rutina: Rutina | null }>(`${environment.apiUrl}/rutinas/activa`),
      );
      if (!rutina) return;

      const vista = (await Preferences.get({ key: RUTINA_VISTA_KEY })).value;
      await Preferences.set({ key: RUTINA_VISTA_KEY, value: String(rutina.id) });

      // La primera vez (app recién instalada) solo se guarda, para no avisar de una rutina vieja
      if (vista !== null && vista !== String(rutina.id)) {
        this.rutinaNueva$.next(rutina);
        await this.mostrarAviso(rutina);
      }
    } catch {
      // Sin conexión o sesión vencida: se vuelve a intentar en la siguiente revisión
    } finally {
      this.revisando = false;
    }
  }

  private async mostrarAviso(rutina: Rutina): Promise<void> {
    const alerta = await this.alertas.create({
      header: '¡Nueva rutina!',
      message: `Tu entrenador te asignó la rutina "${rutina.nombre}".`,
      buttons: [
        { text: 'Después', role: 'cancel' },
        { text: 'Ver rutina', handler: () => { this.router.navigateByUrl('/tabs/rutina'); } },
      ],
    });
    await alerta.present();
  }
}
