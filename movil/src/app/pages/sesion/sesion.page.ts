import { HttpClient } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IonBackButton, IonButton, IonButtons, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent, IonHeader, IonIcon, IonInput, IonTitle, IonToolbar, ToastController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { informationCircleOutline } from 'ionicons/icons';

import { environment } from '../../../environments/environment';
import type { Rutina, DiaRutina } from '../../core/models/app.models';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-sesion',
  standalone: true,
  imports: [FormsModule, FrHeroComponent, IonBackButton, IonButton, IonButtons, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent, IonHeader, IonIcon, IonInput, IonTitle, IonToolbar],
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
            <ion-card-title>{{ e.ejercicio.nombre }}</ion-card-title>
            <span class="fr-pill ok">Meta: {{ e.series }} series de {{ e.repeticiones }}, descanso {{ e.descansoSegundos }} s</span>
          </ion-card-header>
          
          <ion-card-content>
            <!-- Botón para ver/ocultar instrucciones -->
            <ion-button expand="block" fill="clear" size="small" (click)="toggleInstrucciones(e.id)">
              <ion-icon slot="start" name="information-circle-outline"></ion-icon>
              {{ instruccionesAbiertas[e.id] ? 'Ocultar instrucciones' : 'Ver instrucciones' }}
            </ion-button>

            <!-- Contenedor que se muestra solo si está abierto -->
            @if (instruccionesAbiertas[e.id]) {
              <div class="instrucciones-container" style="margin-top: 10px; text-align: center; background: var(--ion-color-light); padding: 10px; border-radius: 8px;">
                
                <!-- Imagen del ejercicio (si existe) -->
                @if (e.ejercicio.imagenUrl) {
                  <img [src]="e.ejercicio.imagenUrl" alt="Imagen del ejercicio" style="max-width: 100%; border-radius: 10px; margin-bottom: 10px;">
                } @else {
                  <p style="color: gray; font-size: 0.9em;">Sin imagen disponible</p>
                }

                <!-- Grupo muscular -->
                <p style="text-align: left;"><strong>Grupo muscular:</strong> {{ e.ejercicio.grupoMuscular }}</p>
                
                <!-- AQUÍ ESTÁ EL CAMBIO: Muestra indicaciones de la rutina o instrucciones del ejercicio -->
                @if (e.indicaciones) {
                  <p style="text-align: left;"><strong>Indicaciones:</strong> {{ e.indicaciones }}</p>
                } @else if (e.ejercicio.instrucciones) {
                  <p style="text-align: left;"><strong>Instrucciones:</strong> {{ e.ejercicio.instrucciones }}</p>
                }
              </div>
            }

            <!-- Inputs de peso y reps -->
            @for (s of registros[e.id]; track $index) {
              <div class="fr-serie">
                <span>Serie {{ $index + 1 }}</span>
                <ion-input 
                  type="number" 
                  inputmode="decimal" 
                  fill="outline" 
                  placeholder="Peso (kg)" 
                  [(ngModel)]="s.pesoKg"
                  [disabled]="completada()">
                </ion-input>
                <ion-input 
                  type="number" 
                  inputmode="numeric" 
                  fill="outline" 
                  [placeholder]="'Reps (meta ' + e.repeticiones + ')'" 
                  [(ngModel)]="s.repeticiones"
                  [disabled]="completada()">
                </ion-input>
              </div>
            }
          </ion-card-content>
        </ion-card>
      }
      
      <ion-button expand="block" [disabled]="completada()" (click)="completar()">
        {{ completada() ? 'Sesión completada' : 'Marcar sesión completada' }}
      </ion-button>

      @if (completada()) {
        <ion-button expand="block" fill="clear" class="ion-margin-top" (click)="volverAlInicio()">
          Volver al inicio
        </ion-button>
      }

    } @else {
      <app-fr-hero titulo="Cargando" acento="sesión" texto="Espera un momento..."></app-fr-hero>
    }
  </ion-content>`,
})
export class SesionPage implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastController);
  private router = inject(Router);
  private baseUrl = environment.apiUrl;

  dia = signal<DiaRutina | null>(null);
  registros: Record<number, any[]> = {};
  completada = signal(false);

  instruccionesAbiertas: Record<number, boolean> = {};

  constructor() {
    addIcons({ informationCircleOutline });
  }

  ngOnInit(): void {
    this.cargarDia();
  }

  cargarDia(): void {
    const diaId = Number(this.route.snapshot.paramMap.get('id'));

    this.http.get<{ rutina: Rutina }>(`${this.baseUrl}/rutinas/activa`).subscribe({
      next: (data) => {
        if (data.rutina && data.rutina.dias) {
          const diaEncontrado = data.rutina.dias.find(d => d.id === diaId);
          this.dia.set(diaEncontrado || null);
          
          if (diaEncontrado) {
            diaEncontrado.ejercicios.forEach(e => {
              this.registros[e.id] = Array.from({ length: e.series }, (_, i) => ({ 
                rutinaEjercicioId: e.id,
                ejercicioId: e.ejercicio.id,
                numeroSerie: i + 1,
                pesoKg: null,
                repeticiones: null
              }));
            });
          }
        }
      },
      error: (err) => console.error('Error al cargar la sesión:', err)
    });
  }

  toggleInstrucciones(id: number): void {
    this.instruccionesAbiertas[id] = !this.instruccionesAbiertas[id];
  }

  async completar(): Promise<void> {
    if (!this.dia()) return;

    const todosLosRegistros = Object.values(this.registros).flat();

    const payload = {
      rutinaDiaId: this.dia()!.id,
      registros: todosLosRegistros
    };

    this.http.post(`${this.baseUrl}/sesiones`, payload).subscribe({
      next: async () => {
        this.completada.set(true);
        const t = await this.toast.create({ message: '¡Sesión guardada con éxito!', duration: 2500, color: 'success' });
        await t.present();
        
        setTimeout(() => {
          this.volverAlInicio();
        }, 2500);
      },
      error: async (err) => {
        console.error('Error al guardar:', err);
        const t = await this.toast.create({ message: 'Error al guardar. Revisa la consola.', duration: 3000, color: 'danger' });
        await t.present();
      }
    });
  }

  volverAlInicio(): void {
    this.router.navigateByUrl('/tabs/inicio', { replaceUrl: true });
  }
}