import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';

import { COLORES } from '../../core/constants/colores.const';
import { Modulo } from '../../core/constants/modulos.const';

/** Cuerpo de una pantalla: título del módulo, Actualizar y acciones a la derecha (atributo `accionPagina`) y contenido. */
@Component({
  selector: 'app-pagina',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule],
  template: `
    <main class="flex flex-col gap-5 px-4 lg:px-10 pt-4 pb-7">
      <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gane-border">
        <div class="flex items-center gap-3">
          <span class="flex items-center justify-center shrink-0 size-11 rounded-xl" [class]="color().icono">
            <i class="pi text-xl" [class]="modulo().icono"></i>
          </span>
          <div>
            <h1 class="text-xl font-bold leading-tight text-gray-900">{{ modulo().titulo }}</h1>
            <p class="text-sm leading-tight text-gray-600">{{ modulo().descripcion }}</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="hidden md:flex items-center gap-2 whitespace-nowrap text-xs text-gray-500">
            <i class="pi pi-info-circle text-gane-blue"></i>
            Antes de descargar un reporte, presione Actualizar.
          </span>
          <p-button label="Actualizar" icon="pi pi-refresh" [outlined]="true" [loading]="cargando()" (onClick)="actualizar.emit()" />
          <ng-content select="[accionPagina]" />
        </div>
      </div>
      <ng-content />
    </main>
  `,
})
export class PaginaComponent {
  readonly modulo = input.required<Modulo>();
  readonly cargando = input.required<boolean>();
  readonly actualizar = output<void>();

  protected readonly color = computed(() => COLORES[this.modulo().color]);
}
