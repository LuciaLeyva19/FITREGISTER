import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonSelect, IonSelectOption, IonTextarea, IonTitle, IonToolbar, ToastController } from '@ionic/angular';

import { environment } from '../../../environments/environment';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-solicitudes',
  standalone: true,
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
          <ion-select-option value="solicitud_cambio_ejercicio">Cambiar un ejercicio</ion-select-option>
          <ion-select-option value="solicitud_nueva_rutina">Pedir otra rutina</ion-select-option>
          <ion-select-option value="consulta">Hacer una consulta</ion-select-option>
        </ion-select>
        
        <ion-textarea class="ion-margin-top" label="Mensaje" labelPlacement="floating" fill="outline" [rows]="3" [(ngModel)]="mensaje"></ion-textarea>
        
        <ion-button expand="block" class="ion-margin-top" [disabled]="!tipo || !mensaje.trim() || enviando()" (click)="enviar()">
          {{ enviando() ? 'Enviando...' : 'Enviar solicitud' }}
        </ion-button>
      </ion-card-content>
    </ion-card>

    @for (s of lista(); track s.id) {
      <ion-card>
        <ion-card-header>
          <ion-card-subtitle><span class="fr-estado" [attr.data-e]="s.estadoAtencion">{{ s.estadoAtencion }}</span></ion-card-subtitle>
          <ion-card-title>{{ s.tipo }}</ion-card-title>
        </ion-card-header>
        <ion-card-content>{{ s.mensaje }}</ion-card-content>
      </ion-card>
    }
  </ion-content>`,
})
export class SolicitudesPage {
  private http = inject(HttpClient);
  private toast = inject(ToastController);
  private baseUrl = environment.apiUrl;

  lista = signal<any[]>([]);
  tipo = '';
  mensaje = '';
  enviando = signal(false);

  // Ionic deja las pestañas vivas (ngOnInit corre una sola vez): se recarga cada vez que se entra,
  // así se ve el estado actualizado cuando el entrenador atiende una solicitud
  ionViewWillEnter(): void {
    this.cargarSolicitudes();
  }

  cargarSolicitudes(): void {
    this.http.get<any>(`${this.baseUrl}/solicitudes`).subscribe({
      next: (data) => this.lista.set(data.solicitudes || data),
      error: (err) => console.error('Error al cargar solicitudes:', err)
    });
  }

  async enviar(): Promise<void> {
    if (!this.tipo || !this.mensaje.trim()) return;

    this.enviando.set(true);
    const payload = {
      tipo: this.tipo,
      mensaje: this.mensaje.trim()
    };

    this.http.post(`${this.baseUrl}/solicitudes`, payload).subscribe({
      next: async () => {
        this.enviando.set(false);
        this.tipo = '';
        this.mensaje = '';
        const t = await this.toast.create({ message: 'Solicitud enviada con éxito', duration: 2500, color: 'success' });
        await t.present();
        this.cargarSolicitudes();
      },
      error: async (err) => {
        this.enviando.set(false);
        console.error('Error al enviar:', err);
        const t = await this.toast.create({ message: 'Error al enviar. Revisa la consola.', duration: 3000, color: 'danger' });
        await t.present();
      }
    });
  }
}