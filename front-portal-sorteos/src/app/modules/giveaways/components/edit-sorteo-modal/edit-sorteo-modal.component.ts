import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';

import { MAX_MOSTRAR_GANADORES, MAX_NUMERO_EVENTO, TIPOS_CRITERIO } from '../../../../core/constants/sorteo.const';
import { SorteoResponse, TipoCriterio } from '../../../../core/models/sorteo.model';
import { AuthService } from '../../../../core/services/auth.service';
import { SorteosService } from '../../../../core/services/sorteos.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { puedeEditarSorteos } from '../../../../core/utils/permisos.util';
import { CampoComponent } from '../../../../shared/campo/campo.component';
import { ModalService } from '../../../../shared/services/modal.service';
import {
  ajustarMostrarSegunTipo,
  mostrarSinPasarMaximo,
  VALIDADORES_MAXIMO,
  VALIDADORES_MOSTRAR,
  VALIDADORES_NUMERO_EVENTO,
} from '../../utils/sorteo-form.util';

/**
 * Edición rápida del sorteo. La usan la lista de sorteos y view-game (tecla E).
 * view-game depende de: selector, mostrar, sorteo, closeModal, sorteoActualizado, isSaving y onClose().
 */
@Component({
  selector: 'app-edit-sorteo-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonModule, DialogModule, InputNumberModule, SelectModule, CampoComponent],
  templateUrl: './edit-sorteo-modal.component.html',
})
export class EditSorteoModalComponent {
  private readonly sorteosService = inject(SorteosService);
  private readonly modal = inject(ModalService);
  private readonly usuario = inject(AuthService).currentUser;

  readonly mostrar = input(false);
  readonly sorteo = input<SorteoResponse | null>(null);
  /** En el juego debe quedar en false: allá ESC lo maneja view-game. */
  readonly cerrarConEscape = input(false);
  readonly closeModal = output<void>();
  readonly sorteoActualizado = output<SorteoResponse>();

  protected readonly tipos = TIPOS_CRITERIO;
  protected readonly maxMostrar = MAX_MOSTRAR_GANADORES;
  protected readonly maxNumero = MAX_NUMERO_EVENTO;
  protected readonly guardando = signal(false);
  protected readonly puedeEditar = computed(() => puedeEditarSorteos(this.usuario()?.role));

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      numero_evento: new FormControl<number | null>(null, VALIDADORES_NUMERO_EVENTO),
      tipo_criterio: ['por_nombre' as TipoCriterio, Validators.required],
      mostrar_ganadores: [1, VALIDADORES_MOSTRAR],
      maximo_ganadores: [1, VALIDADORES_MAXIMO],
    },
    { validators: mostrarSinPasarMaximo },
  );

  get isSaving(): boolean {
    return this.guardando();
  }

  constructor() {
    const { tipo_criterio, mostrar_ganadores } = this.form.controls;
    tipo_criterio.valueChanges.pipe(takeUntilDestroyed()).subscribe((tipo) => ajustarMostrarSegunTipo(mostrar_ganadores, tipo));

    // Tecla E del juego con un rol que solo juega: se cierra sin mostrar nada, para no bloquear las teclas
    effect(() => {
      if (this.mostrar() && !this.puedeEditar()) setTimeout(() => this.onClose());
    });

    // Cada vez que se abre, muestra los datos actuales del sorteo
    effect(() => {
      const sorteo = this.sorteo();
      if (!this.mostrar() || !sorteo) return;
      this.form.reset({
        numero_evento: sorteo.numero_evento,
        tipo_criterio: sorteo.tipo_criterio === 'manual_espontaneo' ? 'manual_espontaneo' : 'por_nombre',
        mostrar_ganadores: sorteo.mostrar_ganadores,
        maximo_ganadores: sorteo.maximo_ganadores ?? undefined,
      });
    });
  }

  protected guardar(): void {
    const sorteo = this.sorteo();
    if (!sorteo || this.guardando()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.sorteosService.actualizarSorteo(sorteo.sorteo_id, this.form.getRawValue()).subscribe({
      next: (actualizado) => {
        this.guardando.set(false);
        this.sorteoActualizado.emit(actualizado);
        this.onClose();
      },
      error: (error) => {
        this.guardando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudo actualizar el sorteo. Intente de nuevo.'));
      },
    });
  }

  onClose(): void {
    this.closeModal.emit();
  }
}
