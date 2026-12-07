import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-cargando',
    standalone: true,
    templateUrl: './cargando.component.html',
    styleUrls: ['./cargando.component.css']
})
export class CargandoComponent {

    @Input() mensaje = 'Cargando información...';

    @Input() descripcion = '';

    @Input() compacto = false;
}