import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { catchError, EMPTY, forkJoin, Observable, tap } from 'rxjs';

import { MODULOS } from '../../../../core/constants/modulos.const';
import { ExcluidoSorteo } from '../../../../core/models/sorteo.model';
import { GanadoresService } from '../../../../core/services/ganadores.service';
import { SorteosService } from '../../../../core/services/sorteos.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { formatoPesos } from '../../../../core/utils/formato.util';
import { PaginaComponent } from '../../../../shared/pagina/pagina.component';
import { ModalService } from '../../../../shared/services/modal.service';
import { Stat, StatsComponent } from '../../../../shared/stats/stats.component';
import { AvancePremiosComponent } from '../../components/avance-premios/avance-premios.component';
import { ExcluidosComponent } from '../../components/excluidos/excluidos.component';
import { GestionUsuariosComponent } from '../../components/gestion-usuarios/gestion-usuarios.component';
import { RevisionesComponent } from '../../components/revisiones/revisiones.component';
import { TrazabilidadComponent } from '../../components/trazabilidad/trazabilidad.component';
import {
  avancePorSorteo,
  avancePorTipo,
  GanadorAuditoria,
  gestionPorUsuario,
  prepararGanadores,
  Revision,
  sumarDinero,
} from '../../utils/auditoria.util';

/** 0 en un filtro significa "sin filtrar". */
const TODOS = 0;

@Component({
  selector: 'app-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    SelectModule,
    SelectButtonModule,
    AvancePremiosComponent,
    ExcluidosComponent,
    GestionUsuariosComponent,
    PaginaComponent,
    RevisionesComponent,
    StatsComponent,
    TrazabilidadComponent,
  ],
  templateUrl: './dashboard-page.component.html',
})
export class DashboardPageComponent {
  private readonly ganadoresService = inject(GanadoresService);
  private readonly sorteosService = inject(SorteosService);
  private readonly modal = inject(ModalService);

  protected readonly modulo = MODULOS.dashboard;
  protected readonly periodos = [
    { value: TODOS, label: 'Todo' },
    { value: 1, label: 'Hoy' },
    { value: 7, label: 'Últimos 7 días' },
    { value: 30, label: 'Últimos 30 días' },
  ];

  /** null hasta la primera carga. */
  private readonly datos = signal<GanadorAuditoria[] | null>(null);
  private readonly datosExcluidos = signal<ExcluidoSorteo[]>([]);
  protected readonly guardandoExcluidos = signal<ReadonlySet<number>>(new Set());
  protected readonly cargando = signal(true);
  protected readonly dias = signal(TODOS);
  protected readonly sorteoId = signal(TODOS);
  protected readonly revision = signal<Revision | null>(null);

  protected readonly opcionesSorteo = computed(() => {
    const sorteos = new Map([...(this.datos() ?? []), ...this.datosExcluidos()].map((x) => [x.sorteo_id, x.nombre_sorteo]));
    return [{ value: TODOS, label: 'Todos los sorteos' }, ...[...sorteos].map(([value, label]) => ({ value, label }))];
  });

  /** Los filtros de arriba aplican a toda la pantalla. */
  protected readonly ganadores = computed(() => this.filtrar(this.datos() ?? [], (g) => g.fecha_ganador));
  protected readonly excluidos = computed(() => this.filtrar(this.datosExcluidos(), (e) => e.fecha_exclusion));

  protected readonly porSorteo = computed(() => avancePorSorteo(this.ganadores()));
  protected readonly porTipo = computed(() => avancePorTipo(this.ganadores()));
  protected readonly gestion = computed(() => gestionPorUsuario(this.ganadores()));

  protected readonly stats = computed<Stat[]>(() => {
    const lista = this.ganadores();
    const mostrar = <T>(valor: T) => (this.datos() ? valor : undefined);
    return [
      { label: 'Ganadores', valor: mostrar(lista.length), icono: 'pi-trophy', color: 'rosa' },
      { label: 'Dinero pagado', valor: mostrar(formatoPesos(sumarDinero(lista, true))), icono: 'pi-dollar', color: 'verde' },
      { label: 'Dinero pendiente', valor: mostrar(formatoPesos(sumarDinero(lista, false))), icono: 'pi-hourglass', color: 'naranja' },
      {
        label: 'Premios sin entregar',
        valor: mostrar(lista.filter((g) => g.situacion !== 'entregado').length),
        icono: 'pi-gift',
        color: 'violeta',
      },
    ];
  });

  constructor() {
    this.recargar();
  }

  protected recargar(): void {
    this.cargar().subscribe();
  }

  /** Lo usan Actualizar y "Actualizar y descargar" de las dos tablas. */
  protected readonly cargar = (): Observable<unknown> => {
    this.cargando.set(true);
    return forkJoin({ ganadores: this.ganadoresService.listarTodos(), excluidos: this.sorteosService.listarExcluidos() }).pipe(
      tap(({ ganadores, excluidos }) => {
        this.datos.set(prepararGanadores(ganadores));
        this.datosExcluidos.set(excluidos);
        this.cargando.set(false);
      }),
      catchError((error) => {
        this.cargando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudieron cargar los datos.'));
        return EMPTY;
      }),
    );
  };

  /** El interruptor cambia de una vez; si la API falla, vuelve a como estaba. */
  protected cambiarExcluido({ excluido, estaExcluido }: { excluido: ExcluidoSorteo; estaExcluido: boolean }): void {
    const id = excluido.excluido_id;
    this.marcarExcluido(id, estaExcluido);
    this.guardandoExcluidos.update((ids) => new Set(ids).add(id));
    const terminar = () => this.guardandoExcluidos.update((ids) => new Set([...ids].filter((x) => x !== id)));

    this.sorteosService.cambiarExcluido(id, estaExcluido).subscribe({
      next: () => {
        terminar();
        const estado = estaExcluido ? 'quedó excluida de' : 'vuelve a participar en';
        this.modal.showToast(`${excluido.nombre_completo} ${estado} "${excluido.nombre_sorteo}".`);
      },
      error: (error) => {
        terminar();
        this.marcarExcluido(id, !estaExcluido);
        this.modal.showError(mensajeError(error, 'No se pudo cambiar el estado.'));
      },
    });
  }

  private marcarExcluido(id: number, estaExcluido: boolean): void {
    this.datosExcluidos.update((lista) => lista.map((e) => (e.excluido_id === id ? { ...e, esta_excluido: estaExcluido } : e)));
  }

  private filtrar<T extends { sorteo_id: number }>(lista: T[], fecha: (dato: T) => string): T[] {
    const sorteoId = this.sorteoId();
    const desde = inicioDelPeriodo(this.dias());
    return lista.filter((x) => (sorteoId === TODOS || x.sorteo_id === sorteoId) && new Date(fecha(x)).getTime() >= desde);
  }
}

/** 1 = desde hoy a las 00:00; 7 = hoy y los 6 días anteriores. */
function inicioDelPeriodo(dias: number): number {
  if (dias === TODOS) return -Infinity;
  const inicio = new Date();
  inicio.setHours(0, 0, 0, 0);
  return inicio.setDate(inicio.getDate() - (dias - 1));
}
