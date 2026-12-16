import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ROLES } from '../constants/roles.const';
import { LoginResponse, Rol, User } from '../models/usuario.model';

const CLAVE_TOKEN = 'access_token';
const CLAVE_USUARIO = 'currentUser';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly usuario = signal<User | null>(leerUsuario());

  readonly currentUser = this.usuario.asReadonly();

  get token(): string | null {
    return localStorage.getItem(CLAVE_TOKEN);
  }

  /** Solo envían contraseña los roles con conContrasena en ROLES. */
  login(username: Rol, password?: string): Observable<LoginResponse> {
    const datos = password ? { username, password } : { username };
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, datos).pipe(
      tap(({ access_token, usuario }) => {
        const user: User = {
          role: usuario.rol,
          roleLabel: ROLES.find((r) => r.value === usuario.rol)?.label ?? usuario.rol,
          username: usuario.nombre_usuario,
        };
        localStorage.setItem(CLAVE_TOKEN, access_token);
        localStorage.setItem(CLAVE_USUARIO, JSON.stringify(user));
        this.usuario.set(user);
      }),
    );
  }

  logout(): void {
    localStorage.removeItem(CLAVE_USUARIO);
    localStorage.removeItem(CLAVE_TOKEN);
    this.usuario.set(null);
  }

  isAuthenticated(): boolean {
    return this.usuario() !== null && !!this.token;
  }
}

function leerUsuario(): User | null {
  const guardado = localStorage.getItem(CLAVE_USUARIO);
  return guardado ? (JSON.parse(guardado) as User) : null;
}
