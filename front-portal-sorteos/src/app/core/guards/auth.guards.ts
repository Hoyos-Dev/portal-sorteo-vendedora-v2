import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { ModalService } from '../../shared/services/modal.service';
import { LISTA_MODULOS } from '../constants/modulos.const';
import { AuthService } from '../services/auth.service';
import { puedeEntrar } from '../utils/permisos.util';

/** Solo con sesión iniciada. */
export const authGuard: CanActivateFn = () => inject(AuthService).isAuthenticated() || inject(Router).parseUrl('/');

/** Con sesión iniciada no se vuelve a mostrar el login. */
export const loginGuard: CanActivateFn = () => !inject(AuthService).isAuthenticated() || inject(Router).parseUrl('/home');

/** El rol debe estar permitido en MODULOS. Si no, avisa y deja a la persona donde estaba. */
export const roleGuard: CanActivateFn = (route) => {
  const modulo = LISTA_MODULOS.find((m) => m.path === route.routeConfig?.path);
  if (!modulo || puedeEntrar(modulo, inject(AuthService).currentUser()?.role)) return true;

  inject(ModalService).showAccessDenied(modulo.titulo);
  // Si escribió la dirección a mano no hay pantalla anterior: se lleva al inicio
  const router = inject(Router);
  return router.navigated ? false : router.parseUrl('/home');
};
