import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { IonAccordion, IonAccordionGroup, IonCard, IonCardContent, IonContent, IonHeader, IonItem, IonLabel, IonTitle, IonToolbar } from '@ionic/angular';

import { HISTORIAL_DEMO } from '../../core/data/datos-demo';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-historial',
  imports: [DatePipe, FrHeroComponent, IonAccordion, IonAccordionGroup, IonCard, IonCardContent, IonContent, IonHeader, IonItem, IonLabel, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Mi" acento="historial" texto="Revisa los pesos y repeticiones de tus sesiones anteriores."></app-fr-hero>
    @if (sesiones.length) {
      <ion-accordion-group>
        @for (s of sesiones; track s.id) {
          <ion-accordion [value]="s.id">
            <ion-item slot="header">
              <ion-label><h3>{{ s.dia }}</h3><p>{{ s.fecha | date: 'dd/MM/yyyy' }}</p></ion-label>
              <span slot="end" class="fr-estado" [attr.data-e]="s.completada ? 'atendida' : 'incompleta'">{{ s.completada ? 'completada' : 'incompleta' }}</span>
            </ion-item>
            <div slot="content" class="fr-detalle">
              @for (e of s.ejercicios; track e.nombre) {
                <strong>{{ e.nombre }}</strong>
                @for (r of e.series; track $index) {
                  <p>Serie {{ $index + 1 }}: {{ r.peso }} kg × {{ r.reps }} repeticiones</p>
                }
              }
            </div>
          </ion-accordion>
        }
      </ion-accordion-group>
    } @else {
      <ion-card><ion-card-content>Aún no hay entrenamientos. Cuando completes tu primera sesión, la verás aquí.</ion-card-content></ion-card>
    }
  </ion-content>`,
})
export class HistorialPage {
  sesiones = HISTORIAL_DEMO;
}