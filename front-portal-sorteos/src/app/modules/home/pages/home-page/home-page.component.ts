import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';

import { COLORES } from '../../../../core/constants/colores.const';
import { Modulo, MODULOS } from '../../../../core/constants/modulos.const';
import { EstadisticasGlobales } from '../../../../core/models/estadisticas.model';
import { AuthService } from '../../../../core/services/auth.service';
import { EstadisticasService } from '../../../../core/services/estadisticas.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { modulosVisibles, puedeEntrar } from '../../../../core/utils/permisos.util';
import { GuiaJuegoComponent } from '../../../../shared/guia-juego/guia-juego.component';
import { ModalService } from '../../../../shared/services/modal.service';
import { Stat, StatsComponent } from '../../../../shared/stats/stats.component';

/** Tarjetas en blanco: solo aprobación, pago y auditoría llevan color. */
const EN_BLANCO = [MODULOS.participantes.path, MODULOS.almacen.path, MODULOS.sorteos.path, MODULOS.pendientes.path];

@Component({
  selector: 'app-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonModule, GuiaJuegoComponent, StatsComponent],
  templateUrl: './home-page.component.html',
})
export class HomePageComponent {
  private readonly usuario = inject(AuthService).currentUser;
  private readonly estadisticas = signal<EstadisticasGlobales | null>(null);

  protected readonly sorteos = MODULOS.sorteos;
  protected readonly modulos = computed(() => modulosVisibles(this.usuario()?.role));
  /** Las tarjetas llenan el ancho aunque el rol solo vea una o dos. */
  protected readonly columnas = computed(() => {
    const total = this.modulos().length;
    if (total === 1) return '';
    if (total === 2) return 'sm:grid-cols-2';
    // Admin ve los 7: grilla de 12 para que la fila de 4 y la de 3 queden del mismo ancho
    return total === 7 ? 'sm:grid-cols-2 lg:grid-cols-12' : 'sm:grid-cols-2 lg:grid-cols-3';
  });

  /** Con 7 tarjetas: las 4 de arriba ocupan 3 de 12 columnas y las 3 de abajo, 4. */
  protected ancho(indice: number): string {
    if (this.modulos().length !== 7) return '';
    return indice < 4 ? 'lg:col-span-3' : 'lg:col-span-4';
  }
  protected readonly puedeJugar = computed(() => puedeEntrar(MODULOS.sorteos, this.usuario()?.role));

  protected readonly stats = computed<Stat[]>(() => {
    const datos = this.estadisticas();
    return [
      { label: 'Participantes', valor: datos?.total_participantes, icono: 'pi-users', color: 'violeta' },
      { label: 'Sorteos activos', valor: datos?.sorteos_activos, icono: 'pi-ticket', color: 'celeste' },
      { label: 'Ganadores', valor: datos?.total_ganadores, icono: 'pi-trophy', color: 'rosa' },
      { label: 'Por aprobar', valor: datos?.ganadores_en_proceso, icono: 'pi-clock', color: 'naranja' },
    ];
  });

  protected colorDe(modulo: Modulo) {
    return COLORES[EN_BLANCO.includes(modulo.path) ? 'blanco' : modulo.color];
  }

  constructor() {
    const modal = inject(ModalService);
    inject(EstadisticasService)
      .obtenerGlobales()
      .subscribe({
        next: (datos) => this.estadisticas.set(datos),
        error: (error) => modal.showError(mensajeError(error, 'No se pudieron cargar las estadísticas.')),
      });
  }
}
