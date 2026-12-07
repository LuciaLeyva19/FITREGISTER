import { Component, ElementRef, OnInit, ViewChild, inject, HostListener, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ClienteApi, DetalleCliente, ClientesService } from './services/clientes.service';
import { Router } from '@angular/router';
import { PlanesService } from '../rutinas/services/planes.service';
import { PlanSemanal } from '../rutinas/models/plan.model';
import { SincronizacionService } from '../core/sincronizacion.service';
import { CargandoComponent } from '../shared/components/cargando/cargando.component';
import { SuscripcionesApiService, Suscripcion } from '../plan-pro/services/suscripciones-api.service';
import { SessionService } from '../core/session.service';

interface ClienteVista extends ClienteApi {
  nombreCompleto: string;
  iniciales: string;
}

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [FormsModule, CargandoComponent],
  templateUrl: './clientes.component.html',
  styleUrls: ['./clientes.component.css']
})
export class ClientesComponent implements OnInit {

  private readonly clientesService = inject(ClientesService);
  private readonly router = inject(Router);
  private readonly planesService = inject(PlanesService);
  private readonly sincronizacionService = inject(SincronizacionService);
  private readonly suscripcionesApi = inject(SuscripcionesApiService);
  private readonly session = inject(SessionService);

  @ViewChild('dialogPerfil')
  dialogPerfil!: ElementRef<HTMLDialogElement>;

  @ViewChild('dialogConfirmar')
  dialogConfirmar!: ElementRef<HTMLDialogElement>;

  @ViewChild('dialogRutinas')
  dialogRutinas!: ElementRef<HTMLDialogElement>;

  vinculados: ClienteVista[] = [];

  busqueda = '';
  aviso = '';
  conectado = navigator.onLine;

  cargandoClientes = false;
  cargandoPerfil = false;
  procesandoInvitacion = false;
  procesandoEliminacion = false;

  invitacionVisible = false;
  codigoInvitacion = '';
  correoInvitacion = '';

  clienteActivo: ClienteVista | null = null;
  perfilActivo: DetalleCliente | null = null;
  avisoPerfil = '';

  pendienteEliminar: ClienteVista | null = null;

  clienteRutinas: ClienteVista | null = null;
  rutinasCliente: PlanSemanal[] = [];

  cargandoRutinas = false;
  archivandoRutina = false;

  avisoRutinas = '';
  rutinasPendientesIds = new Set<string>();
  errorEstadoRutinas = false;

  suscripcion: Suscripcion | null = null;

  consultandoSuscripcion = false;

  get limiteClientes(): number | null {
    return this.suscripcion?.limites.clientes.maximo ?? null;
  }

  get clientesUtilizados(): number {
    return this.suscripcion?.limites.clientes.usados
      ?? this.vinculados.length;
  }

  get limiteClientesAlcanzado(): boolean {
    return this.limiteClientes !== null &&
      this.clientesUtilizados >= this.limiteClientes;
  }

  get puedeInvitarCliente(): boolean {
    return this.conectado &&
      !this.consultandoSuscripcion &&
      this.suscripcion !== null &&
      !this.limiteClientesAlcanzado;
  }

  constructor() {

    effect(() => {

      this.planesService.actualizacion();
      const sincronizando =
        this.sincronizacionService.sincronizando();

      if (sincronizando) return;

      queueMicrotask(() => {

        if (
          this.clienteRutinas &&
          !this.cargandoRutinas &&
          !this.archivandoRutina
        ) {
          void this.actualizarRutinasLocales();
        }

      });

    });

  }

  ngOnInit(): void {
    void this.cargarClientes();
  }

  // Detectar cuando se recupera la conexión.
  @HostListener('window:online')
  async alRecuperarConexion(): Promise<void> {

    this.conectado = true;

    try {

      await this.sincronizacionService.sincronizar();

      if (this.clienteRutinas && !this.archivandoRutina) {
        await this.actualizarRutinasLocales();
      }

    } catch (error) {

      console.error(
        'No se pudo completar la sincronización:',
        error
      );

    }

    if (
      !this.cargandoClientes &&
      !this.procesandoInvitacion &&
      !this.procesandoEliminacion
    ) {
      await this.cargarClientes();
    }

  }

  // Detectar cuando se pierde la conexión.
  @HostListener('window:offline')
  alPerderConexion(): void {
    this.conectado = false;
  }

  async cargarSuscripcion(): Promise<void> {
    if (this.consultandoSuscripcion) return;
    this.suscripcion = null;
    const token = this.session.getToken();
    if (!navigator.onLine || !token) return;
    this.consultandoSuscripcion = true;
    try {
      const datos =
        await this.suscripcionesApi.obtenerActual();
      if (
        token === this.session.getToken() &&
        this.session.puedeUsarModoOffline()
      ) {
        this.suscripcion = datos;
        if (this.limiteClientesAlcanzado) {
          this.invitacionVisible = false;
          this.correoInvitacion = '';
        }
      }
    } catch (error) {

      console.error(
        'No se pudo consultar la suscripción:',
        error
      );

    } finally {
      this.consultandoSuscripcion = false;
    }
  }

  // Abrir las rutinas del cliente seleccionado.
  irARutinas(cliente: ClienteVista): void {
    void this.router.navigate(['/rutinas'], {
      queryParams: {
        cliente: cliente.id
      }
    });
  }

  // Convierte texto para buscar sin distinguir acentos.
  private normalizar(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es')
      .trim()
      .replace(/\s+/g, ' ');
  }

  // Convierte la respuesta de la API para mostrarla.
  private prepararCliente(cliente: ClienteApi): ClienteVista {
    const nombreCompleto = [
      cliente.nombre,
      cliente.apellidos
    ].filter(Boolean).join(' ').trim();

    const partes = nombreCompleto.split(/\s+/);

    const iniciales = partes.length > 1
      ? `${partes[0][0]}${partes[partes.length - 1][0]}`
      : nombreCompleto.slice(0, 2);

    return {
      ...cliente,
      nombreCompleto,
      iniciales: iniciales.toUpperCase()
    };
  }

  // Obtiene los clientes reales desde PostgreSQL.
  async cargarClientes(): Promise<void> {
    this.cargandoClientes = true;
    this.aviso = '';

    try {
      const clientes = await this.clientesService.listar();

      this.vinculados = clientes.map(
        cliente => this.prepararCliente(cliente)
      );

    } catch (error: unknown) {
      this.aviso = this.obtenerMensajeError(
        error,
        'No se pudo cargar la lista de clientes.'
      );

    } finally {
      this.cargandoClientes = false;
      await this.cargarSuscripcion();
    }
  }

  // Filtra los clientes que devolvió la API.
  get clientesFiltrados(): ClienteVista[] {
    const palabras = this.normalizar(this.busqueda)
      .split(' ')
      .filter(Boolean);

    return this.vinculados.filter(cliente => {
      const nombre = this.normalizar(
        cliente.nombreCompleto
      );

      return palabras.every(
        palabra => nombre.includes(palabra)
      );
    });
  }

  // Abre y cierra la sección de invitación.
  async mostrarInvitacion(): Promise<void> {
    if (!this.invitacionVisible && !this.puedeInvitarCliente) {
      return;
    }
    this.invitacionVisible = !this.invitacionVisible;

    if (this.invitacionVisible && !this.codigoInvitacion) {
      await this.obtenerCodigo();
    }
  }

  cerrarInvitacion(): void {
    this.invitacionVisible = false;
    this.correoInvitacion = '';
  }

  // Obtiene el código real del entrenador.
  async obtenerCodigo(): Promise<void> {
    if (!this.puedeInvitarCliente) {
      this.aviso =
        'No hay capacidad disponible o no se pudo verificar tu plan.';
      return;
    }
    if (
      this.procesandoInvitacion ||
      !this.requiereConexion()
    ) {
      return;
    }
    this.procesandoInvitacion = true;
    this.aviso = '';

    try {
      this.codigoInvitacion =
        await this.clientesService.obtenerCodigo();

    } catch (error: unknown) {
      this.aviso = this.obtenerMensajeError(
        error,
        'No se pudo obtener el código de invitación.'
      );

    } finally {
      this.procesandoInvitacion = false;
    }
  }

  // Genera un código nuevo desde la API.
  async regenerarCodigo(): Promise<void> {
    if (!this.puedeInvitarCliente) {
      this.aviso =
        'No hay capacidad disponible o no se pudo verificar tu plan.';
      return;
    }
    if (
      this.procesandoInvitacion ||
      !this.requiereConexion()
    ) {
      return;
    }
    this.procesandoInvitacion = true;
    this.aviso = '';

    try {
      this.codigoInvitacion =
        await this.clientesService.regenerarCodigo();

      this.aviso = 'Se generó un nuevo código de invitación.';

    } catch (error: unknown) {
      this.aviso = this.obtenerMensajeError(
        error,
        'No se pudo generar otro código.'
      );

    } finally {
      this.procesandoInvitacion = false;
    }
  }

  // Vincula a un cliente que ya tiene cuenta.
  async vincularPorCorreo(): Promise<void> {
    if (!this.puedeInvitarCliente) {
      this.aviso =
        'No hay capacidad disponible o no se pudo verificar tu plan.';
      return;
    }
    if (
      this.procesandoInvitacion ||
      !this.requiereConexion()
    ) {
      return;
    }
    const correo = this.correoInvitacion
      .trim()
      .toLowerCase();

    if (!correo) {
      this.aviso = 'Escribe el correo del cliente.';
      return;
    }

    this.procesandoInvitacion = true;
    this.aviso = '';

    try {
      const cliente =
        await this.clientesService.vincularPorCorreo(correo);

      this.correoInvitacion = '';

      await this.cargarClientes();

      this.aviso =
        `${cliente.nombre} ${cliente.apellidos} se vinculó correctamente.`;

    } catch (error: unknown) {
      this.aviso = this.obtenerMensajeError(
        error,
        'No se pudo vincular al cliente.'
      );

    } finally {
      this.procesandoInvitacion = false;
    }
  }

  // Consulta el perfil real del cliente.
  async abrirPerfil(cliente: ClienteVista): Promise<void> {
    this.clienteActivo = cliente;
    this.perfilActivo = null;
    this.avisoPerfil = '';
    this.cargandoPerfil = true;

    this.dialogPerfil.nativeElement.showModal();

    try {
      const perfil =
        await this.clientesService.obtenerDetalle(cliente.id);

      if (this.clienteActivo?.id === cliente.id) {

        this.perfilActivo = perfil;

        if (perfil.desdeCache) {

          this.avisoPerfil =
            'Estás consultando información guardada anteriormente.';

          if (perfil.actualizadoEnCache) {

            const fecha = new Date(
              perfil.actualizadoEnCache
            ).toLocaleString('es-MX');

            this.avisoPerfil +=
              ` Última actualización: ${fecha}.`;

          }

        }

      }

    } catch (error: unknown) {
      this.avisoPerfil = this.obtenerMensajeError(
        error,
        'No se pudo cargar el perfil del cliente.'
      );

    } finally {
      this.cargandoPerfil = false;
    }
  }

  cerrarPerfil(): void {
    this.dialogPerfil.nativeElement.close();
    this.clienteActivo = null;
    this.perfilActivo = null;
  }

  // Muestra un texto cuando falta información.
  valorPerfil(valor: string | null | undefined): string {
    return valor?.trim() || 'Información no proporcionada';
  }

  // Abre la confirmación antes de desvincular.
  pedirEliminar(cliente: ClienteVista): void {

    if (
      this.procesandoEliminacion ||
      !this.requiereConexion()
    ) {
      return;
    }

    this.pendienteEliminar = cliente;
    this.dialogConfirmar.nativeElement.showModal();
  }

  get textoConfirmacion(): string {
    if (!this.pendienteEliminar) {
      return '';
    }

    return (
      `¿Quieres desvincular a ${this.pendienteEliminar.nombreCompleto}? ` +
      'El vínculo dejará de estar activo, pero el historial se conservará.'
    );
  }

  cancelarEliminar(): void {
    if (this.procesandoEliminacion) {
      return;
    }

    this.dialogConfirmar.nativeElement.close();
    this.pendienteEliminar = null;
  }

  // Desvincula realmente al cliente en la API.
  async confirmarEliminar(): Promise<void> {
    const cliente = this.pendienteEliminar;

    if (!cliente || this.procesandoEliminacion) {
      return;
    }

    if (!navigator.onLine) {
      this.cancelarEliminar();

      this.aviso =
        'Necesitas conexión a internet para desvincular al cliente.';

      return;
    }

    this.procesandoEliminacion = true;
    this.aviso = '';

    try {
      await this.clientesService.desvincular(cliente.id);

      this.dialogConfirmar.nativeElement.close();
      this.pendienteEliminar = null;

      await this.cargarClientes();

      this.aviso =
        `${cliente.nombreCompleto} fue desvinculado correctamente.`;

    } catch (error: unknown) {
      this.aviso = this.obtenerMensajeError(
        error,
        'No se pudo desvincular al cliente.'
      );

    } finally {
      this.procesandoEliminacion = false;
    }
  }

  async abrirRutinas(cliente: ClienteVista): Promise<void> {
    if (this.cargandoRutinas || this.archivandoRutina) {
      return;
    }

    this.clienteRutinas = cliente;
    this.rutinasCliente = [];
    this.rutinasPendientesIds = new Set();
    this.errorEstadoRutinas = false;
    this.avisoRutinas = '';

    this.dialogRutinas.nativeElement.showModal();

    await this.cargarRutinasCliente();
  }

  private async cargarRutinasCliente(): Promise<void> {

    const clienteId = this.clienteRutinas?.id;

    if (clienteId === undefined) return;

    this.cargandoRutinas = true;
    this.errorEstadoRutinas = false;
    this.avisoRutinas = '';

    try {

      if (navigator.onLine) {
        try {
          await this.planesService.consultarRutinasRemotas(
            String(clienteId)
          );
        } catch (error) {
          console.error(error);

          this.avisoRutinas =
            'No se pudieron actualizar las rutinas. ' +
            'Se mostrarán las disponibles en este dispositivo.';
        }
      }

      const planes = await this.planesService.listar(
        String(clienteId)
      );

      this.rutinasCliente = planes;

      try {
        const pendientes =
          await this.planesService.planesPendientes(
            String(clienteId)
          );

        this.rutinasPendientesIds = new Set(pendientes);

      } catch (error) {
        console.error(error);
        this.errorEstadoRutinas = true;
      }

    } catch (error) {
      this.avisoRutinas = this.obtenerMensajeError(
        error,
        'No se pudieron consultar las rutinas del cliente.'
      );

    } finally {
      this.cargandoRutinas = false;
    }
  }

  private async actualizarRutinasLocales(): Promise<void> {

    const clienteId = this.clienteRutinas?.id;

    if (clienteId === undefined) return;

    try {

      const planes = await this.planesService.listar(
        String(clienteId)
      );

      const pendientes =
        await this.planesService.planesPendientes(
          String(clienteId)
        );

      if (this.clienteRutinas?.id !== clienteId) {
        return;
      }

      this.rutinasCliente = planes;

      this.rutinasPendientesIds = new Set(pendientes);

      this.errorEstadoRutinas = false;

    } catch (error) {

      console.error(
        'No se pudo actualizar el estado de las rutinas:',
        error
      );

      if (this.clienteRutinas?.id === clienteId) {
        this.errorEstadoRutinas = true;
      }

    }

  }

  cerrarRutinas(): void {

    if (this.cargandoRutinas || this.archivandoRutina) {
      return;
    }

    this.dialogRutinas.nativeElement.close();

    this.clienteRutinas = null;
    this.rutinasCliente = [];
    this.rutinasPendientesIds = new Set();
    this.errorEstadoRutinas = false;
    this.avisoRutinas = '';
  }

  abrirRutinaEnEditor(plan: PlanSemanal): void {

    const clienteId = this.clienteRutinas?.id;

    if (
      clienteId === undefined ||
      this.cargandoRutinas ||
      this.archivandoRutina
    ) {
      return;
    }

    this.cerrarRutinas();

    void this.router.navigate(['/rutinas'], {
      queryParams: {
        cliente: clienteId,
        plan: plan.id
      }
    });
  }

  async archivarRutinaCliente(
    plan: PlanSemanal
  ): Promise<void> {

    const clienteId = this.clienteRutinas?.id;

    if (
      clienteId === undefined ||
      this.archivandoRutina ||
      this.cargandoRutinas
    ) {
      return;
    }

    const confirmado = confirm(
      `¿Quieres archivar «${plan.nombre}»? ` +
      'El historial de entrenamiento se conservará.'
    );

    if (!confirmado) return;

    this.archivandoRutina = true;
    this.avisoRutinas = '';

    try {

      if (navigator.onLine) {
        await this.sincronizacionService.sincronizar();
      }

      const planId = await this.planesService.resolverIdPlan(
        String(clienteId),
        plan.id
      );

      await this.planesService.eliminar(
        String(clienteId),
        planId
      );

      if (navigator.onLine) {
        try {
          await this.sincronizacionService.sincronizar();
        } catch (error) {
          console.error(error);
        }
      }

      await this.cargarRutinasCliente();

      const avisoAnterior = this.avisoRutinas;

      this.avisoRutinas =
        'Rutina retirada de la lista. ' +
        'Los cambios pendientes se sincronizarán automáticamente.';

      if (avisoAnterior) {
        this.avisoRutinas += ' ' + avisoAnterior;
      }

    } catch (error) {

      this.avisoRutinas = this.obtenerMensajeError(
        error,
        'No se pudo completar el archivado de la rutina.'
      );

    } finally {
      this.archivandoRutina = false;
    }
  }

  // Comprobar si la operación requiere internet.
  private requiereConexion(): boolean {

    if (navigator.onLine) {
      return true;
    }

    this.aviso =
      'Necesitas conexión a internet para realizar esta acción.';

    return false;
  }

  // Interpreta los errores enviados por Express.
  private obtenerMensajeError(
    error: unknown,
    predeterminado: string
  ): string {

    if (error instanceof HttpErrorResponse) {
      if (error.status === 0 || error.status === 504) {
        return navigator.onLine
          ? 'No se pudo conectar con el servidor. Inténtalo nuevamente.'
          : 'No tienes conexión a internet.';
      }

      if (error.status === 401) {
        return 'Tu sesión no es válida. Inicia sesión nuevamente.';
      }

      if (error.status === 403) {
        return 'No tienes permiso para realizar esta acción.';
      }

      const mensaje = error.error?.mensaje;

      if (typeof mensaje === 'string' && mensaje.trim()) {
        return mensaje;
      }
    }

    if (error instanceof Error) {

      if (
        error.message.startsWith(
          'Este perfil aún no está disponible sin conexión.'
        )
      ) {
        return error.message;
      }

    }

    return predeterminado;
  }
}
