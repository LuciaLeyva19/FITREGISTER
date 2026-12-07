import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonCard, IonCardContent, IonContent, IonHeader, IonItem, IonLabel, IonList, IonTitle, IonToolbar } from '@ionic/angular';

import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { FrHeroComponent } from '../../shared/fr-hero';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [FrHeroComponent, IonButton, IonCard, IonCardContent, IonContent, IonHeader, IonItem, IonLabel, IonList, IonTitle, IonToolbar],
  template: `
  <ion-header class="ion-no-border">
    <ion-toolbar><ion-title><span class="fr-logo">FIT<b>REGISTER</b></span></ion-title></ion-toolbar>
  </ion-header>
  <ion-content class="ion-padding">
    <app-fr-hero titulo="Mi" acento="perfil" texto="Tus datos y los de tu entrenador."></app-fr-hero>
    
    @if (perfil()) {
      <ion-card class="fr-glow">
        <ion-card-content class="fr-persona">
          <span class="fr-icono fr-avatar">{{ iniciales }}</span>
          <div>
            <div class="fr-nombre">{{ perfil()!.nombre }} {{ perfil()!.apellidos }}</div>
            <small>{{ perfil()!.correo }}</small>
          </div>
        </ion-card-content>
      </ion-card>
      
      <ion-card>
        <ion-list>
          <ion-item>
            <ion-label><p>Entrenador</p><h3>{{ perfil()!.entrenador || 'Sin asignar' }}</h3></ion-label>
          </ion-item>
          <ion-item>
            <!-- CAMBIO AQUÍ: Leemos dentro de cuestionario -->
            <ion-label><p>Objetivo</p><h3>{{ perfil()!.cuestionario?.objetivo || 'No definido' }}</h3></ion-label>
          </ion-item>
          <ion-item lines="none">
            <!-- CAMBIO AQUÍ: Leemos dentro de cuestionario -->
            <ion-label><p>Experiencia</p><h3>{{ perfil()!.cuestionario?.experiencia || 'No definida' }}</h3></ion-label>
          </ion-item>
        </ion-list>
      </ion-card>
    } @else {
      <p style="text-align: center; margin-top: 20px;">Cargando perfil...</p>
    }

    <ion-button expand="block" fill="outline" (click)="salir()">Cerrar sesión</ion-button>
  </ion-content>`,
})
export class PerfilPage {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private router = inject(Router);
  private baseUrl = environment.apiUrl;

  perfil = signal<any>(null);

  get iniciales(): string {
    const p = this.perfil();
    if (!p || !p.nombre) return '?';
    return (p.nombre[0] + (p.apellidos ? p.apellidos[0] : '')).toUpperCase();
  }

  // Ionic deja las pestañas vivas (ngOnInit corre una sola vez): se recarga cada vez que se entra,
  // así se ve el entrenador recién vinculado sin cerrar sesión
  ionViewWillEnter(): void {
    this.cargarPerfil();
  }

  cargarPerfil(): void {
    this.http.get<{ usuario: any }>(`${this.baseUrl}/auth/perfil`).subscribe({
      next: (data) => this.perfil.set(data.usuario),
      error: (err) => console.error('Error al cargar perfil:', err)
    });
  }

  async salir(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}