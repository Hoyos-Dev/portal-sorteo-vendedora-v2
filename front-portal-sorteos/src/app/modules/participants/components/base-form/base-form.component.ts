import { ChangeDetectionStrategy, Component, inject, input, model, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';

import { BaseParticipantesCreate } from '../../../../core/models/base-participantes.model';
import { CampoComponent } from '../../../../shared/campo/campo.component';
import { PanelFormularioComponent } from '../../../../shared/panel-formulario/panel-formulario.component';

@Component({
  selector: 'app-base-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonModule, InputTextModule, TextareaModule, CampoComponent, PanelFormularioComponent],
  templateUrl: './base-form.component.html',
})
export class BaseFormComponent {
  readonly guardando = input(false);
  readonly abierto = model(false);
  readonly crear = output<{ datos: BaseParticipantesCreate; archivo: File }>();

  protected readonly archivo = signal<File | null>(null);
  protected readonly errorArchivo = signal('');

  protected readonly form = inject(NonNullableFormBuilder).group({
    nombre_base: ['', [Validators.required, Validators.minLength(3)]],
    descripcion: [''],
  });

  protected elegirArchivo(control: HTMLInputElement): void {
    const archivo = control.files?.[0];
    control.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;

    const valido = /\.(xlsx|xls|csv)$/i.test(archivo.name);
    this.archivo.set(valido ? archivo : null);
    this.errorArchivo.set(valido ? '' : 'El archivo debe ser .xlsx, .xls o .csv');
  }

  protected enviar(): void {
    const archivo = this.archivo();
    if (!archivo) this.errorArchivo.set('Seleccione el archivo con los participantes');
    if (this.form.invalid || !archivo) {
      this.form.markAllAsTouched();
      return;
    }
    this.crear.emit({ datos: this.form.getRawValue(), archivo });
  }

  limpiar(): void {
    this.form.reset();
    this.archivo.set(null);
    this.errorArchivo.set('');
  }
}
