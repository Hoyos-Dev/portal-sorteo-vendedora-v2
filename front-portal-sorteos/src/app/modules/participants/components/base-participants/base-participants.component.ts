import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';

import { BaseParticipantes, ParticipanteEnBase } from '../../../../core/models/base-participantes.model';
import { filtrarPorTexto } from '../../../../core/utils/busqueda.util';
import { BuscadorComponent } from '../../../../shared/buscador/buscador.component';
import { FechaPipe } from '../../../../shared/pipes/formato.pipes';
import { TablaDirective } from '../../../../shared/directives/tabla.directive';
import { VacioComponent } from '../../../../shared/vacio/vacio.component';

/** Ventana con los participantes de una base. */
@Component({
  selector: 'app-base-participants',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, DialogModule, BuscadorComponent, SkeletonModule, TableModule, FechaPipe, TablaDirective, VacioComponent],
  templateUrl: './base-participants.component.html',
})
export class BaseParticipantsComponent {
  readonly base = input.required<BaseParticipantes | null>();
  readonly participantes = input.required<ParticipanteEnBase[]>();
  readonly cargando = input(false);
  readonly cerrar = output<void>();

  /** Se vacía al abrir otra base. */
  protected readonly filtro = linkedSignal({ source: this.base, computation: () => '' });
  protected readonly filtrados = computed(() => filtrarPorTexto(this.participantes(), this.filtro(), (p) => [p.cedula, p.nombre_completo]));
}
