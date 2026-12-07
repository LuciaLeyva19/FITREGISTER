import { Component, OnInit, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { SessionService } from '../core/session.service';
import { SuscripcionesApiService, Suscripcion } from './services/suscripciones-api.service';

@Component({
  selector: 'app-plan-pro',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './plan-pro.component.html',
  styleUrls: ['./plan-pro.component.css']
})
export class PlanProComponent implements OnInit {

  private readonly api =
    inject(SuscripcionesApiService);

  private readonly session =
    inject(SessionService);

  suscripcion: Suscripcion | null = null;

  cargando = false;
  activando = false;
  conectado = navigator.onLine;

  mensajePro = '';

  ngOnInit(): void {
    void this.mostrarEstado();
  }

  get proActivo(): boolean {
    return this.suscripcion?.plan === 'PRO';
  }

  private sesionValida(token: string | null): boolean {
    return !!token &&
      token === this.session.getToken() &&
      this.session.puedeUsarModoOffline();
  }

  // Consultar el estado real de la suscripción.
  async mostrarEstado(): Promise<void> {

    const token = this.session.getToken();

    if (
      this.cargando ||
      this.activando ||
      !this.sesionValida(token)
    ) {
      return;
    }

    this.conectado = navigator.onLine;

    if (!this.conectado) {
      this.mensajePro =
        'Sin conexión. No se puede verificar tu plan actual.';
      return;
    }

    this.cargando = true;

    try {

      const suscripcion =
        await this.api.obtenerActual();

      if (!this.sesionValida(token)) {
        return;
      }

      this.suscripcion = suscripcion;

      this.mensajePro = this.proActivo
        ? 'Tu Plan Pro está activo.'
        : 'Actualmente tienes el Plan Free.';

    } catch (error) {

      if (this.sesionValida(token)) {
        this.mensajePro = this.obtenerMensajeError(
          error,
          'No se pudo consultar tu suscripción.'
        );
      }

    } finally {
      this.cargando = false;
    }
  }

  // Activar la prueba gratuita.
  async activarPro(): Promise<void> {

    const token = this.session.getToken();

    if (
      this.activando ||
      this.cargando ||
      !navigator.onLine ||
      !this.suscripcion?.puedeActivarPrueba ||
      !this.sesionValida(token)
    ) {
      return;
    }

    this.activando = true;

    let actualizar = false;

    try {

      const suscripcion =
        await this.api.activarPro();

      if (!this.sesionValida(token)) {
        return;
      }

      this.suscripcion = suscripcion;

      this.mensajePro =
        '¡Activaste correctamente tu prueba de Plan Pro!';

    } catch (error) {

      if (!this.sesionValida(token)) {
        return;
      }

      this.mensajePro = this.obtenerMensajeError(
        error,
        'No se pudo activar el Plan Pro.'
      );

      actualizar = true;

    } finally {
      this.activando = false;
    }

    if (actualizar && this.sesionValida(token)) {
      const aviso = this.mensajePro;

      await this.mostrarEstado();

      if (this.sesionValida(token)) {
        this.mensajePro = aviso;
      }
    }
  }

  private obtenerMensajeError(
    error: unknown,
    mensaje: string
  ): string {

    if (error instanceof HttpErrorResponse) {

      if (error.status === 0 || error.status === 504) {
        return 'No se pudo conectar con el servidor.';
      }

      if (error.status === 401) {
        return 'Tu sesión ha expirado.';
      }

      return error.error?.mensaje || mensaje;
    }

    return mensaje;
  }

  @HostListener('window:online')
  alConectarse(): void {
    this.conectado = true;
    void this.mostrarEstado();
  }

  @HostListener('window:offline')
  alDesconectarse(): void {
    this.conectado = false;

    this.mensajePro =
      'Sin conexión. La información puede estar desactualizada.';
  }

  @HostListener('document:visibilitychange')
  alCambiarVisibilidad(): void {

    if (document.visibilityState === 'visible') {
      void this.mostrarEstado();
    }
  }
}