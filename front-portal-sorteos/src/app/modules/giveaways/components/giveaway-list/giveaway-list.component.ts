import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

import { ESTADO_SORTEO } from '../../../../core/constants/estados.const';
import { SorteoResponse } from '../../../../core/models/sorteo.model';
import { filtrarPorTexto } from '../../../../core/utils/busqueda.util';
import { formatoPremio } from '../../../../core/utils/formato.util';
import { BuscadorComponent } from '../../../../shared/buscador/buscador.component';
import { CardComponent } from '../../../../shared/card/card.component';
import { PremioPipe } from '../../../../shared/pipes/formato.pipes';
import { VacioComponent } from '../../../../shared/vacio/vacio.component';

@Component({
  selector: 'app-giveaway-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ButtonModule,
    SkeletonModule,
    TagModule,
    TooltipModule,
    BuscadorComponent,
    CardComponent,
    PremioPipe,
    VacioComponent,
  ],
  host: { class: 'block min-w-0' },
  templateUrl: './giveaway-list.component.html',
})
export class GiveawayListComponent {
  readonly sorteos = input.required<SorteoResponse[]>();
  readonly cargando = input(false);
  readonly descargando = input(false);
  readonly puedeEditar = input(false);

  readonly verInfo = output<number>();
  readonly editar = output<number>();
  readonly descargar = output<void>();

  protected readonly estados = ESTADO_SORTEO;
  protected readonly filtro = signal('');
  protected readonly filtrados = computed(() =>
    filtrarPorTexto(this.sorteos(), this.filtro(), (s) => [s.numero_evento, s.nombre_sorteo, formatoPremio(s.premio_a_sortear)]),
  );

  /** Porcentaje de ganadores ya elegidos, para la barra. */
  protected avance({ total_ganadores_actuales, maximo_ganadores }: SorteoResponse): number {
    return maximo_ganadores ? Math.min(100, (total_ganadores_actuales / maximo_ganadores) * 100) : 0;
  }
}
