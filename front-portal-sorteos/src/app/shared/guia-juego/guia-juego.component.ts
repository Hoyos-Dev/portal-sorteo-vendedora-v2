import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TabsModule } from 'primeng/tabs';

import { COMANDOS_GENERALES, GRUPOS_REGLAS, ModoJuego, MODOS, NOTAS_BORRAR, PASOS_BORRAR, PASOS_PREMIO } from './guia-juego.const';

/** Botón que abre la guía del juego: teclas y reglas. */
@Component({
  selector: 'app-guia-juego',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, ButtonModule, DialogModule, TabsModule],
  templateUrl: './guia-juego.component.html',
})
export class GuiaJuegoComponent {
  protected readonly modos = MODOS;
  protected readonly comandosGenerales = COMANDOS_GENERALES;
  protected readonly pasosBorrar = PASOS_BORRAR;
  protected readonly notasBorrar = NOTAS_BORRAR;
  protected readonly gruposReglas = GRUPOS_REGLAS;
  protected readonly pasosPremio = PASOS_PREMIO;

  protected readonly abierta = signal(false);
  protected readonly modo = signal<ModoJuego>(MODOS[0]);
}
