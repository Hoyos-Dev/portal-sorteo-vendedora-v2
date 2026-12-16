import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Campo de formulario: etiqueta, control, ayuda y error. */
@Component({
  selector: 'app-campo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-1.5 min-w-0' },
  template: `
    <label class="text-sm font-semibold text-gray-600" [attr.for]="para()">
      {{ label() }}
      @if (requerido()) {
        <span class="text-red-600" aria-hidden="true">*</span>
      }
    </label>
    <ng-content />
    @if (error()) {
      <small class="text-sm text-red-600" role="alert">{{ error() }}</small>
    } @else if (ayuda()) {
      <small class="text-xs text-gray-500">{{ ayuda() }}</small>
    }
  `,
})
export class CampoComponent {
  readonly label = input.required<string>();
  readonly para = input.required<string>();
  readonly requerido = input(false);
  readonly ayuda = input('');
  readonly error = input<string | false | null>('');
}
