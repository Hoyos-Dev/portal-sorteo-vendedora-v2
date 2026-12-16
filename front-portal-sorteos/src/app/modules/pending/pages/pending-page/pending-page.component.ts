import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { catchError, EMPTY, Observable, tap } from 'rxjs';

import { ESTADO_PENDIENTE } from '../../../../core/constants/estados.const';
import { MODULOS } from '../../../../core/constants/modulos.const';
import { PendienteSorteo } from '../../../../core/models/sorteo.model';
import { SorteosService } from '../../../../core/services/sorteos.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { filtrarPorTexto } from '../../../../core/utils/busqueda.util';
import { descargarExcel } from '../../../../core/utils/descargas.util';
import { formatoFecha, formatoPremio } from '../../../../core/utils/formato.util';
import { BuscadorComponent } from '../../../../shared/buscador/buscador.component';
import { CardComponent } from '../../../../shared/card/card.component';
import { TablaDirective } from '../../../../shared/directives/tabla.directive';
import { PaginaComponent } from '../../../../shared/pagina/pagina.component';
import { FechaPipe, PremioPipe } from '../../../../shared/pipes/formato.pipes';
import { ModalService } from '../../../../shared/services/modal.service';
import { Stat, StatsComponent } from '../../../../shared/stats/stats.component';
import { VacioComponent } from '../../../../shared/vacio/vacio.component';

interface OpcionSorteo {
  label: string;
  value: number;
}

/** Ganadores que faltan por recibir su premio, en todos los sorteos. "Proyectar" los muestra como créditos en el juego. */
@Component({
  selector: 'app-pending-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ButtonModule,
    SelectModule,
    SkeletonModule,
    TableModule,
    TagModule,
    TooltipModule,
    BuscadorComponent,
    CardComponent,
    FechaPipe,
    PaginaComponent,
    PremioPipe,
    StatsComponent,
    TablaDirective,
    VacioComponent,
  ],
  templateUrl: './pending-page.component.html',
})
export class PendingPageComponent {
  private readonly sorteosService = inject(SorteosService);
  private readonly modal = inject(ModalService);
  private readonly router = inject(Router);

  protected readonly modulo = MODULOS.pendientes;
  protected readonly estados = ESTADO_PENDIENTE;
  protected readonly pendientes = signal<PendienteSorteo[]>([]);
  protected readonly cargando = signal(true);
  protected readonly texto = signal('');
  protected readonly sorteoId = signal<number | null>(null);

  /** Un sorteo por opción, con cuántos le faltan. */
  protected readonly opcionesSorteo = computed<OpcionSorteo[]>(() => {
    const porSorteo = new Map<number, OpcionSorteo>();
    for (const p of this.pendientes()) {
      const numero = p.numero_evento ? `${p.numero_evento} · ` : '';
      const actual = porSorteo.get(p.sorteo_id);
      const total = (actual ? Number(actual.label.match(/\((\d+)\)$/)?.[1]) : 0) + 1;
      porSorteo.set(p.sorteo_id, { value: p.sorteo_id, label: `${numero}${p.nombre_sorteo} (${total})` });
    }
    return [...porSorteo.values()];
  });

  protected readonly filtrados = computed(() => {
    const sorteoId = this.sorteoId();
    const delSorteo = sorteoId === null ? this.pendientes() : this.pendientes().filter((p) => p.sorteo_id === sorteoId);
    return filtrarPorTexto(delSorteo, this.texto(), (p) => [
      p.cedula,
      p.nombre_completo,
      p.nombre_sorteo,
      p.numero_evento,
      formatoPremio(p.premio_a_sortear),
    ]);
  });

  protected readonly stats = computed<Stat[]>(() => {
    const cargando = this.cargando() && !this.pendientes().length;
    const lista = this.pendientes();
    const porAprobar = lista.filter((p) => p.estado_proceso === 'en_proceso').length;
    return [
      { label: 'Pendientes', valor: cargando ? undefined : lista.length, icono: 'pi-hourglass', color: 'azul' },
      { label: 'Por aprobar', valor: cargando ? undefined : porAprobar, icono: 'pi-clock', color: 'naranja' },
      { label: 'Por pagar', valor: cargando ? undefined : lista.length - porAprobar, icono: 'pi-wallet', color: 'verde' },
    ];
  });

  constructor() {
    this.recargar();
  }

  protected recargar(): void {
    this.cargar().subscribe();
  }

  private cargar(): Observable<unknown> {
    this.cargando.set(true);
    return this.sorteosService.listarPendientes().pipe(
      tap((pendientes) => {
        this.pendientes.set(pendientes);
        // Si el sorteo elegido ya no tiene pendientes, se vuelve a ver todos
        if (!pendientes.some((p) => p.sorteo_id === this.sorteoId())) this.sorteoId.set(null);
        this.cargando.set(false);
      }),
      catchError((error) => {
        this.cargando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudieron cargar los pendientes.'));
        return EMPTY;
      }),
    );
  }

  /** Abre la pantalla del juego con los pendientes de todos los sorteos; ESC vuelve aquí. */
  protected proyectar(): void {
    this.router.navigate(['/jugar-sorteo'], { queryParams: { pendientes: 'true' } });
  }

  protected descargar(): void {
    this.modal.confirmarDescarga(() => this.cargar(), () => this.exportar());
  }

  private async exportar(): Promise<void> {
    const filas = this.filtrados().map((p) => ({
      'N.º sorteo': p.numero_evento ?? '',
      Sorteo: p.nombre_sorteo,
      Premio: formatoPremio(p.premio_a_sortear),
      Cédula: p.cedula,
      'Nombre completo': p.nombre_completo,
      'Fecha ganador': formatoFecha(p.fecha_ganador, true),
      'Le falta': this.estados[p.estado_proceso]?.label ?? p.estado_proceso,
    }));
    try {
      await descargarExcel(filas, 'Pendientes', 'ganadores_pendientes');
      this.modal.showToast(`Pendientes descargados: ${filas.length} registro(s).`);
    } catch {
      this.modal.showError('No se pudo descargar el archivo. Intente de nuevo.');
    }
  }
}
