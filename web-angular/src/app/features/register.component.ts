
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { SessionService } from '../core/session.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <main class="acceso">
      <section class="acceso-formulario">
        <div class="contenido-acceso">

          <p class="marca-acceso">FIT<span>REGISTER</span></p>

          <h1>Crear cuenta</h1>

          <p class="texto-secundario">
            Crea tu perfil de entrenador en FITREGISTER.
          </p>

          <form (ngSubmit)="register()" #form="ngForm">

            <div class="campo">
              <label for="nombre">Nombre completo</label>
              <input
                id="nombre"
                name="nombre"
                [(ngModel)]="name"
                autocomplete="name"
                required
                minlength="2"
                maxlength="200"
              >
            </div>

            <div class="campo">
              <label for="correo-registro">Correo electrónico</label>
              <input
                id="correo-registro"
                name="correo"
                [(ngModel)]="email"
                type="email"
                autocomplete="email"
                required
              >
            </div>

            <div class="campo">
              <label for="pass1">Contraseña</label>
              <input
                id="pass1"
                name="pass1"
                [(ngModel)]="password"
                type="password"
                autocomplete="new-password"
                minlength="8"
                maxlength="72"
                required
              >
              <small>Usa entre 8 y 72 caracteres.</small>
            </div>

            <div class="campo">
              <label for="pass2">Confirmar contraseña</label>
              <input
                id="pass2"
                name="pass2"
                [(ngModel)]="confirm"
                type="password"
                autocomplete="new-password"
                required
              >
            </div>

            <button
              class="boton-entrar"
              type="submit"
              [disabled]="form.invalid || loading"
              [attr.aria-busy]="loading"
            >

              @if (loading) {

                <span
                  class="spinner-border spinner-border-sm me-2"
                  aria-hidden="true"
                ></span>

                Creando cuenta...

              } @else {

                Crear cuenta

              }

            </button>
            <p role="status" aria-live="polite" class="error">
              {{ message }}
            </p>

          </form>

          <p class="enlace-acceso">
            ¿Ya tienes cuenta?
            <a routerLink="/login">Iniciar sesión</a>
          </p>

        </div>
      </section>

      <div class="foto-acceso" aria-hidden="true"></div>
    </main>
  `
})
export class RegisterComponent {

  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  name = '';
  email = '';
  password = '';
  confirm = '';
  loading = false;
  message = '';

  async register(): Promise<void> {
    if (this.loading) {
      return;
    }

    this.message = '';

    const name = this.name.trim().replace(/\s+/g, ' ');

    if (name.split(' ').length < 2) {
      this.message =
        'Escribe tu nombre y al menos un apellido.';
      return;
    }

    if (this.password !== this.confirm) {
      this.message =
        'Las contraseñas deben coincidir.';
      return;
    }

    this.loading = true;

    try {
      await this.session.register(
        name,
        this.email,
        this.password
      );

      await this.router.navigateByUrl('/inicio');

    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse) {

        if (error.status === 0) {
          this.message =
            'No se pudo conectar con el servidor. Revisa que la API esté encendida.';
        } else if (error.status === 409) {
          this.message =
            'Este correo electrónico ya está registrado.';
        } else if (error.status === 400) {
          this.message =
            'Revisa los datos ingresados. El servidor rechazó el registro.';
        } else {
          this.message =
            'No se pudo crear la cuenta. Inténtalo nuevamente.';
        }

      } else {
        this.message =
          'Ocurrió un error inesperado al crear la cuenta.';
      }

    } finally {
      this.loading = false;
    }
  }
}
