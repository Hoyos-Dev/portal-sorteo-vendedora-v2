import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';

import { MODULOS } from '../../../../core/constants/modulos.const';
import { GanadorResponse } from '../../../../core/models/ganador.model';
import { GanadoresService } from '../../../../core/services/ganadores.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { abrirComprobante } from '../../../../core/utils/comprobante.util';
import { DatosGanadorComponent } from '../../../../shared/datos-ganador/datos-ganador.component';
import { PaginaComponent } from '../../../../shared/pagina/pagina.component';
import { PanelGanadoresComponent } from '../../../../shared/panel-ganadores/panel-ganadores.component';
import { PesosPipe } from '../../../../shared/pipes/formato.pipes';
import { ModalService } from '../../../../shared/services/modal.service';

const METODO_PAGO = { value: 'efectivo', label: 'Efectivo' };

@Component({
  selector: 'app-payment-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, DialogModule, DatosGanadorComponent, PaginaComponent, PanelGanadoresComponent, PesosPipe],
  templateUrl: './payment-page.component.html',
})
export class PaymentPageComponent {
  private readonly ganadoresService = inject(GanadoresService);
  private readonly modal = inject(ModalService);
  private readonly panel = viewChild.required(PanelGanadoresComponent);

  protected readonly modulo = MODULOS.pago;
  protected readonly metodoPago = METODO_PAGO.label;
  protected readonly accion = 'Pagar';
  protected readonly pasos = [
    'Digite el número de cédula y haga clic en «Buscar».',
    'Revise la información del pago y el valor a pagar.',
    'Haga clic en «Pagar» para registrar el pago e imprimir el comprobante.',
  ];
  /** Los premios físicos terminan en la aprobación: no se pagan. */
  protected readonly sePaga = (ganador: GanadorResponse) => ganador.tipo_premio !== 'fisico';
  protected readonly porPagar = (ganador: GanadorResponse) => ganador.estado_proceso === 'aprobado' && this.sePaga(ganador);

  protected readonly pagando = signal(false);
  protected readonly ganador = signal<GanadorResponse | null>(null);

  protected comprobante(ganador: GanadorResponse): string {
    return `CT${ganador.cedula}`;
  }

  protected pagar(ganador: GanadorResponse): void {
    this.pagando.set(true);
    this.ganadoresService
      .pagarGanador(ganador.ganador_id, { metodo_pago: METODO_PAGO.value, numero_comprobante: this.comprobante(ganador) })
      .subscribe({
        next: () => {
          this.pagando.set(false);
          this.ganador.set(null);
          this.panel().recargar();
          this.modal.showToast(`Premio de ${ganador.nombre_completo} pagado.`);
          abrirComprobante(ganador.ganador_id);
        },
        error: (error) => {
          this.pagando.set(false);
          this.modal.showError(mensajeError(error, 'No se pudo registrar el pago.'));
        },
      });
  }
}
