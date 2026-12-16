import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { SelectButtonModule } from 'primeng/selectbutton';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToggleSwitchModule } from 'primeng/toggleswitch';

import { ExcluidoSorteo } from '../../../../core/models/sorteo.model';
import { filtrarPorTexto } from '../../../../core/utils/busqueda.util';
import { descargarExcel } from '../../../../core/utils/descargas.util';
import { formatoFecha } from '../../../../core/utils/formato.util';
import { BuscadorComponent } from '../../../../shared/buscador/buscador.component';
import { CardComponent } from '../../../../shared/card/card.component';
import { TablaDirective } from '../../../../shared/directives/tabla.directive';
import { FechaPipe } from '../../../../shared/pipes/formato.pipes';
import { ModalService } from '../../../../shared/services/modal.service';
import { VacioComponent } from '../../../../shared/vacio/vacio.component';

type Filtro = 'todos' | 'excluidas' | 'participan';

/** Personas que se quitaron como ganadoras, por ejemplo porque no estaban presentes. */
@Component({
  selector: 'app-excluidos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ButtonModule,
    SelectButtonModule,
    SkeletonModule,
    TableModule,
    TagModule,
    ToggleSwitchModule,
    BuscadorComponent,
    CardComponent,
    FechaPipe,
    TablaDirective,
    VacioComponent,
  ],
  templateUrl: './excluidos.component.html',
})
export class ExcluidosComponent {
  private readonly modal = inject(ModalService);

  readonly excluidos = input.required<ExcluidoSorteo[]>();
  readonly cargando = input(false);
  /** Trae los datos de nuevo: lo usa "Actualizar y descargar". */
  readonly actualizar = input.required<() => Observable<unknown>>();
  /** Ids con un cambio en curso: su interruptor se bloquea. */
  readonly guardando = input.required<ReadonlySet<number>>();
  readonly cambiar = output<{ excluido: ExcluidoSorteo; estaExcluido: boolean }>();

  protected readonly texto = signal('');
  protected readonly filtro = signal<Filtro>('todos');

  private readonly encontrados = computed(() =>
    filtrarPorTexto(this.excluidos(), this.texto(), (e) => [e.cedula, e.nombre_completo, e.nombre_sorteo]),
  );
  protected readonly filtrados = computed(() => {
    const filtro = this.filtro();
    return filtro === 'todos' ? this.encontrados() : this.encontrados().filter((e) => e.esta_excluido === (filtro === 'excluidas'));
  });

  /** Cada opción muestra cuántas personas coinciden con la búsqueda. */
  protected readonly opcionesEstado = computed<{ value: Filtro; label: string }[]>(() => {
    const total = this.encontrados().length;
    const excluidas = this.encontrados().filter((e) => e.esta_excluido).length;
    return [
      { value: 'todos', label: `Todos (${total})` },
      { value: 'excluidas', label: `Excluidas (${excluidas})` },
      { value: 'participan', label: `Participan (${total - excluidas})` },
    ];
  });

  protected estado(e: ExcluidoSorteo): string {
    return e.esta_excluido ? 'Excluida' : 'Participa';
  }

  protected descargar(): void {
    this.modal.confirmarDescarga(this.actualizar(), () => this.exportar());
  }

  private async exportar(): Promise<void> {
    const filas = this.filtrados().map((e) => ({
      Cédula: e.cedula,
      'Nombre completo': e.nombre_completo,
      Sorteo: e.nombre_sorteo,
      'Fecha exclusión': formatoFecha(e.fecha_exclusion, true),
      Estado: this.estado(e),
    }));
    try {
      await descargarExcel(filas, 'Excluidos', 'personas_excluidas');
      this.modal.showToast(`Excluidos descargados: ${filas.length} registro(s).`);
    } catch {
      this.modal.showError('No se pudo descargar el archivo. Intente de nuevo.');
    }
  }
}
