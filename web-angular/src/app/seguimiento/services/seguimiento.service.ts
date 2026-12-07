import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { SessionService } from '../../core/session.service';
import { ClientesService } from '../../clientes/services/clientes.service';
import { RespuestaSesiones } from '../models/sesion-api.model';
import { environment } from '../../../environments/environment';

interface CacheHistorial {
    clave: string;
    respuesta: RespuestaSesiones;
    actualizadoEn: string;
}

export interface ResultadoHistorial extends RespuestaSesiones {
    desdeCache: boolean;
}

@Injectable({
    providedIn: 'root'
})
export class SeguimientoService {

    private readonly http = inject(HttpClient);
    private readonly sessionService = inject(SessionService);
    private readonly clientesService = inject(ClientesService);

    private readonly apiUrl = environment.apiUrl;

    private readonly nombreBD =
        'fitregister-seguimiento';

    private readonly almacen = 'historial';

    // BASE DE DATOS LOCAL

    private abrirBD(): Promise<IDBDatabase> {

        return new Promise((resolve, reject) => {

            const solicitud = indexedDB.open(
                this.nombreBD,
                1
            );

            solicitud.onupgradeneeded = () => {

                const bd = solicitud.result;

                if (!bd.objectStoreNames.contains(this.almacen)) {

                    bd.createObjectStore(this.almacen, {
                        keyPath: 'clave'
                    });
                }
            };

            solicitud.onsuccess = () =>
                resolve(solicitud.result);

            solicitud.onerror = () =>
                reject(
                    solicitud.error ??
                    new Error('No se pudo abrir IndexedDB.')
                );
        });
    }

    private async guardarCache(
        registro: CacheHistorial
    ): Promise<void> {

        const bd = await this.abrirBD();

        try {

            await new Promise<void>((resolve, reject) => {

                const tx = bd.transaction(
                    this.almacen,
                    'readwrite'
                );

                tx.objectStore(this.almacen).put(registro);

                tx.oncomplete = () => resolve();

                tx.onabort = () => reject(
                    tx.error ??
                    new Error('No se pudo guardar el historial.')
                );
            });

        } finally {

            bd.close();
        }
    }

    private async leerCache(
        clave: string
    ): Promise<CacheHistorial | undefined> {

        const bd = await this.abrirBD();

        try {

            return await new Promise((resolve, reject) => {

                const tx = bd.transaction(
                    this.almacen,
                    'readonly'
                );

                const solicitud = tx
                    .objectStore(this.almacen)
                    .get(clave);

                tx.oncomplete = () => {
                    resolve(
                        solicitud.result as
                        CacheHistorial | undefined
                    );
                };

                tx.onabort = () => reject(
                    tx.error ??
                    new Error('No se pudo consultar el historial.')
                );
            });

        } finally {

            bd.close();
        }
    }

    private async eliminarCache(
        clave: string
    ): Promise<void> {

        const bd = await this.abrirBD();

        try {

            await new Promise<void>((resolve, reject) => {

                const tx = bd.transaction(
                    this.almacen,
                    'readwrite'
                );

                tx.objectStore(this.almacen).delete(clave);

                tx.oncomplete = () => resolve();

                tx.onabort = () => reject(tx.error);
            });

        } finally {

            bd.close();
        }
    }

    // LÍMITE DEL HISTORIAL SIN CONEXIÓN

    private limiteOffline(): string {

        const hoy = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Hermosillo',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(new Date());

        const fecha = new Date(`${hoy}T12:00:00Z`);

        fecha.setUTCDate(fecha.getUTCDate() - 29);

        return fecha.toISOString().slice(0, 10);
    }

    // CONSULTA DEL HISTORIAL

    async consultarHistorial(
        clienteId: number,
        desde?: string,
        hasta?: string
    ): Promise<ResultadoHistorial> {

        const entrenadorId =
            this.sessionService.getEntrenadorId();

        const token = this.sessionService.getToken();

        if (entrenadorId === null || !token) {

            throw new Error(
                'No hay una sesión válida del entrenador.'
            );
        }

        if (
            !Number.isSafeInteger(clienteId) ||
            clienteId <= 0
        ) {

            throw new Error(
                'El cliente seleccionado no es válido.'
            );
        }

        if (desde && hasta && desde > hasta) {

            throw new Error(
                'El periodo seleccionado no es válido.'
            );
        }

        const verificarSesion = () => {

            if (
                this.sessionService.getEntrenadorId() !== entrenadorId ||
                this.sessionService.getToken() !== token
            ) {

                throw new Error(
                    'La sesión del entrenador cambió.'
                );
            }
        };

        const clave = JSON.stringify([
            entrenadorId,
            clienteId,
            desde ?? '',
            hasta ?? ''
        ]);

        const consultarLocal = async ():
            Promise<ResultadoHistorial> => {

            const clientes = await this.clientesService.listar();

            verificarSesion();

            if (!clientes.some(cliente => cliente.id === clienteId)) {

                throw new Error(
                    'El cliente no está disponible entre tus clientes vinculados.'
                );
            }

            const registro = await this.leerCache(clave);

            verificarSesion();

            if (!registro) {

                throw new Error(
                    'Todavía no hay historial guardado de esta semana. ' +
                    'Conéctate a internet para consultarlo.'
                );
            }

            const limite = [
                this.limiteOffline(),
                registro.respuesta.historialDesde
            ]
                .filter((valor): valor is string => Boolean(valor))
                .sort()
                .at(-1)!;

            return {
                ...registro.respuesta,

                historialDesde: limite,

                sesiones: registro.respuesta.sesiones.filter(
                    sesion => sesion.fecha >= limite
                ),

                desdeCache: true
            };
        };

        if (!navigator.onLine) {

            return consultarLocal();
        }

        let parametros = new HttpParams();

        if (desde) {

            parametros = parametros.set('desde', desde);
        }

        if (hasta) {

            parametros = parametros.set('hasta', hasta);
        }

        try {

            const respuesta = await firstValueFrom(
                this.http.get<RespuestaSesiones>(
                    `${this.apiUrl}/clientes/${clienteId}/sesiones`,
                    {
                        params: parametros
                    }
                )
            );

            verificarSesion();

            if (
                !respuesta ||
                !Array.isArray(respuesta.sesiones) ||
                !['FREE', 'PRO'].includes(respuesta.plan)
            ) {

                throw new Error(
                    'La respuesta del historial no es válida.'
                );
            }

            try {

                await this.guardarCache({
                    clave,
                    respuesta,
                    actualizadoEn: new Date().toISOString()
                });

            } catch (error) {

                console.error(
                    'No se pudo guardar el historial offline:',
                    error
                );
            }

            verificarSesion();

            return {
                ...respuesta,
                desdeCache: false
            };

        } catch (error) {

            verificarSesion();

            if (error instanceof HttpErrorResponse) {

                if (
                    error.status === 0 ||
                    error.status === 504
                ) {

                    return consultarLocal();
                }

                if (
                    error.status === 401 ||
                    error.status === 403 ||
                    error.status === 404
                ) {

                    try {

                        await this.eliminarCache(clave);

                    } catch (errorCache) {

                        console.error(errorCache);
                    }
                }
            }

            throw error;
        }
    }
}