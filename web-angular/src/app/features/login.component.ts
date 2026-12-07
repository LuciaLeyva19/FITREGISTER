import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { SessionService } from '../core/session.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <main class="acceso">
      <section class="acceso-formulario">
        <div class="contenido-acceso">

          <p class="marca-acceso">FIT<span>REGISTER</span></p>

          <h1>Iniciar sesión</h1>

          <p class="texto-secundario">
            Accede a tu panel de entrenador.
          </p>

          <form (ngSubmit)="login()" #form="ngForm">

            <div class="campo">
              <label for="correo">Correo electrónico</label>
              <input
                id="correo"
                type="email"
                name="correo"
                [(ngModel)]="email"
                autocomplete="username"
                required
              >
            </div>

            <div class="campo">
              <label for="contrasena">Contraseña</label>

              <div class="campo-contrasena">
                <input
                  id="contrasena"
                  [type]="show ? 'text' : 'password'"
                  name="contrasena"
                  [(ngModel)]="password"
                  autocomplete="current-password"
                  required
                >

                <button
                  type="button"
                  (click)="show = !show"
                >
                  {{ show ? 'Ocultar' : 'Mostrar' }}
                </button>
              </div>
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

                Iniciando sesión...

              } @else {

                Iniciar sesión

              }

            </button>

           @if (message) {
          <p role="status" aria-live="polite" class="error">
            {{ message }}
          </p>
        }

          </form>

          <p class="enlace-acceso">
            ¿Aún no tienes cuenta?
            <a routerLink="/registro">Crear cuenta</a>
          </p>

        </div>
      </section>

      <div class="foto-acceso" aria-hidden="true"></div>
    </main>
  `
})
export class LoginComponent {

  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  email = '';
  password = '';
  show = false;
  loading = false;
  message = '';

  async login(): Promise<void> {
    if (this.loading) {
      return;
    }

    this.message = '';
    this.loading = true;

    try {
      await this.session.login(
        this.email,
        this.password
      );

      await this.router.navigateByUrl('/inicio');

    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse) {

        if (error.status === 0) {
          this.message =
            'No se pudo conectar con el servidor. Revisa que la API esté encendida.';
        } else if (error.status === 401) {
          this.message =
            'Correo o contraseña incorrectos.';
        } else if (error.status === 403) {
          this.message =
            'Esta cuenta no tiene permiso para ingresar.';
        } else {
          this.message =
            'Ocurrió un error al iniciar sesión. Inténtalo nuevamente.';
        }

      } else if (error instanceof Error) {
        this.message = error.message;

      } else {
        this.message =
          'No se pudo iniciar sesión.';
      }

    } finally {
      this.loading = false;
    }
  }
}
