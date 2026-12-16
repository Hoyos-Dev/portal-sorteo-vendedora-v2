import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';

import { MODULOS } from '../../../../core/constants/modulos.const';
import { GanadorResponse } from '../../../../core/models/ganador.model';
import { GanadoresService } from '../../../../core/services/ganadores.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { valorDelPremio } from '../../../../core/utils/formato.util';
import { CampoComponent } from '../../../../shared/campo/campo.component';
import { DatosGanadorComponent } from '../../../../shared/datos-ganador/datos-ganador.component';
import { PaginaComponent } from '../../../../shared/pagina/pagina.component';
import { PanelGanadoresComponent } from '../../../../shared/panel-ganadores/panel-ganadores.component';
import { ModalService } from '../../../../shared/services/modal.service';

@Component({
  selector: 'app-approval-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ButtonModule,
    DialogModule,
    InputNumberModule,
    CampoComponent,
    DatosGanadorComponent,
    PaginaComponent,
    PanelGanadoresComponent,
  ],
  templateUrl: './approval-page.component.html',
})
export class ApprovalPageComponent {
  private readonly ganadoresService = inject(GanadoresService);
  private readonly modal = inject(ModalService);
  private readonly panel = viewChild.required(PanelGanadoresComponent);

  protected readonly modulo = MODULOS.aprobacion;
  protected readonly accion = 'Aprobar';
  protected readonly pasos = [
    'Digite el número de cédula y haga clic en «Buscar».',
    'Revise la información y, si hace falta, digite el valor del premio.',
    'Haga clic en «Aprobar» para dejar aprobado el premio de la persona.',
  ];
  protected readonly pendiente = (ganador: GanadorResponse) => ganador.estado_proceso === 'en_proceso';

  protected readonly aprobando = signal(false);
  protected readonly ganador = signal<GanadorResponse | null>(null);
  protected readonly valor = signal<number | null>(null);

  protected readonly esMonetario = computed(() => this.ganador()?.tipo_premio === 'monetario');
  /** El valor sale del premio. Solo se digita si el premio monetario no tiene un número como nombre. */
  protected readonly valorFijo = computed(() => valorDelPremio(this.ganador()?.premio_a_sortear ?? null) !== null);

  protected abrir(ganador: GanadorResponse): void {
    this.valor.set(valorDelPremio(ganador.premio_a_sortear));
    this.ganador.set(ganador);
  }

  protected aprobar(ganador: GanadorResponse): void {
    const valor = this.esMonetario() ? this.valor() : null;
    if (this.esMonetario() && !valor) {
      this.modal.showWarning('Digite el valor del premio.');
      return;
    }

    this.aprobando.set(true);
    this.ganadoresService.aprobarGanador(ganador.ganador_id, { valor_premio: valor }).subscribe({
      next: () => {
        this.aprobando.set(false);
        this.ganador.set(null);
        this.panel().recargar();
        this.modal.showToast(`Premio de ${ganador.nombre_completo} aprobado.`);
      },
      error: (error) => {
        this.aprobando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudo aprobar el premio.'));
      },
    });
  }
}
