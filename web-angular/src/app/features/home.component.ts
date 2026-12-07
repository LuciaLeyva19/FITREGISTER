import {Component,HostListener,OnDestroy,OnInit,inject} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClientesService } from '../clientes/services/clientes.service';
import { PlanesService } from '../rutinas/services/planes.service';
import { SincronizacionService } from '../core/sincronizacion.service';
import { SessionService } from '../core/session.service';
import {SeguimientoService} from '../seguimiento/services/seguimiento.service';
import {SesionHistorialApi} from '../seguimiento/models/sesion-api.model';
import { CargandoComponent } from '../shared/components/cargando/cargando.component';

interface ClientePanel {
  id: string;
  nombre: string;
}

interface DiaPlan {
  dia: string;
  nombre: string;
}

interface PlanPanel {
  id: string;
  nombre: string;
  dias: DiaPlan[];
  fechaInicio?: string;
  fechaFin?: string;
  creadoEn?: string;
  estado?: 'activa' | 'finalizada' | 'archivada';
}

interface Periodo {
  inicio: string;
  fin: string;
}

interface Asignacion {
  cliente: ClientePanel;
  plan: PlanPanel;
  periodo: Periodo;
}

interface Registro {
  clienteId: string;
  sesion: SesionHistorialApi;
}

interface RegistroTabla {
  id: string;
  cliente: string;
  rutina: string;
  fecha: string;
  estado: 'completada' | 'no-entreno';
}

interface ProximaRutina {
  id: string;
  cliente: string;
  rutina: string;
  plan: string;
  fecha: string;
}

interface PuntoGrafica {
  x: number;
  y: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
  RouterLink, CargandoComponent],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit, OnDestroy {

  // SERVICIOS

  private readonly clientesService =
    inject(ClientesService);

  private readonly planesService =
    inject(PlanesService);

  private readonly sincronizacionService =
    inject(SincronizacionService);

  private readonly seguimientoService =
    inject(SeguimientoService);

  private readonly sessionService =
    inject(SessionService);

  // ESTADO GENERAL

  private clientes: ClientePanel[] = [];

  cargandoInicio = false;
  conectado = navigator.onLine;

  historialDisponible = false;
  historialLocal = false;

  private destruido = false;
  private actualizacionPendiente = false;

  private readonly dias = [
    'domingo',
    'lunes',
    'martes',
    'miercoles',
    'jueves',
    'viernes',
    'sabado'
  ];

  private readonly nombresDias = [
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
    'Domingo'
  ];

  private readonly formatoCorto =
    new Intl.DateTimeFormat('es-MX', {
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    });

  private readonly formatoFecha =
    new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

  private readonly formatoLargo =
    new Intl.DateTimeFormat('es-MX', {
      day: 'numeric',
      month: 'short'
    });

  // INDICADORES

  totalClientes: number | string = '—';
  totalPlanes: number | string = '—';

  aviso = '';

  nota = 'Consultando información del entrenador.';

  // GRÁFICA SEMANAL

  rangoResumen = 'Esta semana';

  valoresSemana: number[] = [];

  puntosGrafica: PuntoGrafica[] = [];

  lineaPuntos = '';
  areaPath = '';

  descripcionGrafica =
    'Información de entrenamientos no disponible.';

  detalleGrafica =
    'Consultando entrenamientos registrados.';

  // ÚLTIMOS REGISTROS

  ultimosRegistros: RegistroTabla[] = [];

  // PRÓXIMAS SESIONES

  proximasRutinas: ProximaRutina[] = [];

  proximasDisponibles = false;

  // CUMPLIMIENTO SEMANAL

  porcentaje = 0;

  mostrarPorcentaje = false;

  completadas: number | string = '—';

  sinConfirmar: number | string = '—';

  totalProgramadas: number | string = '—';

  detalleCumplimiento =
    'Consultando cumplimiento semanal.';

  // TEMPORIZADOR

  private temporizador:
    ReturnType<typeof setInterval> | null = null;

  // INICIALIZACIÓN

  ngOnInit(): void {

    void this.actualizarInicio();

    this.temporizador = setInterval(() => {

      if (document.visibilityState === 'visible') {

        void this.actualizarInicio();
      }

    }, 60000);
  }

  ngOnDestroy(): void {

    this.destruido = true;

    if (this.temporizador !== null) {

      clearInterval(this.temporizador);

      this.temporizador = null;
    }
  }

  // ACTUALIZACIONES AUTOMÁTICAS

  @HostListener('window:online')
  async alRecuperarConexion(): Promise<void> {

    this.conectado = true;

    try {

      await this.sincronizacionService.sincronizar();

    } catch (error) {

      console.error(
        'No se pudo completar la sincronización:',
        error
      );
    }

    if (!this.destruido) {

      await this.actualizarInicio();
    }
  }

  @HostListener('window:offline')
  alPerderConexion(): void {

    this.conectado = false;

    this.nota =
      'Estás sin conexión. Consultando información guardada.';

    void this.actualizarInicio();
  }

  @HostListener('window:pageshow')
  alMostrarPagina(): void {

    void this.actualizarInicio();
  }

  @HostListener('window:storage', ['$event'])
  alCambiarAlmacenamiento(
    evento: StorageEvent
  ): void {

    if (
      evento.key === null ||
      evento.key.startsWith('fitregister-planes-')
    ) {

      void this.actualizarInicio();
    }
  }

  @HostListener('document:visibilitychange')
  alCambiarVisibilidad(): void {

    if (document.visibilityState === 'visible') {

      void this.actualizarInicio();
    }
  }

  // UTILIDADES DE FECHA

  private hoyLocal(): Date {

    const fecha = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Hermosillo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());

    return this.fechaLocal(fecha);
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

  private fechaLocal(clave: string): Date {

    const [anio, mes, dia] =
      clave.split('-').map(Number);

    return new Date(anio, mes - 1, dia, 12);
  }

  private fechaValida(
    valor: unknown
  ): valor is string {

    if (
      typeof valor !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(valor)
    ) {

      return false;
    }

    const [anio, mes, dia] =
      valor.split('-').map(Number);

    const fecha = this.fechaLocal(valor);

    return (
      anio >= 1000 &&
      anio <= 9999 &&
      fecha.getFullYear() === anio &&
      fecha.getMonth() === mes - 1 &&
      fecha.getDate() === dia
    );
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

  // PERIODO DE CADA PLAN

  private periodoDe(plan: PlanPanel): Periodo {

    if (plan.fechaInicio || plan.fechaFin) {

      if (
        !this.fechaValida(plan.fechaInicio) ||
        (plan.fechaFin &&
          !this.fechaValida(plan.fechaFin)) ||
        (plan.fechaFin &&
          plan.fechaInicio > plan.fechaFin)
      ) {

        throw new Error(
          `Revisa las fechas del plan «${plan.nombre}».`
        );
      }

      return {
        inicio: plan.fechaInicio,
        fin: plan.fechaFin ?? ''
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

      fin: ''
    };
  }

  private vigente(
    asignacion: Asignacion,
    clave: string
  ): boolean {

    return (
      (!asignacion.periodo.inicio ||
        clave >= asignacion.periodo.inicio) &&

      (!asignacion.periodo.fin ||
        clave <= asignacion.periodo.fin)
    );
  }

  // IDENTIFICADORES

  private claveSesion(
    clienteId: string,
    planId: string,
    lunes: string,
    dia: string
  ): string {

    return JSON.stringify([
      clienteId,
      planId,
      lunes,
      dia
    ]);
  }

  // SESIONES COMPLETADAS SIN DUPLICADOS

  private obtenerSesionesCompletadas(
    registros: Registro[]
  ): Set<string> {

    const completadas = new Set<string>();

    for (const registro of registros) {

      const sesion = registro.sesion;

      if (
        sesion.estado !== 'completada' ||
        !sesion.cuentaParaCumplimiento ||
        !sesion.dia
      ) {

        continue;
      }

      const lunes = this.claveFecha(
        this.lunesDe(
          this.fechaLocal(sesion.fecha)
        )
      );

      completadas.add(
        this.claveSesion(
          registro.clienteId,
          `api:${sesion.rutina.id}`,
          lunes,
          sesion.dia.diaSemana
        )
      );
    }

    return completadas;
  }

  // PRÓXIMAS SESIONES SUGERIDAS

  private obtenerProximas(
    asignaciones: Asignacion[],
    registros: Registro[],
    hoy: Date
  ): ProximaRutina[] {

    const sesiones: ProximaRutina[] = [];

    const completadas =
      this.obtenerSesionesCompletadas(registros);

    for (let avance = 0; avance < 7; avance++) {

      const fecha = this.sumarDias(hoy, avance);

      const clave = this.claveFecha(fecha);

      const dia = this.dias[fecha.getDay()];

      const lunes = this.claveFecha(
        this.lunesDe(fecha)
      );

      for (const asignacion of asignaciones) {

        if (!this.vigente(asignacion, clave)) {

          continue;
        }

        const rutina = asignacion.plan.dias.find(
          item => item.dia === dia
        );

        if (!rutina) {

          continue;
        }

        const identificador = this.claveSesion(
          asignacion.cliente.id,
          asignacion.plan.id,
          lunes,
          dia
        );

        // No mostrar una sesión que ya se completó,
        // aunque se haya realizado otro día de la semana.

        if (completadas.has(identificador)) {

          continue;
        }

        sesiones.push({

          id: identificador,

          cliente: asignacion.cliente.nombre,

          rutina: rutina.nombre,

          plan: asignacion.plan.nombre,

          fecha: this.formatoCorto.format(fecha)
        });
      }
    }

    return sesiones.slice(0, 5);
  }

  // ÚLTIMOS ENTRENAMIENTOS

  private obtenerUltimos(
    clientes: ClientePanel[],
    registros: Registro[]
  ): RegistroTabla[] {

    const ultimos = [...registros]

      .filter(
        registro =>
          registro.sesion.estado === 'completada'
      )

      .sort((a, b) =>

        b.sesion.fecha.localeCompare(
          a.sesion.fecha
        ) ||

        b.sesion.id - a.sesion.id
      )

      .slice(0, 5);

    return ultimos.map(registro => {

      const sesion = registro.sesion;

      const cliente = clientes.find(
        item => item.id === registro.clienteId
      );

      return {

        id: String(sesion.id),

        cliente: cliente?.nombre ?? 'Cliente',

        rutina:
          sesion.dia?.nombre ??
          sesion.rutina.nombre,

        fecha: this.formatoFecha.format(
          this.fechaLocal(sesion.fecha)
        ),

        estado: 'completada'
      };
    });
  }

  // GRÁFICA SEMANAL

  private actualizarGrafica(
    registros: Registro[],
    hoy: Date
  ): void {

    const lunes = this.lunesDe(hoy);

    const domingo = this.sumarDias(lunes, 6);

    const fechaHoy = this.claveFecha(hoy);

    this.valoresSemana = Array.from(
      { length: 7 },
      (_, indice) => {

        const clave = this.claveFecha(
          this.sumarDias(lunes, indice)
        );

        return registros.filter(
          registro =>
            registro.sesion.fecha === clave &&
            clave <= fechaHoy &&
            registro.sesion.estado === 'completada'
        ).length;
      }
    );

    const maximo = Math.max(
      1,
      ...this.valoresSemana
    );

    // Dibujar únicamente hasta el día actual.
    // Los días futuros todavía no tienen registros.

    const indiceHoy = (hoy.getDay() + 6) % 7;

    this.puntosGrafica = this.valoresSemana

      .slice(0, indiceHoy + 1)

      .map((cantidad, indice) => ({

        x: 10 + indice * 100,

        y: 160 - cantidad / maximo * 140

      }));

    this.lineaPuntos = this.puntosGrafica

      .map(punto => `${punto.x},${punto.y}`)

      .join(' ');

    const ultimoPunto =
      this.puntosGrafica.at(-1);

    this.areaPath = ultimoPunto

      ? 'M' +

      this.puntosGrafica
        .map(punto => `${punto.x} ${punto.y}`)
        .join(' L') +

      ` L${ultimoPunto.x} 160 H10 Z`

      : '';

    this.descripcionGrafica =

      'Entrenamientos completados. ' +

      this.valoresSemana

        .slice(0, indiceHoy + 1)

        .map(
          (valor, indice) =>
            `${this.nombresDias[indice]}: ${valor}`
        )

        .join('. ') +

      '.';

    this.rangoResumen =

      `${this.formatoLargo.format(lunes)} – ` +

      this.formatoLargo.format(domingo);

    const total = this.valoresSemana.reduce(
      (suma, cantidad) => suma + cantidad,
      0
    );

    this.detalleGrafica = total

      ? `${total} ${total === 1

        ? 'entrenamiento completado'

        : 'entrenamientos completados'
      } esta semana.`

      : 'Aún no hay entrenamientos completados esta semana.';
  }

  // CUMPLIMIENTO SEMANAL

  private actualizarCumplimiento(
    asignaciones: Asignacion[],
    registros: Registro[],
    hoy: Date
  ): void {

    const lunes = this.lunesDe(hoy);

    const claveLunes = this.claveFecha(lunes);

    const fechaHoy = this.claveFecha(hoy);

    const programadas = new Set<string>();

    const completadas = new Set<string>();

    // Considerar todos los días sugeridos de la semana,
    // incluidos los días futuros, porque son flexibles.

    for (let indice = 0; indice < 7; indice++) {

      const fecha = this.sumarDias(
        lunes,
        indice
      );

      const clave = this.claveFecha(fecha);

      const dia = this.dias[fecha.getDay()];

      for (const asignacion of asignaciones) {

        if (!this.vigente(asignacion, clave)) {

          continue;
        }

        const tieneRutina =
          asignacion.plan.dias.some(
            item => item.dia === dia
          );

        if (!tieneRutina) {

          continue;
        }

        programadas.add(
          this.claveSesion(
            asignacion.cliente.id,
            asignacion.plan.id,
            claveLunes,
            dia
          )
        );
      }
    }

    // Contabilizar únicamente sesiones válidas,
    // sin sumar dos veces el mismo día sugerido.

    for (const registro of registros) {

      const sesion = registro.sesion;

      if (
        sesion.estado !== 'completada' ||
        !sesion.cuentaParaCumplimiento ||
        !sesion.dia ||
        sesion.fecha < claveLunes ||
        sesion.fecha > fechaHoy
      ) {

        continue;
      }

      const asignacion = asignaciones.find(
        item =>
          item.cliente.id === registro.clienteId &&
          item.plan.id === `api:${sesion.rutina.id}`
      );

      if (
        !asignacion ||
        !this.vigente(asignacion, sesion.fecha)
      ) {

        continue;
      }

      const identificador = this.claveSesion(
        registro.clienteId,
        asignacion.plan.id,
        claveLunes,
        sesion.dia.diaSemana
      );

      if (programadas.has(identificador)) {

        completadas.add(identificador);
      }
    }

    const total = programadas.size;

    this.totalProgramadas = total;

    this.completadas = completadas.size;

    this.sinConfirmar =
      total - completadas.size;

    this.porcentaje = total

      ? Math.round(
        completadas.size / total * 100
      )

      : 0;

    this.mostrarPorcentaje = total > 0;

    this.detalleCumplimiento = total

      ? 'Cumplimiento de las sesiones sugeridas durante la semana. Las sesiones repetidas no aumentan el porcentaje.'

      : 'No hay sesiones programadas durante esta semana.';
  }

  // LIMPIAR ESTADÍSTICAS NO DISPONIBLES

  private limpiarEstadisticas(): void {

    this.historialDisponible = false;

    this.historialLocal = false;

    this.ultimosRegistros = [];

    this.valoresSemana = [];

    this.puntosGrafica = [];

    this.lineaPuntos = '';

    this.areaPath = '';

    this.descripcionGrafica =
      'Información de entrenamientos no disponible.';

    this.detalleGrafica =
      'No hay información de entrenamientos disponible.';

    this.porcentaje = 0;

    this.mostrarPorcentaje = false;

    this.completadas = '—';

    this.sinConfirmar = '—';

    this.totalProgramadas = '—';

    this.detalleCumplimiento =
      'No se pudo consultar el cumplimiento semanal.';
  }

  // ACTUALIZAR TODO EL PANEL

  async actualizarInicio(): Promise<void> {

    if (this.destruido) {

      return;
    }

    if (this.cargandoInicio) {

      this.actualizacionPendiente = true;

      return;
    }

    this.cargandoInicio = true;

    this.aviso = '';

    this.conectado = navigator.onLine;

    const entrenadorId =
      this.sessionService.getEntrenadorId();

    const token =
      this.sessionService.getToken();

    const verificarSesion = () => {

      if (
        this.destruido ||
        this.sessionService.getEntrenadorId() !== entrenadorId ||
        this.sessionService.getToken() !== token
      ) {

        throw new Error(
          'La sesión del entrenador cambió.'
        );
      }
    };

    try {

      if (entrenadorId === null || !token) {

        throw new Error(
          'No hay una sesión válida del entrenador.'
        );
      }

      // CLIENTES REALES

      const clientesApi =
        await this.clientesService.listar();

      verificarSesion();

      this.clientes = clientesApi.map(cliente => ({

        id: String(cliente.id),

        nombre:
          `${cliente.nombre} ${cliente.apellidos}`.trim()

      }));

      const hoy = this.hoyLocal();

      const lunes = this.lunesDe(hoy);

      const domingo = this.sumarDias(lunes, 6);

      const desde = this.claveFecha(lunes);

      const hasta = this.claveFecha(domingo);

      const fechaHoy = this.claveFecha(hoy);

      const asignaciones: Asignacion[] = [];

      const registros: Registro[] = [];

      const idsSesiones = new Set<number>();

      let planesIncompletos = false;

      let historialIncompleto = false;

      let usandoCache = false;

      // CONSULTAR LOS DATOS DE CADA CLIENTE

      for (const cliente of this.clientes) {

        verificarSesion();

        // RUTINAS CONFIRMADAS

        try {

          if (navigator.onLine) {

            try {

              await this.planesService
                .consultarRutinasRemotas(cliente.id);

            } catch (error) {

              planesIncompletos = true;

              console.error(
                'No se pudieron actualizar las rutinas:',
                error
              );
            }
          }

          verificarSesion();

          const planes = await this.planesService
            .listarConfirmados(cliente.id);

          verificarSesion();

          for (const plan of planes) {

            if (
              !/^api:[1-9]\d*$/.test(plan.id) ||
              plan.estado === 'archivada'
            ) {

              continue;
            }

            asignaciones.push({

              cliente,

              plan,

              periodo: this.periodoDe(plan)

            });
          }

        } catch (error) {

          verificarSesion();

          planesIncompletos = true;

          console.error(
            'No se pudieron consultar los planes:',
            error
          );
        }

        // HISTORIAL DE ENTRENAMIENTOS

        try {

          const respuesta =
            await this.seguimientoService.consultarHistorial(
              Number(cliente.id),
              desde,
              hasta
            );

          verificarSesion();

          if (respuesta.desdeCache) {

            usandoCache = true;
          }

          // Evitar calcular porcentajes con una semana
          // cuyo historial esté parcialmente restringido.

          if (
            respuesta.historialDesde &&
            desde < respuesta.historialDesde
          ) {

            historialIncompleto = true;
          }

          for (const sesion of respuesta.sesiones) {

            if (
              idsSesiones.has(sesion.id) ||
              sesion.fecha < desde ||
              sesion.fecha > fechaHoy
            ) {

              continue;
            }

            idsSesiones.add(sesion.id);

            registros.push({

              clienteId: cliente.id,

              sesion

            });
          }

        } catch (error) {

          verificarSesion();

          historialIncompleto = true;

          console.error(
            'No se pudo consultar el historial:',
            error
          );
        }
      }

      verificarSesion();

      // INDICADORES PRINCIPALES

      this.totalClientes = this.clientes.length;

      this.totalPlanes = asignaciones.length;

      // MOSTRAR SOLAMENTE PLANES ACTIVOS EN PRÓXIMAS SESIONES

      const asignacionesActivas =
        asignaciones.filter(
          asignacion =>
            asignacion.plan.estado === 'activa'
        );

      this.proximasDisponibles =
        !planesIncompletos &&
        !historialIncompleto;

      this.proximasRutinas = this.obtenerProximas(
        asignacionesActivas,
        registros,
        hoy
      );

      // ESTADÍSTICAS

      if (historialIncompleto) {

        this.limpiarEstadisticas();

        this.detalleGrafica =
          'No se pudo consultar el historial completo de todos los clientes.';

      } else {

        this.historialDisponible = true;

        this.historialLocal = usandoCache;

        this.ultimosRegistros =
          this.obtenerUltimos(
            this.clientes,
            registros
          );

        this.actualizarGrafica(
          registros,
          hoy
        );

        if (planesIncompletos) {

          this.mostrarPorcentaje = false;

          this.porcentaje = 0;

          this.completadas = '—';

          this.sinConfirmar = '—';

          this.totalProgramadas = '—';

          this.detalleCumplimiento =
            'No se pudo comprobar la programación completa.';

        } else {

          this.actualizarCumplimiento(
            asignaciones,
            registros,
            hoy
          );
        }
      }

      // ESTADO DE LA INFORMACIÓN

      if (
        planesIncompletos ||
        historialIncompleto
      ) {

        this.nota =
          'Se muestra la información disponible. Algunos datos no pudieron actualizarse.';

      } else if (
        usandoCache ||
        !navigator.onLine
      ) {

        this.nota =
          'Mostrando información guardada en este dispositivo. Puede no estar actualizada.';

      } else {

        this.nota =
          'Información de clientes, rutinas y entrenamientos disponibles.';
      }

    } catch (error) {

      if (!this.destruido) {

        console.error(
          'No se pudo actualizar Inicio:',
          error
        );

        this.totalClientes = '—';

        this.totalPlanes = '—';

        this.proximasRutinas = [];

        this.proximasDisponibles = false;

        this.limpiarEstadisticas();

        this.aviso =
          'No se pudo actualizar la información de inicio.';

        this.nota =
          'Información temporalmente no disponible.';
      }

    } finally {

      this.cargandoInicio = false;

      if (
        this.actualizacionPendiente &&
        !this.destruido
      ) {

        this.actualizacionPendiente = false;

        void this.actualizarInicio();
      }
    }
  }
}