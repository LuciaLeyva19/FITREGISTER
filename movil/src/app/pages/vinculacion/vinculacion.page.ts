import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonInput, IonText, IonTitle, IonToolbar } from '@ionic/angular';

import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-vinculacion',
  imports: [FormsModule, FrHeroComponent, IonButton, IonContent, IonHeader, IonInput, IonText, IonTitle, IonToolbar, FrHeroComponent],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Vincula a tu" acento="entrenador" texto="Pídele su código y escríbelo aquí para compartir tu información con él."></app-fr-hero>
    <ion-input label="Código del entrenador" labelPlacement="floating" fill="outline" [(ngModel)]="codigo" (ionInput)="error.set('')"></ion-input>
    @if (error()) { <p><ion-text color="danger"><small>{{ error() }}</small></ion-text></p> }
    <ion-button expand="block" class="ion-margin-top" (click)="vincular()">Vincular</ion-button>
  </ion-content>`,
})
export class VinculacionPage {
  private router = inject(Router);

  codigo = '';
  error = signal('');

  vincular(): void {
    if (this.codigo.trim().length < 4) {
      this.error.set('El código debe tener al menos 4 caracteres.');
      return;
    }
    // TODO incremento 2: POST /api/v1/vinculos con { codigo }
    this.router.navigateByUrl('/cuestionario');
  }
}