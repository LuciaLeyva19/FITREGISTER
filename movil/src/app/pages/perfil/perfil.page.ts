import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonCard, IonCardContent, IonContent, IonHeader, IonItem, IonLabel, IonList, IonTitle, IonToolbar } from '@ionic/angular';

import { PERFIL_DEMO } from '../../core/data/datos-demo';
import { AuthService } from '../../core/services/auth.service';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-perfil',
  imports: [FrHeroComponent, IonButton, IonCard, IonCardContent, IonContent, IonHeader, IonItem, IonLabel, IonList, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Mi" acento="perfil" texto="Tus datos y los de tu entrenador."></app-fr-hero>
    <ion-card class="fr-glow">
      <ion-card-content class="fr-persona">
        <span class="fr-icono fr-avatar">{{ iniciales }}</span>
        <div><div class="fr-nombre">{{ p.nombre }}</div><small>{{ p.correo }}</small></div>
      </ion-card-content>
    </ion-card>
    <ion-card>
      <ion-list>
        <ion-item><ion-label><p>Entrenador</p><h3>{{ p.entrenador }}</h3></ion-label></ion-item>
        <ion-item><ion-label><p>Objetivo</p><h3>{{ p.objetivo }}</h3></ion-label></ion-item>
        <ion-item lines="none"><ion-label><p>Experiencia</p><h3>{{ p.experiencia }}</h3></ion-label></ion-item>
      </ion-list>
    </ion-card>
    <ion-button expand="block" fill="outline" (click)="salir()">Cerrar sesión</ion-button>
  </ion-content>`,
})
export class PerfilPage {
  private auth = inject(AuthService);
  private router = inject(Router);

  p = PERFIL_DEMO; // TODO: reemplazar por GET /api/v1/auth/perfil
  iniciales = PERFIL_DEMO.nombre.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();

  async salir(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}