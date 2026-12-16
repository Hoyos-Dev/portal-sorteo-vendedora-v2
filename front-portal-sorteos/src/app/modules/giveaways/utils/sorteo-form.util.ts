import { AbstractControl, FormControl, ValidationErrors, Validators } from '@angular/forms';

import { MAX_MOSTRAR_GANADORES, MAX_NUMERO_EVENTO } from '../../../core/constants/sorteo.const';
import { TipoCriterio } from '../../../core/models/sorteo.model';

// Reglas iguales al crear y al editar un sorteo

/** No se pueden mostrar más ganadores que el máximo. */
export function mostrarSinPasarMaximo(form: AbstractControl): ValidationErrors | null {
  const { mostrar_ganadores: mostrar, maximo_ganadores: maximo } = form.getRawValue();
  return mostrar && maximo && mostrar > maximo ? { mostrarMayorQueMaximo: true } : null;
}

export const VALIDADORES_MOSTRAR = [Validators.required, Validators.min(1), Validators.max(MAX_MOSTRAR_GANADORES)];
export const VALIDADORES_MAXIMO = [Validators.required, Validators.min(1)];
export const VALIDADORES_NUMERO_EVENTO = [Validators.min(1), Validators.max(MAX_NUMERO_EVENTO)];

/** En el manual espontáneo siempre se muestra de a 1. */
export function ajustarMostrarSegunTipo(mostrar: FormControl<number>, tipo: TipoCriterio): void {
  if (tipo === 'manual_espontaneo') {
    mostrar.setValue(1);
    mostrar.disable();
  } else {
    mostrar.enable();
  }
}
