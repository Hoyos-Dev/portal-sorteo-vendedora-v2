import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { ModalService } from '../../shared/services/modal.service';
import { AuthService } from '../services/auth.service';

/** Agrega el token. Si la sesión venció, la cierra y vuelve al login. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const modal = inject(ModalService);

  const token = auth.token;
  if (!token) return next(req);

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && auth.isAuthenticated()) {
        auth.logout();
        router.navigate(['/']);
        modal.showWarning('Su sesión venció. Inicie sesión de nuevo.', 'Sesión vencida');
      }
      return throwError(() => error);
    }),
  );
};
