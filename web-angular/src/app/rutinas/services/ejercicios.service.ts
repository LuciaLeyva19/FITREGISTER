import { Injectable, inject, signal } from '@angular/core';
import { CatalogoRemotoService } from './catalogo-remoto.service';
import { EjercicioApi, EjerciciosApiService, DatosEjercicioApi } from './ejercicios-api.service';
import { ImagenesApiService } from './imagenes-api.service';
import { EjercicioCatalogo } from '../models/plan.model';
import { SessionService } from '../../core/session.service';

export interface DatosEjercicio {
  id?: string;
  revisionEsperada?: string;
  nombre: string;
  grupoMuscular: string;
  instrucciones: string[];
  imagenBlob?: Blob;
}

@Injectable({
  providedIn: 'root'
})
export class EjerciciosService {
  private readonly nombreBD = 'fitregister-catalogo-ejercicios-demo';
  private readonly versionBD = 1;
  private readonly almacen = 'ejercicios';
  private readonly catalogoRemoto = inject(CatalogoRemotoService);
  private readonly ejerciciosApiService = inject(EjerciciosApiService);
  private readonly imagenesApiService = inject(ImagenesApiService);
  private readonly sessionService = inject(SessionService);
  private sincronizando = false;
  private conexionBD: Promise<IDBDatabase> | null = null;
  private urlsTemporales = new Map<string, string>();
  private readonly _catalogo =
    signal<EjercicioCatalogo[]>([]);

  readonly catalogo = this._catalogo.asReadonly();

  private readonly iniciales: EjercicioCatalogo[] = [
    {
      id: 'hip-thrust',
      nombre: 'Hip thrust',
      grupoMuscular: 'Glúteos',
      imagen: '/assets/img/ejercicios/hip-thrust.png',
      instrucciones: [
        'Apoya la parte alta de la espalda en un banco y coloca los pies en el suelo.',
        'Eleva la cadera hasta alinear el tronco y los muslos.',
        'Baja la cadera con control.'
      ],
      propio: false,
      archivado: false,
      pendiente: false,
      revision: 'inicial',
      sincronizado: true,
      orden: 0
    },
    {
      id: 'hip-thrust-mancuerna',
      nombre: 'Hip thrust con mancuerna',
      grupoMuscular: 'Glúteos',
      imagen:
        '/assets/img/ejercicios/hip-thrust-mancuerna.png',
      instrucciones: [
        'Apoya la parte alta de la espalda en un banco y sujeta la mancuerna sobre la cadera.',
        'Empuja el suelo con los pies para elevar la cadera.',
        'Desciende con control mientras sostienes la mancuerna.'
      ],
      propio: false,
      archivado: false,
      pendiente: false,
      revision: 'inicial',
      sincronizado: true,
      orden: 1
    },
    {
      id: 'sentadilla',
      nombre: 'Sentadilla',
      grupoMuscular: 'Piernas',
      imagen: '',
      instrucciones: [
        'Coloca los pies aproximadamente al ancho de los hombros.',
        'Flexiona las caderas y las rodillas para bajar con control.',
        'Empuja el suelo con los pies para volver a la posición inicial.'
      ],
      propio: false,
      archivado: false,
      pendiente: false,
      revision: 'inicial',
      sincronizado: true,
      orden: 2
    }
  ];

  /* =====================================
     Conexión con IndexedDB
     ===================================== */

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
        const tx = solicitud.transaction!;

        let ejercicios: IDBObjectStore;

        if (!bd.objectStoreNames.contains(this.almacen)) {
          ejercicios = bd.createObjectStore(
            this.almacen,
            { keyPath: 'id' }
          );

          this.iniciales.forEach(ejercicio => {
            ejercicios.add(ejercicio);
          });
        } else {
          ejercicios = tx.objectStore(this.almacen);
        }

        if (!bd.objectStoreNames.contains('servidorEjercicios')) {
          bd.createObjectStore(
            'servidorEjercicios',
            { keyPath: 'id' }
          );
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
          new Error('No se pudo abrir el catálogo.')
        );
      };

      solicitud.onblocked = () => {
        console.warn(
          'IndexedDB está bloqueada por otra pestaña.'
        );
      };
    });

    return this.conexionBD;
  }

  /* =====================================
     Consultar catálogo
     ===================================== */

  private async leerTodos(): Promise<EjercicioCatalogo[]> {
    const bd = await this.abrirBD();

    return new Promise((resolve, reject) => {
      const tx = bd.transaction(
        this.almacen,
        'readonly'
      );

      const solicitud = tx
        .objectStore(this.almacen)
        .getAll();

      tx.oncomplete = () => {
        resolve(
          solicitud.result as EjercicioCatalogo[]
        );
      };

      tx.onabort = () => {
        reject(
          tx.error ??
          new Error('No se pudo leer el catálogo.')
        );
      };
    });
  }

  async cargarCatalogo(): Promise<void> {
    const registros = await this.leerTodos();

    registros.sort(
      (a, b) => (a.orden ?? 0) - (b.orden ?? 0)
    );

    const catalogo = registros.map(ejercicio => {
      const anterior = this.urlsTemporales.get(
        ejercicio.id
      );

      if (anterior) {
        URL.revokeObjectURL(anterior);
        this.urlsTemporales.delete(ejercicio.id);
      }

      let imagen = ejercicio.imagen;

      if (ejercicio.imagenBlob instanceof Blob) {
        imagen = URL.createObjectURL(
          ejercicio.imagenBlob
        );

        this.urlsTemporales.set(
          ejercicio.id,
          imagen
        );
      } else if (!ejercicio.propio) {
        const inicial = this.iniciales.find(
          e => e.id === ejercicio.id
        );

        imagen = inicial?.imagen ?? imagen;
      }

      return {
        ...ejercicio,
        imagen,
        propio:
          ejercicio.propio ??
          ejercicio.revision !== 'inicial',
        archivado: Boolean(ejercicio.archivado),
        pendiente: ejercicio.sincronizado === false
      };
    });


    const remotos = await this.catalogoRemoto.cargar();

    const ejerciciosApi = remotos.map(
      ejercicio => this.convertirEjercicioApi(ejercicio)
    );

    // Conservar los ejercicios locales pendientes.
    const propietarioId = this.sessionService.getEntrenadorId();
    // Mostrar únicamente los ejercicios pendientes
    // del entrenador autenticado.
    const localesPendientes = catalogo.filter(
      ejercicio =>
        propietarioId !== null &&
        ejercicio.propio &&
        ejercicio.propietarioId === propietarioId &&
        ejercicio.sincronizado === false
    );

    // Identificar ejercicios remotos con cambios locales pendientes.
    const idsPendientes = new Set(
      localesPendientes
        .map(ejercicio => ejercicio.idRemoto)
        .filter(id => id !== undefined)
    );

    // Evitar duplicados y priorizar los cambios locales.
    const remotosDisponibles = ejerciciosApi.filter(
      ejercicio =>
        ejercicio.idRemoto === undefined ||
        !idsPendientes.has(ejercicio.idRemoto)
    );

    // Actualizar el catálogo visible.
    this._catalogo.set([
      ...remotosDisponibles,
      ...localesPendientes
    ]);

  }

  //convierte un ejercicios de postgreSQL al formato utilizado en la PWA
  convertirEjercicioApi(
    ejercicio: EjercicioApi
  ): EjercicioCatalogo {
    return {
      id: `api:${ejercicio.id}`,
      idRemoto: ejercicio.id,
      nombre: ejercicio.nombre,
      grupoMuscular: ejercicio.grupoMuscular,
      instrucciones: ejercicio.instrucciones
        ? ejercicio.instrucciones
          .split('\n')
          .map(texto => texto.trim())
          .filter(Boolean)
        : [],
      imagen: ejercicio.imagenUrl ?? '',
      propio: ejercicio.tipo === 'personalizado',
      archivado: false,
      pendiente: false,
      sincronizado: true
    };
  }

  // Obtener el ID de PostgreSQL asociado a un ejercicio.
  async obtenerIdRemoto(id: string): Promise<number | null> {

    const propietarioId = this.sessionService.getEntrenadorId();

    if (propietarioId === null) {
      return null;
    }

    // Ejercicios que ya tienen un identificador de la API.
    if (/^api:[1-9]\d*$/.test(id)) {

      const idRemoto = Number(id.replace('api:', ''));

      return Number.isSafeInteger(idRemoto) && idRemoto > 0
        ? idRemoto
        : null;
    }

    // Buscar el ejercicio creado localmente.
    const registros = await this.leerTodos();

    if (this.sessionService.getEntrenadorId() !== propietarioId) {
      return null;
    }

    const ejercicio = registros.find(
      actual =>
        actual.id === id &&
        actual.propietarioId === propietarioId &&
        !actual.archivado &&
        actual.sincronizado === true
    );

    const idRemoto = ejercicio?.idRemoto;

    if (
      typeof idRemoto !== 'number' ||
      !Number.isSafeInteger(idRemoto) ||
      idRemoto <= 0
    ) {
      return null;
    }

    return idRemoto;
  }

  // Registrar la confirmación de un ejercicio sincronizado.
  async confirmarSincronizacion(
    idLocal: string,
    revisionEnviada: string,
    ejercicioApi: EjercicioApi
  ): Promise<void> {

    const bd = await this.abrirBD();

    await new Promise<void>((resolve, reject) => {

      const tx = bd.transaction(
        this.almacen,
        'readwrite'
      );

      const almacen = tx.objectStore(this.almacen);

      const solicitud = almacen.get(idLocal);

      solicitud.onsuccess = () => {

        const actual = solicitud.result as
          EjercicioCatalogo | undefined;

        if (!actual) {
          tx.abort();
          return;
        }

        // Comprobar si hubo cambios durante la sincronización.
        const mismaRevision =
          actual.revision === revisionEnviada;

        const registro: EjercicioCatalogo = {
          ...actual,
          idRemoto: ejercicioApi.id,
          imagen: mismaRevision
            ? ejercicioApi.imagenUrl ?? ''
            : actual.imagen,
          pendiente: !mismaRevision,
          sincronizado: mismaRevision
        };

        almacen.put(registro);
      };

      tx.oncomplete = () => resolve();

      tx.onabort = () => reject(
        tx.error ??
        new Error(
          'No se pudo confirmar la sincronización del ejercicio.'
        )
      );
    });
  }
  // Conservar la información de la imagen subida a Cloudinary.
  private async guardarImagenSubida(
    idLocal: string,
    propietarioId: number,
    revisionEsperada: string,
    imagen: {
      imagenUrl: string;
      imagenPublicId: string;
    }
  ): Promise<void> {

    const bd = await this.abrirBD();

    await new Promise<void>((resolve, reject) => {

      const tx = bd.transaction(
        this.almacen,
        'readwrite'
      );

      const almacen = tx.objectStore(this.almacen);
      const solicitud = almacen.get(idLocal);

      solicitud.onsuccess = () => {

        const actual = solicitud.result as
          EjercicioCatalogo | undefined;

        if (
          !actual ||
          actual.propietarioId !== propietarioId ||
          actual.revision !== revisionEsperada ||
          actual.archivado
        ) {
          tx.abort();
          return;
        }

        almacen.put({
          ...actual,
          imagenUrl: imagen.imagenUrl,
          imagenPublicId: imagen.imagenPublicId
        });
      };

      tx.oncomplete = () => resolve();

      tx.onabort = () => reject(
        tx.error ??
        new Error(
          'No se pudo guardar la confirmación de la imagen.'
        )
      );
    });
  }

  // Buscar un ejercicio previamente registrado en PostgreSQL.
  private async buscarEjercicioRemoto(
    imagenPublicId: string
  ): Promise<EjercicioApi | undefined> {

    const ejercicios = await this.ejerciciosApiService.listar();

    return ejercicios.find(
      ejercicio =>
        ejercicio.tipo === 'personalizado' &&
        ejercicio.imagenPublicId === imagenPublicId
    );
  }

  // Sincronizar los ejercicios creados sin conexión.
  async sincronizarPendientes(): Promise<void> {
    if (this.sincronizando || !navigator.onLine) {
      return;
    }
    const propietarioId =
      this.sessionService.getEntrenadorId();
    const token = this.sessionService.getToken();
    if (propietarioId === null || !token) {
      return;
    }
    this.sincronizando = true;
    try {
      const registros = await this.leerTodos();

      const pendientes = registros.filter(
        ejercicio =>
          ejercicio.propio &&
          ejercicio.propietarioId === propietarioId &&
          !ejercicio.archivado &&
          ejercicio.sincronizado === false
      );

      for (const ejercicio of pendientes) {

        // Verificar la conexión y la sesión actual.
        if (!navigator.onLine || this.sessionService.getEntrenadorId() !== propietarioId || this.sessionService.getToken() !== token
        ) {
          break;
        }

        if (!ejercicio.revision) continue;

        try {

          const datosApi: DatosEjercicioApi = {
            nombre: ejercicio.nombre.trim(),
            grupoMuscular: ejercicio.grupoMuscular.trim(),
            instrucciones: ejercicio.instrucciones.join('\n')
          };

          // Subir la imagen almacenada localmente.
          // Reutilizar la imagen si ya fue subida.
          if (ejercicio.imagenUrl && ejercicio.imagenPublicId) {

            datosApi.imagenUrl = ejercicio.imagenUrl;
            datosApi.imagenPublicId = ejercicio.imagenPublicId;

          } else if (ejercicio.imagenBlob instanceof Blob) {

            const archivo = new File(
              [ejercicio.imagenBlob],
              'ejercicio',
              { type: ejercicio.imagenBlob.type }
            );

            const imagen = await this.imagenesApiService
              .subirImagen(archivo);

            // Guardar la confirmación de Cloudinary en IndexedDB.
            await this.guardarImagenSubida(
              ejercicio.id,
              propietarioId,
              ejercicio.revision,
              imagen
            );

            datosApi.imagenUrl = imagen.imagenUrl;
            datosApi.imagenPublicId = imagen.imagenPublicId;
          }

          // Comprobar nuevamente la conexión y la sesión.
          if (
            !navigator.onLine ||
            this.sessionService.getEntrenadorId() !== propietarioId ||
            this.sessionService.getToken() !== token
          ) {
            break;
          }


          // Buscar si el ejercicio ya fue registrado.
          const existente = !ejercicio.idRemoto && datosApi.imagenPublicId
            ? await this.buscarEjercicioRemoto(datosApi.imagenPublicId)
            : undefined;

          // Comprobar nuevamente la sesión y la conexión.
          if (
            !navigator.onLine ||
            this.sessionService.getEntrenadorId() !== propietarioId ||
            this.sessionService.getToken() !== token
          ) {
            break;
          }

          const idRemoto = ejercicio.idRemoto ?? existente?.id;

          // Actualizar el ejercicio existente o crear uno nuevo.
          const respuesta = idRemoto
            ? await this.ejerciciosApiService.editar(
              idRemoto,
              datosApi
            )
            : await this.ejerciciosApiService.crear(
              datosApi
            );

          // Registrar la confirmación en IndexedDB.
          await this.confirmarSincronizacion(
            ejercicio.id,
            ejercicio.revision,
            respuesta
          );

        } catch (error) {

          console.error(
            `No se pudo sincronizar: ${ejercicio.nombre}`,
            error
          );
        }
      }

      await this.cargarCatalogo();

    } finally {
      this.sincronizando = false;
    }
  }


  get disponibles(): EjercicioCatalogo[] {
    return this._catalogo().filter(
      ejercicio => !ejercicio.archivado
    );
  }

  buscar(texto: string): EjercicioCatalogo[] {
    const consulta = this.normalizar(texto);

    return this.disponibles.filter(ejercicio =>
      this.normalizar(ejercicio.nombre)
        .includes(consulta)
    );
  }

  obtenerPorId(
    id: string
  ): EjercicioCatalogo | undefined {
    // Incluye archivados para conservar
    // las referencias de planes anteriores.
    return this._catalogo().find(
      ejercicio => ejercicio.id === id
    );
  }

  // Recuperar un ejercicio aunque su identificador haya cambiado.
  async resolverEjercicio(
    id: string
  ): Promise<EjercicioCatalogo | undefined> {
    const actual = this.obtenerPorId(id);
    if (actual) {
      return actual;
    }
    const idRemoto = await this.obtenerIdRemoto(id);
    if (idRemoto === null) {
      return undefined;
    }
    return this.obtenerPorId(`api:${idRemoto}`);
  }

  private normalizar(texto: string): string {
    return texto
      .trim()
      .toLocaleLowerCase('es-MX')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  /* =====================================
     Validaciones
     ===================================== */

  private validarDatos(
    datos: DatosEjercicio,
    anterior?: EjercicioCatalogo
  ): void {

    const nombre = datos.nombre.trim();
    const grupo = datos.grupoMuscular.trim();

    if (nombre.length < 2 || nombre.length > 80) {
      throw new Error(
        'El nombre debe tener entre 2 y 80 caracteres.'
      );
    }

    if (grupo.length < 2 || grupo.length > 50) {
      throw new Error(
        'Selecciona un grupo muscular válido.'
      );
    }

    if (
      !Array.isArray(datos.instrucciones) ||
      datos.instrucciones.length === 0 ||
      datos.instrucciones.some(
        instruccion =>
          typeof instruccion !== 'string' ||
          !instruccion.trim()
      ) ||
      datos.instrucciones.join('\n').length > 2000
    ) {
      throw new Error(
        'Escribe instrucciones válidas de hasta 2000 caracteres.'
      );
    }

    const imagen =
      datos.imagenBlob ?? anterior?.imagenBlob;

    if (!(imagen instanceof Blob) || !imagen.size) {
      throw new Error('Selecciona una imagen.');
    }

    if (
      !['image/jpeg', 'image/png', 'image/webp']
        .includes(imagen.type)
    ) {
      throw new Error(
        'La imagen debe ser JPG, PNG o WebP.'
      );
    }

    if (imagen.size > 3 * 1024 * 1024) {
      throw new Error(
        'La imagen no debe superar los 3 MB.'
      );
    }
  }


  /* =====================================
     Guardar o editar ejercicio
     ===================================== */

  async guardar(
    datos: DatosEjercicio
  ): Promise<EjercicioCatalogo> {

    const propietarioId =
      this.sessionService.getEntrenadorId();

    if (propietarioId === null) {
      throw new Error(
        'Necesitas una sesión válida para guardar ejercicios.'
      );
    }

    const bd = await this.abrirBD();

    const id = datos.id ?? crypto.randomUUID();

    await new Promise<void>((resolve, reject) => {
      const tx = bd.transaction(
        this.almacen,
        'readwrite'
      );

      const almacen = tx.objectStore(
        this.almacen
      );

      let motivo: Error | null = null;

      const escribir = (
        anterior?: EjercicioCatalogo
      ) => {
        try {
          if (datos.id) {
            if (
              !anterior ||
              !anterior.propio ||
              anterior.archivado ||
              anterior.propietarioId !== propietarioId
            ) {
              throw new Error(
                'Este ejercicio no puede modificarse.'
              );
            }

            if (
              datos.revisionEsperada !==
              anterior.revision
            ) {
              throw new Error(
                'El ejercicio cambió. Vuelve a abrirlo.'
              );
            }
          }

          this.validarDatos(datos, anterior);

          const ahora = new Date().toISOString();

          const registro: EjercicioCatalogo = {
            ...anterior,
            id,
            propietarioId,
            nombre: datos.nombre.trim(),
            grupoMuscular:
              datos.grupoMuscular.trim(),
            instrucciones:
              datos.instrucciones.map(
                instruccion => instruccion.trim()
              ),
            imagen: anterior?.imagen ?? '',
            imagenBlob:
              datos.imagenBlob ??
              anterior?.imagenBlob,
            imagenUrl: datos.imagenBlob
              ? undefined
              : anterior?.imagenUrl,

            imagenPublicId: datos.imagenBlob
              ? undefined
              : anterior?.imagenPublicId,
            propio: true,
            archivado: false,
            pendiente: true,
            sincronizado: false,
            revision: crypto.randomUUID(),
            orden: anterior?.orden ?? Date.now(),
            creadoEn:
              anterior?.creadoEn ?? ahora,
            actualizadoEn: ahora
          };

          almacen.put(registro);
        } catch (error) {
          motivo = error instanceof Error
            ? error
            : new Error('No se pudo guardar.');

          tx.abort();
        }
      };

      if (datos.id) {
        const solicitud = almacen.get(
          datos.id
        );

        solicitud.onsuccess = () => {
          escribir(
            solicitud.result as
            EjercicioCatalogo | undefined
          );
        };
      } else {
        escribir();
      }

      tx.oncomplete = () => resolve();

      tx.onabort = () => reject(
        motivo ??
        tx.error ??
        new Error('No se pudo guardar el ejercicio.')
      );
    });

    await this.cargarCatalogo();

    const ejercicio = this.obtenerPorId(id);

    if (!ejercicio) {
      throw new Error(
        'No se pudo recuperar el ejercicio guardado.'
      );
    }

    return ejercicio;
  }

  /* =====================================
     Archivar ejercicio propio
     ===================================== */

  async archivar(
    id: string,
    revisionEsperada: string
  ): Promise<void> {

    const propietarioId =
      this.sessionService.getEntrenadorId();

    if (propietarioId === null) {
      throw new Error(
        'Necesitas una sesión válida para archivar ejercicios.'
      );
    }

    const bd = await this.abrirBD();
    await new Promise<void>((resolve, reject) => {
      const tx = bd.transaction(
        this.almacen,
        'readwrite'
      );

      const almacen = tx.objectStore(
        this.almacen
      );

      let motivo: Error | null = null;

      const solicitud = almacen.get(id);

      solicitud.onsuccess = () => {
        try {
          const ejercicio =
            solicitud.result as
            EjercicioCatalogo | undefined;

          if (!ejercicio || !ejercicio.propio || ejercicio.propietarioId !== propietarioId) {
            throw new Error(
              'Solo puedes archivar ejercicios de tu cuenta.'
            );
          }

          if (ejercicio.archivado) {
            return;
          }

          if (
            ejercicio.revision !==
            revisionEsperada
          ) {
            throw new Error(
              'El ejercicio cambió. Vuelve a intentarlo.'
            );
          }

          almacen.put({
            ...ejercicio,
            archivado: true,
            sincronizado: false,
            pendiente: true,
            revision: crypto.randomUUID(),
            actualizadoEn:
              new Date().toISOString()
          });
        } catch (error) {
          motivo = error instanceof Error
            ? error
            : new Error('No se pudo archivar.');

          tx.abort();
        }
      };

      tx.oncomplete = () => resolve();

      tx.onabort = () => reject(
        motivo ??
        tx.error ??
        new Error('No se pudo archivar el ejercicio.')
      );
    });

    await this.cargarCatalogo();
  }
}
