import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

import { COLORES } from '../../core/constants/colores.const';
import { Modulo } from '../../core/constants/modulos.const';
import { AuthService } from '../../core/services/auth.service';
import { modulosVisibles } from '../../core/utils/permisos.util';

type Enlace = Pick<Modulo, 'path' | 'titulo' | 'icono' | 'color'>;

const INICIO: Enlace = { path: 'home', titulo: 'Inicio', icono: 'pi-home', color: 'azul' };
/** Se recuerda en este navegador: al volver a entrar, el menú sigue como lo dejó. */
const CLAVE_MENU_CERRADO = 'menuCerrado';

/** Marco de las pantallas del portal: menú lateral con los módulos del rol y la pantalla abierta. */
@Component({
  selector: 'app-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, RouterLink, RouterLinkActive, RouterOutlet, TooltipModule],
  host: { class: 'block lg:flex min-h-screen bg-white' },
  templateUrl: './layout.component.html',
})
export class LayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly colores = COLORES;
  protected readonly usuario = this.auth.currentUser;
  protected readonly enlaces = computed<Enlace[]>(() => [INICIO, ...modulosVisibles(this.usuario()?.role)]);
  /** Menú cerrado: solo íconos (en pantallas grandes). */
  protected readonly cerrado = signal(localStorage.getItem(CLAVE_MENU_CERRADO) === 'true');

  protected alternarMenu(): void {
    this.cerrado.update((cerrado) => !cerrado);
    localStorage.setItem(CLAVE_MENU_CERRADO, String(this.cerrado()));
  }

  protected cerrarSesion(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
