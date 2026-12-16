import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TagModule } from 'primeng/tag';

import { ESTADO_GANADOR } from '../../core/constants/estados.const';
import { TIPO_PREMIO_LABEL } from '../../core/constants/premio.const';
import { GanadorResponse } from '../../core/models/ganador.model';
import { PremioPipe } from '../pipes/formato.pipes';

/** Datos del ganador en las ventanas de Aprobación y Pago. */
@Component({
  selector: 'app-datos-ganador',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TagModule, PremioPipe],
  host: { class: 'grid grid-cols-2 gap-4 rounded-lg bg-gray-50 p-4' },
  templateUrl: './datos-ganador.component.html',
})
export class DatosGanadorComponent {
  readonly ganador = input.required<GanadorResponse>();

  protected readonly estados = ESTADO_GANADOR;
  protected readonly tipos = TIPO_PREMIO_LABEL;
}
