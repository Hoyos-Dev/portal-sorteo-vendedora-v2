import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ButtonModule } from 'primeng/button';

import { MODULOS } from '../../../../core/constants/modulos.const';
import { BaseParticipantes, BaseParticipantesCreate, ParticipanteEnBase } from '../../../../core/models/base-participantes.model';
import { BasesParticipantesService } from '../../../../core/services/bases-participantes.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { PaginaComponent } from '../../../../shared/pagina/pagina.component';
import { ModalService } from '../../../../shared/services/modal.service';
import { BaseFormComponent } from '../../components/base-form/base-form.component';
import { BaseListComponent } from '../../components/base-list/base-list.component';
import { BaseParticipantsComponent } from '../../components/base-participants/base-participants.component';

@Component({
  selector: 'app-participants-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, BaseFormComponent, BaseListComponent, BaseParticipantsComponent, PaginaComponent],
  templateUrl: './participants-page.component.html',
})
export class ParticipantsPageComponent {
  private readonly basesService = inject(BasesParticipantesService);
  private readonly modal = inject(ModalService);
  private readonly formulario = viewChild.required(BaseFormComponent);

  protected readonly modulo = MODULOS.participantes;
  protected readonly bases = signal<BaseParticipantes[]>([]);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly formularioAbierto = signal(false);

  protected readonly baseAbierta = signal<BaseParticipantes | null>(null);
  protected readonly participantes = signal<ParticipanteEnBase[]>([]);
  protected readonly cargandoParticipantes = signal(false);

  constructor() {
    this.recargar();
  }

  protected recargar(): void {
    this.cargando.set(true);
    this.basesService.listarBases().subscribe({
      next: (bases) => {
        this.bases.set(bases);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudieron cargar las bases de participantes.'));
      },
    });
  }

  protected crear({ datos, archivo }: { datos: BaseParticipantesCreate; archivo: File }): void {
    this.guardando.set(true);
    this.basesService.crearBaseConArchivo(datos, archivo).subscribe({
      next: (carga) => {
        this.guardando.set(false);
        this.formularioAbierto.set(false);
        this.formulario().limpiar();
        // La base es nueva: los asignados y el total son la misma cifra
        this.modal.showResumen('¡Base creada!', datos.nombre_base, {
          total: { label: 'participantes en la base', valor: carga.total_en_base },
          detalle: [
            { label: 'Nuevos', valor: carga.participantes_nuevos, color: 'verde' },
            { label: 'Ya existían', valor: carga.participantes_existentes, color: 'celeste' },
          ],
        });
        this.recargar();
      },
      error: (error) => {
        this.guardando.set(false);
        this.modal.showError(mensajeError(error, 'No se pudo crear la base de participantes.'));
        this.recargar();
      },
    });
  }

  protected eliminar(base: BaseParticipantes): void {
    this.modal.showConfirm(
      `Va a eliminar "${base.nombre_base}", con ${base.total_participantes} participante(s).\n\n` +
        `• Las personas que solo están en esta base se borran.\n` +
        `• Se conservan las que están en otra base y las que ya ganaron un sorteo.\n` +
        `• Si algún sorteo usa esta base, no se elimina nada.\n\n` +
        `No se puede deshacer.`,
      () =>
        this.basesService.eliminarBase(base.base_id).subscribe({
          next: () => {
            this.modal.showToast(`Base "${base.nombre_base}" eliminada.`);
            this.recargar();
          },
          error: (error) => this.modal.showError(mensajeError(error, 'No se pudo eliminar la base.')),
        }),
      'Eliminar base',
      'Eliminar',
    );
  }

  protected verParticipantes(base: BaseParticipantes): void {
    this.baseAbierta.set(base);
    this.participantes.set([]);
    this.cargandoParticipantes.set(true);
    this.basesService.listarParticipantes(base.base_id).subscribe({
      next: (participantes) => {
        if (this.baseAbierta() !== base) return; // ya se abrió otra base
        this.participantes.set(participantes);
        this.cargandoParticipantes.set(false);
      },
      error: (error) => {
        this.cargandoParticipantes.set(false);
        this.modal.showError(mensajeError(error, 'No se pudieron cargar los participantes.'));
      },
    });
  }
}
