import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';

/** Campo de búsqueda de las tablas: `<app-buscador [(texto)]="filtro" />` */
@Component({
  selector: 'app-buscador',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, IconFieldModule, InputIconModule, InputTextModule],
  host: { class: 'block flex-1 min-w-60' },
  template: `
    <p-iconfield class="block w-full">
      <p-inputicon class="pi pi-search" />
      <input
        pInputText
        type="search"
        class="w-full"
        autocomplete="off"
        [placeholder]="ayuda()"
        [attr.aria-label]="ayuda()"
        [(ngModel)]="texto"
      />
    </p-iconfield>
  `,
})
export class BuscadorComponent {
  readonly ayuda = input.required<string>();
  readonly texto = model('');
}
