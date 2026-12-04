
import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  inject
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import {
  ClienteApi,
  DetalleCliente,
  ClientesService
} from './services/clientes.service';

interface ClienteVista extends ClienteApi {
  nombreCompleto: string;
  iniciales: string;
}

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './clientes.component.html',
  styleUrls: ['./clientes.component.css']
})
export class ClientesComponent implements OnInit {

  private readonly clientesService = inject(ClientesService);

  @ViewChild('dialogPerfil')
  dialogPerfil!: ElementRef<HTMLDialogElement>;

  @ViewChild('dialogConfirmar')
  dialogConfirmar!: ElementRef<HTMLDialogElement>;

  vinculados: ClienteVista[] = [];

  busqueda = '';
  aviso = '';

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

  ngOnInit(): void {
    void this.cargarClientes();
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
    this.invitacionVisible = !this.invitacionVisible;

    if (this.invitacionVisible && !this.codigoInvitacion) {
      await this.obtenerCodigo();
    }
  }

  // Obtiene el código real del entrenador.
  async obtenerCodigo(): Promise<void> {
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

  // Interpreta los errores enviados por Express.
  private obtenerMensajeError(
    error: unknown,
    predeterminado: string
  ): string {

    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'No se pudo conectar con la API. Revisa que esté encendida.';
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

    return predeterminado;
  }
}
