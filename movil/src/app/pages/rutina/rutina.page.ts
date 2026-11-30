import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { RUTINA_DEMO } from '../../core/data/datos-demo';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-rutina',
  imports: [RouterLink, FrHeroComponent, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Mi" acento="rutina"
      [texto]="rutina ? rutina.nombre + ', asignada por ' + rutina.entrenador : 'Aquí verás el plan que te asigne tu entrenador.'"></app-fr-hero>
    @if (rutina) {
      @for (d of rutina.dias; track d.id) {
        <ion-card button [routerLink]="['/sesion', d.id]">
          <ion-card-header>
            <ion-card-subtitle>{{ d.nombre }}</ion-card-subtitle>
            <ion-card-title>{{ d.enfoque }}</ion-card-title>
          </ion-card-header>
          <ion-card-content><span class="fr-link">{{ d.ejercicios.length }} ejercicios, ver sesión →</span></ion-card-content>
        </ion-card>
      }
    } @else {
      <ion-card><ion-card-content>Aún no tienes rutina. Cuando tu entrenador te asigne una, aparecerá aquí. También puedes pedirla desde Solicitudes.</ion-card-content></ion-card>
    }
  </ion-content>`,
})
export class RutinaPage {
  rutina = RUTINA_DEMO;
}