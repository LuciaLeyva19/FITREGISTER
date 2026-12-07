import type { OnDestroy, OnInit } from '@angular/core';
import { Component, inject } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { barbellOutline, chatbubblesOutline, homeOutline, personOutline, timeOutline } from 'ionicons/icons';

import { AvisoRutinaService } from '../../core/services/aviso-rutina.service';

@Component({
  selector: 'app-tabs',
  imports: [IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs],
  template: `
  <ion-tabs>
    <ion-tab-bar slot="bottom">
      <ion-tab-button tab="inicio"><ion-icon name="home-outline"></ion-icon><ion-label>Inicio</ion-label></ion-tab-button>
      <ion-tab-button tab="rutina"><ion-icon name="barbell-outline"></ion-icon><ion-label>Rutina</ion-label></ion-tab-button>
      <ion-tab-button tab="historial"><ion-icon name="time-outline"></ion-icon><ion-label>Historial</ion-label></ion-tab-button>
      <ion-tab-button tab="solicitudes"><ion-icon name="chatbubbles-outline"></ion-icon><ion-label>Solicitudes</ion-label></ion-tab-button>
      <ion-tab-button tab="perfil"><ion-icon name="person-outline"></ion-icon><ion-label>Perfil</ion-label></ion-tab-button>
    </ion-tab-bar>
  </ion-tabs>`,
})
export class TabsPage implements OnInit, OnDestroy {
  private avisoRutina = inject(AvisoRutinaService);

  constructor() {
    addIcons({ homeOutline, barbellOutline, timeOutline, chatbubblesOutline, personOutline });
  }

  // Las pestañas solo existen con sesión iniciada: aquí empieza y termina la revisión de rutinas nuevas
  ngOnInit(): void {
    this.avisoRutina.iniciar();
  }

  ngOnDestroy(): void {
    this.avisoRutina.detener();
  }
}