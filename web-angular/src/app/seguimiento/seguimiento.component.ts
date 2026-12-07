import { Component, HostListener, OnInit, OnDestroy, ElementRef, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ClientePlan, PlanSemanal, DiaSemana } from '../rutinas/models/plan.model';
import { PlanesService } from '../rutinas/services/planes.service';
import { ClientesService } from '../clientes/services/clientes.service';
import { SincronizacionService } from '../core/sincronizacion.service';
import { SeguimientoService } from './services/seguimiento.service';
import { SesionHistorialApi, TipoPlanApi, RegistroSerieApi } from './models/sesion-api.model';
import { CargandoComponent } from '../shared/components/cargando/cargando.component';

type EstadoSeguimiento =
  | 'completada'
  | 'no-entreno'
  | 'pendiente'
  | 'sin-registro'
  | 'descanso'
  | 'sin-programacion'
  | 'sugerida'
  | 'sin-datos';

interface DiaSeguimiento {
  clave: string;
  fecha: Date;
  fechaTexto: string;
  rutinaNombre: string | null;
  estado: EstadoSeguimiento;
  estadoTexto: string;
  esHoy: boolean;
  sesiones: SesionHistorialApi[];
}

interface PeriodoPlan {
  inicio: string;
  fin: string;
  anterior: boolean;
}

interface EjercicioEntrenamiento {
  clave: string;
  nombre: string;
  series: RegistroSerieApi[];
}

@Component({
  selector: 'app-seguimiento',
  standalone: true,
  imports: [CommonModule,FormsModule, CargandoComponent],
  templateUrl: './seguimiento.component.html',
  styleUrls: ['./seguimiento.component.css']
})
export class SeguimientoComponent
  implements OnInit, OnDestroy {


  // SERVICIOS

  private readonly route = inject(ActivatedRoute);

  private readonly planesService =
    inject(PlanesService);

  private readonly clientesService =
    inject(ClientesService);

  private readonly sincronizacionService =
    inject(SincronizacionService);

  private readonly seguimientoService =
    inject(SeguimientoService);

  // ESTADO GENERAL

  clientes: ClientePlan[] = [];

  cargandoClientes = false;
  conectado = navigator.onLine;

  private actualizandoDatos = false;
  private destruido = false;

  // HISTORIAL DE ENTRENAMIENTOS

  sesionesSemana: SesionHistorialApi[] = [];

  tipoPlan: TipoPlanApi | null = null;
  historialDesde: string | null = null;

  cargandoHistorial = false;
  historialDisponible = false;
  historialLocal = false;

  errorHistorial = '';

  private versionHistorial = 0;

  // VENTANA DE DETALLE DEL ENTRENAMIENTO

  @ViewChild('dialogEntrenamiento')
  dialogEntrenamiento!: ElementRef<HTMLDialogElement>;

  diaEntrenamiento: DiaSeguimiento | null = null;

  // DÍAS Y ESTADOS

  readonly diasSemana: DiaSemana[] = [
    'lunes',
    'martes',
    'miercoles',
    'jueves',
    'viernes',
    'sabado',
    'domingo'
  ];

  readonly nombresEstados: Record<
    EstadoSeguimiento,
    string
  > = {
      completada: 'Completada',
      'no-entreno': 'No entrenó',
      pendiente: 'Pendiente',
      'sin-registro': 'Sin registro',
      descanso: 'Descanso',
      'sin-programacion': 'Sin programación',
      sugerida: 'Sesión sugerida',
      'sin-datos': 'Sin datos disponibles'
    };

  private readonly formatoDia =
    new Intl.DateTimeFormat('es-MX', {
      weekday: 'short',
      day: 'numeric'
    });

  private readonly formatoFecha =
    new Intl.DateTimeFormat('es-MX', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

  // ESTADO DEL COMPONENTE

  busquedaCliente = '';

  clienteSeleccionado: ClientePlan | null = null;

  resultadosVisibles = false;

  planes: PlanSemanal[] = [];

  planIdSeleccionado = '';

  aviso =
    'Busca y selecciona un cliente para ver su calendario.';

  vistaVisible = false;

  inicioSemana = this.lunesDe(this.hoyLocal());

  diasCalendario: DiaSeguimiento[] = [];

  rangoSemana = '';
  periodoTexto = '';
  porcentajeSemana = '—';
  resumenSemana = '';

  cargandoPlanes = false;

  private versionCarga = 0;

  // INICIALIZACIÓN

  async ngOnInit(): Promise<void> {

    this.cargandoClientes = true;

    try {

      const clientesApi =
        await this.clientesService.listar();

      if (this.destruido) return;

      this.clientes = clientesApi.map(cliente => ({
        id: String(cliente.id),
        nombre: `${cliente.nombre} ${cliente.apellidos}`.trim()
      }));

      const clienteId =
        this.route.snapshot.queryParamMap.get('cliente');

      if (!clienteId) return;

      const inicial = this.clientes.find(
        cliente => cliente.id === clienteId
      );

      if (inicial) {

        await this.seleccionarCliente(inicial);

      } else {

        this.limpiarSeleccion(
          'El cliente del enlace no está disponible.'
        );
      }

    } catch (error) {

      console.error(error);

      if (!this.destruido) {

        this.aviso =
          'No se pudieron consultar los clientes vinculados.';
      }

    } finally {

      this.cargandoClientes = false;
    }
  }

  ngOnDestroy(): void {

    this.destruido = true;

    this.versionCarga++;
    this.versionHistorial++;
  }

  // UTILIDADES DE FECHAS

  private hoyLocal(): Date {

    const fecha = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Hermosillo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());

    return this.fechaLocal(fecha);
  }

  private sumarDias(
    fecha: Date,
    cantidad: number
  ): Date {

    const resultado = new Date(fecha);

    resultado.setHours(12, 0, 0, 0);

    resultado.setDate(
      resultado.getDate() + cantidad
    );

    return resultado;
  }

  private lunesDe(fecha: Date): Date {

    return this.sumarDias(
      fecha,
      -((fecha.getDay() + 6) % 7)
    );
  }

  private claveFecha(fecha: Date): string {

    const anio = fecha.getFullYear();

    const mes = String(
      fecha.getMonth() + 1
    ).padStart(2, '0');

    const dia = String(
      fecha.getDate()
    ).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
  }

  private fechaValida(valor: string): boolean {

    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return false;
    }

    const [anio, mes, dia] = valor
      .split('-')
      .map(Number);

    if (anio < 1000 || anio > 9999) {
      return false;
    }

    const fecha = new Date(
      anio,
      mes - 1,
      dia,
      12
    );

    return (
      fecha.getFullYear() === anio &&
      fecha.getMonth() === mes - 1 &&
      fecha.getDate() === dia
    );
  }

  private fechaLocal(valor: string): Date {

    const [anio, mes, dia] = valor
      .split('-')
      .map(Number);

    return new Date(
      anio,
      mes - 1,
      dia,
      12
    );
  }

  private normalizar(texto: string): string {

    return texto
      .trim()
      .toLocaleLowerCase('es-MX')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  // CLIENTES VINCULADOS

  get clientesVinculados(): ClientePlan[] {

    return this.clientes;
  }

  get resultadosClientes(): ClientePlan[] {

    if (
      !this.resultadosVisibles ||
      this.clienteSeleccionado
    ) {
      return [];
    }

    const consulta = this.normalizar(
      this.busquedaCliente
    );

    if (!consulta) {
      return [];
    }

    return this.clientesVinculados
      .filter(cliente =>
        this.normalizar(cliente.nombre).includes(
          consulta
        )
      )
      .slice(0, 8);
  }

  get mensajeResultados(): string {

    return this.clientesVinculados.length
      ? 'No hay clientes vinculados con ese nombre.'
      : 'Aún no tienes clientes vinculados.';
  }

  private limpiarHistorial(): void {
    this.cerrarEntrenamiento();
    this.versionHistorial++;

    this.sesionesSemana = [];

    this.historialDisponible = false;
    this.historialLocal = false;
    this.cargandoHistorial = false;

    this.tipoPlan = null;
    this.historialDesde = null;

    this.errorHistorial = '';

    this.porcentajeSemana = '—';
    this.resumenSemana = '';
  }

  cambiarBusquedaCliente(): void {

    this.versionCarga++;

    this.limpiarHistorial();

    this.clienteSeleccionado = null;

    this.planes = [];
    this.planIdSeleccionado = '';

    this.vistaVisible = false;
    this.cargandoPlanes = false;

    this.diasCalendario = [];
    this.periodoTexto = '';

    this.resultadosVisibles =
      Boolean(this.busquedaCliente.trim());

    this.aviso =
      'Busca y selecciona un cliente para ver su calendario.';
  }

  mostrarResultados(): void {

    if (
      !this.clienteSeleccionado &&
      this.busquedaCliente.trim()
    ) {

      this.resultadosVisibles = true;
    }
  }

  cerrarResultados(): void {

    this.resultadosVisibles = false;
  }

  manejarTeclaBuscador(
    evento: KeyboardEvent
  ): void {

    if (evento.key === 'Escape') {

      this.cerrarResultados();
    }
  }

  @HostListener('document:click', ['$event'])
  alHacerClickDocumento(
    evento: MouseEvent
  ): void {

    const objetivo = evento.target;

    if (
      objetivo instanceof Element &&
      !objetivo.closest('.buscador-cliente')
    ) {

      this.cerrarResultados();
    }
  }

  private limpiarSeleccion(texto: string): void {

    this.versionCarga++;

    this.limpiarHistorial();

    this.clienteSeleccionado = null;

    this.busquedaCliente = '';

    this.planes = [];
    this.planIdSeleccionado = '';

    this.vistaVisible = false;
    this.cargandoPlanes = false;

    this.diasCalendario = [];
    this.periodoTexto = '';

    this.cerrarResultados();

    this.aviso = texto;
  }

  private validarClienteActual(): boolean {

    if (!this.clienteSeleccionado) {
      return false;
    }

    const disponible = this.clientesVinculados.some(
      cliente =>
        cliente.id === this.clienteSeleccionado?.id
    );

    if (disponible) {
      return true;
    }

    const nombre = this.clienteSeleccionado.nombre;

    this.limpiarSeleccion(
      `${nombre} ya no está vinculado. Selecciona otro cliente.`
    );

    return false;
  }

  private revisarVinculacion(): void {

    if (this.clienteSeleccionado) {

      this.validarClienteActual();
    }
  }

  async seleccionarCliente(
    seleccionado: ClientePlan
  ): Promise<void> {

    const disponible = this.clientesVinculados.find(
      cliente => cliente.id === seleccionado.id
    );

    if (!disponible) {

      this.limpiarSeleccion(
        'Ese cliente ya no está vinculado.'
      );

      return;
    }

    this.limpiarHistorial();

    this.clienteSeleccionado = disponible;

    this.busquedaCliente = disponible.nombre;

    this.cerrarResultados();

    await this.cargarPlanes(true);
  }

  // PLANES SEMANALES

  get planSeleccionado(): PlanSemanal | null {

    return this.planes.find(
      plan =>
        String(plan.id) === this.planIdSeleccionado
    ) ?? null;
  }

  private obtenerPeriodo(
    plan: PlanSemanal
  ): PeriodoPlan {

    const tieneInicio = Boolean(plan.fechaInicio);
    const tieneFin = Boolean(plan.fechaFin);

    if (tieneInicio || tieneFin) {

      if (
        !this.fechaValida(plan.fechaInicio) ||
        (tieneFin && !this.fechaValida(plan.fechaFin)) ||
        (tieneFin && plan.fechaInicio > plan.fechaFin)
      ) {

        throw new Error(
          'Este plan tiene un periodo inválido. Corrígelo en Rutinas.'
        );
      }

      return {
        inicio: plan.fechaInicio,
        fin: plan.fechaFin || '',
        anterior: false
      };
    }

    const creacion = plan.creadoEn
      ? new Date(plan.creadoEn)
      : null;

    return {

      inicio:
        creacion &&
          !Number.isNaN(creacion.getTime())
          ? this.claveFecha(creacion)
          : '',

      fin: '',
      anterior: true
    };
  }

  private ubicarSemanaDelPlan(): void {

    const plan = this.planSeleccionado;

    if (!plan) return;

    try {

      const periodo = this.obtenerPeriodo(plan);

      const hoy = this.claveFecha(
        this.hoyLocal()
      );

      let referencia = hoy;

      if (
        periodo.inicio &&
        hoy < periodo.inicio
      ) {

        referencia = periodo.inicio;

      } else if (
        periodo.fin &&
        hoy > periodo.fin
      ) {

        referencia = periodo.fin;
      }

      this.inicioSemana = this.lunesDe(
        this.fechaLocal(referencia)
      );

    } catch {

      this.inicioSemana = this.lunesDe(
        this.hoyLocal()
      );
    }
  }

  async cargarPlanes(
    reubicar = false
  ): Promise<void> {

    if (this.destruido) return;

    const cliente = this.clienteSeleccionado;

    const anterior = this.planIdSeleccionado;

    const version = ++this.versionCarga;

    this.limpiarHistorial();

    this.planes = [];
    this.vistaVisible = false;
    this.cargandoPlanes = true;

    this.diasCalendario = [];

    if (!cliente) {

      this.planIdSeleccionado = '';

      this.aviso =
        'Busca y selecciona un cliente para ver su calendario.';

      this.cargandoPlanes = false;

      return;
    }

    if (!this.validarClienteActual()) {

      this.cargandoPlanes = false;

      return;
    }

    const consultaVigente = () =>

      !this.destruido &&
      version === this.versionCarga &&
      this.clienteSeleccionado?.id === cliente.id;

    try {

      // Actualizar las rutinas confirmadas.

      if (navigator.onLine) {

        try {

          await this.planesService
            .consultarRutinasRemotas(cliente.id);

        } catch (error) {

          console.error(
            'No se pudieron actualizar las rutinas:',
            error
          );
        }
      }

      if (!consultaVigente()) return;

      const planes = await this.planesService
        .listarConfirmados(cliente.id);

      if (!consultaVigente()) return;

      this.planes = planes;

      if (!planes.length) {

        this.planIdSeleccionado = '';

        this.aviso =
          `${cliente.nombre} todavía no tiene un plan semanal asignado.`;

        return;
      }

      const conservaPlan = planes.some(
        plan => String(plan.id) === anterior
      );

      this.planIdSeleccionado = conservaPlan
        ? anterior
        : String(planes[0].id);

      if (reubicar || !conservaPlan) {

        this.ubicarSemanaDelPlan();
      }

      this.actualizarSemana();

    } catch (error) {

      if (consultaVigente()) {

        console.error(error);

        this.aviso =
          'No se pudieron leer los planes guardados.';
      }

    } finally {

      if (version === this.versionCarga) {

        this.cargandoPlanes = false;
      }
    }
  }

  cambiarPlan(): void {

    this.ubicarSemanaDelPlan();

    this.actualizarSemana();
  }

  // HISTORIAL REAL

  private async consultarHistorialSemana(): Promise<void> {

    this.limpiarHistorial();

    const version = this.versionHistorial;

    const cliente = this.clienteSeleccionado;
    const plan = this.planSeleccionado;

    if (!cliente || !plan || this.destruido) {

      return;
    }

    const clienteId = Number(cliente.id);

    const rutinaId = Number(
      plan.id.replace('api:', '')
    );

    const desde = this.claveFecha(
      this.inicioSemana
    );

    const hasta = this.claveFecha(
      this.sumarDias(this.inicioSemana, 6)
    );

    const consultaVigente = () =>

      !this.destruido &&
      version === this.versionHistorial &&
      this.clienteSeleccionado?.id === cliente.id &&
      this.planSeleccionado?.id === plan.id &&
      this.claveFecha(this.inicioSemana) === desde;

    this.cargandoHistorial = true;

    try {

      const respuesta =
        await this.seguimientoService.consultarHistorial(
          clienteId,
          desde,
          hasta
        );

      if (!consultaVigente()) return;

      this.tipoPlan = respuesta.plan;

      this.historialDesde = respuesta.historialDesde;

      this.historialLocal = respuesta.desdeCache;

      this.sesionesSemana = respuesta.sesiones.filter(
        sesion =>
          sesion.rutina.id === rutinaId &&
          sesion.fecha >= desde &&
          sesion.fecha <= hasta
      );

      this.historialDisponible = true;

    } catch (error) {

      if (!consultaVigente()) return;

      console.error(
        'No se pudo consultar el historial:',
        error
      );

      this.errorHistorial = navigator.onLine

        ? 'No se pudieron consultar los entrenamientos del cliente.'

        : 'No hay historial disponible sin conexión para esta semana.';

    } finally {

      if (consultaVigente()) {

        this.cargandoHistorial = false;

        this.mostrarSemana();
      }
    }
  }

  private actualizarSemana(): void {

    if (this.destruido) return;

    void this.consultarHistorialSemana();

    this.mostrarSemana();
  }

  // CALENDARIO DE CUMPLIMIENTO

  mostrarSemana(): void {

    if (
      this.destruido ||
      !this.validarClienteActual()
    ) {

      return;
    }

    const plan = this.planSeleccionado;

    if (!plan) {

      this.vistaVisible = false;

      return;
    }

    let periodo: PeriodoPlan;

    try {

      periodo = this.obtenerPeriodo(plan);

      if (!Array.isArray(plan.dias)) {

        throw new Error(
          'Este plan no tiene días válidos.'
        );
      }

    } catch (error) {

      this.vistaVisible = false;

      this.aviso = error instanceof Error

        ? error.message

        : 'No se pudo mostrar el calendario.';

      return;
    }

    const fechaHoy = this.claveFecha(
      this.hoyLocal()
    );

    const lunes = this.claveFecha(
      this.inicioSemana
    );

    const domingo = this.sumarDias(
      this.inicioSemana,
      6
    );

    const tarjetas: DiaSeguimiento[] = [];

    const diasProgramados = new Set<DiaSemana>();

    for (
      const [indice, dia] of this.diasSemana.entries()
    ) {

      const fecha = this.sumarDias(
        this.inicioSemana,
        indice
      );

      const clave = this.claveFecha(fecha);

      const vigente =

        (!periodo.inicio || clave >= periodo.inicio) &&

        (!periodo.fin || clave <= periodo.fin);

      const rutina = vigente

        ? plan.dias.find(item => item.dia === dia)

        : null;

      if (rutina) {

        diasProgramados.add(dia);
      }

      const sesionesDia = this.historialDisponible

        ? this.sesionesSemana.filter(
          sesion =>
            sesion.fecha === clave &&
            sesion.estado === 'completada'
        )

        : [];

      const nombres = sesionesDia.map(
        sesion =>
          sesion.dia?.nombre ?? sesion.rutina.nombre
      );

      let estado: EstadoSeguimiento = !vigente

        ? 'sin-programacion'

        : rutina

          ? 'sugerida'

          : 'sin-datos';

      if (sesionesDia.length > 0) {

        estado = 'completada';

      } else if (
        vigente &&
        this.historialDisponible &&
        (!this.historialDesde ||
          clave >= this.historialDesde)
      ) {

        estado = rutina
          ? 'sugerida'
          : 'sin-registro';
      }

      tarjetas.push({

        clave,

        fecha,

        fechaTexto:
          this.formatoDia.format(fecha),

        rutinaNombre: nombres.length

          ? nombres.join(' · ')

          : rutina?.nombre ?? null,

        estado,

        estadoTexto:
          this.nombresEstados[estado],

        esHoy: clave === fechaHoy,

        sesiones: sesionesDia
      });
    }

    this.diasCalendario = tarjetas;

    this.aviso = '';

    // Mostrar el periodo del plan.

    if (periodo.anterior) {

      this.periodoTexto =
        'Plan anterior sin periodo definido.';

    } else if (!periodo.fin) {

      this.periodoTexto =
        `Periodo del plan: desde el ${this.formatoFecha.format(
          this.fechaLocal(periodo.inicio)
        )}.`;

    } else {

      this.periodoTexto =
        `Periodo del plan: del ${this.formatoFecha.format(
          this.fechaLocal(periodo.inicio)
        )} al ${this.formatoFecha.format(
          this.fechaLocal(periodo.fin)
        )
        }.`;
    }

    this.rangoSemana = this.formatoFecha.formatRange(
      this.inicioSemana,
      domingo
    );

    this.porcentajeSemana = '—';

    // ESTADOS DEL HISTORIAL

    if (this.cargandoHistorial) {

      this.resumenSemana =
        'Consultando entrenamientos registrados…';

    } else if (this.errorHistorial) {

      this.resumenSemana = this.errorHistorial;

    } else if (!this.historialDisponible) {

      this.resumenSemana =
        'El historial de entrenamientos no está disponible.';

    } else if (
      this.historialDesde &&
      lunes < this.historialDesde
    ) {

      this.resumenSemana = this.historialLocal

        ? 'El historial offline está limitado a los últimos 30 días.'

        : 'Tu plan Free limita el historial a los últimos 30 días.';

    } else if (diasProgramados.size === 0) {

      this.resumenSemana =
        'No hay sesiones programadas durante esta semana.';

    } else if (lunes > fechaHoy) {

      this.resumenSemana =
        'Esta semana de entrenamiento todavía no comienza.';

    } else {

      // Evitar contar dos veces la misma sesión sugerida.

      const diasCompletados = new Set<DiaSemana>();

      for (const sesion of this.sesionesSemana) {

        if (
          sesion.estado === 'completada' &&
          sesion.cuentaParaCumplimiento &&
          sesion.dia &&
          diasProgramados.has(sesion.dia.diaSemana) &&
          (!periodo.inicio ||
            sesion.fecha >= periodo.inicio) &&
          (!periodo.fin ||
            sesion.fecha <= periodo.fin)
        ) {

          diasCompletados.add(
            sesion.dia.diaSemana
          );
        }
      }

      const programadas = diasProgramados.size;

      const completadas = diasCompletados.size;

      const porcentaje = Math.round(
        (completadas / programadas) * 100
      );

      this.porcentajeSemana = `${porcentaje}%`;

      this.resumenSemana =
        `${completadas} de ${programadas} sesiones sugeridas completadas.`;
    }

    this.vistaVisible = true;
  }

  // DETALLE DE ENTRENAMIENTOS

  nombreDia(
    dia: DiaSemana | null | undefined
  ): string {

    const nombres: Record<DiaSemana, string> = {

      lunes: 'Lunes',
      martes: 'Martes',
      miercoles: 'Miércoles',
      jueves: 'Jueves',
      viernes: 'Viernes',
      sabado: 'Sábado',
      domingo: 'Domingo'
    };

    return dia

      ? nombres[dia] ?? dia

      : 'Sin día asignado';
  }

  abrirEntrenamiento(dia: DiaSeguimiento): void {

    if (!dia.sesiones.length) {
      return;
    }

    this.diaEntrenamiento = dia;

    const dialogo =
      this.dialogEntrenamiento.nativeElement;

    if (!dialogo.open) {
      dialogo.showModal();
    }
  }

  cerrarEntrenamiento(): void {

    const dialogo =
      this.dialogEntrenamiento?.nativeElement;

    if (dialogo?.open) {
      dialogo.close();
    }

    this.diaEntrenamiento = null;
  }

  alCerrarEntrenamiento(): void {

    this.diaEntrenamiento = null;
  }

  // Agrupar las series registradas por ejercicio.
  agruparEjercicios(
    sesion: SesionHistorialApi
  ): EjercicioEntrenamiento[] {

    const grupos = new Map<
      string,
      EjercicioEntrenamiento
    >();

    for (const registro of sesion.registros) {

      const clave =
        registro.rutinaEjercicioId !== null

          ? `asignado:${registro.rutinaEjercicioId}`

          : `ejercicio:${registro.ejercicio.id}`;

      let grupo = grupos.get(clave);

      if (!grupo) {

        grupo = {
          clave,
          nombre: registro.ejercicio.nombre,
          series: []
        };

        grupos.set(clave, grupo);
      }

      grupo.series.push(registro);
    }

    return [...grupos.values()].map(grupo => ({

      ...grupo,

      series: [...grupo.series].sort(
        (a, b) => a.numeroSerie - b.numeroSerie
      )

    }));
  }

  get fechaEntrenamientoTexto(): string {

    return this.diaEntrenamiento

      ? this.formatoFecha.format(
        this.diaEntrenamiento.fecha
      )

      : '';
  }

  // NAVEGACIÓN ENTRE SEMANAS

  semanaAnterior(): void {

    this.inicioSemana = this.sumarDias(
      this.inicioSemana,
      -7
    );

    this.actualizarSemana();
  }

  semanaSiguiente(): void {

    this.inicioSemana = this.sumarDias(
      this.inicioSemana,
      7
    );

    this.actualizarSemana();
  }

  semanaActual(): void {

    this.inicioSemana = this.lunesDe(
      this.hoyLocal()
    );

    this.actualizarSemana();
  }

  // ACTUALIZACIÓN DE DATOS

  @HostListener('window:online')
  async alRecuperarConexion(): Promise<void> {

    this.conectado = true;

    await this.actualizarDatos();
  }

  @HostListener('window:offline')
  alPerderConexion(): void {

    this.conectado = false;

    if (this.planSeleccionado) {

      this.actualizarSemana();
    }
  }

  private async actualizarDatos(): Promise<void> {

    if (
      this.destruido ||
      this.actualizandoDatos ||
      !navigator.onLine
    ) {

      return;
    }

    this.actualizandoDatos = true;

    try {

      await this.sincronizacionService.sincronizar();

      if (this.destruido) return;

      const clientesApi =
        await this.clientesService.listar();

      if (this.destruido) return;

      this.clientes = clientesApi.map(cliente => ({

        id: String(cliente.id),

        nombre:
          `${cliente.nombre} ${cliente.apellidos}`.trim()
      }));

      this.revisarVinculacion();

      if (this.clienteSeleccionado) {

        await this.cargarPlanes();
      }

    } catch (error) {

      console.error(
        'No se pudieron actualizar los datos de seguimiento:',
        error
      );

    } finally {

      this.actualizandoDatos = false;
    }
  }

  @HostListener('window:pageshow')
  alMostrarPagina(): void {

    void this.actualizarDatos();
  }

  @HostListener('window:focus')
  alRecuperarFoco(): void {

    void this.actualizarDatos();
  }

  @HostListener('document:visibilitychange')
  alCambiarVisibilidad(): void {

    if (document.visibilityState === 'visible') {

      void this.actualizarDatos();
    }
  }

  @HostListener('window:storage', ['$event'])
  alCambiarAlmacenamiento(
    evento: StorageEvent
  ): void {

    if (
      evento.key === null ||
      evento.key.startsWith('fitregister-planes-')
    ) {

      if (this.clienteSeleccionado) {

        void this.cargarPlanes();
      }
    }
  }
}