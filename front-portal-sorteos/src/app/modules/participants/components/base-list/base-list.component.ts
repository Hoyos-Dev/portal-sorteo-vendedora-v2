import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';

import { BaseParticipantes } from '../../../../core/models/base-participantes.model';
import { CardComponent } from '../../../../shared/card/card.component';
import { FechaPipe } from '../../../../shared/pipes/formato.pipes';
import { TablaDirective } from '../../../../shared/directives/tabla.directive';
import { VacioComponent } from '../../../../shared/vacio/vacio.component';

@Component({
  selector: 'app-base-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe,
    ButtonModule,
    SkeletonModule,
    TableModule,
    TooltipModule,
    CardComponent,
    FechaPipe,
    TablaDirective,
    VacioComponent,
  ],
  host: { class: 'block min-w-0' },
  templateUrl: './base-list.component.html',
})
export class BaseListComponent {
  readonly bases = input.required<BaseParticipantes[]>();
  readonly cargando = input(false);
  readonly verParticipantes = output<BaseParticipantes>();
  readonly eliminar = output<BaseParticipantes>();
}
