import { ChangeDetectionStrategy, Component, inject, input, model, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';

import { TIPOS_PREMIO } from '../../../../core/constants/premio.const';
import { PremioCreate, TipoPremio } from '../../../../core/models/premio.model';
import { CampoComponent } from '../../../../shared/campo/campo.component';
import { PanelFormularioComponent } from '../../../../shared/panel-formulario/panel-formulario.component';

@Component({
  selector: 'app-store-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonModule, InputNumberModule, InputTextModule, SelectModule, CampoComponent, PanelFormularioComponent],
  templateUrl: './store-form.component.html',
})
export class StoreFormComponent {
  readonly guardando = input(false);
  readonly abierto = model(false);
  readonly crear = output<PremioCreate>();

  protected readonly tipos = TIPOS_PREMIO;

  // El premio monetario usa `valor`; los demás, `nombre`. Solo uno está habilitado.
  protected readonly form = inject(NonNullableFormBuilder).group({
    tipo_premio: ['monetario' as TipoPremio, Validators.required],
    valor: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    nombre: [{ value: '', disabled: true }, [Validators.required, Validators.pattern(/\S/)]],
    descripcion: [''],
    cantidad: [1, [Validators.required, Validators.min(1)]],
  });

  constructor() {
    const { tipo_premio, valor, nombre } = this.form.controls;
    tipo_premio.valueChanges.pipe(takeUntilDestroyed()).subscribe((tipo) => {
      const [activo, inactivo] = tipo === 'monetario' ? [valor, nombre] : [nombre, valor];
      activo.enable();
      inactivo.disable();
    });
  }

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { tipo_premio, valor, nombre, descripcion, cantidad } = this.form.getRawValue();
    this.crear.emit({
      tipo_premio,
      nombre_premio: tipo_premio === 'monetario' ? String(valor) : nombre.trim(),
      descripcion: descripcion.trim() || null,
      cantidad_disponible: cantidad,
    });
  }

  limpiar(): void {
    this.form.reset();
  }
}
