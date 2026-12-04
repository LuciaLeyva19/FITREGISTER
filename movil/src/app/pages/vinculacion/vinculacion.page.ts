import { HttpClient } from '@angular/common/http'; // <-- Importamos HttpClient
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonInput, IonText, IonTitle, IonToolbar, ToastController } from '@ionic/angular'; // <-- Importamos ToastController

import { environment } from '../../../environments/environment'; // <-- Importamos el environment
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-vinculacion',
  standalone: true,
  imports: [FormsModule, FrHeroComponent, IonButton, IonContent, IonHeader, IonInput, IonText, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Vincula a tu" acento="entrenador" texto="Pídele su código y escríbelo aquí para compartir tu información con él."></app-fr-hero>
    
    <ion-input 
      label="Código del entrenador" 
      labelPlacement="floating" 
      fill="outline" 
      [(ngModel)]="codigo" 
      (ionInput)="error.set('')">
    </ion-input>
    
    @if (error()) { 
      <p><ion-text color="danger"><small>{{ error() }}</small></ion-text></p> 
    }
    
    <ion-button expand="block" class="ion-margin-top" [disabled]="cargando()" (click)="vincular()">
      {{ cargando() ? 'Vinculando...' : 'Vincular' }}
    </ion-button>
  </ion-content>`,
})
export class VinculacionPage {
  private http = inject(HttpClient);
  private router = inject(Router);
  private toast = inject(ToastController);
  private baseUrl = environment.apiUrl;

  codigo = '';
  error = signal('');
  cargando = signal(false);

  vincular(): void {
    if (this.codigo.trim().length < 8) { 
      this.error.set('El código debe tener al menos 8 caracteres.'); 
      return; 
    }

    this.cargando.set(true);
    this.error.set('');

    this.http.post(`${this.baseUrl}/vinculos`, { codigo: this.codigo }).subscribe({
      next: async () => {
        this.cargando.set(false);
        const t = await this.toast.create({ message: '¡Vinculado con éxito!', duration: 2500, color: 'success' });
        await t.present();
        // Redirigimos al cuestionario
        this.router.navigateByUrl('/cuestionario'); 
      },
      error: (err) => {
        this.cargando.set(false);
        console.error('Error al vincular:', err);
        // Mostramos el mensaje de error de la API
        this.error.set(err.error?.mensaje || 'No se pudo vincular. Revisa el código.');
      }
    });
  }
}