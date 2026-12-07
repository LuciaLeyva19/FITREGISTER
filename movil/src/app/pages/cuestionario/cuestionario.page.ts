import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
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
    
    <ion-select label="Objetivo" labelPlacement="floating" fill="outline" [(ngModel)]="objetivo">
      <ion-select-option value="Ganar masa muscular">Ganar masa muscular</ion-select-option>
      <ion-select-option value="Perder grasa">Perder grasa</ion-select-option>
      <ion-select-option value="Ganar fuerza">Ganar fuerza</ion-select-option>
      <ion-select-option value="Mantener la salud">Mantener la salud</ion-select-option>
    </ion-select>

    <ion-select class="ion-margin-top" label="Experiencia" labelPlacement="floating" fill="outline" [(ngModel)]="experiencia">
      <ion-select-option value="principiante">Principiante</ion-select-option>
      <ion-select-option value="intermedio">Intermedio</ion-select-option>
      <ion-select-option value="avanzado">Avanzado</ion-select-option>
    </ion-select>

    <p class="fr-sub">Días disponibles para entrenar</p>
    @for (d of dias; track d.n) {
      <ion-chip [outline]="!d.sel" (click)="d.sel = !d.sel">{{ d.n }}</ion-chip>
    }

    <ion-textarea class="ion-margin-top" label="Limitaciones físicas o lesiones" labelPlacement="floating" fill="outline" [rows]="3" [(ngModel)]="limitaciones"></ion-textarea>
    
    <ion-textarea class="ion-margin-top" label="Equipo disponible (opcional)" labelPlacement="floating" fill="outline" [rows]="2" [(ngModel)]="equipo"></ion-textarea>

    <ion-button expand="block" class="ion-margin-top" [disabled]="!objetivo || !experiencia || cargando()" (click)="guardar()">
      {{ cargando() ? 'Guardando...' : 'Guardar y continuar' }}
    </ion-button>
  </ion-content>`,
})
export class CuestionarioPage {
  private http = inject(HttpClient);
  private router = inject(Router);
  private toast = inject(ToastController);
  private baseUrl = environment.apiUrl;

  objetivo = ''; 
  experiencia = ''; 
  limitaciones = '';
  equipo = '';
  cargando = signal(false);
  
  dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(n => ({ n, sel: false }));

  guardar(): void {
    this.cargando.set(true);

    const diasSeleccionados = this.dias.filter(d => d.sel).map(d => d.n).join(', ');

    const payload = {
      objetivo: this.objetivo,
      experiencia: this.experiencia,
      disponibilidad: diasSeleccionados || 'No especificado',
      equipo: this.equipo || null,
      limitaciones: this.limitaciones || null,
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