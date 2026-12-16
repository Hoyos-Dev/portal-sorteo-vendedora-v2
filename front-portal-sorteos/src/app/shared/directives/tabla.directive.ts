import { Directive, DoCheck, inject } from '@angular/core';
import { Table } from 'primeng/table';

const FILAS_POR_PAGINA = 10;

/** Configuración común de las tablas del portal: `<p-table appTabla>`. El paginador sale solo si hace falta. */
@Directive({ selector: 'p-table[appTabla]' })
export class TablaDirective implements DoCheck {
  private readonly tabla = inject(Table);

  constructor() {
    this.tabla.rows = FILAS_POR_PAGINA;
    this.tabla.rowsPerPageOptions = [FILAS_POR_PAGINA, 25, 50, 100];
    this.tabla.paginatorDropdownAppendTo = 'body';
    this.tabla.rowHover = true;
  }

  ngDoCheck(): void {
    this.tabla.paginator = (this.tabla.value?.length ?? 0) > FILAS_POR_PAGINA;
  }
}
