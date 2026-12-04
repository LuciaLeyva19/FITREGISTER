import { Injectable, inject, signal } from '@angular/core';
import { DiaSemana, PlanSemanal } from '../models/plan.model';
import { CrearRutinaApi, RutinaDetalleApi } from '../models/rutina-api.model';
import { RutinasApiService } from './rutinas-api.service';
import { EjerciciosService } from './ejercicios.service';
import { SessionService } from '../../core/session.service';
import { HttpErrorResponse } from "@angular/common/http";

export type DatosGuardarPlan = Omit<
  PlanSemanal,
  'id' | 'creadoEn' | 'actualizadoEn'
> & {
  id?: string;
};

interface RegistroPlanes {
  clienteId: string;
  clienteIdReal?: string;
  propietarioId?: number;
  planes: PlanSemanal[];
  revision?: string;
  contenido?: string;
  actualizadoEn?: string;
  recibidoEn?: string;
  idsSincronizados?: Record<string, string>; //El Record<string, string> nos permite almacenar una relacion entre un idenficador temporal y uno obtenido de la api
  creacionesEnCurso?: Record<string, string>;
  archivadosPendientes?: string[];
}

@Injectable({
  providedIn: 'root'
})
export class PlanesService {

  private readonly prefijo = 'fitregister-planes-';
  private readonly nombreBD = 'fitregister-cola-red-demo';
  private readonly versionBD = 2;

  private conexionBD: Promise<IDBDatabase> | null = null;
  private sincronizando = false;
  private readonly _actualizacion = signal(0);
  readonly actualizacion = this._actualizacion.asReadonly();
  private readonly rutinasApiService = inject(RutinasApiService);
  private readonly sessionService = inject(SessionService);
  private readonly ejerciciosService = inject(EjerciciosService);

  private readonly diasPermitidos = new Set<DiaSemana>([
    'lunes',
    'martes',
    'miercoles',
    'jueves',
    'viernes',
    'sabado',
    'domingo'
  ]);

  // =====================================
  // ALMACENAMIENTO LOCAL
  // =====================================

  private clave(
    clienteId: string,
    propietarioId: number = this.obtenerPropietarioId()
  ): string {

    if (!clienteId.trim()) {
      throw new Error('Selecciona un cliente.');
    }

    return `${this.prefijo}${propietarioId}-${clienteId}`;
  }

  // Genera una clave única para los registros de cada
  // entrenador y cliente en IndexedDB.

  private claveRegistro(
    clienteId: string,
    propietarioId: number = this.obtenerPropietarioId()
  ): string {
    return `${propietarioId}:${clienteId}`;
  }

  // Obtener el identificador del entrenador autenticado.
  private obtenerPropietarioId(): number {

    const propietarioId =
      this.sessionService.getEntrenadorId();

    if (
      propietarioId === null ||
      !Number.isSafeInteger(propietarioId) ||
      propietarioId <= 0
    ) {
      throw new Error(
        'No hay una sesión válida del entrenador.'
      );
    }

    return propietarioId;
  }

  listar(
    clienteId: string,
    propietarioId: number = this.obtenerPropietarioId()
  ): Promise<PlanSemanal[]> {

    const claveLocal = this.clave(
      clienteId,
      propietarioId
    );

    return Promise.resolve().then(() => {

      const contenido = localStorage.getItem(claveLocal);

      if (!contenido) {
        return [];
      }

      let datos: unknown;

      try {
        datos = JSON.parse(contenido);
      } catch {
        throw new Error(
          'No se pudieron interpretar los planes guardados.'
        );
      }

      if (!Array.isArray(datos)) {
        throw new Error(
          'Los planes guardados tienen un formato inválido.'
        );
      }

      return structuredClone(datos as PlanSemanal[]);
    });
  }

  // =====================================
  // VALIDACIONES
  // =====================================

  private fechaValida(valor: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return false;
    }

    const [anio, mes, dia] = valor.split('-').map(Number);
    const fecha = new Date(anio, mes - 1, dia, 12);

    return (
      anio >= 1000 &&
      anio <= 9999 &&
      fecha.getFullYear() === anio &&
      fecha.getMonth() === mes - 1 &&
      fecha.getDate() === dia
    );
  }

  private validarPeriodo(
    inicio: string,
    fin: string,
    dias: DiaSemana[]
  ): void {

    if (!this.fechaValida(inicio)) {
      throw new Error(
        'Selecciona una fecha de inicio válida.'
      );
    }

    if (!this.fechaValida(fin)) {
      throw new Error(
        'Selecciona una fecha de fin válida.'
      );
    }

    if (fin < inicio) {
      throw new Error(
        'La fecha de fin no puede ser anterior al inicio.'
      );
    }

    const orden: DiaSemana[] = [
      'domingo',
      'lunes',
      'martes',
      'miercoles',
      'jueves',
      'viernes',
      'sabado'
    ];

    const seleccionados = new Set(dias);
    const [anio, mes, dia] = inicio.split('-').map(Number);
    const fecha = new Date(anio, mes - 1, dia, 12);

    for (let i = 0; i < 7; i++) {
      const fechaActual = [
        fecha.getFullYear(),
        String(fecha.getMonth() + 1).padStart(2, '0'),
        String(fecha.getDate()).padStart(2, '0')
      ].join('-');

      if (fechaActual > fin) {
        break;
      }

      if (seleccionados.has(orden[fecha.getDay()])) {
        return;
      }

      fecha.setDate(fecha.getDate() + 1);
    }

    throw new Error(
      'El periodo no incluye ninguno de los días seleccionados.'
    );
  }

  // Validar los datos antes de guardar una rutina.
  private validar(datos: DatosGuardarPlan): void {
    const nombre = datos.nombre?.trim() ?? '';
    if (nombre.length < 2 || nombre.length > 70) {
      throw new Error(
        'El nombre del plan debe tener entre 2 y 70 caracteres.'
      );
    }
    if (
      !Array.isArray(datos.dias) ||
      datos.dias.length < 1 ||
      datos.dias.length > 7
    ) {
      throw new Error(
        'Selecciona entre 1 y 7 días de entrenamiento.'
      );
    }
    const utilizados = new Set<DiaSemana>();
    for (const dia of datos.dias) {

      if (
        !this.diasPermitidos.has(dia.dia) ||
        utilizados.has(dia.dia)
      ) {
        throw new Error(
          'Revisa los días seleccionados.'
        );
      }
      utilizados.add(dia.dia);
      if (
        !dia.nombre?.trim() ||
        dia.nombre.trim().length > 70
      ) {
        throw new Error(
          'Cada día necesita un nombre válido de rutina.'
        );
      }
      if (
        !Array.isArray(dia.ejercicios) ||
        dia.ejercicios.length < 1 ||
        dia.ejercicios.length > 30
      ) {
        throw new Error(
          `Agrega entre 1 y 30 ejercicios al ${dia.dia}.`
        );
      }
      for (const ejercicio of dia.ejercicios) {
        if (
          !ejercicio.ejercicioId ||
          !ejercicio.nombre?.trim()
        ) {
          throw new Error(
            'Revisa la información de los ejercicios.'
          );
        }
        if (
          !Number.isSafeInteger(ejercicio.series) ||
          ejercicio.series < 1 ||
          ejercicio.series > 20
        ) {
          throw new Error(
            'Las series deben ser números enteros entre 1 y 20.'
          );
        }
        if (
          !Number.isSafeInteger(ejercicio.repeticiones) ||
          ejercicio.repeticiones < 1 ||
          ejercicio.repeticiones > 100
        ) {
          throw new Error(
            'Las repeticiones deben ser números enteros entre 1 y 100.'
          );
        }
      }
    }

    this.validarPeriodo(
      datos.fechaInicio,
      datos.fechaFin,
      [...utilizados]
    );

    const hoy = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Hermosillo'
    }).format(new Date());

    if (datos.fechaFin < hoy) {
      throw new Error(
        'La fecha de fin de la rutina ya pasó.'
      );
    }
  }
  // Convertir un plan local al formato de la API.
  convertirPlanApi(
    clienteId: string,
    datos: DatosGuardarPlan
  ): CrearRutinaApi {

    this.validar(datos);

    const idCliente = Number(clienteId);

    if (
      !Number.isSafeInteger(idCliente) ||
      idCliente <= 0
    ) {
      throw new Error(
        'El cliente no tiene un identificador válido de la API.'
      );
    }

    return {
      clienteId: idCliente,
      nombre: datos.nombre.trim(),
      fechaInicio: datos.fechaInicio,
      fechaFin: datos.fechaFin,

      dias: datos.dias.map(dia => ({
        diaSemana: dia.dia,
        nombre: dia.nombre.trim(),

        ejercicios: dia.ejercicios.map(ejercicio => {

          if (!/^api:[1-9]\d*$/.test(ejercicio.ejercicioId)) {
            throw new Error(
              `El ejercicio "${ejercicio.nombre}" está pendiente de sincronizar.`
            );
          }

          const ejercicioId = Number(
            ejercicio.ejercicioId.replace('api:', '')
          );

          if (!Number.isSafeInteger(ejercicioId)) {
            throw new Error('Identificador de ejercicio inválido.');
          }

          return {
            ejercicioId,
            series: ejercicio.series,
            repeticiones: ejercicio.repeticiones
          };
        })
      }))
    };
  }

  // Preparar una rutina pendiente para enviarla a la API.
  private async prepararPlanApi(
    clienteId: string,
    datos: DatosGuardarPlan
  ): Promise<CrearRutinaApi> {

    const propietarioId = this.obtenerPropietarioId();

    // Trabajar con una copia para no modificar el plan original.
    const copia = structuredClone(datos);

    for (const dia of copia.dias) {

      for (const ejercicio of dia.ejercicios) {

        const idRemoto = await this.ejerciciosService
          .obtenerIdRemoto(ejercicio.ejercicioId);

        if (this.obtenerPropietarioId() !== propietarioId) {
          throw new Error(
            'La sesión del entrenador ha cambiado.'
          );
        }

        if (idRemoto === null) {
          throw new Error(
            `El ejercicio "${ejercicio.nombre}" está pendiente de sincronizar.`
          );
        }

        ejercicio.ejercicioId = `api:${idRemoto}`;
      }
    }

    return this.convertirPlanApi(clienteId, copia);
  }

  // Obtener el identificador de una rutina existente en PostgreSQL.
  private obtenerIdRutinaRemota(id: string): number | null {
    if (!/^api:[1-9]\d*$/.test(id)) {
      return null;
    }
    const idRemoto = Number(id.replace('api:', ''));
    return Number.isSafeInteger(idRemoto) && idRemoto > 0
      ? idRemoto
      : null;
  }

  // Recuperar el identificador actualizado de una rutina.
  async resolverIdPlan(
    clienteId: string,
    planId: string
  ): Promise<string> {

    const propietarioId = this.obtenerPropietarioId();

    const registro = await this.obtenerRegistro(
      'servidorPlanes',
      clienteId,
      propietarioId
    );

    if (
      this.sessionService.getEntrenadorId() !== propietarioId
    ) {
      throw new Error(
        'La sesión del entrenador ha cambiado.'
      );
    }

    return registro?.idsSincronizados?.[planId] ?? planId;
  }

  // Identificar las rutinas nuevas o modificadas.
  private obtenerPlanesPorSincronizar(
    locales: PlanSemanal[],
    confirmados: PlanSemanal[]
  ): PlanSemanal[] {
    return locales.filter(plan => {
      const confirmado = confirmados.find(
        actual => actual.id === plan.id
      );
      return (
        !confirmado ||
        !this.iguales(plan, confirmado)
      );
    });
  }

  // Convertir una rutina de PostgreSQL al modelo de la PWA.
  convertirRutinaApi(
    rutina: RutinaDetalleApi
  ): PlanSemanal {

    return {
      id: `api:${rutina.id}`,
      nombre: rutina.nombre,
      estado: rutina.estado,
      fechaInicio: rutina.fechaInicio,
      fechaFin: rutina.fechaFin ?? '',

      dias: rutina.dias.map(dia => ({
        dia: dia.diaSemana,
        nombre: dia.nombre,

        ejercicios: dia.ejercicios.map(asignado => ({
          ejercicioId: `api:${asignado.ejercicio.id}`,
          nombre: asignado.ejercicio.nombre,
          series: asignado.series,
          repeticiones: asignado.repeticiones
        }))
      }))
    };
  }
  // Actualizar una rutina local después de recibir su confirmación.
  private reconciliarPlanConfirmado(
    planes: PlanSemanal[],
    confirmado: PlanSemanal,
    idTemporal?: string,
    planEnviado?: PlanSemanal
  ): PlanSemanal[] {

    const idOriginal = idTemporal ?? confirmado.id;

    const actual = planes.find(
      plan => plan.id === idOriginal
    );

    // Conservar los cambios realizados durante el envío.
    const resultado =
      actual &&
        planEnviado &&
        !this.iguales(actual, planEnviado)
        ? {
          ...actual,
          id: confirmado.id
        }
        : confirmado;

    const restantes = planes.filter(
      plan =>
        plan.id !== idOriginal &&
        plan.id !== confirmado.id
    );

    // No recuperar una rutina descartada durante el envío.
    if (planEnviado && !actual) {
      return restantes;
    }

    restantes.push(resultado);

    return restantes;
  }

  // Conservar localmente una rutina confirmada por la API.
  async guardarRutinaRemota(
    clienteId: string,
    rutina: RutinaDetalleApi,
    idTemporal?: string,
    planEnviado?: PlanSemanal
  ): Promise<PlanSemanal> {
    const propietarioId = this.obtenerPropietarioId();

    const claveRegistro = this.claveRegistro(
      clienteId,
      propietarioId
    );

    const claveLocal = this.clave(
      clienteId,
      propietarioId
    );

    if (String(rutina.cliente.id) !== clienteId) {
      throw new Error(
        'La rutina no corresponde al cliente seleccionado.'
      );
    }
    const plan = this.convertirRutinaApi(rutina);

    // Recuperar las rutinas confirmadas del entrenador.
    const registro = await this.obtenerRegistro(
      'servidorPlanes',
      clienteId,
      propietarioId
    );

    const confirmados = (registro?.planes ?? [])
      .filter(actual => actual.id.startsWith('api:'));

    const indiceConfirmado = confirmados.findIndex(
      actual => actual.id === plan.id
    );

    if (indiceConfirmado >= 0) {
      confirmados[indiceConfirmado] = plan;
    } else {
      confirmados.push(plan);
    }

    const bd = await this.abrirBD();

    // Registrar la versión confirmada por la API.
    await new Promise<void>((resolve, reject) => {

      const tx = bd.transaction(
        'servidorPlanes',
        'readwrite'
      );

      const creacionesEnCurso = {
        ...registro?.creacionesEnCurso
      };

      // La API confirmó la creación de la rutina.
      if (idTemporal) {
        delete creacionesEnCurso[idTemporal];
      }

      const confirmacion: RegistroPlanes = {
        clienteId: claveRegistro,
        clienteIdReal: clienteId,
        propietarioId,
        planes: structuredClone(confirmados),

        idsSincronizados: {
          ...registro?.idsSincronizados,
          ...(idTemporal && idTemporal !== plan.id
            ? { [idTemporal]: plan.id }
            : {})
        },

        creacionesEnCurso,

        recibidoEn: new Date().toISOString()
      };

      tx.objectStore('servidorPlanes').put(confirmacion);

      tx.oncomplete = () => resolve();

      tx.onabort = () => reject(
        tx.error ??
        new Error('No se pudo registrar la confirmación.')
      );
    });

    // Recuperar la versión local más reciente.
    const locales = await this.listar(
      clienteId,
      propietarioId
    );

    // Conservar los cambios realizados durante el envío.
    const planes = this.reconciliarPlanConfirmado(
      locales,
      plan,
      idTemporal,
      planEnviado
    );

    // Actualizar la copia local del entrenador.
    localStorage.setItem(
      claveLocal,
      JSON.stringify(planes)
    );

    this._actualizacion.update(valor => valor + 1);

    return structuredClone(plan);
  }

  // Retirar la copia local de una rutina archivada en la API.
  async archivarRutinaRemota(
    clienteId: string,
    planId: string
  ): Promise<void> {

    const propietarioId = this.obtenerPropietarioId();

    const claveRegistro = this.claveRegistro(
      clienteId,
      propietarioId
    );

    const claveLocal = this.clave(
      clienteId,
      propietarioId
    );

    const planes = await this.listar(
      clienteId,
      propietarioId
    );

    const restantes = planes.filter(
      plan => plan.id !== planId
    );

    // Recuperar las rutinas confirmadas del entrenador.
    const registro = await this.obtenerRegistro(
      'servidorPlanes',
      clienteId,
      propietarioId
    );

    const confirmados = (registro?.planes ?? [])
      .filter(plan =>
        plan.id.startsWith('api:') &&
        plan.id !== planId
      );

    const bd = await this.abrirBD();

    // Actualizar las rutinas confirmadas en IndexedDB.
    await new Promise<void>((resolve, reject) => {

      const tx = bd.transaction(
        'servidorPlanes',
        'readwrite'
      );

      const confirmacion: RegistroPlanes = {
        clienteId: claveRegistro,
        clienteIdReal: clienteId,
        propietarioId,
        planes: structuredClone(confirmados),

        idsSincronizados: {
          ...registro?.idsSincronizados
        },

        creacionesEnCurso: {
          ...registro?.creacionesEnCurso
        },

        recibidoEn: new Date().toISOString()
      };

      tx.objectStore('servidorPlanes').put(confirmacion);

      tx.oncomplete = () => resolve();

      tx.onabort = () => reject(
        tx.error ??
        new Error(
          'No se pudo actualizar el registro de rutinas.'
        )
      );
    });

    // Actualizar la copia local del entrenador.
    localStorage.setItem(
      claveLocal,
      JSON.stringify(restantes)
    );

    this._actualizacion.update(valor => valor + 1);
  }

  // Recuperar las rutinas reales del cliente.
  async consultarRutinasRemotas(
    clienteId: string
  ): Promise<void> {

    if (!navigator.onLine || this.sincronizando) {
      return;
    }
    const propietarioId = this.obtenerPropietarioId();

    const idCliente = Number(clienteId);

    if (
      !Number.isSafeInteger(idCliente) ||
      idCliente <= 0
    ) {
      throw new Error('Identificador de cliente inválido.');
    }
    // Consultar los resúmenes de las rutinas.
    const resumenes = await this.rutinasApiService
      .listar(idCliente);

    // Identificar las rutinas disponibles en el servidor.
    const idsRemotos = new Set(
      resumenes.map(rutina => `api:${rutina.id}`)
    );

    // Recuperar las versiones confirmadas anteriormente.
    const registroConfirmado = await this.obtenerRegistro(
      'servidorPlanes',
      clienteId,
      propietarioId
    );

    const pendientes = new Set(
      await this.planesPendientes(clienteId)
    );

    // Retirar las copias de rutinas archivadas en otro dispositivo.
    for (const plan of registroConfirmado?.planes ?? []) {

      if (
        !navigator.onLine ||
        this.sincronizando ||
        this.sessionService.getEntrenadorId() !== propietarioId
      ) {
        return;
      }

      if (
        /^api:[1-9]\d*$/.test(plan.id) &&
        !idsRemotos.has(plan.id) &&
        !pendientes.has(plan.id)
      ) {

        await this.archivarRutinaRemota(
          clienteId,
          plan.id
        );

      }

    }

    for (const resumen of resumenes) {

      if (
        !navigator.onLine ||
        this.sessionService.getEntrenadorId() !== propietarioId
      ) {
        return;
      }

      const idLocal = `api:${resumen.id}`;

      const cola = await this.obtenerRegistro(
        'colaPlanes',
        clienteId,
        propietarioId
      );

      const registro = await this.obtenerRegistro(
        'servidorPlanes',
        clienteId,
        propietarioId
      );

      // No recuperar rutinas pendientes de archivar.
      const pendienteDeArchivar =
        (cola?.archivadosPendientes ?? []).some(id => {

          const idAsociado =
            registro?.idsSincronizados?.[id] ?? id;

          return idAsociado === idLocal;
        });

      if (pendienteDeArchivar) {
        continue;
      }

      const locales = await this.listar(
        clienteId,
        propietarioId
      );

      const local = locales.find(
        plan => plan.id === idLocal
      );

      const pendientes = await this.planesPendientes(
        clienteId
      );
      // Proteger los cambios locales pendientes.
      if (local && pendientes.includes(idLocal)) {
        const rutina = await this.rutinasApiService
          .obtener(resumen.id);
        const remoto = this.convertirRutinaApi(rutina);

        if (
          this.sincronizando ||
          this.sessionService.getEntrenadorId() !== propietarioId
        ) {
          return;
        }
        // Si ambas versiones coinciden, podemos
        // registrar la confirmación del servidor.
        if (this.iguales(local, remoto)) {
          await this.guardarRutinaRemota(
            clienteId,
            rutina
          );
        }
        continue;
      }
      // Consultar los días y ejercicios completos.
      const rutina = await this.rutinasApiService
        .obtener(resumen.id);

      if (
        this.sincronizando ||
        this.sessionService.getEntrenadorId() !== propietarioId
      ) {
        return;
      }

      await this.guardarRutinaRemota(
        clienteId,
        rutina
      );
    }
  }


  // =====================================
  // INDEXEDDB
  // =====================================

  private abrirBD(): Promise<IDBDatabase> {
    if (this.conexionBD) {
      return this.conexionBD;
    }

    this.conexionBD = new Promise((resolve, reject) => {
      const solicitud = indexedDB.open(
        this.nombreBD,
        this.versionBD
      );

      solicitud.onupgradeneeded = () => {
        const bd = solicitud.result;

        for (const nombre of [
          'estadoPlanes',
          'colaPlanes',
          'servidorPlanes'
        ]) {
          if (!bd.objectStoreNames.contains(nombre)) {
            bd.createObjectStore(nombre, {
              keyPath: 'clienteId'
            });
          }
        }
      };

      solicitud.onsuccess = () => {
        const bd = solicitud.result;

        bd.onversionchange = () => {
          bd.close();
          this.conexionBD = null;
        };

        resolve(bd);
      };

      solicitud.onerror = () => {
        this.conexionBD = null;

        reject(
          solicitud.error ??
          new Error('No se pudo abrir IndexedDB.')
        );
      };
    });

    return this.conexionBD;
  }

  private async obtenerRegistro(
    almacen: string,
    clienteId: string,
    propietarioId: number = this.obtenerPropietarioId()
  ): Promise<RegistroPlanes | undefined> {

    const clave = this.claveRegistro(
      clienteId,
      propietarioId
    );

    const bd = await this.abrirBD();

    return new Promise((resolve, reject) => {
      const tx = bd.transaction(almacen, 'readonly');

      const solicitud = tx.objectStore(almacen)
        .get(clave);

      tx.oncomplete = () => {
        resolve(
          solicitud.result as RegistroPlanes | undefined
        );
      };

      tx.onabort = () => {
        reject(
          tx.error ??
          new Error('No se pudo consultar IndexedDB.')
        );
      };
    });
  }

  // Recuperar los registros pendientes del entrenador autenticado.
  private async obtenerPendientes(
    propietarioId: number = this.obtenerPropietarioId()
  ): Promise<RegistroPlanes[]> {

    const bd = await this.abrirBD();

    return new Promise((resolve, reject) => {

      const tx = bd.transaction(
        'colaPlanes',
        'readonly'
      );

      const solicitud = tx.objectStore('colaPlanes')
        .getAll();

      tx.oncomplete = () => {

        const registros = solicitud.result as RegistroPlanes[];

        resolve(
          registros.filter(registro =>
            registro.propietarioId === propietarioId &&
            typeof registro.clienteIdReal === 'string' &&
            registro.clienteId === this.claveRegistro(
              registro.clienteIdReal,
              propietarioId
            )
          )
        );
      };

      tx.onabort = () => reject(
        tx.error ??
        new Error(
          'No se pudieron consultar las rutinas pendientes.'
        )
      );
    });
  }

  // Retirar un registro pendiente si su revisión no ha cambiado.
  private async retirarPendiente(
    clienteId: string,
    revision: string,
    propietarioId: number
  ): Promise<void> {

    const clave = this.claveRegistro(
      clienteId,
      propietarioId
    );

    const bd = await this.abrirBD();

    await new Promise<void>((resolve, reject) => {

      const tx = bd.transaction(
        'colaPlanes',
        'readwrite'
      );

      const almacen = tx.objectStore('colaPlanes');
      const solicitud = almacen.get(clave);

      solicitud.onsuccess = () => {

        const actual = solicitud.result as
          RegistroPlanes | undefined;

        if (
          actual &&
          actual.propietarioId === propietarioId &&
          actual.revision === revision
        ) {
          almacen.delete(clave);
        }
      };

      tx.oncomplete = () => resolve();

      tx.onabort = () => reject(
        tx.error ??
        new Error(
          'No se pudo actualizar la cola de sincronización.'
        )
      );
    });

    this._actualizacion.update(valor => valor + 1);
  }

  // Retirar un archivado pendiente después de procesarlo.
  private async confirmarArchivado(
    clienteId: string,
    planId: string,
    propietarioId: number
  ): Promise<void> {

    const clave = this.claveRegistro(
      clienteId,
      propietarioId
    );

    const bd = await this.abrirBD();

    await new Promise<void>((resolve, reject) => {

      const tx = bd.transaction(
        ['colaPlanes', 'estadoPlanes'],
        'readwrite'
      );

      for (const nombre of ['colaPlanes', 'estadoPlanes']) {

        const almacen = tx.objectStore(nombre);
        const solicitud = almacen.get(clave);

        solicitud.onsuccess = () => {

          const actual = solicitud.result as
            RegistroPlanes | undefined;

          if (
            !actual ||
            actual.propietarioId !== propietarioId
          ) {
            return;
          }

          almacen.put({
            ...actual,
            archivadosPendientes:
              (actual.archivadosPendientes ?? [])
                .filter(id => id !== planId)
          });
        };
      }

      tx.oncomplete = () => resolve();

      tx.onabort = () => reject(
        tx.error ??
        new Error(
          'No se pudo confirmar el archivado de la rutina.'
        )
      );
    });

    this._actualizacion.update(valor => valor + 1);
  }

  // Sincronizar las rutinas archivadas sin conexión.
  private async sincronizarArchivados(
    clienteId: string,
    revision: string,
    propietarioId: number
  ): Promise<void> {

    const pendiente = await this.obtenerRegistro(
      'colaPlanes',
      clienteId,
      propietarioId
    );

    if (!pendiente || pendiente.revision !== revision) {
      return;
    }

    const archivados = pendiente.archivadosPendientes ?? [];

    for (const planId of archivados) {

      if (
        !navigator.onLine ||
        this.sessionService.getEntrenadorId() !== propietarioId
      ) {
        return;
      }

      const actual = await this.obtenerRegistro(
        'colaPlanes',
        clienteId,
        propietarioId
      );

      if (actual?.revision !== revision) {
        return;
      }

      const registro = await this.obtenerRegistro(
        'servidorPlanes',
        clienteId,
        propietarioId
      );

      // Resolver el identificador real de la rutina.
      const idAsociado =
        registro?.idsSincronizados?.[planId] ?? planId;

      const idRemoto =
        this.obtenerIdRutinaRemota(idAsociado);

      // La rutina nunca fue creada en PostgreSQL.
      if (idRemoto === null) {

        // Conservar intentos de creación de resultado incierto.
        if (registro?.creacionesEnCurso?.[planId]) {
          continue;
        }

        await this.confirmarArchivado(
          clienteId,
          planId,
          propietarioId
        );

        continue;
      }

      if (
        !navigator.onLine ||
        this.sessionService.getEntrenadorId() !== propietarioId
      ) {
        return;
      }

      // Archivar la rutina en PostgreSQL.
      try {

        await this.rutinasApiService.archivar(idRemoto);

      } catch (error) {

        // Un 404 puede indicar que ya fue archivada.
        // Verificar antes de confirmar.
        if (
          !(error instanceof HttpErrorResponse) ||
          error.status !== 404
        ) {
          throw error;
        }

        const rutinas = await this.rutinasApiService
          .listar(Number(clienteId));

        if (rutinas.some(rutina => rutina.id === idRemoto)) {
          throw error;
        }
      }

      if (
        this.sessionService.getEntrenadorId() !== propietarioId
      ) {
        return;
      }

      // Actualizar la copia local.
      await this.archivarRutinaRemota(
        clienteId,
        idAsociado
      );

      // Retirar el archivado pendiente de la cola.
      await this.confirmarArchivado(
        clienteId,
        planId,
        propietarioId
      );
    }
  }

  // Comprobar si todos los cambios del cliente están confirmados.
  private async comprobarSincronizacion(
    clienteId: string,
    revision: string,
    propietarioId: number
  ): Promise<void> {

    const registro = await this.obtenerRegistro(
      'servidorPlanes',
      clienteId,
      propietarioId
    );

    const locales = await this.listar(
      clienteId,
      propietarioId
    );

    const confirmados = registro?.planes ?? [];

    // Comprobar si existen rutinas nuevas o modificadas.
    const pendientes = this.obtenerPlanesPorSincronizar(
      locales,
      confirmados
    );

    const cola = await this.obtenerRegistro(
      'colaPlanes',
      clienteId,
      propietarioId
    );

    const archivadosPendientes =
      (cola?.archivadosPendientes ?? []).length > 0;

    // Comprobar si existen creaciones sin confirmar.
    const creacionesPendientes = Object.keys(
      registro?.creacionesEnCurso ?? {}
    ).length > 0;

    if (
      pendientes.length === 0 &&
      !archivadosPendientes &&
      !creacionesPendientes
    ) {
      await this.retirarPendiente(
        clienteId,
        revision,
        propietarioId
      );
    }
  }

  // Registrar un intento de creación antes de enviarlo a la API.
  private async registrarIntentoCreacion(
    clienteId: string,
    planId: string,
    propietarioId: number
  ): Promise<boolean> {

    const clave = this.claveRegistro(
      clienteId,
      propietarioId
    );

    const bd = await this.abrirBD();

    return new Promise<boolean>((resolve, reject) => {

      const tx = bd.transaction(
        'servidorPlanes',
        'readwrite'
      );

      const almacen = tx.objectStore('servidorPlanes');
      const solicitud = almacen.get(clave);

      let registrado = false;

      solicitud.onsuccess = () => {

        const actual = solicitud.result as
          RegistroPlanes | undefined;

        // Evitar crear una rutina que ya fue sincronizada.
        if (actual?.idsSincronizados?.[planId]) {
          return;
        }

        const registro: RegistroPlanes = {
          ...actual,
          clienteId: clave,
          clienteIdReal: clienteId,
          propietarioId,
          planes: actual?.planes ?? [],

          creacionesEnCurso: {
            ...actual?.creacionesEnCurso,
            [planId]: new Date().toISOString()
          }
        };

        almacen.put(registro);

        registrado = true;
      };

      tx.oncomplete = () => resolve(registrado);

      tx.onabort = () => reject(
        tx.error ??
        new Error(
          'No se pudo registrar el intento de creación.'
        )
      );
    });
  }

  // Retirar un intento de creación rechazado por la API.
  private async retirarIntentoCreacion(
    clienteId: string,
    planId: string,
    propietarioId: number
  ): Promise<void> {

    const clave = this.claveRegistro(
      clienteId,
      propietarioId
    );

    const bd = await this.abrirBD();

    await new Promise<void>((resolve, reject) => {

      const tx = bd.transaction(
        'servidorPlanes',
        'readwrite'
      );

      const almacen = tx.objectStore('servidorPlanes');
      const solicitud = almacen.get(clave);

      solicitud.onsuccess = () => {

        const actual = solicitud.result as
          RegistroPlanes | undefined;

        if (
          !actual ||
          actual.propietarioId !== propietarioId
        ) {
          return;
        }

        const creacionesEnCurso = {
          ...actual.creacionesEnCurso
        };

        delete creacionesEnCurso[planId];

        almacen.put({
          ...actual,
          creacionesEnCurso
        });
      };

      tx.oncomplete = () => resolve();

      tx.onabort = () => reject(
        tx.error ??
        new Error(
          'No se pudo actualizar el intento de creación.'
        )
      );
    });
  }

  // Identificar solicitudes rechazadas antes del guardado.
  private esRechazoDeCreacion(
    error: unknown
  ): boolean {

    return (
      error instanceof HttpErrorResponse &&
      [400, 401, 403, 404, 422].includes(error.status)
    );
  }

  // Enviar una rutina nueva o modificada a la API.
  private async sincronizarPlan(
    clienteId: string,
    plan: PlanSemanal,
    propietarioId: number
  ): Promise<void> {

    if (
      !navigator.onLine ||
      this.obtenerPropietarioId() !== propietarioId
    ) {
      throw new Error(
        'No hay conexión o la sesión ha cambiado.'
      );
    }

    const datos = await this.prepararPlanApi(
      clienteId,
      plan
    );

    const registro = await this.obtenerRegistro(
      'servidorPlanes',
      clienteId,
      propietarioId
    );

    const idAsociado =
      registro?.idsSincronizados?.[plan.id] ?? plan.id;

    const idRemoto =
      this.obtenerIdRutinaRemota(idAsociado);

    if (
      !navigator.onLine ||
      this.obtenerPropietarioId() !== propietarioId
    ) {
      throw new Error(
        'No se puede continuar con la sincronización.'
      );
    }

    let respuesta: RutinaDetalleApi;
    let planEnviado = plan;

    if (idRemoto !== null) {

      // Actualizar una rutina existente.
      const {
        clienteId: _,
        operacionId: __,
        ...datosEdicion
      } = datos;

      respuesta = await this.rutinasApiService.editar(
        idRemoto,
        datosEdicion
      );

    } else {

      // Reutilizar el UUID de la rutina en cada intento.
      const operacionId = plan.id;

      const registrado = await this.registrarIntentoCreacion(
        clienteId,
        plan.id,
        propietarioId
      );

      if (!registrado) {
        throw new Error(
          'La rutina ya tiene una sincronización registrada.'
        );
      }

      if (
        !navigator.onLine ||
        this.obtenerPropietarioId() !== propietarioId
      ) {
        throw new Error(
          'La sincronización fue interrumpida antes del envío.'
        );
      }

      try {

        respuesta = await this.rutinasApiService.crear({
          ...datos,
          operacionId
        });

      } catch (error) {

        if (this.esRechazoDeCreacion(error)) {

          await this.retirarIntentoCreacion(
            clienteId,
            plan.id,
            propietarioId
          );
        }

        throw error;
      }

      // Comprobar que la API reconoce la operación.
      if (respuesta.operacionId !== operacionId) {
        throw new Error(
          'El servidor no confirmó el identificador de operación.'
        );
      }

      // Evitar recuperar automáticamente una rutina archivada.
      if (respuesta.estado === 'archivada') {
        throw new Error(
          'La rutina fue archivada en el servidor.'
        );
      }

      // Conservar posibles cambios locales realizados
      // después de un intento anterior de creación.
      planEnviado = {
        ...this.convertirRutinaApi(respuesta),
        id: plan.id
      };
    }

    if (this.obtenerPropietarioId() !== propietarioId) {
      throw new Error(
        'La sesión cambió durante la sincronización.'
      );
    }

    // Registrar la respuesta confirmada por la API.
    await this.guardarRutinaRemota(
      clienteId,
      respuesta,
      plan.id,
      planEnviado
    );
  }

  // =====================================
  // COMPARACIÓN POR PLAN
  // =====================================

  // Comparar únicamente el contenido relevante de las rutinas.
  private iguales(
    local: PlanSemanal,
    recibido: PlanSemanal
  ): boolean {

    const normalizar = (plan: PlanSemanal) => ({
      id: plan.id,
      nombre: plan.nombre.trim(),
      fechaInicio: plan.fechaInicio,
      fechaFin: plan.fechaFin,

      dias: plan.dias.map(dia => ({
        dia: dia.dia,
        nombre: dia.nombre.trim(),

        ejercicios: dia.ejercicios.map(ejercicio => ({
          ejercicioId: ejercicio.ejercicioId,
          series: ejercicio.series,
          repeticiones: ejercicio.repeticiones
        }))
      })).sort(
        (a, b) => a.dia.localeCompare(b.dia)
      )
    });

    return (
      JSON.stringify(normalizar(local)) ===
      JSON.stringify(normalizar(recibido))
    );
  }

  // Consultar las rutinas confirmadas por el servidor.
  async listarConfirmados(
    clienteId: string
  ): Promise<PlanSemanal[]> {

    const propietarioId = this.obtenerPropietarioId();

    const registro = await this.obtenerRegistro(
      'servidorPlanes',
      clienteId,
      propietarioId
    );

    if (
      this.obtenerPropietarioId() !== propietarioId
    ) {
      throw new Error(
        'La sesión del entrenador ha cambiado.'
      );
    }

    const planes = (registro?.planes ?? []).filter(
      plan =>
        /^api:[1-9]\d*$/.test(plan.id) &&
        plan.estado !== 'archivada'
    );

    return structuredClone(planes);

  }

  async planesPendientes(
    clienteId: string
  ): Promise<string[]> {

    const locales = await this.listar(clienteId);

    const registro = await this.obtenerRegistro(
      'servidorPlanes',
      clienteId
    );

    const recibidos = registro?.planes ?? [];

    return locales
      .filter(plan => {

        // Una rutina local todavía no existe en PostgreSQL.
        if (!plan.id.startsWith('api:')) {
          return true;
        }

        const recibido = recibidos.find(
          actual => actual.id === plan.id
        );

        // Comprobar si existen cambios sin enviar.
        return (
          !recibido ||
          !this.iguales(plan, recibido)
        );
      })
      .map(plan => plan.id);
  }

  // Consultar las creaciones cuyo resultado no se ha confirmado.
  async creacionesSinConfirmar(
    clienteId: string
  ): Promise<string[]> {

    const propietarioId = this.obtenerPropietarioId();

    const registro = await this.obtenerRegistro(
      'servidorPlanes',
      clienteId,
      propietarioId
    );

    if (
      this.sessionService.getEntrenadorId() !== propietarioId
    ) {
      throw new Error(
        'La sesión del entrenador ha cambiado.'
      );
    }

    return Object.keys(
      registro?.creacionesEnCurso ?? {}
    );
  }

  private async encolar(
    clienteId: string,
    planes: PlanSemanal[],
    propietarioId: number = this.obtenerPropietarioId(),
    planArchivadoId?: string
  ): Promise<void> {

    const clave = this.claveRegistro(
      clienteId,
      propietarioId
    );

    const bd = await this.abrirBD();
    const revision = crypto.randomUUID();

    await new Promise<void>((resolve, reject) => {

      const tx = bd.transaction(
        ['estadoPlanes', 'colaPlanes'],
        'readwrite'
      );

      const cola = tx.objectStore('colaPlanes');
      const solicitud = cola.get(clave);

      solicitud.onsuccess = () => {

        const anterior = solicitud.result as
          RegistroPlanes | undefined;

        const archivadosPendientes = new Set(
          anterior?.archivadosPendientes ?? []
        );

        // Registrar la rutina que se desea archivar.
        if (planArchivadoId) {
          archivadosPendientes.add(planArchivadoId);
        }

        const registro: RegistroPlanes = {
          clienteId: clave,
          clienteIdReal: clienteId,
          propietarioId,
          revision,
          contenido: JSON.stringify(planes),
          planes: structuredClone(planes),
          archivadosPendientes: [...archivadosPendientes],
          actualizadoEn: new Date().toISOString()
        };

        tx.objectStore('estadoPlanes').put(registro);
        cola.put(registro);
      };

      tx.oncomplete = () => resolve();

      tx.onabort = () => reject(
        tx.error ??
        new Error(
          'No se pudo registrar el cambio pendiente.'
        )
      );
    });

    this._actualizacion.update(valor => valor + 1);
  }

  private async persistir(
    clienteId: string,
    planes: PlanSemanal[],
    propietarioId: number = this.obtenerPropietarioId(),
    planArchivadoId?: string
  ): Promise<void> {

    if (this.obtenerPropietarioId() !== propietarioId) {
      throw new Error(
        'La sesión del entrenador ha cambiado.'
      );
    }

    const claveLocal = this.clave(clienteId);

    // Guardar las rutinas localmente.
    localStorage.setItem(
      claveLocal,
      JSON.stringify(planes)
    );

    this._actualizacion.update(valor => valor + 1);

    try {
      // Registrar los cambios pendientes del entrenador.
      await this.encolar(
        clienteId,
        planes,
        propietarioId,
        planArchivadoId
      );

    } catch (error) {
      console.error(
        'Plan guardado, pero no se pudo actualizar la cola:',
        error
      );

      throw new Error(
        'El plan quedó guardado localmente, pero no se pudo ' +
        'registrar correctamente su estado de sincronización.'
      );
    }
  }

  // =====================================
  // CREAR Y EDITAR PLAN
  // =====================================

  async guardar(
    clienteId: string,
    datos: DatosGuardarPlan
  ): Promise<PlanSemanal> {

    const propietarioId = this.obtenerPropietarioId();

    this.validar(datos);

    const planes = await this.listar(
      clienteId,
      propietarioId
    );

    const indice = datos.id
      ? planes.findIndex(plan => plan.id === datos.id)
      : -1;

    if (datos.id && indice < 0) {
      throw new Error(
        'El plan que quieres modificar no está disponible.'
      );
    }

    const ahora = new Date().toISOString();
    let resultado: PlanSemanal;

    if (indice < 0) {
      resultado = {
        ...structuredClone(datos),
        id: crypto.randomUUID(),
        nombre: datos.nombre.trim(),
        creadoEn: ahora
      };

      planes.push(resultado);

    } else {
      const anterior = planes[indice];

      resultado = {
        ...anterior,
        ...structuredClone(datos),
        id: anterior.id,
        nombre: datos.nombre.trim(),
        creadoEn: anterior.creadoEn,
        actualizadoEn: ahora
      };

      planes[indice] = resultado;
    }

    await this.persistir(
      clienteId,
      planes,
      propietarioId
    );

    return structuredClone(resultado);
  }

  // =====================================
  // ELIMINAR PLAN
  // =====================================

  async eliminar(
    clienteId: string,
    planId: string
  ): Promise<void> {

    const propietarioId = this.obtenerPropietarioId();

    const planes = await this.listar(
      clienteId,
      propietarioId
    );

    const restantes = planes.filter(
      plan => plan.id !== planId
    );

    if (restantes.length === planes.length) {
      throw new Error(
        'El plan que quieres eliminar no está disponible.'
      );
    }

    await this.persistir(
      clienteId,
      restantes,
      propietarioId,
      planId
    );
  }
  // Sincronizar las rutinas pendientes del entrenador.
  async sincronizarPendientes(): Promise<void> {

    if (this.sincronizando || !navigator.onLine) {
      return;
    }
    const propietarioId = this.obtenerPropietarioId();

    if (!this.sessionService.puedeUsarModoOffline()) {
      return;
    }
    this.sincronizando = true;
    try {
      const pendientes = await this.obtenerPendientes(
        propietarioId
      );
      for (const pendiente of pendientes) {
        if (
          !navigator.onLine ||
          this.sessionService.getEntrenadorId() !== propietarioId
        ) {
          break;
        }
        const clienteId = pendiente.clienteIdReal;
        if (!clienteId || !pendiente.revision) {
          continue;
        }
        try {
          const locales = await this.listar(
            clienteId,
            propietarioId
          );
          const registro = await this.obtenerRegistro(
            'servidorPlanes',
            clienteId,
            propietarioId
          );
          const confirmados = registro?.planes ?? [];
          const planesPendientes =
            this.obtenerPlanesPorSincronizar(
              locales,
              confirmados
            );
          for (const plan of planesPendientes) {
            if (
              !navigator.onLine ||
              this.sessionService.getEntrenadorId() !== propietarioId
            ) {
              break;
            }
            const actual = await this.obtenerRegistro(
              'colaPlanes',
              clienteId,
              propietarioId
            );
            if (actual?.revision !== pendiente.revision) {
              break;
            }
            try {

              await this.sincronizarPlan(
                clienteId,
                plan,
                propietarioId
              );

            } catch (error) {

              console.error(
                `No se pudo sincronizar la rutina "${plan.nombre}":`,
                error
              );

              // Conservar los cambios pendientes y detener el envío
              // de las rutinas de este cliente para respetar su orden.
              break;
            }
          }
          // Comprobar si todos los cambios fueron confirmados.
          if (
            navigator.onLine &&
            this.sessionService.getEntrenadorId() === propietarioId
          ) {
            await this.sincronizarArchivados(
              clienteId,
              pendiente.revision,
              propietarioId
            );

            await this.comprobarSincronizacion(
              clienteId,
              pendiente.revision,
              propietarioId
            );
          }
        } catch (error) {
          console.error(
            `No se pudieron sincronizar las rutinas del cliente ${clienteId}:`,
            error
          );
        }
      }
    } catch (error) {
      console.error(
        'No se pudo procesar la cola de rutinas:',
        error
      );
    } finally {
      this.sincronizando = false;
      this._actualizacion.update(valor => valor + 1);
    }
  }


}
