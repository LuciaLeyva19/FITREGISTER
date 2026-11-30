import { Component, input } from '@angular/core';

@Component({
  selector: 'app-fr-hero',
  template: `
    <section class="fr-hero">
      <h1>{{ titulo() }} <em>{{ acento() }}</em></h1>
      @if (texto()) { <p>{{ texto() }}</p> }
      <i></i>
    </section>`,
})
export class FrHeroComponent {
  titulo = input('');
  acento = input('');
  texto = input('');
}