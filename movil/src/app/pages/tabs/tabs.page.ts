import { Component } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { barbellOutline, chatbubblesOutline, homeOutline, personOutline, timeOutline } from 'ionicons/icons';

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
export class TabsPage {
  constructor() {
    addIcons({ homeOutline, barbellOutline, timeOutline, chatbubblesOutline, personOutline });
  }
}