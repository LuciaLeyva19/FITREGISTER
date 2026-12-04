import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { IonAccordion, IonAccordionGroup, IonCard, IonCardContent, IonContent, IonHeader, IonItem, IonLabel, IonTitle, IonToolbar } from '@ionic/angular';

import { environment } from '../../../environments/environment';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [DatePipe, FrHeroComponent, IonAccordion, IonAccordionGroup, IonCard, IonCardContent, IonContent, IonHeader, IonItem, IonLabel, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Mi" acento="historial" texto="Revisa los pesos y repeticiones de tus sesiones anteriores."></app-fr-hero>
    
    @if (sesiones().length > 0) {
      <ion-accordion-group>
        @for (s of sesiones(); track s.id) {
          <ion-accordion [value]="s.id.toString()">
            <ion-item slot="header">
              <ion-label>
                <h3>{{ s.rutina?.nombre || 'Entrenamiento' }}</h3>
                <p>{{ s.fecha | date: 'dd/MM/yyyy' }}</p>
              </ion-label>
              <span slot="end" class="fr-estado" [attr.data-e]="s.estado">{{ s.estado }}</span>
            </ion-item>
            <div slot="content" class="fr-detalle">
              @for (r of s.registros; track r.id) {
                <p><strong>{{ r.ejercicio?.nombre }}</strong>: Serie {{ r.numeroSerie }} - {{ r.pesoKg }} kg × {{ r.repeticiones }} reps</p>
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
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  sesiones = signal<any[]>([]);

  // Ionic deja las pestañas en caché: ngOnInit solo corre la primera vez.
  // ionViewWillEnter corre cada vez que se entra a la pestaña, así se ven las sesiones recién guardadas.
  ionViewWillEnter(): void {
    this.cargarHistorial();
  }

  cargarHistorial(): void {
    this.http.get<any>(`${this.baseUrl}/sesiones`).subscribe({
      next: (data) => this.sesiones.set(data.sesiones || data),
      error: (err) => console.error('Error al cargar historial:', err)
    });
  }
}