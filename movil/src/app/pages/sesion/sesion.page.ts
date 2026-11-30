import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { IonBackButton, IonButton, IonButtons, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent, IonHeader, IonInput, IonTitle, IonToolbar, ToastController } from '@ionic/angular';

import { RUTINA_DEMO } from '../../core/data/datos-demo';
import type { RegistroSerie } from '../../core/models/app.models';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-sesion',
  imports: [FormsModule, FrHeroComponent, IonBackButton, IonButton, IonButtons, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent, IonHeader, IonInput, IonTitle, IonToolbar, FrHeroComponent],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar>
      <ion-buttons slot="start"><ion-back-button defaultHref="/tabs/rutina" text=""></ion-back-button></ion-buttons>
      <ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title>
    </ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    @if (dia) {
      <app-fr-hero [titulo]="dia.nombre + ':'" [acento]="dia.enfoque" texto="Anota el peso y las repeticiones reales de cada serie."></app-fr-hero>
      @for (e of dia.ejercicios; track e.id) {
        <ion-card>
          <ion-card-header>
            <ion-card-title>{{ e.nombre }}</ion-card-title>
            <span class="fr-pill ok">Meta: {{ e.series }} series de {{ e.repsObjetivo }}, descanso {{ e.descansoSeg }} s</span>
          </ion-card-header>
          <ion-card-content>
            @if (e.indicaciones) { <p>{{ e.indicaciones }}</p> }
            @for (s of registros[e.id]; track $index) {
              <div class="fr-serie">
                <span>Serie {{ $index + 1 }}</span>
                <ion-input type="number" inputmode="decimal" fill="outline" placeholder="Peso (kg)" aria-label="Peso usado en kilogramos" [(ngModel)]="s.peso"></ion-input>
                <ion-input type="number" inputmode="numeric" fill="outline" [placeholder]="'Reps (meta ' + e.repsObjetivo + ')'" aria-label="Repeticiones realizadas" [(ngModel)]="s.reps"></ion-input>
              </div>
            }
          </ion-card-content>
        </ion-card>
      }
      <ion-button expand="block" [disabled]="completada" (click)="completar()">
        {{ completada ? 'Sesión completada' : 'Marcar sesión completada' }}
      </ion-button>
    } @else {
      <app-fr-hero titulo="Sesión no" acento="encontrada" texto="Vuelve a Mi rutina y elige otra sesión."></app-fr-hero>
    }
  </ion-content>`,
})
export class SesionPage {
  private toast = inject(ToastController);

  dia = RUTINA_DEMO?.dias.find(d => d.id === Number(inject(ActivatedRoute).snapshot.paramMap.get('id')));
  registros: Record<number, RegistroSerie[]> = {};
  completada = false;

  constructor() {
    this.dia?.ejercicios.forEach(e => {
      this.registros[e.id] = Array.from({ length: e.series }, () => ({ peso: null, reps: null }));
    });
  }

  async completar(): Promise<void> {
    // TODO incremento 3: POST /sesiones/:id/series y PUT /sesiones/:id/completar.
    // Confirmar como completada solo si el servidor responde bien.
    this.completada = true;
    const t = await this.toast.create({ message: 'Sesión marcada (simulado: todavía no se guarda en el servidor).', duration: 2500 });
    await t.present();
  }
}