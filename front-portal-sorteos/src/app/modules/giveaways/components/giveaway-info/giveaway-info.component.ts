import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

import { ESTADO_GANADOR, ESTADO_SORTEO } from '../../../../core/constants/estados.const';
import { TIPO_CRITERIO_LABEL } from '../../../../core/constants/sorteo.const';
import { GanadorSorteo, SorteoResponse } from '../../../../core/models/sorteo.model';
import { SorteosService } from '../../../../core/services/sorteos.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { descargarBlob } from '../../../../core/utils/descargas.util';
import { FechaPipe, PremioPipe } from '../../../../shared/pipes/formato.pipes';
import { ModalService } from '../../../../shared/services/modal.service';
import { VacioComponent } from '../../../../shared/vacio/vacio.component';

/** Ventana con los datos del sorteo, sus ganadores y las acciones de limpiar y eliminar. */
@Component({
  selector: 'app-giveaway-info',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonModule, DialogModule, SkeletonModule, TagModule, TooltipModule, FechaPipe, PremioPipe, VacioComponent],
  templateUrl: './giveaway-info.component.html',
})
export class GiveawayInfoComponent {
  private readonly sorteosService = inject(SorteosService);
  private readonly modal = inject(ModalService);

  readonly sorteo = input.required<SorteoResponse | null>();
  readonly puedeEditar = input(false);
  readonly cerrar = output<void>();
  /** Cambió el sorteo o el inventario: la página debe recargar. */
  readonly cambio = output<void>();

  protected readonly tiposCriterio = TIPO_CRITERIO_LABEL;
  protected readonly estadosSorteo = ESTADO_SORTEO;
  protected readonly estadosGanador = ESTADO_GANADOR;

  protected readonly ganadores = signal<GanadorSorteo[]>([]);
  protected readonly cargando = signal(false);
  protected readonly procesando = signal(false);

  /** Igual que el back: con un premio aprobado o pagado por una persona, el sorteo no se limpia ni se elimina. */
  protected readonly bloqueoSorteo = computed(() => {
    const gestionados = this.ganadores().filter((g) => motivoBloqueo(g)).length;
    return gestionados ? `No se puede: ${gestionados} premio(s) ya aprobado(s) o pagado(s)` : '';
  });
  protected readonly motivoBloqueo = motivoBloqueo;

  private readonly sorteoId = computed(() => this.sorteo()?.sorteo_id ?? null);

  /** Porcentaje de ganadores ya elegidos, para la barra de progreso. */
  protected readonly avance = computed(() => {
    const maximo = this.sorteo()?.maximo_ganadores;
    return maximo ? Math.min(100, (this.ganadores().length / maximo) * 100) : 0;
  });

  constructor() {
    effect(() => {
      const id = this.sorteoId();
      this.ganadores.set([]);
      if (id !== null) this.cargarGanadores(id);
    });
  }

  private cargarGanadores(sorteoId: number): void {
    this.cargando.set(true);
    this.sorteosService.obtenerGanadoresSorteo(sorteoId).subscribe({
      next: ({ ganadores }) => {
        if (sorteoId !== this.sorteoId()) return; // ya se abrió otro sorteo
        // Del primero al último que salió
        this.ganadores.set([...ganadores].sort((a, b) => a.ganador_id - b.ganador_id));
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudieron cargar los ganadores.'));
      },
    });
  }

  protected descargarReporte(sorteo: SorteoResponse): void {
    this.sorteosService.descargarReporteSorteo(sorteo.sorteo_id).subscribe({
      next: (blob) => descargarBlob(blob, `reporte_sorteo_${sorteo.sorteo_id}.xlsx`),
      error: () => this.modal.showError('No se pudo descargar el reporte. Intente de nuevo.'),
    });
  }

  protected eliminarGanador(sorteo: SorteoResponse, ganador: GanadorSorteo): void {
    this.modal.showConfirm(
      `¿Eliminar a "${ganador.nombre_completo}" de los ganadores?\n` +
        `• No vuelve a salir en este sorteo.\n` +
        `• Si el sorteo estaba finalizado, queda activo para sacar el reemplazo.\n` +
        `• El premio sigue reservado para el sorteo.\n` +
        `No se puede deshacer.`,
      () => {
        this.procesando.set(true);
        this.sorteosService.eliminarGanadorSorteo(sorteo.sorteo_id, ganador.ganador_id).subscribe({
          next: ({ nombre_completo }) => {
            this.terminar(`"${nombre_completo}" ya no está en los ganadores.`);
            this.cargarGanadores(sorteo.sorteo_id);
          },
          error: (error) => this.fallar(error, 'No se pudo eliminar el ganador.'),
        });
      },
      'Eliminar ganador',
      'Eliminar',
    );
  }

  protected limpiarGanadores(sorteo: SorteoResponse): void {
    this.modal.showConfirm(
      `¿Limpiar los ganadores de "${sorteo.nombre_sorteo}"?\n` +
        `• Se borran sus ${this.ganadores().length} ganador(es) y todos pueden volver a ganar.\n` +
        `• El sorteo queda activo.\n` +
        `• Los premios siguen reservados para el sorteo.\n` +
        `No se puede deshacer.`,
      () => {
        this.procesando.set(true);
        this.sorteosService.limpiarGanadoresSorteo(sorteo.sorteo_id).subscribe({
          next: ({ cantidad_ganadores_eliminados }) => {
            this.terminar(`${cantidad_ganadores_eliminados} ganador(es) eliminado(s). El sorteo está activo.`);
            this.cargarGanadores(sorteo.sorteo_id);
          },
          error: (error) => this.fallar(error, 'No se pudieron limpiar los ganadores.'),
        });
      },
      'Limpiar ganadores',
      'Limpiar',
    );
  }

  protected eliminarSorteo(sorteo: SorteoResponse): void {
    this.modal.showConfirm(
      `¿Eliminar el sorteo "${sorteo.nombre_sorteo}"?\n` +
        `• Se borra el sorteo con todos sus ganadores.\n` +
        `• Los premios reservados vuelven al inventario.\n` +
        `No se puede deshacer.`,
      () => {
        this.procesando.set(true);
        this.sorteosService.eliminarSorteo(sorteo.sorteo_id).subscribe({
          next: ({ premios_devueltos_al_almacen }) => {
            this.cerrar.emit();
            this.terminar(`Sorteo eliminado. ${premios_devueltos_al_almacen} premio(s) devuelto(s) al inventario.`);
          },
          error: (error) => this.fallar(error, 'No se pudo eliminar el sorteo.'),
        });
      },
      'Eliminar sorteo',
      'Eliminar',
    );
  }

  private terminar(mensaje: string): void {
    this.procesando.set(false);
    this.modal.showToast(mensaje);
    this.cambio.emit();
  }

  private fallar(error: unknown, porDefecto: string): void {
    this.procesando.set(false);
    this.modal.showError(mensajeError(error, porDefecto));
  }
}

/** Vacío si se puede eliminar. Los bonos nacen pagados pero sin fechas: esos sí se pueden. */
function motivoBloqueo(ganador: GanadorSorteo): string {
  if (ganador.fecha_pago) return 'El premio ya fue pagado';
  return ganador.fecha_aprobacion ? 'El premio ya fue aprobado' : '';
}
