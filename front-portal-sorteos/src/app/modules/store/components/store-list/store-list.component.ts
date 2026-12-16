import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';

import { TIPO_PREMIO_ICONO, TIPO_PREMIO_LABEL } from '../../../../core/constants/premio.const';
import { PremioResponse } from '../../../../core/models/premio.model';
import { filtrarPorTexto } from '../../../../core/utils/busqueda.util';
import { descargarExcel } from '../../../../core/utils/descargas.util';
import { formatoFecha, formatoPremio, SIN_DATO } from '../../../../core/utils/formato.util';
import { BuscadorComponent } from '../../../../shared/buscador/buscador.component';
import { CardComponent } from '../../../../shared/card/card.component';
import { TablaDirective } from '../../../../shared/directives/tabla.directive';
import { PremioPipe } from '../../../../shared/pipes/formato.pipes';
import { ModalService } from '../../../../shared/services/modal.service';
import { VacioComponent } from '../../../../shared/vacio/vacio.component';
import { usoPremio } from '../../utils/uso-premio.util';

@Component({
  selector: 'app-store-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe,
    ButtonModule,
    SkeletonModule,
    TableModule,
    TooltipModule,
    BuscadorComponent,
    CardComponent,
    PremioPipe,
    TablaDirective,
    VacioComponent,
  ],
  host: { class: 'block min-w-0' },
  templateUrl: './store-list.component.html',
})
export class StoreListComponent {
  private readonly modal = inject(ModalService);

  readonly premios = input.required<PremioResponse[]>();
  readonly cargando = input(false);
  /** Trae los datos de nuevo: lo usa "Actualizar y descargar". */
  readonly actualizar = input.required<() => Observable<unknown>>();
  readonly editar = output<PremioResponse>();
  readonly eliminar = output<PremioResponse>();

  protected readonly usoDe = usoPremio;
  protected readonly tipos = TIPO_PREMIO_LABEL;
  protected readonly iconos = TIPO_PREMIO_ICONO;
  protected readonly filtro = signal('');
  protected readonly filtrados = computed(() =>
    filtrarPorTexto(this.premios(), this.filtro(), (p) => [formatoPremio(p.nombre_premio), this.tipos[p.tipo_premio], p.descripcion]),
  );

  protected descargar(): void {
    this.modal.confirmarDescarga(this.actualizar(), () => this.exportar());
  }

  private async exportar(): Promise<void> {
    const filas = this.premios().map((p) => ({ premio: p, uso: usoPremio(p) })).map(({ premio: p, uso }) => ({
      ID: p.premio_id,
      Premio: formatoPremio(p.nombre_premio),
      Descripción: p.descripcion ?? SIN_DATO,
      Tipo: this.tipos[p.tipo_premio] ?? p.tipo_premio,
      'Puede sortear': uso.libres ?? 'Sin límite',
      Apartados: uso.apartados ?? SIN_DATO,
      'Ya ganados': uso.ganados,
      Total: uso.total ?? 'Sin límite',
      'Fecha de creación': formatoFecha(p.fecha_creacion),
    }));
    try {
      await descargarExcel(filas, 'Inventario', 'inventario_premios');
      this.modal.showToast(`Inventario descargado: ${filas.length} premio(s).`);
    } catch {
      this.modal.showError('No se pudo descargar el inventario. Intente de nuevo.');
    }
  }
}
