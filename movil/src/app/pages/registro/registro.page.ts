import { Component, inject, signal } from '@angular/core';
import type { AbstractControl} from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonInput, IonSpinner, IonText, IonTitle, IonToolbar } from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, FrHeroComponent, IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonInput, IonSpinner, IonText, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar>
      <ion-buttons slot="start"><ion-back-button defaultHref="/login" text=""></ion-back-button></ion-buttons>
      <ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title>
    </ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Crea tu" acento="cuenta" texto="Solo toma un minuto. Después te vincularás con tu entrenador."></app-fr-hero>
    <form [formGroup]="form" (ngSubmit)="crear()">
      <ion-input label="Nombre" labelPlacement="floating" fill="outline" formControlName="nombre" autocomplete="name"></ion-input>
      <ion-input class="ion-margin-top" label="Correo" labelPlacement="floating" fill="outline" type="email" formControlName="correo" autocomplete="email"></ion-input>
      <ion-input class="ion-margin-top" label="Contraseña" labelPlacement="floating" fill="outline" type="password" formControlName="password"></ion-input>
      <ion-input class="ion-margin-top" label="Confirmar contraseña" labelPlacement="floating" fill="outline" type="password" formControlName="confirmar"></ion-input>
      @if (form.touched && form.invalid) {
        <p><ion-text color="danger"><small>Escribe tu nombre, un correo válido y una contraseña de 8 caracteres o más, igual en ambos campos.</small></ion-text></p>
      }
      @if (error()) { <p><ion-text color="danger">{{ error() }}</ion-text></p> }
      <ion-button expand="block" type="submit" class="ion-margin-top" [disabled]="cargando()">
        @if (cargando()) { <ion-spinner name="dots"></ion-spinner> } @else { Crear cuenta }
      </ion-button>
    </form>
  </ion-content>`,
})
export class RegistroPage {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  cargando = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group(
    {
      nombre: ['', [Validators.required, Validators.minLength(2)]],
      correo: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmar: ['', Validators.required],
    },
    { validators: (g: AbstractControl) => g.get('password')?.value === g.get('confirmar')?.value ? null : { noCoincide: true } },
  );

  async crear(): Promise<void> {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.cargando.set(true);
    this.error.set('');
    try {
      const { nombre, correo, password } = this.form.getRawValue();
      await this.auth.registro({ nombre, correo, password, rol: 'cliente' });
      await this.router.navigateByUrl('/vinculacion', { replaceUrl: true });
    } catch (e: any) {
      this.error.set(e?.error?.mensaje ?? 'No se pudo crear la cuenta. Intenta de nuevo.');
    } finally {
      this.cargando.set(false);
    }
  }
}