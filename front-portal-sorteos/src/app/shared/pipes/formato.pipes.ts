import { Pipe, PipeTransform } from '@angular/core';

import { formatoFecha, formatoPesos, formatoPremio } from '../../core/utils/formato.util';

/** `{{ 100000 | pesos }}` → `$ 100.000` */
@Pipe({ name: 'pesos' })
export class PesosPipe implements PipeTransform {
  transform(valor: number | null | undefined): string {
    return formatoPesos(valor);
  }
}

/** `{{ '100000' | premio }}` → `$ 100.000`; `{{ 'Moto' | premio }}` → `Moto` */
@Pipe({ name: 'premio' })
export class PremioPipe implements PipeTransform {
  transform(nombre: string | null | undefined): string {
    return formatoPremio(nombre);
  }
}

/** `{{ iso | fecha }}` → `02 dic 2026`; `{{ iso | fecha: true }}` agrega la hora */
@Pipe({ name: 'fecha' })
export class FechaPipe implements PipeTransform {
  transform(iso: string | null | undefined, conHora = false): string {
    return formatoFecha(iso, conHora);
  }
}
