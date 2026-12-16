import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectButtonModule } from 'primeng/selectbutton';
import { catchError, EMPTY, Observable, tap } from 'rxjs';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';

import { ESTADO_GANADOR } from '../../core/constants/estados.const';
import { EstadoGanador, GanadorResponse } from '../../core/models/ganador.model';
import { GanadoresService } from '../../core/services/ganadores.service';
import { mensajeError } from '../../core/utils/api-error.util';
import { filtrarPorTexto } from '../../core/utils/busqueda.util';
import { abrirComprobante } from '../../core/utils/comprobante.util';
import { descargarExcel } from '../../core/utils/descargas.util';
import { formatoFecha, formatoPesos, formatoPremio } from '../../core/utils/formato.util';
import { BuscadorComponent } from '../buscador/buscador.component';
import { CardComponent } from '../card/card.component';
import { TablaDirective } from '../directives/tabla.directive';
import { FechaPipe } from '../pipes/formato.pipes';
import { ModalService } from '../services/modal.service';
import { VacioComponent } from '../vacio/vacio.component';

type Filtro = EstadoGanador | 'todos';
const ESTADOS: EstadoGanador[] = ['en_proceso', 'aprobado', 'pagado'];

/**
 * Ganadores de premios monetarios y físicos, para Aprobación y Pago.
 * Cada pantalla define qué ganadores puede gestionar, cómo se llama la acción y su paso a paso.
 * Como la vista anterior: cifras, paso a paso y búsqueda por cédula a la izquierda; la tabla a la derecha.
 */
@Component({
  selector: 'app-panel-ganadores',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ButtonModule,
    InputTextModule,
    SelectButtonModule,
    SkeletonModule,
    TableModule,
    TagModule,
    BuscadorComponent,
    CardComponent,
    FechaPipe,
    TablaDirective,
    VacioComponent,
  ],
  templateUrl: './panel-ganadores.component.html',
})
export class PanelGanadoresComponent {
  private readonly ganadoresService = inject(GanadoresService);
  private readonly modal = inject(ModalService);

  readonly descripcion = input.required<string>();
  readonly accion = input.required<string>();
  /** Tarjeta del paso a paso. */
  readonly tituloPasos = input.required<string>();
  readonly ayudaPasos = input('');
  readonly pasos = input.required<string[]>();
  /** Filtro con el que abre la pantalla. */
  readonly estadoInicial = input.required<EstadoGanador>();
  /** Ganadores que salen en la pantalla. Por defecto, todos. */
  readonly mostrar = input<(ganador: GanadorResponse) => boolean>(() => true);
  readonly puedeGestionar = input.required<(ganador: GanadorResponse) => boolean>();
  readonly gestionar = output<GanadorResponse>();

  protected readonly estados = ESTADO_GANADOR;
  protected readonly imprimir = abrirComprobante;

  private readonly ganadores = signal<GanadorResponse[]>([]);
  readonly cargando = signal(true);
  protected readonly buscando = signal(false);
  protected readonly cedula = signal('');

  private readonly visibles = computed(() => this.ganadores().filter(this.mostrar()));
  protected readonly total = computed(() => this.visibles().length);
  /** Las tres cifras de arriba, sin tener en cuenta la búsqueda. */
  protected readonly cifras = computed(() => {
    const contar = (estado: EstadoGanador) => this.visibles().filter((g) => g.estado_proceso === estado).length;
    return [
      { label: 'En proceso', valor: contar('en_proceso'), color: 'text-orange-600' },
      { label: 'Aprobados', valor: contar('aprobado'), color: 'text-sky-600' },
      { label: 'Pagados', valor: contar('pagado'), color: 'text-green-600' },
    ];
  });
  protected readonly texto = signal('');
  protected readonly estado = linkedSignal<Filtro>(() => this.estadoInicial());

  private readonly encontrados = computed(() =>
    filtrarPorTexto(this.visibles(), this.texto(), (g) => [g.cedula, g.nombre_completo, g.nombre_sorteo]),
  );
  protected readonly filtrados = computed(() => {
    const estado = this.estado();
    return estado === 'todos' ? this.encontrados() : this.encontrados().filter((g) => g.estado_proceso === estado);
  });

  /** Cada opción muestra cuántos ganadores coinciden con la búsqueda. */
  protected readonly opcionesEstado = computed(() => {
    const lista = this.encontrados();
    return [
      { value: 'todos', label: `Todos (${lista.length})` },
      ...ESTADOS.map((value) => ({
        value,
        label: `${ESTADO_GANADOR[value].label} (${lista.filter((g) => g.estado_proceso === value).length})`,
      })),
    ];
  });

  constructor() {
    this.recargar();
  }

  recargar(): void {
    this.cargar().subscribe();
  }

  /** Si falla, avisa y termina sin datos. */
  private cargar(): Observable<unknown> {
    this.cargando.set(true);
    return this.ganadoresService.listarGestionables().pipe(
      tap((ganadores) => {
        this.ganadores.set(ganadores);
        this.cargando.set(false);
      }),
      catchError((error) => {
        this.cargando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudieron cargar los ganadores.'));
        return EMPTY;
      }),
    );
  }

  /**
   * Búsqueda por cédula, con los datos recién traídos por si alguien gestionó desde otro computador.
   * Un solo premio por gestionar: abre la ventana. Varios o ninguno: los deja a la vista en la tabla.
   */
  protected buscarCedula(): void {
    const cedula = this.cedula().trim();
    if (!cedula) {
      this.modal.showWarning('Digite el número de cédula.');
      return;
    }

    this.buscando.set(true);
    this.ganadoresService.listarGestionables().subscribe({
      next: (ganadores) => {
        this.buscando.set(false);
        this.ganadores.set(ganadores);
        this.mostrarCedula(cedula);
      },
      error: (error) => {
        this.buscando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudo buscar el ganador.'));
      },
    });
  }

  private mostrarCedula(cedula: string): void {
    const dePersona = this.visibles().filter((g) => g.cedula === cedula);
    if (!dePersona.length) {
      this.modal.showWarning(`No hay ganadores con la cédula ${cedula}.`, 'Sin resultados');
      return;
    }

    const porGestionar = dePersona.filter(this.puedeGestionar());
    const accion = this.accion().toLowerCase();
    if (porGestionar.length === 1) {
      this.cedula.set('');
      this.gestionar.emit(porGestionar[0]);
      return;
    }

    this.texto.set(cedula);
    this.estado.set('todos');
    const nombre = dePersona[0].nombre_completo;
    if (porGestionar.length > 1) {
      this.modal.showToast(`${nombre} tiene ${porGestionar.length} premios por ${accion}. Elija cuál en la tabla.`, 'Varios premios');
    } else {
      this.modal.showWarning(`${nombre} no tiene premios por ${accion}. Sus premios se muestran en la tabla.`, 'Nada por ' + accion);
    }
  }

  /** Monetario aprobado: el valor aprobado. Los demás: el nombre del premio. */
  protected premio(ganador: GanadorResponse): string {
    return ganador.valor_premio === null ? formatoPremio(ganador.premio_a_sortear) : formatoPesos(ganador.valor_premio);
  }

  protected descargar(): void {
    this.modal.confirmarDescarga(() => this.cargar(), () => this.exportar());
  }

  private async exportar(): Promise<void> {
    const filas = this.filtrados().map((g) => ({
      Documento: g.cedula,
      Nombre: g.nombre_completo,
      Sorteo: g.nombre_sorteo,
      Premio: this.premio(g),
      Estado: this.estados[g.estado_proceso].label,
      'Fecha ganador': formatoFecha(g.fecha_ganador),
    }));
    try {
      await descargarExcel(filas, 'Ganadores', 'historico_ganadores');
      this.modal.showToast(`Histórico descargado: ${filas.length} registro(s).`);
    } catch {
      this.modal.showError('No se pudo descargar el histórico. Intente de nuevo.');
    }
  }
}
