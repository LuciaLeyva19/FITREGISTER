import { Component, inject, signal } from '@angular/core';
import type { AbstractControl } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonInput, IonSpinner, IonText, IonTitle, IonToolbar } from '@ionic/angular';

import { AuthService } from '../../core/services/auth.service';
import { mensajeDeError } from '../../core/utils/mensaje-error';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-registro',
  standalone: true,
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
      
      <ion-input class="ion-margin-top" label="Apellidos" labelPlacement="floating" fill="outline" formControlName="apellidos" autocomplete="family-name"></ion-input>

      <ion-input class="ion-margin-top" label="Correo" labelPlacement="floating" fill="outline" type="email" formControlName="correo" autocomplete="email"></ion-input>
      
      <ion-input class="ion-margin-top" label="Contraseña" labelPlacement="floating" fill="outline" type="password" formControlName="contrasena" autocomplete="new-password"></ion-input>
      
      <ion-input class="ion-margin-top" label="Confirmar contraseña" labelPlacement="floating" fill="outline" type="password" formControlName="confirmar" autocomplete="new-password"></ion-input>

      @if (form.touched && form.invalid) {
        <p><ion-text color="danger"><small>Completa todos los campos correctamente.</small></ion-text></p>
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
      apellidos: ['', [Validators.required, Validators.minLength(2)]], 
      correo: ['', [Validators.required, Validators.email]],
      contrasena: ['', [Validators.required, Validators.minLength(8)]], 
      confirmar: ['', Validators.required],
    },
    { validators: (g: AbstractControl) => g.get('contrasena')?.value === g.get('confirmar')?.value ? null : { noCoincide: true } },
  );

  async crear(): Promise<void> {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.cargando.set(true);
    this.error.set('');
    
    try {
      // Leemos CADA campo del formulario de forma individual
    const nombre = this.form.get('nombre')?.value;
    const apellidos = this.form.get('apellidos')?.value;
    const correo = this.form.get('correo')?.value;
    const contrasena = this.form.get('contrasena')?.value;

    // Armamos el objeto con las propiedades exactas
    const datosParaApi = {
      nombre: nombre,
      apellidos: apellidos, // <-- Forzamos a que se envíe
      correo: correo,
      contrasena: contrasena, // Sin ñ, como lo pide tu API
      rol: 'cliente'
    };

    // Esto te mostrará en consola qué se está enviando
    console.log('DATOS ENVIADOS:', datosParaApi);

      await this.auth.registro(datosParaApi as any); 

      await this.router.navigateByUrl('/vinculacion', { replaceUrl: true });
      
    } catch (e: any) {
      this.error.set(mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }
}