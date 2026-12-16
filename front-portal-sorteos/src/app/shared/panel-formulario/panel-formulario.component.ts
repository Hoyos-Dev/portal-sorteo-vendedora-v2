import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DrawerModule } from 'primeng/drawer';

/**
 * Panel lateral con un formulario y sus botones.
 * El `<form>` va adentro con `[id]` igual a `formId`: así ENTER y el botón Guardar hacen lo mismo.
 */
@Component({
  selector: 'app-panel-formulario',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, DrawerModule],
  template: `
    <p-drawer
      [visible]="abierto()"
      (visibleChange)="abierto.set($event)"
      position="right"
      [dismissible]="!guardando()"
      [closeOnEscape]="!guardando()"
      [style]="{ width: '32rem', maxWidth: '100vw' }"
    >
      <ng-template #header>
        <div>
          <h2 class="text-lg font-bold text-gray-900">{{ titulo() }}</h2>
          <p class="text-sm text-gray-500">{{ descripcion() }}</p>
        </div>
      </ng-template>

      <ng-content />

      <ng-template #footer>
        <div class="flex justify-end gap-2">
          <p-button label="Cancelar" [outlined]="true" [disabled]="guardando()" (onClick)="abierto.set(false)" />
          <button pButton type="submit" [attr.form]="formId()" [disabled]="guardando()">
            <i class="pi" [class]="guardando() ? 'pi-spin pi-spinner' : 'pi-save'"></i>
            <span class="font-medium">{{ textoGuardar() }}</span>
          </button>
        </div>
      </ng-template>
    </p-drawer>
  `,
})
export class PanelFormularioComponent {
  readonly titulo = input.required<string>();
  readonly descripcion = input('');
  readonly formId = input.required<string>();
  readonly textoGuardar = input('Guardar');
  readonly guardando = input(false);
  readonly abierto = model(false);
}
