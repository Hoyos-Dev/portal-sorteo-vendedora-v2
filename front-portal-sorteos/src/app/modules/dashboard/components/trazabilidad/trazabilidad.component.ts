import { ChangeDetectionStrategy, Component, computed, inject, input, model, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { SelectButtonModule } from 'primeng/selectbutton';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';

import { TIPO_PREMIO_LABEL } from '../../../../core/constants/premio.const';
import { filtrarPorTexto } from '../../../../core/utils/busqueda.util';
import { descargarExcel } from '../../../../core/utils/descargas.util';
import { formatoFecha, formatoPesos, formatoPremio, SIN_DATO } from '../../../../core/utils/formato.util';
import { BuscadorComponent } from '../../../../shared/buscador/buscador.component';
import { CardComponent } from '../../../../shared/card/card.component';
import { TablaDirective } from '../../../../shared/directives/tabla.directive';
import { FechaPipe } from '../../../../shared/pipes/formato.pipes';
import { ModalService } from '../../../../shared/services/modal.service';
import { VacioComponent } from '../../../../shared/vacio/vacio.component';
import { REVISIONES, SITUACIONES } from '../../utils/auditoria.const';
import { GanadorAuditoria, Revision, Situacion } from '../../utils/auditoria.util';

/** Tabla con el recorrido completo de cada premio: quién ganó, quién aprobó, quién pagó y cuándo. */
@Component({
  selector: 'app-trazabilidad',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ButtonModule,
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
  templateUrl: './trazabilidad.component.html',
})
export class TrazabilidadComponent {
  private readonly modal = inject(ModalService);

  readonly ganadores = input.required<GanadorAuditoria[]>();
  readonly cargando = input(false);
  /** Trae los datos de nuevo: lo usa "Actualizar y descargar". */
  readonly actualizar = input.required<() => Observable<unknown>>();
  readonly revision = model<Revision | null>(null);

  protected readonly tipos = TIPO_PREMIO_LABEL;
  protected readonly etiquetasRevision = Object.fromEntries(REVISIONES.map((r) => [r.clave, r.label])) as Record<Revision, string>;
  protected readonly opcionesSituacion = [
    { value: 'todos', label: 'Todos' },
    ...SITUACIONES.map(({ clave, label }) => ({ value: clave, label })),
  ];

  protected readonly texto = signal('');
  protected readonly situacion = signal<Situacion | 'todos'>('todos');

  protected readonly filtrados = computed(() => {
    const situacion = this.situacion();
    const revision = this.revision();
    const lista = this.ganadores().filter(
      (g) => (situacion === 'todos' || g.situacion === situacion) && (!revision || g.revisiones.includes(revision)),
    );
    return filtrarPorTexto(lista, this.texto(), (g) => [g.cedula, g.nombre_completo, g.nombre_sorteo, g.numero_comprobante]);
  });

  protected estado(g: GanadorAuditoria) {
    return SITUACIONES.find((s) => s.clave === g.situacion)!;
  }

  protected premio(g: GanadorAuditoria): string {
    return g.dinero ? formatoPesos(g.dinero) : formatoPremio(g.premio_a_sortear);
  }

  protected aprobo(g: GanadorAuditoria): string {
    return g.tipo_premio === 'bono' ? 'Automático' : (g.usuario_aprobador ?? SIN_DATO);
  }

  protected pago(g: GanadorAuditoria): string {
    if (g.tipo_premio === 'bono') return 'Automático';
    return g.tipo_premio === 'fisico' ? 'No aplica' : (g.usuario_pagador ?? SIN_DATO);
  }

  protected descargar(): void {
    this.modal.confirmarDescarga(this.actualizar(), () => this.exportar());
  }

  private async exportar(): Promise<void> {
    const filas = this.filtrados().map((g) => ({
      Cédula: g.cedula,
      'Nombre completo': g.nombre_completo,
      Sorteo: g.nombre_sorteo,
      Premio: this.premio(g),
      'Tipo de premio': this.tipos[g.tipo_premio] ?? SIN_DATO,
      Estado: this.estado(g).label,
      'Fecha ganador': formatoFecha(g.fecha_ganador, true),
      Aprobó: this.aprobo(g),
      'Fecha aprobación': formatoFecha(g.fecha_aprobacion, true),
      Pagó: this.pago(g),
      'Fecha pago': formatoFecha(g.fecha_pago, true),
      'Método de pago': g.metodo_pago ?? SIN_DATO,
      Comprobante: g.numero_comprobante ?? SIN_DATO,
      'Por revisar': g.revisiones.map((r) => this.etiquetasRevision[r]).join(', ') || SIN_DATO,
    }));
    try {
      await descargarExcel(filas, 'Premios', 'informe_auditoria');
      this.modal.showToast(`Informe descargado: ${filas.length} registro(s).`);
    } catch {
      this.modal.showError('No se pudo descargar el informe. Intente de nuevo.');
    }
  }
}
