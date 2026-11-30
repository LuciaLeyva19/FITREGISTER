import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonChip, IonContent, IonHeader, IonSelect, IonSelectOption, IonTextarea, IonTitle, IonToolbar } from '@ionic/angular';

import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-cuestionario',
  imports: [FormsModule, FrHeroComponent, IonButton, IonChip, IonContent, IonHeader, IonSelect, IonSelectOption, IonTextarea, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Cuéntanos de" acento="ti" texto="Tu entrenador usará estas respuestas para preparar tu rutina."></app-fr-hero>
    <ion-select label="Objetivo" labelPlacement="floating" fill="outline" [(ngModel)]="objetivo">
      <ion-select-option value="masa">Ganar masa muscular</ion-select-option>
      <ion-select-option value="grasa">Perder grasa</ion-select-option>
      <ion-select-option value="fuerza">Ganar fuerza</ion-select-option>
      <ion-select-option value="salud">Mantener la salud</ion-select-option>
    </ion-select>
    <ion-select class="ion-margin-top" label="Experiencia" labelPlacement="floating" fill="outline" [(ngModel)]="experiencia">
      <ion-select-option value="principiante">Principiante</ion-select-option>
      <ion-select-option value="intermedio">Intermedio</ion-select-option>
      <ion-select-option value="avanzado">Avanzado</ion-select-option>
    </ion-select>
    <p class="fr-sub">Días disponibles para entrenar</p>
    @for (d of dias; track d.n) {
      <ion-chip [outline]="!d.sel" (click)="d.sel = !d.sel">{{ d.n }}</ion-chip>
    }
    <ion-textarea class="ion-margin-top" label="Limitaciones físicas o lesiones" labelPlacement="floating" fill="outline" [rows]="3" [(ngModel)]="limitaciones"></ion-textarea>
    <ion-button expand="block" class="ion-margin-top" [disabled]="!objetivo || !experiencia" (click)="guardar()">Guardar y continuar</ion-button>
  </ion-content>`,
})
export class CuestionarioPage {
  private router = inject(Router);

  objetivo = '';
  experiencia = '';
  limitaciones = '';
  dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(n => ({ n, sel: false }));

  guardar(): void {
    // TODO incremento 2: POST /api/v1/cuestionario
    this.router.navigateByUrl('/tabs/inicio', { replaceUrl: true });
  }
}