import { Injectable, inject, signal } from '@angular/core';
import { SessionService } from './session.service';
import { EjerciciosService } from '../rutinas/services/ejercicios.service';
import { PlanesService } from '../rutinas/services/planes.service';

@Injectable({
  providedIn: 'root'
})
export class SincronizacionService {

  private readonly sessionService = inject(SessionService);
  private readonly ejerciciosService = inject(EjerciciosService);
  private readonly planesService = inject(PlanesService);

  private proceso: Promise<void> | null = null;

  private readonly _sincronizando = signal(false);
  readonly sincronizando = this._sincronizando.asReadonly();

  async sincronizar(): Promise<void> {

    if (
      !navigator.onLine ||
      !this.sessionService.puedeUsarModoOffline()
    ) {
      return;
    }

    // Esperar el proceso existente si ya hay uno activo.
    if (this.proceso) {
      return this.proceso;
    }

    const propietarioId = this.sessionService.getEntrenadorId();
    const token = this.sessionService.getToken();

    this._sincronizando.set(true);

    this.proceso = this.ejecutar(
      propietarioId,
      token
    );

    try {
      await this.proceso;
    } finally {
      this.proceso = null;
      this._sincronizando.set(false);
    }
  }

  private async ejecutar(
    propietarioId: number | null,
    token: string | null
  ): Promise<void> {

    // Sincronizar primero los ejercicios.
    await this.ejerciciosService.sincronizarPendientes();

    // Verificar que la conexión y la sesión sigan vigentes.
    if (
      !navigator.onLine ||
      this.sessionService.getEntrenadorId() !== propietarioId ||
      this.sessionService.getToken() !== token ||
      !this.sessionService.puedeUsarModoOffline()
    ) {
      return;
    }

    // Sincronizar después las rutinas.
    await this.planesService.sincronizarPendientes();
  }
}