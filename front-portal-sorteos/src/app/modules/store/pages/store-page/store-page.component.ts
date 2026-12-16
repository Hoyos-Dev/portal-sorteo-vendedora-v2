import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { catchError, EMPTY, forkJoin, Observable, tap } from 'rxjs';

import { MODULOS } from '../../../../core/constants/modulos.const';
import { EstadisticasGlobales } from '../../../../core/models/estadisticas.model';
import { PremioCreate, PremioResponse } from '../../../../core/models/premio.model';
import { EstadisticasService } from '../../../../core/services/estadisticas.service';
import { PremiosService } from '../../../../core/services/premios.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { formatoPremio } from '../../../../core/utils/formato.util';
import { PaginaComponent } from '../../../../shared/pagina/pagina.component';
import { ModalService } from '../../../../shared/services/modal.service';
import { Stat, StatsComponent } from '../../../../shared/stats/stats.component';
import { StoreCantidadComponent } from '../../components/store-cantidad/store-cantidad.component';
import { StoreFormComponent } from '../../components/store-form/store-form.component';
import { StoreListComponent } from '../../components/store-list/store-list.component';

@Component({
  selector: 'app-store-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, PaginaComponent, StatsComponent, StoreCantidadComponent, StoreFormComponent, StoreListComponent],
  templateUrl: './store-page.component.html',
})
export class StorePageComponent {
  private readonly premiosService = inject(PremiosService);
  private readonly estadisticasService = inject(EstadisticasService);
  private readonly modal = inject(ModalService);
  private readonly formulario = viewChild.required(StoreFormComponent);

  protected readonly modulo = MODULOS.almacen;
  protected readonly premios = signal<PremioResponse[]>([]);
  private readonly estadisticas = signal<EstadisticasGlobales | null>(null);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly formularioAbierto = signal(false);
  protected readonly edicion = signal<PremioResponse | null>(null);
  protected readonly ajustando = signal(false);

  protected readonly stats = computed<Stat[]>(() => [
    { label: 'Premios disponibles', valor: this.estadisticas()?.total_premios_disponibles, icono: 'pi-gift', color: 'rosa' },
    { label: 'Premios pagados', valor: this.estadisticas()?.ganadores_pagados, icono: 'pi-check-circle', color: 'verde' },
  ]);

  constructor() {
    this.recargar();
  }

  protected recargar(): void {
    this.cargar().subscribe();
  }

  /** Lo usan Actualizar y "Actualizar y descargar". */
  protected readonly cargar = (): Observable<unknown> => {
    this.cargando.set(true);
    return forkJoin({
      premios: this.premiosService.listarPremiosActivos(),
      estadisticas: this.estadisticasService.obtenerGlobales(),
    }).pipe(
      tap(({ premios, estadisticas }) => {
        this.premios.set(premios);
        this.estadisticas.set(estadisticas);
        this.cargando.set(false);
      }),
      catchError((error) => {
        this.cargando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudo cargar el inventario.'));
        return EMPTY;
      }),
    );
  };

  protected crear(premio: PremioCreate): void {
    this.guardando.set(true);
    this.premiosService.crearPremio(premio).subscribe({
      next: ({ nombre_premio }) => {
        this.guardando.set(false);
        this.formularioAbierto.set(false);
        this.formulario().limpiar();
        this.modal.showToast(`Premio "${formatoPremio(nombre_premio)}" creado.`);
        this.recargar();
      },
      error: (error) => {
        this.guardando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudo crear el premio. Intente de nuevo.'));
      },
    });
  }

  protected ajustar({ premio, cantidad }: { premio: PremioResponse; cantidad: number }): void {
    this.ajustando.set(true);
    this.premiosService.ajustarCantidad(premio.premio_id, cantidad).subscribe({
      next: ({ nombre_premio, cantidad_disponible }) => {
        this.ajustando.set(false);
        this.edicion.set(null);
        this.modal.showToast(`"${formatoPremio(nombre_premio)}" quedó con ${cantidad_disponible} disponible(s).`);
        this.recargar();
      },
      error: (error) => {
        this.ajustando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudo cambiar la cantidad. Intente de nuevo.'));
      },
    });
  }

  protected eliminar(premio: PremioResponse): void {
    const nombre = formatoPremio(premio.nombre_premio);
    this.modal.showConfirm(
      `¿Eliminar el premio "${nombre}" del inventario?\nNo se puede deshacer.`,
      () =>
        this.premiosService.eliminarPremio(premio.premio_id).subscribe({
          next: () => {
            this.modal.showToast(`Premio "${nombre}" eliminado.`);
            this.recargar();
          },
          error: (error) => this.modal.showError(mensajeError(error, 'No se pudo eliminar el premio. Intente de nuevo.')),
        }),
      'Eliminar premio',
      'Eliminar',
    );
  }
}
