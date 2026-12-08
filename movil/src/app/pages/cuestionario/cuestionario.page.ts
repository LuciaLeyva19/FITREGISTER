import { HttpClient } from '@angular/common/http';
import type { OnInit } from '@angular/core';
import { Component, inject, signal } from '@angular/core'; // <-- Agregamos OnInit
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonChip, IonContent, IonHeader, IonSelect, IonSelectOption, IonTextarea, IonTitle, IonToolbar, ToastController } from '@ionic/angular';

import { environment } from '../../../environments/environment';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-cuestionario',
  standalone: true,
  imports: [FormsModule, FrHeroComponent, IonButton, IonChip, IonContent, IonHeader, IonSelect, IonSelectOption, IonTextarea, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Cuéntanos de" acento="ti" texto="Tu entrenador usará estas respuestas para preparar tu rutina."></app-fr-hero>
    
    <!-- 1. Objetivo -->
    <ion-select label="Objetivo de entrenamiento" labelPlacement="floating" fill="outline" [(ngModel)]="objetivo">
      <ion-select-option value="Ganar masa muscular">Ganar masa muscular</ion-select-option>
      <ion-select-option value="Reducir grasa corporal">Reducir grasa corporal</ion-select-option>
      <ion-select-option value="Aumentar fuerza">Aumentar fuerza</ion-select-option>
      <ion-select-option value="Mejorar resistencia">Mejorar resistencia</ion-select-option>
      <ion-select-option value="Mantener la condición física">Mantener la condición física</ion-select-option>
    </ion-select>

    <!-- 2. Experiencia -->
    <ion-select class="ion-margin-top" label="Nivel de experiencia" labelPlacement="floating" fill="outline" [(ngModel)]="experiencia">
      <ion-select-option value="Principiante">Principiante</ion-select-option>
      <ion-select-option value="Intermedio">Intermedio</ion-select-option>
      <ion-select-option value="Avanzado">Avanzado</ion-select-option>
    </ion-select>

    <!-- 3. Disponibilidad -->
    <p class="fr-sub">Días disponibles para entrenar</p>
    @for (d of dias; track d.n) {
      <ion-chip [outline]="!d.sel" (click)="d.sel = !d.sel">{{ d.n }}</ion-chip>
    }
    
    <ion-select class="ion-margin-top" label="Tiempo por sesión" labelPlacement="floating" fill="outline" [(ngModel)]="tiempo">
      <ion-select-option value="30 minutos">30 minutos</ion-select-option>
      <ion-select-option value="45 minutos">45 minutos</ion-select-option>
      <ion-select-option value="60 minutos">60 minutos</ion-select-option>
      <ion-select-option value="Más de 60 minutos">Más de 60 minutos</ion-select-option>
    </ion-select>

    <!-- 4. Equipo -->
    <ion-textarea class="ion-margin-top" label="Equipo disponible" labelPlacement="floating" fill="outline" [rows]="2" [(ngModel)]="equipo" placeholder="Ej. Gimnasio completo, mancuernas, bandas..."></ion-textarea>

    <!-- 5. Lesiones -->
    <ion-select class="ion-margin-top" label="¿Tienes alguna lesión o molestia?" labelPlacement="floating" fill="outline" [(ngModel)]="tieneLesion">
      <ion-select-option value="si">Sí</ion-select-option>
      <ion-select-option value="no">No</ion-select-option>
      <ion-select-option value="prefiero_no">Prefiero no responder</ion-select-option>
    </ion-select>
    @if (tieneLesion === 'si') {
      <ion-textarea class="ion-margin-top" label="Especifica tus lesiones" labelPlacement="floating" fill="outline" [rows]="2" [(ngModel)]="lesiones"></ion-textarea>
    }

    <!-- 6. Limitaciones -->
    <ion-select class="ion-margin-top" label="¿Tienes alguna limitación para entrenar?" labelPlacement="floating" fill="outline" [(ngModel)]="tieneLimitacion">
      <ion-select-option value="si">Sí</ion-select-option>
      <ion-select-option value="no">No</ion-select-option>
      <ion-select-option value="prefiero_no">Prefiero no responder</ion-select-option>
    </ion-select>
    @if (tieneLimitacion === 'si') {
      <ion-textarea class="ion-margin-top" label="Especifica tus limitaciones" labelPlacement="floating" fill="outline" [rows]="2" [(ngModel)]="limitaciones"></ion-textarea>
    }

    <!-- 7. Observaciones -->
    <ion-textarea class="ion-margin-top" label="Observaciones adicionales" labelPlacement="floating" fill="outline" [rows]="3" [(ngModel)]="observaciones"></ion-textarea>

    <ion-button expand="block" class="ion-margin-top" [disabled]="!objetivo || !experiencia || !tiempo || cargando()" (click)="guardar()">
      {{ cargando() ? 'Guardando...' : 'Guardar y continuar' }}
    </ion-button>
  </ion-content>`,
})
export class CuestionarioPage implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);
  private toast = inject(ToastController);
  private baseUrl = environment.apiUrl;

  // Variables del formulario
  objetivo = ''; 
  experiencia = ''; 
  tiempo = '';
  equipo = '';
  tieneLesion = 'no';
  lesiones = '';
  tieneLimitacion = 'no';
  limitaciones = '';
  observaciones = '';
  cargando = signal(false);
  
  dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(n => ({ n, sel: false }));

  ngOnInit(): void {
    this.cargarCuestionarioExistente();
  }

  cargarCuestionarioExistente(): void {
    this.http.get<any>(`${this.baseUrl}/cuestionarios/mi-cuestionario`).subscribe({
      next: (data) => {
        if (data && data.cuestionario) {
          const c = data.cuestionario;
          this.objetivo = c.objetivo || '';
          this.experiencia = c.experiencia || '';
          
          // Parseamos disponibilidad (ej. "Lunes, miércoles y viernes, 60 minutos")
          if (c.disponibilidad) {
            this.dias.forEach(d => {
              if (c.disponibilidad.includes(d.n)) d.sel = true;
            });
            if (c.disponibilidad.includes('30')) this.tiempo = '30 minutos';
            else if (c.disponibilidad.includes('45')) this.tiempo = '45 minutos';
            else if (c.disponibilidad.includes('60')) this.tiempo = '60 minutos';
          }

          this.equipo = c.equipo || '';
          
          // Lógica para lesiones
          if (c.lesiones && c.lesiones !== 'Ninguna') {
            this.tieneLesion = 'si';
            this.lesiones = c.lesiones;
          } else if (c.lesiones === 'Ninguna') {
            this.tieneLesion = 'no';
          }

          // Lógica para limitaciones
          if (c.limitaciones && c.limitaciones !== 'Ninguna') {
            this.tieneLimitacion = 'si';
            this.limitaciones = c.limitaciones;
          } else if (c.limitaciones === 'Ninguna') {
            this.tieneLimitacion = 'no';
          }

          this.observaciones = c.observaciones || '';
        }
      },
      error: (err) => console.log('No hay cuestionario previo o error:', err)
    });
  }

  guardar(): void {
    this.cargando.set(true);

    const diasSeleccionados = this.dias.filter(d => d.sel).map(d => d.n).join(', ');
    const disponibilidadCompleta = `${diasSeleccionados || 'No especificado'}, ${this.tiempo}`;

    const payload = {
      objetivo: this.objetivo,
      experiencia: this.experiencia,
      disponibilidad: disponibilidadCompleta,
      equipo: this.equipo || null,
      lesiones: this.tieneLesion === 'si' ? this.lesiones : (this.tieneLesion === 'no' ? 'Ninguna' : 'Prefiero no responder'),
      limitaciones: this.tieneLimitacion === 'si' ? this.limitaciones : (this.tieneLimitacion === 'no' ? 'Ninguna' : 'Prefiero no responder'),
      observaciones: this.observaciones || null
    };

    this.http.post(`${this.baseUrl}/cuestionarios`, payload).subscribe({
      next: async () => {
        this.cargando.set(false);
        const t = await this.toast.create({ message: '¡Cuestionario guardado!', duration: 2500, color: 'success' });
        await t.present();
        this.router.navigateByUrl('/tabs/inicio', { replaceUrl: true });
      },
      error: async (err) => {
        this.cargando.set(false);
        console.error('Error al guardar cuestionario:', err);
        const t = await this.toast.create({ message: 'Error al guardar. Revisa la consola.', duration: 3000, color: 'danger' });
        await t.present();
      }
    });
  }
}