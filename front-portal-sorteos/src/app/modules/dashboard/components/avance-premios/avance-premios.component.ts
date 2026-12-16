import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TooltipModule } from 'primeng/tooltip';

import { CardComponent } from '../../../../shared/card/card.component';
import { VacioComponent } from '../../../../shared/vacio/vacio.component';
import { SITUACIONES } from '../../utils/auditoria.const';
import { Avance } from '../../utils/auditoria.util';

/** Una barra por grupo (sorteo o tipo de premio): cuántos premios faltan por aprobar, por pagar y cuántos se entregaron. */
@Component({
  selector: 'app-avance-premios',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TooltipModule, CardComponent, VacioComponent],
  host: { class: 'block min-w-0' },
  template: `
    <app-card class="h-full" [titulo]="titulo()" [descripcion]="descripcion()">
      <ul class="flex flex-wrap gap-x-5 gap-y-1 mb-4 text-sm text-gray-700">
        @for (situacion of situaciones; track situacion.clave) {
          <li class="flex items-center gap-2">
            <span class="size-3 rounded-sm" [class]="situacion.barra"></span>
            {{ situacion.label }}
          </li>
        }
      </ul>

      <ul class="flex flex-col gap-1 max-h-96 overflow-y-auto">
        @for (grupo of grupos(); track $index) {
          <li
            tabindex="0"
            class="rounded-xl px-2 py-2.5 hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            [pTooltip]="detalle(grupo)"
            tooltipPosition="top"
            tooltipEvent="both"
            [attr.aria-label]="grupo.nombre + '. ' + detalle(grupo)"
          >
            <p class="flex justify-between gap-4 mb-1.5 text-sm">
              <span class="min-w-0 truncate font-semibold text-gray-800">{{ grupo.nombre }}</span>
              <span class="whitespace-nowrap text-gray-600">{{ grupo.conteo.entregado }} de {{ grupo.total }} entregados</span>
            </p>
            <div class="flex gap-0.5 h-2 overflow-hidden rounded-full">
              @for (situacion of situaciones; track situacion.clave) {
                @if (grupo.conteo[situacion.clave]; as cantidad) {
                  <span class="basis-0" [class]="situacion.barra" [style.flex-grow]="cantidad"></span>
                }
              }
            </div>
          </li>
        } @empty {
          <app-vacio mensaje="No hay ganadores en este periodo." />
        }
      </ul>
    </app-card>
  `,
})
export class AvancePremiosComponent {
  readonly titulo = input.required<string>();
  readonly descripcion = input('');
  readonly grupos = input.required<Avance[]>();

  protected readonly situaciones = SITUACIONES;

  protected detalle(grupo: Avance): string {
    return SITUACIONES.map(({ clave, label }) => `${label}: ${grupo.conteo[clave]}`).join(' · ');
  }
}
