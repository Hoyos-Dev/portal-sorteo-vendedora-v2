import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';

import { COLORES } from '../../core/constants/colores.const';
import { ModalData, ModalService } from '../services/modal.service';

const ESTILOS: Record<ModalData['type'], { icono: string; circulo: string }> = {
  success: { icono: 'pi-check', circulo: 'bg-green-600 text-white' },
  error: { icono: 'pi-times', circulo: 'bg-red-600 text-white' },
  warning: { icono: 'pi-exclamation-triangle', circulo: 'bg-orange-600 text-white' },
  confirm: { icono: 'pi-question', circulo: 'bg-blue-600 text-white' },
  descarga: { icono: 'pi-download', circulo: 'bg-blue-600 text-white' },
};

/** Ventana de avisos y confirmaciones. Se abre con ModalService. */
@Component({
  selector: 'app-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, ButtonModule, DialogModule],
  templateUrl: './modal.component.html',
})
export class ModalComponent {
  protected readonly modalService = inject(ModalService);
  protected readonly colores = COLORES;

  /** Conserva el último contenido mientras se cierra, para que no quede en blanco. */
  protected readonly data = linkedSignal<ModalData | null, ModalData | null>({
    source: this.modalService.modal,
    computation: (actual, previo) => actual ?? previo?.value ?? null,
  });
  protected readonly visible = computed(() => this.modalService.modal() !== null);
  protected readonly estilo = computed(() => ESTILOS[this.data()?.type ?? 'success']);
}
