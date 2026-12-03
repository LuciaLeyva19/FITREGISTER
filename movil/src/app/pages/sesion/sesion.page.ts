import { HttpClient } from '@angular/common/http';
import type { OnInit} from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { IonBackButton, IonButton, IonButtons, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent, IonHeader, IonInput, IonTitle, IonToolbar, ToastController } from '@ionic/angular';

import { environment } from '../../../environments/environment';
import type { Rutina, DiaRutina, RegistroSerie } from '../../core/models/app.models';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-sesion',
  standalone: true,
  imports: [FormsModule, FrHeroComponent, IonBackButton, IonButton, IonButtons, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent, IonHeader, IonInput, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar>
      <ion-buttons slot="start"><ion-back-button defaultHref="/tabs/rutina" text=""></ion-back-button></ion-buttons>
      <ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title>
    </ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    @if (dia()) {
      <app-fr-hero [titulo]="dia()!.nombre + ':'" [acento]="dia()!.enfoque" texto="Anota el peso y las repeticiones reales de cada serie."></app-fr-hero>
      
      @for (e of dia()!.ejercicios; track e.id) {
        <ion-card>
          <ion-card-header>
            <ion-card-title>{{ e.nombre }}</ion-card-title>
            <span class="fr-pill ok">Meta: {{ e.series }} series de {{ e.repsObjetivo }}, descanso {{ e.descansoSeg }} s</span>
          </ion-card-header>
          <ion-card-content>
            @if (e.indicaciones) { <p>{{ e.indicaciones }}</p> }
            
            <!-- Inputs para peso y reps -->
            @for (s of registros[e.id]; track $index) {
              <div class="fr-serie">
                <span>Serie {{ $index + 1 }}</span>
                <ion-input type="number" inputmode="decimal" fill="outline" placeholder="Peso (kg)" [(ngModel)]="s.peso"></ion-input>
                <ion-input type="number" inputmode="numeric" fill="outline" [placeholder]="'Reps (meta ' + e.repsObjetivo + ')'" [(ngModel)]="s.reps"></ion-input>
              </div>
            }
          </ion-card-content>
        </ion-card>
      }
      
      <ion-button expand="block" [disabled]="completada" (click)="completar()">
        {{ completada ? 'Sesión completada' : 'Marcar sesión completada' }}
      </ion-button>
    } @else {
      <app-fr-hero titulo="Cargando" acento="sesión" texto="Espera un momento..."></app-fr-hero>
    }
  </ion-content>`,
})
export class SesionPage implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastController);
  private baseUrl = environment.apiUrl;

  dia = signal<DiaRutina | null>(null);
  registros: Record<number, RegistroSerie[]> = {};
  completada = false;

  ngOnInit() : void {
    this.cargarDia();
  }

  cargarDia() : void {
    const diaId = Number(this.route.snapshot.paramMap.get('id'));

    // Cargamos la rutina activa para buscar el día
    this.http.get<{ rutina: Rutina }>(`${this.baseUrl}/rutinas/activa`).subscribe({
      next: (data) => {
        if (data.rutina && data.rutina.dias) {
          const diaEncontrado = data.rutina.dias.find(d => d.id === diaId);
          this.dia.set(diaEncontrado || null);
          
          // Inicializamos los registros vacíos
          if (diaEncontrado) {
            diaEncontrado.ejercicios.forEach(e => {
              this.registros[e.id] = Array.from({ length: e.series }, () => ({ peso: null, reps: null }));
            });
          }
        }
      },
      error: (err) => console.error('Error al cargar la sesión:', err)
    });
  }

  async completar() : Promise<void> {
    if (!this.dia()) return;

    // Aquí está la data que deberías enviar a tu API cuando crees el endpoint
    const payload = {
      rutinaDiaId: this.dia()!.id,
      registros: Object.entries(this.registros).map(([ejercicioId, series]) => ({
        ejercicioId: Number(ejercicioId),
        series: series
      }))
    };

    // Por ahora solo lo mostramos en consola
    console.log('DATOS LISTOS PARA GUARDAR:', JSON.stringify(payload, null, 2));

    this.completada = true;
    const t = await this.toast.create({ 
      message: 'Sesión completada. (Revisa la consola: el backend aún no guarda)', 
      duration: 3000 
    });
    await t.present();
  }
}