import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TableModule } from 'primeng/table';

import { CardComponent } from '../../../../shared/card/card.component';
import { PesosPipe } from '../../../../shared/pipes/formato.pipes';
import { VacioComponent } from '../../../../shared/vacio/vacio.component';
import { GestionUsuario } from '../../utils/auditoria.util';

@Component({
  selector: 'app-gestion-usuarios',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TableModule, CardComponent, PesosPipe, VacioComponent],
  host: { class: 'block min-w-0' },
  template: `
    <app-card class="h-full" titulo="Quién gestionó" descripcion="Premios aprobados y pagados por cada usuario">
      <p-table [value]="usuarios()">
        <ng-template #header>
          <tr>
            <th>Usuario</th>
            <th>Aprobó</th>
            <th>Pagó</th>
            <th>Dinero pagado</th>
          </tr>
        </ng-template>
        <ng-template #body let-u>
          <tr>
            <td class="font-semibold text-gray-800">{{ u.usuario }}</td>
            <td>{{ u.aprobados }}</td>
            <td>{{ u.pagados }}</td>
            <td class="whitespace-nowrap">{{ u.dineroPagado | pesos }}</td>
          </tr>
        </ng-template>
        <ng-template #emptymessage>
          <tr>
            <td colspan="4"><app-vacio mensaje="Nadie ha aprobado ni pagado premios en este periodo." /></td>
          </tr>
        </ng-template>
      </p-table>
    </app-card>
  `,
})
export class GestionUsuariosComponent {
  readonly usuarios = input.required<GestionUsuario[]>();
}
