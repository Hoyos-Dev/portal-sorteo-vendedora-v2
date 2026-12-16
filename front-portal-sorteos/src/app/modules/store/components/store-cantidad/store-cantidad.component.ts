import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectButtonModule } from 'primeng/selectbutton';

import { MAX_AJUSTE_PREMIO } from '../../../../core/constants/premio.const';
import { PremioResponse } from '../../../../core/models/premio.model';
import { CampoComponent } from '../../../../shared/campo/campo.component';
import { PremioPipe } from '../../../../shared/pipes/formato.pipes';
import { UsoPremio, usoPremio } from '../../utils/uso-premio.util';

type Operacion = 'sumar' | 'quitar';

/** Ventana para añadir o quitar unidades. Solo se quitan las disponibles: las de los sorteos no se tocan. */
@Component({
  selector: 'app-store-cantidad',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, FormsModule, ButtonModule, DialogModule, InputNumberModule, SelectButtonModule, CampoComponent, PremioPipe],
  templateUrl: './store-cantidad.component.html',
})
export class StoreCantidadComponent {
  readonly premio = input.required<PremioResponse | null>();
  readonly guardando = input(false);
  readonly cerrar = output<void>();
  /** Positivo añade, negativo quita. */
  readonly ajustar = output<{ premio: PremioResponse; cantidad: number }>();

  protected readonly maximo = MAX_AJUSTE_PREMIO;

  protected readonly uso = computed<UsoPremio>(() => {
    const premio = this.premio();
    return premio ? usoPremio(premio) : { libres: 0, apartados: 0, ganados: 0, total: 0 };
  });
  protected readonly libres = computed(() => this.uso().libres ?? 0);
  protected readonly operaciones = computed<{ value: Operacion; label: string; disabled: boolean }[]>(() => [
    { value: 'sumar', label: 'Añadir', disabled: false },
    { value: 'quitar', label: 'Quitar', disabled: !this.libres() },
  ]);

  // Vuelven al inicio cada vez que se abre otro premio
  protected readonly operacion = linkedSignal<PremioResponse | null, Operacion>({ source: this.premio, computation: () => 'sumar' });
  protected readonly unidades = linkedSignal<PremioResponse | null, number>({ source: this.premio, computation: () => 1 });

  protected readonly ajuste = computed(() => (this.operacion() === 'sumar' ? this.unidades() : -this.unidades()));
  protected readonly excedido = computed(() => this.libres() + this.ajuste() < 0);
  protected readonly valido = computed(() => this.unidades() > 0 && !this.excedido());

  protected aNumero(valor: string | number | null): number {
    return Number(valor) || 0;
  }

  protected enviar(premio: PremioResponse): void {
    if (this.valido() && !this.guardando()) this.ajustar.emit({ premio, cantidad: this.ajuste() });
  }
}
