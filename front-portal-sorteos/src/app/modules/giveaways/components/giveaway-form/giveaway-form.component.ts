import { ChangeDetectionStrategy, Component, computed, inject, input, model, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';

import { MAX_MOSTRAR_GANADORES, MAX_NUMERO_EVENTO, TIPOS_CRITERIO } from '../../../../core/constants/sorteo.const';
import { BaseParticipantes } from '../../../../core/models/base-participantes.model';
import { PremioResponse } from '../../../../core/models/premio.model';
import { SorteoCreate, TipoCriterio } from '../../../../core/models/sorteo.model';
import { formatoPremio } from '../../../../core/utils/formato.util';
import { CampoComponent } from '../../../../shared/campo/campo.component';
import { PanelFormularioComponent } from '../../../../shared/panel-formulario/panel-formulario.component';
import {
  ajustarMostrarSegunTipo,
  mostrarSinPasarMaximo,
  VALIDADORES_MAXIMO,
  VALIDADORES_MOSTRAR,
  VALIDADORES_NUMERO_EVENTO,
} from '../../utils/sorteo-form.util';

@Component({
  selector: 'app-giveaway-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonModule, InputNumberModule, InputTextModule, SelectModule, CampoComponent, PanelFormularioComponent],
  templateUrl: './giveaway-form.component.html',
})
export class GiveawayFormComponent {
  private readonly fb = inject(NonNullableFormBuilder);

  readonly premios = input.required<PremioResponse[]>();
  readonly bases = input.required<BaseParticipantes[]>();
  readonly guardando = input(false);
  readonly abierto = model(false);
  readonly crear = output<SorteoCreate>();

  protected readonly tipos = TIPOS_CRITERIO;
  protected readonly maxMostrar = MAX_MOSTRAR_GANADORES;
  protected readonly maxNumero = MAX_NUMERO_EVENTO;

  protected readonly opcionesPremio = computed(() =>
    this.premios().map((p) => ({
      value: p.premio_id,
      label: `${formatoPremio(p.nombre_premio)} (${p.cantidad_disponible === null ? 'sin límite' : `${p.cantidad_disponible} disponibles`})`,
      disabled: p.cantidad_disponible === 0,
    })),
  );
  protected readonly opcionesBase = computed(() =>
    this.bases().map((b) => ({ value: b.base_id, label: `${b.nombre_base} (${b.total_participantes} participantes)` })),
  );

  protected readonly form = this.fb.group(
    {
      nombre_sorteo: ['', Validators.required],
      numero_evento: new FormControl<number | null>(null, VALIDADORES_NUMERO_EVENTO),
      premio_id: new FormControl<number | null>(null, Validators.required),
      base_participantes_id: new FormControl<number | null>(null),
      tipo_criterio: ['por_nombre' as TipoCriterio, Validators.required],
      mostrar_ganadores: [1, VALIDADORES_MOSTRAR],
      maximo_ganadores: [5, VALIDADORES_MAXIMO],
      criterio_sorteo: [''],
    },
    { validators: mostrarSinPasarMaximo },
  );

  constructor() {
    const { tipo_criterio, mostrar_ganadores } = this.form.controls;
    tipo_criterio.valueChanges.pipe(takeUntilDestroyed()).subscribe((tipo) => ajustarMostrarSegunTipo(mostrar_ganadores, tipo));
  }

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const datos = this.form.getRawValue();
    this.crear.emit({
      ...datos,
      nombre_sorteo: datos.nombre_sorteo.trim(),
      premio_id: datos.premio_id!, // obligatorio: ya se validó
      criterio_sorteo: datos.criterio_sorteo.trim() || null,
    });
  }

  limpiar(): void {
    this.form.reset();
  }
}
