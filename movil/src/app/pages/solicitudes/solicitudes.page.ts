import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonSelect, IonSelectOption, IonTextarea, IonTitle, IonToolbar } from '@ionic/angular';

import { SOLICITUDES_DEMO } from '../../core/data/datos-demo';
import type { Solicitud } from '../../core/models/app.models';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-solicitudes',
  imports: [FormsModule, FrHeroComponent, IonButton, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonSelect, IonSelectOption, IonTextarea, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Mis" acento="solicitudes" texto="Pide un cambio de ejercicio, otra rutina o haz una consulta."></app-fr-hero>
    <ion-card>
      <ion-card-content>
        <ion-select label="¿Qué necesitas?" labelPlacement="floating" fill="outline" [(ngModel)]="tipo">
          <ion-select-option value="Cambiar ejercicio">Cambiar un ejercicio</ion-select-option>
          <ion-select-option value="Otra rutina">Pedir otra rutina</ion-select-option>
          <ion-select-option value="Consulta">Hacer una consulta</ion-select-option>
        </ion-select>
        <ion-textarea class="ion-margin-top" label="Mensaje" labelPlacement="floating" fill="outline" [rows]="3" [(ngModel)]="mensaje"></ion-textarea>
        <ion-button expand="block" class="ion-margin-top" [disabled]="!tipo || !mensaje.trim()" (click)="enviar()">Enviar solicitud</ion-button>
      </ion-card-content>
    </ion-card>
    @for (s of lista(); track s.id) {
      <ion-card>
        <ion-card-header>
          <ion-card-subtitle><span class="fr-estado" [attr.data-e]="s.estado">{{ s.estado }}</span></ion-card-subtitle>
          <ion-card-title>{{ s.tipo }}</ion-card-title>
        </ion-card-header>
        <ion-card-content>{{ s.mensaje }}</ion-card-content>
      </ion-card>
    }
  </ion-content>`,
})
export class SolicitudesPage {
  lista = signal<Solicitud[]>([...SOLICITUDES_DEMO].reverse());
  tipo = '';
  mensaje = '';

  enviar(): void {
    // TODO incremento 2: POST /api/v1/solicitudes; agregar a la lista solo si el servidor confirma
    this.lista.update(l => [
      { id: Date.now(), tipo: this.tipo, mensaje: this.mensaje.trim(), estado: 'pendiente', fecha: new Date().toISOString() },
      ...l,
    ]);
    this.tipo = '';
    this.mensaje = '';
  }
}