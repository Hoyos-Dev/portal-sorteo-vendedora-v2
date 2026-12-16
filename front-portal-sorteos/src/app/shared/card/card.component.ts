import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Tarjeta blanca con título. La acción principal va a la derecha del título con el atributo `acciones`. */
@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0 bg-white border border-gane-border rounded-3xl px-5 lg:px-7 py-6' },
  template: `
    <div class="flex flex-wrap items-start justify-between gap-4 mb-5">
      <div>
        <h2 class="text-xl font-semibold text-gray-900">{{ titulo() }}</h2>
        <p class="text-sm text-gray-500">{{ descripcion() }}</p>
      </div>
      <ng-content select="[acciones]" />
    </div>
    <ng-content />
  `,
})
export class CardComponent {
  readonly titulo = input.required<string>();
  readonly descripcion = input('');
}
