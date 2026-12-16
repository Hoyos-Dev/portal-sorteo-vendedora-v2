import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SkeletonModule } from 'primeng/skeleton';

import { Color, COLORES } from '../../core/constants/colores.const';

export interface Stat {
  label: string;
  /** Un texto se muestra tal cual (por ejemplo, un valor en pesos). */
  valor: number | string | undefined;
  icono: string;
  color: Color;
}

/** Tarjetas de cifras. Mientras no haya valor muestra un espacio de carga. */
@Component({
  selector: 'app-stats',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, SkeletonModule],
  host: { class: 'grid gap-5 grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]' },
  template: `
    @for (stat of stats(); track stat.label) {
      <div class="flex items-center gap-4 bg-white border border-gane-border rounded-3xl px-5 py-4">
        <span class="flex items-center justify-center shrink-0 size-12 rounded-2xl" [class]="colores[stat.color].icono">
          <i class="pi text-xl" [class]="stat.icono"></i>
        </span>
        <div class="min-w-0">
          @if (stat.valor === undefined) {
            <p-skeleton width="4rem" height="2rem" />
          } @else {
            <p class="text-2xl font-bold text-gray-900 leading-8">{{ esTexto(stat.valor) ? stat.valor : (stat.valor | number) }}</p>
          }
          <p class="text-sm text-gray-600">{{ stat.label }}</p>
        </div>
      </div>
    }
  `,
})
export class StatsComponent {
  readonly stats = input.required<Stat[]>();

  protected readonly colores = COLORES;

  protected esTexto(valor: number | string): boolean {
    return typeof valor === 'string';
  }
}
