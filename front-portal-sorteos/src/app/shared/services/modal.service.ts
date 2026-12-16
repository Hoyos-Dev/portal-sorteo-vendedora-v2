import { inject, Injectable, signal } from '@angular/core';
import { MessageService } from 'primeng/api';
import { Observable, take } from 'rxjs';

import { Color } from '../../core/constants/colores.const';

/** Cifras de una operación: el total en grande y su detalle debajo. */
export interface ResumenModal {
  total: { label: string; valor: number };
  detalle: { label: string; valor: number; color: Color }[];
}

export interface ModalData {
  title: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'confirm' | 'descarga';
  confirmText: string;
  onConfirm?: () => void;
  resumen?: ResumenModal;
  /** Segundo botón, en lugar de Cancelar. */
  secundaria?: { texto: string; accion: () => void };
}

/** Todos los avisos del portal: ventana (errores, confirmaciones, juego) y aviso flotante (resultados). */
@Injectable({ providedIn: 'root' })
export class ModalService {
  private readonly toast = inject(MessageService);
  private readonly actual = signal<ModalData | null>(null);

  readonly modal = this.actual.asReadonly();

  /** Aviso corto que desaparece solo. */
  showToast(detail: string, summary = 'Listo'): void {
    this.toast.add({ severity: 'success', summary, detail, life: 5000 });
  }

  /** Quita los avisos flotantes que sigan en pantalla (por ejemplo, al entrar al juego). */
  limpiarAvisos(): void {
    this.toast.clear();
  }

  showSuccess(message: string, title = '¡Listo!'): void {
    this.abrir({ title, message, type: 'success' });
  }

  showResumen(title: string, message: string, resumen: ResumenModal): void {
    this.abrir({ title, message, type: 'success', resumen });
  }

  showError(message: string, title = 'No se pudo completar'): void {
    this.abrir({ title, message, type: 'error' });
  }

  showWarning(message: string, title = 'Atención'): void {
    this.abrir({ title, message, type: 'warning' });
  }

  showAccessDenied(modulo: string): void {
    this.showWarning(`Su usuario no tiene permiso para entrar a ${modulo}. Si lo necesita, hable con el administrador.`, 'Acceso denegado');
  }

  showConfirm(message: string, onConfirm: () => void, title: string, confirmText = 'Confirmar'): void {
    this.actual.set({ title, message, type: 'confirm', confirmText, onConfirm });
  }

  /**
   * Antes de un Excel armado con lo que tiene la pantalla: recuerda actualizar y deja hacerlo ahí mismo.
   * Los reportes que arma la API (los de Ejecutar sorteo) ya salen al día y no la usan.
   */
  confirmarDescarga(actualizar: () => Observable<unknown>, descargar: () => void): void {
    this.actual.set({
      title: 'Antes de descargar',
      message:
        'El archivo sale con los datos que tiene la pantalla. Si alguien aprobó, pagó o cambió algo desde otro computador, ' +
        'actualice primero para que salga en el archivo.',
      type: 'descarga',
      confirmText: 'Actualizar y descargar',
      // setTimeout: espera a que la pantalla muestre los datos nuevos antes de armar el archivo
      onConfirm: () => actualizar().pipe(take(1)).subscribe(() => setTimeout(descargar)),
      secundaria: { texto: 'Descargar así', accion: descargar },
    });
  }

  secundaria(): void {
    const accion = this.actual()?.secundaria?.accion;
    this.close();
    accion?.();
  }

  close(): void {
    this.actual.set(null);
  }

  confirm(): void {
    const accion = this.actual()?.onConfirm;
    this.close(); // antes de la acción, por si esta abre otro aviso
    accion?.();
  }

  private abrir(data: Omit<ModalData, 'confirmText'>): void {
    this.actual.set({ ...data, confirmText: 'Aceptar' });
  }
}
