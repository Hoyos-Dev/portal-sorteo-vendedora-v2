import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { GanadorResponse } from '../../../../core/models/ganador.model';
import { GanadoresService } from '../../../../core/services/ganadores.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { formatoPremio } from '../../../../core/utils/formato.util';
import { PesosPipe } from '../../../../shared/pipes/formato.pipes';

/** Comprobante de 58 mm: se imprime solo al cargar y cierra la ventana al terminar. */
@Component({
  selector: 'app-voucher-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PesosPipe],
  host: { '(window:afterprint)': 'cerrar()' },
  templateUrl: './voucher-page.component.html',
  styleUrl: './voucher-page.component.scss',
})
export class VoucherPageComponent {
  protected readonly ganador = signal<GanadorResponse | null>(null);
  protected readonly error = signal('');
  protected readonly fechaHora = fechaHoraActual();

  constructor() {
    const id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
    inject(GanadoresService)
      .obtenerGanador(id)
      .subscribe({
        next: (ganador) => {
          if (ganador.estado_proceso !== 'pagado') {
            this.error.set('El comprobante solo se puede imprimir cuando el premio está pagado.');
            return;
          }
          this.ganador.set(ganador);
          setTimeout(() => window.print(), 500); // da tiempo a que se dibuje
        },
        error: (error) => this.error.set(mensajeError(error, 'No se pudo cargar el comprobante.')),
      });
  }

  /** En los físicos la tirilla muestra el nombre del premio en vez del valor. */
  protected premio(ganador: GanadorResponse): string {
    return formatoPremio(ganador.premio_a_sortear);
  }

  protected cerrar(): void {
    window.close();
  }
}

/** `02/12/2026 - 15:04` */
function fechaHoraActual(): string {
  const ahora = new Date();
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dos(ahora.getDate())}/${dos(ahora.getMonth() + 1)}/${ahora.getFullYear()} - ${dos(ahora.getHours())}:${dos(ahora.getMinutes())}`;
}
