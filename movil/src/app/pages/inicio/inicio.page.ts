import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { barbellOutline, checkmarkOutline } from 'ionicons/icons';

import { PERFIL_DEMO, RUTINA_DEMO, SEMANA_DEMO } from '../../core/data/datos-demo';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, FrHeroComponent, IonButton, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <span class="fr-pill">Datos de demostración</span>
    <app-fr-hero titulo="Tu" acento="entrenamiento" [texto]="'Hola, ' + perfil.nombre + '. Consulta tu rutina y registra tus series.'"></app-fr-hero>

    <div class="fr-dos">
      <ion-card class="fr-stat">
        <ion-card-content>
          <span class="fr-icono"><ion-icon name="checkmark-outline"></ion-icon></span>
          <div><small>Sesiones completadas</small><div class="fr-num">{{ hechas }}</div></div>
        </ion-card-content>
      </ion-card>
      <ion-card class="fr-stat">
        <ion-card-content>
          <span class="fr-icono"><ion-icon name="barbell-outline"></ion-icon></span>
          <div><small>Ejercicios en tu rutina</small><div class="fr-num">{{ totalEjercicios }}</div></div>
        </ion-card-content>
      </ion-card>
    </div>

    @if (proxima) {
      <ion-card class="fr-glow">
        <ion-card-header>
          <ion-card-subtitle>Próxima sesión</ion-card-subtitle>
          <ion-card-title>{{ proxima.nombre }}: {{ proxima.enfoque }}</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <p>{{ proxima.ejercicios.length }} ejercicios. Entrenador: {{ perfil.entrenador }}.</p>
          <ion-button [routerLink]="['/sesion', proxima.id]">Empezar sesión →</ion-button>
        </ion-card-content>
      </ion-card>
    } @else {
      <ion-card><ion-card-content>Aún no tienes una rutina asignada. Tu entrenador te la enviará pronto.</ion-card-content></ion-card>
    }

    <ion-card>
      <ion-card-header><ion-card-title>Entrenamientos completados</ion-card-title></ion-card-header>
      <ion-card-content>
        <div class="fr-semana">
          @for (ok of semana; track $index) {
            <div class="fr-dia" [class.ok]="ok"><span></span>{{ nombresDia[$index] }}</div>
          }
        </div>
      </ion-card-content>
    </ion-card>
  </ion-content>`,
})
export class InicioPage {
  perfil = PERFIL_DEMO;
  proxima = RUTINA_DEMO?.dias[2];
  semana = SEMANA_DEMO;
  nombresDia = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  hechas = SEMANA_DEMO.filter(Boolean).length;
  totalEjercicios = RUTINA_DEMO?.dias.flatMap(d => d.ejercicios).length ?? 0;

  constructor() {
    addIcons({ checkmarkOutline, barbellOutline });
  }
}