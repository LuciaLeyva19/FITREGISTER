import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LimitePlan {
    usados: number;
    maximo: number | null;
}

export interface Suscripcion {
    plan: 'FREE' | 'PRO';
    estado: string;
    fechaInicio: string | null;
    fechaVencimiento: string | null;
    diasRestantes: number | null;
    pruebaUtilizada: boolean;
    puedeActivarPrueba: boolean;

    limites: {
        clientes: LimitePlan;
        ejerciciosPersonalizados: LimitePlan;
        diasHistorial: number | null;
    };
}

interface RespuestaSuscripcion {
    suscripcion: Suscripcion;
}

@Injectable({
    providedIn: 'root'
})
export class SuscripcionesApiService {

    private readonly http = inject(HttpClient);

    private readonly apiUrl =
        `${environment.apiUrl}/suscripciones`;

    // Consultar el plan actual del entrenador.
    async obtenerActual(): Promise<Suscripcion> {

        const respuesta = await firstValueFrom(
            this.http.get<RespuestaSuscripcion>(
                `${this.apiUrl}/actual`
            )
        );

        return respuesta.suscripcion;
    }

    // Activar la prueba gratuita de Plan Pro.
    async activarPro(): Promise<Suscripcion> {

        const respuesta = await firstValueFrom(
            this.http.post<RespuestaSuscripcion>(
                `${this.apiUrl}/activar-pro`,
                {}
            )
        );

        return respuesta.suscripcion;
    }
}