import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonInput, IonSpinner, IonText } from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';
import { mensajeDeError } from '../../core/utils/mensaje-error';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, FrHeroComponent, IonButton, IonContent, IonInput, IonSpinner, IonText],
  template: `
  <ion-content class="ion-padding">
    <p class="fr-logo fr-logo-grande">FIT<b>REGISTER</b></p>
    <app-fr-hero titulo="Inicia" acento="sesión" texto="Consulta tu rutina y registra cada entrenamiento."></app-fr-hero>
    <form [formGroup]="form" (ngSubmit)="entrar()">
      <ion-input label="Correo" labelPlacement="floating" fill="outline" type="email" formControlName="correo" autocomplete="email"></ion-input>
      <ion-input class="ion-margin-top" label="Contraseña" labelPlacement="floating" fill="outline" type="contrasena" formControlName="contrasena"></ion-input>
      @if (form.touched && form.invalid) {
        <p><ion-text color="danger"><small>Escribe un correo válido y una contraseña de 8 caracteres o más.</small></ion-text></p>
      }
      @if (error()) { <p><ion-text color="danger">{{ error() }}</ion-text></p> }
      <ion-button expand="block" type="submit" class="ion-margin-top" [disabled]="cargando()">
        @if (cargando()) { <ion-spinner name="dots"></ion-spinner> } @else { Entrar }
      </ion-button>
    </form>
    <ion-button fill="clear" expand="block" routerLink="/registro">Crear cuenta</ion-button>
  </ion-content>`,
})
export class LoginPage {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  cargando = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', [Validators.required, Validators.minLength(8)]],
  });

  async entrar(): Promise<void> {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.cargando.set(true);
    this.error.set('');
    try {
      await this.auth.login(this.form.getRawValue());
      await this.router.navigateByUrl('/tabs/inicio', { replaceUrl: true });
    } catch (e: any) {
      this.error.set(mensajeDeError(e)); 
    } finally {
      this.cargando.set(false);
    }
  }
}