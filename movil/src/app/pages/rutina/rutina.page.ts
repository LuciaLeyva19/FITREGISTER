import { HttpClient } from '@angular/common/http'; // <-- Movido arriba
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { environment } from '../../../environments/environment';
import type { Rutina } from '../../core/models/app.models'; // <-- Movido arriba
import { AvisoRutinaService } from '../../core/services/aviso-rutina.service';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-rutina',
  standalone: true,
  imports: [RouterLink, FrHeroComponent, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Mi" acento="rutina"
      [texto]="textoHero()"></app-fr-hero>
    
    @if (rutina()) {
      @for (d of rutina()!.dias; track d.id) {
        <ion-card button [routerLink]="['/sesion', d.id]">
          <ion-card-header>
            <ion-card-subtitle>{{ d.nombre }}</ion-card-subtitle>
            <ion-card-title>{{ d.enfoque }}</ion-card-title>
          </ion-card-header>
          <ion-card-content><span class="fr-link">{{ d.ejercicios.length }} ejercicios, ver sesión →</span></ion-card-content>
        </ion-card>
      }
    } @else {
      <ion-card><ion-card-content>Aún no tienes rutina. Cuando tu entrenador te asigne una, aparecerá aquí.</ion-card-content></ion-card>
    }
  </ion-content>`,
})
export class RutinaPage {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  rutina = signal<Rutina | null>(null);

  constructor() {
    // Si llega una rutina nueva mientras esta pestaña está abierta, se recarga sola
    inject(AvisoRutinaService).rutinaNueva$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cargarRutina());
  }

  // Ionic deja las pestañas vivas (ngOnInit corre una sola vez): se recarga cada vez que se entra
  ionViewWillEnter(): void {
    this.cargarRutina();
  }

  textoHero(): string {
    const r = this.rutina();
    if (!r) return 'Cargando plan...';
    return r.entrenador ? `${r.nombre}, asignada por ${r.entrenador}` : r.nombre;
  }

  cargarRutina(): void {
    this.http.get<{ rutina: Rutina }>(`${this.baseUrl}/rutinas/activa`).subscribe({
      next: (data) => this.rutina.set(data.rutina),
      error: (err) => console.error('Error al cargar rutina', err)
    });
  }
}