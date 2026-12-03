import { HttpClient } from '@angular/common/http'; // <-- Movido arriba
import type { OnInit} from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { barbellOutline, checkmarkOutline } from 'ionicons/icons';

import { environment } from '../../../environments/environment';
import type { Rutina, DiaRutina } from '../../core/models/app.models'; // <-- Movido arriba
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink, FrHeroComponent, IonButton, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <span class="fr-pill">Conectado a la API</span>
    
    <app-fr-hero titulo="Tu" acento="entrenamiento" [texto]="'Hola, ' + (perfil()?.nombre || 'Cargando...') + '. Consulta tu rutina y registra tus series.'"></app-fr-hero>

    <div class="fr-dos">
      <ion-card class="fr-stat">
        <ion-card-content>
          <span class="fr-icono"><ion-icon name="checkmark-outline"></ion-icon></span>
          <div><small>Sesiones completadas</small><div class="fr-num">{{ hechas }}</div></div>
        </ion-card-content>
      </ion-card>
      <ion-card class="fr-stat">
        <ion-card-content>
          <span class="fr-icono"><ion-icon name="barbell-outline"></ion-icon></span>
          <div><small>Ejercicios en tu rutina</small><div class="fr-num">{{ totalEjercicios() }}</div></div>
        </ion-card-content>
      </ion-card>
    </div>

    @if (proxima()) {
      <ion-card class="fr-glow">
        <ion-card-header>
          <ion-card-subtitle>Próxima sesión</ion-card-subtitle>
          <ion-card-title>{{ proxima()!.nombre }}: {{ proxima()!.enfoque }}</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <p>{{ proxima()!.ejercicios.length }} ejercicios. Entrenador: {{ perfil()?.entrenador || 'Por asignar' }}.</p>
          <ion-button [routerLink]="['/sesion', proxima()!.id]">Empezar sesión →</ion-button>
        </ion-card-content>
      </ion-card>
    } @else {
      <ion-card><ion-card-content>No hay rutina asignada o aún está cargando.</ion-card-content></ion-card>
    }
  </ion-content>`,
})
export class InicioPage implements OnInit {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  perfil = signal<any>(null); 
  proxima = signal<DiaRutina | null>(null);
  totalEjercicios = signal<number>(0);
  hechas = 0; 

  constructor() {
    addIcons({ checkmarkOutline, barbellOutline });
  }

  // Agregamos : void
  ngOnInit(): void {
    this.cargarPerfil();
    this.cargarRutina();
  }

  // Agregamos : void
  cargarPerfil(): void {
    this.http.get<{ usuario: any }>(`${this.baseUrl}/auth/perfil`).subscribe({
      next: (data) => this.perfil.set(data.usuario),
      error: (err) => console.error('Error perfil:', err)
    });
  }

  // Agregamos : void
  cargarRutina(): void {
    this.http.get<{ rutina: Rutina }>(`${this.baseUrl}/rutinas/activa`).subscribe({
      next: (data) => {
        const r = data.rutina;
        if (r && r.dias && r.dias.length > 0) {
          this.proxima.set(r.dias[0]); 
          this.totalEjercicios.set(r.dias.flatMap(d => d.ejercicios).length);
        }
      },
      error: (err) => console.error('Error rutina:', err)
    });
  }
}