import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';

import { CardComponent } from '../../../../shared/card/card.component';
import { REVISIONES } from '../../utils/auditoria.const';
import { GanadorAuditoria, Revision } from '../../utils/auditoria.util';

/** Casos que auditoría debería mirar. Al elegir uno, la tabla muestra solo esos ganadores. */
@Component({
  selector: 'app-revisiones',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CardComponent],
  host: { class: 'block min-w-0' },
  template: `
    <app-card class="h-full" titulo="Casos por revisar" descripcion="Clic en un caso para verlo en la tabla">
      <div class="flex flex-col gap-2">
        @for (caso of casos(); track caso.clave) {
          <button
            type="button"
            class="flex items-center gap-3 rounded-2xl border px-4 py-3 text-left cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-primary"
            [class]="
              elegida() === caso.clave
                ? 'border-orange-600 bg-orange-100'
                : caso.cantidad
                  ? 'border-orange-200 bg-orange-50 hover:border-orange-600'
                  : 'border-gane-border bg-white'
            "
            [disabled]="!caso.cantidad && elegida() !== caso.clave"
            [attr.aria-pressed]="elegida() === caso.clave"
            (click)="elegida.set(elegida() === caso.clave ? null : caso.clave)"
          >
            <i class="pi text-xl" [class]="caso.cantidad ? caso.icono + ' text-orange-700' : 'pi-check-circle text-green-700'"></i>
            <span class="flex-1">
              <span class="block text-sm font-semibold text-gray-900">{{ caso.label }}</span>
              <span class="block text-xs text-gray-600">{{ caso.detalle }}</span>
            </span>
            <span class="text-xl font-bold text-gray-900">{{ caso.cantidad }}</span>
          </button>
        }
      </div>
    </app-card>
  `,
})
export class RevisionesComponent {
  readonly ganadores = input.required<GanadorAuditoria[]>();
  readonly elegida = model<Revision | null>(null);

  protected readonly casos = computed(() =>
    REVISIONES.map((r) => ({ ...r, cantidad: this.ganadores().filter((g) => g.revisiones.includes(r.clave)).length })),
  );
}
