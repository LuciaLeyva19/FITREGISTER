import {Component,ElementRef,HostListener,OnInit,OnDestroy,ViewChild,inject} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { SessionService } from '../core/session.service';
import {NotificacionesApiService,NotificacionApi,SolicitudApi} from './notificaciones-api.service';

@Component({
  selector: 'app-notificaciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './notificaciones.component.html',
  styleUrls: ['./notificaciones.component.css']
})
export class NotificacionesComponent
  implements OnInit, OnDestroy {

  private readonly api = inject(NotificacionesApiService);
  private readonly session = inject(SessionService);

  @ViewChild('dialogoNotificaciones')
  dialogoNotificaciones?: ElementRef<HTMLDialogElement>;

  @ViewChild('botonCampana')
  botonCampana?: ElementRef<HTMLButtonElement>;

  notificaciones: NotificacionApi[] = [];
  solicitudes: SolicitudApi[] = [];

  filtro: 'todas' | 'sin-leer' | 'solicitudes' = 'todas';

  filtroSolicitud:
    'todas' | 'pendiente' | 'atendida' | 'rechazada' = 'todas';

  respuestas: Record<number, string> = {};

  sinLeer = 0;
  aviso = '';
  cargando = false;
  procesando = false;
  conectado = navigator.onLine;

  private destruido = false;

  private temporizador:
    ReturnType<typeof setInterval> | null = null;

  // Inicializar las notificaciones.
  ngOnInit(): void {
    void this.actualizar();

    this.temporizador = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void this.actualizar();
      }
    }, 30000);
  }

  // Detener la actualización al cerrar sesión.
  ngOnDestroy(): void {
    this.destruido = true;

    if (this.temporizador !== null) {
      clearInterval(this.temporizador);
    }
  }

  private sesionValida(token: string | null): boolean {
    return !this.destruido &&
      !!token &&
      token === this.session.getToken() &&
      this.session.puedeUsarModoOffline();
  }

  // Consultar los datos reales.
  async actualizar(): Promise<void> {
    const token = this.session.getToken();

    this.conectado = navigator.onLine;

    if (!this.sesionValida(token)) {
      return;
    }

    if (!this.conectado) {
      this.aviso = 'Sin conexión. No se pueden actualizar los datos.';
      return;
    }

    if (this.cargando || this.procesando) {
      return;
    }

    this.cargando = true;

    try {
      const [notificaciones, solicitudes] = await Promise.all([
        this.api.listarNotificaciones(),
        this.api.listarSolicitudes()
      ]);

      if (!this.sesionValida(token)) {
        return;
      }

      this.notificaciones = notificaciones.notificaciones;
      this.sinLeer = notificaciones.noLeidas;
      this.solicitudes = solicitudes;
      this.aviso = '';

    } catch (error) {
      if (this.sesionValida(token)) {
        this.aviso = this.mensajeError(
          error,
          'No se pudieron actualizar las notificaciones.'
        );
      }
    } finally {
      this.cargando = false;
    }
  }

  // Filtrar notificaciones.
  get visibles(): NotificacionApi[] {
    return this.notificaciones.filter(item =>
      this.filtro === 'todas' || !item.leida
    );
  }

  // Filtrar solicitudes por estado.
  get solicitudesVisibles(): SolicitudApi[] {
    return this.solicitudes.filter(item =>
      this.filtroSolicitud === 'todas' ||
      item.estadoAtencion === this.filtroSolicitud
    );
  }

  get pendientes(): number {
    return this.solicitudes.filter(
      item => item.estadoAtencion === 'pendiente'
    ).length;
  }

  cambiarFiltro(
    filtro: 'todas' | 'sin-leer' | 'solicitudes'
  ): void {
    this.filtro = filtro;
  }

  // Abrir y cerrar el panel.
  abrirPanel(): void {
    const dialogo =
      this.dialogoNotificaciones?.nativeElement;

    if (dialogo && !dialogo.open) {
      dialogo.showModal();
    }

    void this.actualizar();
  }

  cerrarPanel(): void {
    this.dialogoNotificaciones?.nativeElement.close();
  }

  devolverFoco(): void {
    this.botonCampana?.nativeElement.focus();
  }

  // Marcar una notificación como leída.
  async marcarLeida(item: NotificacionApi): Promise<void> {
    const token = this.session.getToken();

    if (
      !navigator.onLine ||
      this.procesando ||
      this.cargando ||
      !this.sesionValida(token)
    ) {
      return;
    }

    this.procesando = true;

    try {
      await this.api.marcarLeida(item.id);

      if (this.sesionValida(token)) {
        item.leida = true;

        const solicitud = this.solicitudes.find(
          s => s.id === item.id
        );

        if (solicitud) {
          solicitud.leida = true;
        }

        this.sinLeer = Math.max(0, this.sinLeer - 1);
        this.aviso = '';
      }

    } catch (error) {
      if (this.sesionValida(token)) {
        this.aviso = this.mensajeError(
          error,
          'No se pudo marcar la notificación como leída.'
        );
      }
    } finally {
      this.procesando = false;
    }
  }

  // Marcar todas como leídas.
  async marcarTodasLeidas(): Promise<void> {
    const token = this.session.getToken();

    if (
      !navigator.onLine ||
      this.procesando ||
      this.cargando ||
      !this.sesionValida(token)
    ) {
      return;
    }

    this.procesando = true;

    try {
      await this.api.marcarTodasLeidas();

      if (this.sesionValida(token)) {
        this.notificaciones = this.notificaciones.map(
          item => ({ ...item, leida: true })
        );

        this.solicitudes = this.solicitudes.map(
          item => ({ ...item, leida: true })
        );

        this.sinLeer = 0;
        this.aviso = '';
      }

    } catch (error) {
      if (this.sesionValida(token)) {
        this.aviso = this.mensajeError(
          error,
          'No se pudieron marcar las notificaciones.'
        );
      }
    } finally {
      this.procesando = false;
    }
  }

  // Atender o rechazar una solicitud.
  async responder(
    item: SolicitudApi,
    estado: 'atendida' | 'rechazada'
  ): Promise<void> {
    const token = this.session.getToken();

    if (
      !navigator.onLine ||
      this.procesando ||
      this.cargando ||
      item.estadoAtencion !== 'pendiente' ||
      !this.sesionValida(token)
    ) {
      return;
    }

    const respuesta =
      (this.respuestas[item.id] ?? '').trim();

    if (respuesta.length > 1000) {
      this.aviso = 'La respuesta admite máximo 1000 caracteres.';
      return;
    }

    this.procesando = true;

    let mensaje = '';

    try {
      const actualizada = await this.api.responderSolicitud(
        item.id,
        estado,
        respuesta
      );

      if (!this.sesionValida(token)) {
        return;
      }

      this.solicitudes = this.solicitudes.map(solicitud =>
        solicitud.id === item.id
          ? actualizada
          : solicitud
      );

      this.notificaciones = this.notificaciones.map(
        notificacion =>
          notificacion.id === item.id
            ? {
                ...notificacion,
                leida: true,
                estadoAtencion: actualizada.estadoAtencion
              }
            : notificacion
      );

      if (!item.leida) {
        this.sinLeer = Math.max(0, this.sinLeer - 1);
      }

      delete this.respuestas[item.id];

      mensaje = estado === 'atendida'
        ? 'Solicitud atendida correctamente.'
        : 'Solicitud rechazada correctamente.';

    } catch (error) {

      mensaje = error instanceof HttpErrorResponse &&
        error.status === 409
          ? 'Esta solicitud ya fue respondida.'
          : this.mensajeError(
              error,
              'No se pudo responder la solicitud.'
            );

    } finally {
      this.procesando = false;
    }

    if (this.sesionValida(token)) {
      await this.actualizar();

      if (this.sesionValida(token)) {
        this.aviso = [mensaje, this.aviso]
          .filter(Boolean)
          .join(' ');
      }
    }
  }

  // Mostrar el nombre del tipo de solicitud.
  tituloSolicitud(tipo: string): string {
    const titulos: Record<string, string> = {
      solicitud_cambio_ejercicio: 'Cambio de ejercicio',
      solicitud_nueva_rutina: 'Nueva rutina',
      consulta: 'Consulta del cliente'
    };

    return titulos[tipo] ?? 'Solicitud del cliente';
  }

  private mensajeError(
    error: unknown,
    mensaje: string
  ): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0 || error.status === 504) {
        return 'No se pudo conectar con el servidor.';
      }

      if (error.status === 401) {
        return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
      }

      if (error.status === 404) {
        return 'La solicitud ya no está disponible.';
      }

      return error.error?.mensaje || mensaje;
    }

    return mensaje;
  }

  // Actualizar al recuperar la conexión.
  @HostListener('window:online')
  alConectarse(): void {
    this.conectado = true;
    void this.actualizar();
  }

  @HostListener('window:offline')
  alDesconectarse(): void {
    this.conectado = false;
    this.aviso = 'Sin conexión. Los datos pueden estar desactualizados.';
  }

  @HostListener('document:visibilitychange')
  alCambiarVisibilidad(): void {
    if (document.visibilityState === 'visible') {
      void this.actualizar();
    }
  }
}