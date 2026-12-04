import { HttpClient } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { IonButton, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { barbellOutline, checkmarkOutline } from 'ionicons/icons';

import { environment } from '../../../environments/environment';
import type { Rutina, DiaRutina } from '../../core/models/app.models';
import { AvisoRutinaService } from '../../core/services/aviso-rutina.service';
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
          <!-- Si el día de hoy está en la rutina, muestra su nombre, si no, el primer día -->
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

    // Si llega una rutina nueva mientras esta pestaña está abierta, se recarga sola
    inject(AvisoRutinaService).rutinaNueva$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cargarRutina());
  }

  ngOnInit(): void {
    this.cargarPerfil();
  }

  // Ionic deja las pestañas vivas (ngOnInit corre una sola vez): la rutina se recarga cada vez que se entra
  ionViewWillEnter(): void {
    this.cargarRutina();
  }

  cargarPerfil(): void {
    this.http.get<{ usuario: any }>(`${this.baseUrl}/auth/perfil`).subscribe({
      next: (data) => this.perfil.set(data.usuario),
      error: (err) => console.error('Error perfil:', err)
    });
  }

  cargarRutina(): void {
    this.http.get<{ rutina: Rutina }>(`${this.baseUrl}/rutinas/activa`).subscribe({
      next: (data) => {
        const r = data.rutina;
        if (r && r.dias && r.dias.length > 0) {
          // 1. Obtenemos el día de hoy en español (ej. "lunes")
          const diasSemana = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
          const hoy = diasSemana[new Date().getDay()];
          
          // 2. Buscamos si hoy toca entrenar
          const diaDeHoy = r.dias.find(d => d.diaSemana === hoy);
          
          // 3. Si hoy toca, mostramos ese día. Si es descanso, mostramos el primero de la lista
          this.proxima.set(diaDeHoy || r.dias[0]); 
          
          this.totalEjercicios.set(r.dias.flatMap(d => d.ejercicios).length);
        } else {
          this.proxima.set(null);
          this.totalEjercicios.set(0);
        }
      },
      error: (err) => console.error('Error rutina:', err)
    });
  }
}