import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { forkJoin, of } from 'rxjs';

import { MODULOS } from '../../../../core/constants/modulos.const';
import { ESTADO_SORTEO } from '../../../../core/constants/estados.const';
import { BaseParticipantes } from '../../../../core/models/base-participantes.model';
import { EstadisticasGlobales } from '../../../../core/models/estadisticas.model';
import { PremioResponse } from '../../../../core/models/premio.model';
import { SorteoCreate, SorteoResponse } from '../../../../core/models/sorteo.model';
import { AuthService } from '../../../../core/services/auth.service';
import { BasesParticipantesService } from '../../../../core/services/bases-participantes.service';
import { EstadisticasService } from '../../../../core/services/estadisticas.service';
import { PremiosService } from '../../../../core/services/premios.service';
import { SorteosService } from '../../../../core/services/sorteos.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { descargarBlob } from '../../../../core/utils/descargas.util';
import { puedeEditarSorteos } from '../../../../core/utils/permisos.util';
import { GuiaJuegoComponent } from '../../../../shared/guia-juego/guia-juego.component';
import { PaginaComponent } from '../../../../shared/pagina/pagina.component';
import { ModalService } from '../../../../shared/services/modal.service';
import { Stat, StatsComponent } from '../../../../shared/stats/stats.component';
import { EditSorteoModalComponent } from '../../components/edit-sorteo-modal/edit-sorteo-modal.component';
import { GiveawayFormComponent } from '../../components/giveaway-form/giveaway-form.component';
import { GiveawayInfoComponent } from '../../components/giveaway-info/giveaway-info.component';
import { GiveawayListComponent } from '../../components/giveaway-list/giveaway-list.component';
import { precargarFondoJuego } from '../../utils/precarga-juego.util';

@Component({
  selector: 'app-giveaways-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    TooltipModule,
    ButtonModule,
    EditSorteoModalComponent,
    GiveawayFormComponent,
    GiveawayInfoComponent,
    GiveawayListComponent,
    GuiaJuegoComponent,
    PaginaComponent,
    StatsComponent,
  ],
  templateUrl: './giveaways-page.component.html',
})
export class GiveawaysPageComponent {
  private readonly sorteosService = inject(SorteosService);
  private readonly premiosService = inject(PremiosService);
  private readonly estadisticasService = inject(EstadisticasService);
  private readonly modal = inject(ModalService);
  private readonly usuario = inject(AuthService).currentUser;
  private readonly basesService = inject(BasesParticipantesService);
  private readonly formulario = viewChild.required(GiveawayFormComponent);

  protected readonly modulo = MODULOS.sorteos;
  protected readonly puedeEditar = computed(() => puedeEditarSorteos(this.usuario()?.role));
  protected readonly sorteos = signal<SorteoResponse[]>([]);
  protected readonly premios = signal<PremioResponse[]>([]);
  protected readonly bases = signal<BaseParticipantes[]>([]);
  private readonly estadisticas = signal<EstadisticasGlobales | null>(null);

  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly formularioAbierto = signal(false);
  protected readonly descargando = signal(false);

  /** Se guarda el id para que las ventanas siempre usen los datos recién cargados. */
  protected readonly infoId = signal<number | null>(null);
  protected readonly edicionId = signal<number | null>(null);
  protected readonly sorteoInfo = computed(() => this.sorteos().find((s) => s.sorteo_id === this.infoId()) ?? null);
  protected readonly sorteoEdicion = computed(() => this.sorteos().find((s) => s.sorteo_id === this.edicionId()) ?? null);

  protected readonly stats = computed<Stat[]>(() => {
    const datos = this.estadisticas();
    return [
      { label: 'Sorteos', valor: datos?.total_sorteos, icono: 'pi-ticket', color: 'celeste' },
      { label: 'Participantes', valor: datos?.total_participantes, icono: 'pi-users', color: 'violeta' },
      { label: 'Ganadores', valor: datos?.total_ganadores, icono: 'pi-trophy', color: 'rosa' },
    ];
  });

  constructor() {
    this.recargar();
    precargarFondoJuego();
  }

  /** Los sorteos, el inventario y las cifras cambian juntos. */
  protected recargar(): void {
    this.cargando.set(true);
    const puedeEditar = this.puedeEditar(); // las bases y los premios solo se usan al crear un sorteo
    forkJoin({
      lista: this.sorteosService.listarSorteos(),
      premios: puedeEditar ? this.premiosService.listarPremiosActivos() : of([]),
      bases: puedeEditar ? this.basesService.listarBases() : of([]),
      estadisticas: this.estadisticasService.obtenerGlobales(),
    }).subscribe({
      next: ({ lista, premios, bases, estadisticas }) => {
        this.sorteos.set(lista.sorteos.filter((s) => s.estado_sorteo in ESTADO_SORTEO));
        this.premios.set(premios);
        this.bases.set(bases);
        this.estadisticas.set(estadisticas);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudieron cargar los sorteos.'));
      },
    });
  }

  protected crear(sorteo: SorteoCreate): void {
    this.guardando.set(true);
    this.sorteosService.crearSorteo(sorteo).subscribe({
      next: ({ nombre_sorteo }) => {
        this.guardando.set(false);
        this.formularioAbierto.set(false);
        this.formulario().limpiar();
        this.modal.showToast(`Sorteo "${nombre_sorteo}" creado.`);
        this.recargar();
      },
      error: (error) => {
        this.guardando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudo crear el sorteo. Intente de nuevo.'));
      },
    });
  }

  protected alActualizar(sorteo: SorteoResponse): void {
    this.modal.showToast(`Sorteo "${sorteo.nombre_sorteo}" actualizado.`);
    this.recargar();
  }

  protected descargarReporte(): void {
    this.descargando.set(true);
    this.sorteosService.descargarReporteGlobal().subscribe({
      next: (blob) => {
        this.descargando.set(false);
        descargarBlob(blob, 'reporte_global_sorteos.xlsx');
      },
      error: () => {
        this.descargando.set(false);
        this.modal.showError('No se pudo descargar el reporte. Intente de nuevo.');
      },
    });
  }
}
