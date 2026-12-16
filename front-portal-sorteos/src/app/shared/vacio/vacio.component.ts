import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Mensaje de lista sin datos. */
@Component({
  selector: 'app-vacio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col items-center gap-2 py-8 text-center text-gray-500' },
  template: `
    <i class="pi pi-inbox text-3xl"></i>
    <span>{{ mensaje() }}</span>
  `,
})
export class VacioComponent {
  readonly mensaje = input.required<string>();
}
