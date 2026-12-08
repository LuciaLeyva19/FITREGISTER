import {
    Component,
    inject,
    OnInit,
    HostListener
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import {
    SessionService,
    Usuario
} from '../core/session.service';

@Component({
    selector: 'app-perfil',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterLink
    ],
    templateUrl: './perfil.component.html',
    styleUrls: ['./perfil.component.css']
})
export class PerfilComponent implements OnInit {

    private readonly session = inject(SessionService);
    private readonly router = inject(Router);

    usuario: Usuario | null = null;

    conectado = navigator.onLine;
    cargando = false;
    procesando = false;

    editando = false;
    cambiandoContrasena = false;
    eliminandoCuenta = false;

    mensaje = '';
    error = '';

    datos = {
        nombre: '',
        apellidos: '',
        correo: ''
    };

    contrasenaCorreo = '';

    contrasenaActual = '';
    contrasenaNueva = '';
    confirmarContrasena = '';

    contrasenaEliminar = '';
    confirmarEliminacion = false;

    ngOnInit(): void {
        void this.cargarPerfil();
    }

    get iniciales(): string {

        if (!this.usuario) return '';

        return (
            this.usuario.nombre.charAt(0) +
            this.usuario.apellidos.charAt(0)
        ).toUpperCase();
    }

    get correoModificado(): boolean {

        return this.datos.correo.trim().toLowerCase() !==
            this.usuario?.correo.toLowerCase();
    }

    @HostListener('window:online')
    alConectarse(): void {
        this.conectado = true;
        void this.cargarPerfil();
    }

    @HostListener('window:offline')
    alDesconectarse(): void {
        this.conectado = false;
        this.cancelarFormularios();
    }

    async cargarPerfil(): Promise<void> {

        if (this.cargando || this.procesando) return;

        this.usuario = this.session.getUsuarioActual();
        this.error = '';

        if (!this.conectado) return;

        this.cargando = true;

        try {

            this.usuario = await this.session.consultarPerfil();

        } catch (error) {

            this.error = this.obtenerError(
                error,
                'No se pudo actualizar el perfil.'
            );

        } finally {

            this.cargando = false;
        }
    }

    abrirEdicion(): void {

        if (!this.usuario || !this.conectado ||
            this.procesando) return;

        this.cancelarFormularios();

        this.datos = {
            nombre: this.usuario.nombre,
            apellidos: this.usuario.apellidos,
            correo: this.usuario.correo
        };

        this.editando = true;
        this.mensaje = '';
        this.error = '';
    }

    async guardarPerfil(): Promise<void> {

        if (!this.conectado || this.procesando) return;

        this.mensaje = '';
        this.error = '';

        const nombre = this.datos.nombre.trim();
        const apellidos = this.datos.apellidos.trim();
        const correo = this.datos.correo.trim().toLowerCase();

        if (
            nombre.length < 2 ||
            nombre.length > 100 ||
            apellidos.length < 2 ||
            apellidos.length > 100 ||
            !correo
        ) {

            this.error = 'Revisa los datos ingresados.';
            return;
        }

        if (this.correoModificado && !this.contrasenaCorreo) {

            this.error =
                'Ingresa tu contraseña actual para cambiar el correo.';

            return;
        }

        this.procesando = true;

        try {

            this.usuario = await this.session.editarPerfil({
                nombre,
                apellidos,
                correo,

                ...(this.correoModificado
                    ? { contrasenaActual: this.contrasenaCorreo }
                    : {})
            });

            this.cancelarFormularios();

            this.mensaje =
                'Tu información se actualizó correctamente.';

        } catch (error) {

            this.error = this.obtenerError(
                error,
                'No se pudo actualizar el perfil.'
            );

        } finally {

            this.procesando = false;
            this.contrasenaCorreo = '';
        }
    }

    abrirCambioContrasena(): void {

        if (!this.conectado || this.procesando) return;

        this.cancelarFormularios();

        this.cambiandoContrasena = true;
        this.mensaje = '';
        this.error = '';
    }

    async guardarContrasena(): Promise<void> {

        if (!this.conectado || this.procesando) return;

        this.error = '';
        this.mensaje = '';

        if (!this.contrasenaActual) {

            this.error = 'Ingresa tu contraseña actual.';
            return;
        }

        if (
            this.contrasenaNueva.length < 8 ||
            this.contrasenaNueva.length > 72
        ) {

            this.error =
                'La nueva contraseña debe tener entre 8 y 72 caracteres.';

            return;
        }

        if (
            this.contrasenaNueva === this.contrasenaActual
        ) {

            this.error =
                'La nueva contraseña debe ser distinta a la actual.';

            return;
        }

        if (
            this.contrasenaNueva !== this.confirmarContrasena
        ) {

            this.error = 'Las contraseñas no coinciden.';
            return;
        }

        this.procesando = true;

        try {

            await this.session.cambiarContrasena(
                this.contrasenaActual,
                this.contrasenaNueva
            );

            this.cancelarFormularios();

            this.mensaje =
                'Tu contraseña se actualizó correctamente.';

        } catch (error) {

            this.error = this.obtenerError(
                error,
                'No se pudo cambiar la contraseña.'
            );

        } finally {

            this.procesando = false;
            this.contrasenaActual = '';
            this.contrasenaNueva = '';
            this.confirmarContrasena = '';
        }
    }

    abrirEliminarCuenta(): void {

        if (!this.conectado || this.procesando) return;

        this.cancelarFormularios();

        this.eliminandoCuenta = true;
        this.mensaje = '';
        this.error = '';
    }

    async eliminarCuenta(): Promise<void> {

        if (
            !this.conectado ||
            this.procesando ||
            !this.confirmarEliminacion ||
            !this.contrasenaEliminar
        ) return;

        this.procesando = true;
        this.error = '';

        try {

            await this.session.eliminarCuenta(
                this.contrasenaEliminar
            );

            this.cancelarFormularios();

            await this.router.navigateByUrl(
                '/login',
                { replaceUrl: true }
            );

        } catch (error) {

            this.error = this.obtenerError(
                error,
                'No se pudo eliminar la cuenta.'
            );

        } finally {

            this.procesando = false;
            this.contrasenaEliminar = '';
            this.confirmarEliminacion = false;
        }
    }

    cancelarFormularios(): void {

        this.editando = false;
        this.cambiandoContrasena = false;
        this.eliminandoCuenta = false;

        this.contrasenaCorreo = '';
        this.contrasenaActual = '';
        this.contrasenaNueva = '';
        this.confirmarContrasena = '';

        this.contrasenaEliminar = '';
        this.confirmarEliminacion = false;
    }

    private obtenerError(
        error: unknown,
        predeterminado: string
    ): string {

        if (error instanceof HttpErrorResponse) {

            if (error.status === 0 || error.status === 504) {

                return 'No se pudo conectar con el servidor.';
            }

            if (error.status === 401) {

                this.session.logout();
                void this.router.navigateByUrl('/login');

                return 'Tu sesión ya no es válida.';
            }

            if (typeof error.error?.mensaje === 'string') {

                return error.error.mensaje;
            }
        }

        return predeterminado;
    }
}