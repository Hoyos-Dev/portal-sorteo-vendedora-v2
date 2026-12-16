import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { PasswordModule } from 'primeng/password';
import { SelectModule } from 'primeng/select';

import { ROLES } from '../../../../core/constants/roles.const';
import { Rol } from '../../../../core/models/usuario.model';
import { AuthService } from '../../../../core/services/auth.service';
import { mensajeError } from '../../../../core/utils/api-error.util';
import { CampoComponent } from '../../../../shared/campo/campo.component';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ButtonModule, MessageModule, PasswordModule, SelectModule, CampoComponent],
  host: { class: 'fondo-portal flex min-h-screen' },
  templateUrl: './login-page.component.html',
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly roles = ROLES;
  protected readonly rol = signal<Rol | null>(null);
  protected readonly password = signal('');
  protected readonly cargando = signal(false);
  protected readonly error = signal('');

  protected readonly pideContrasena = computed(() => ROLES.some((r) => r.value === this.rol() && r.conContrasena));

  /** Después de elegir el rol, ENTER inicia sesión: el foco pasa a la contraseña (si el rol la pide) o al botón. */
  protected enfocarSiguiente(formulario: HTMLFormElement): void {
    if (!this.rol()) return;
    setTimeout(() => formulario.querySelector<HTMLElement>(this.pideContrasena() ? '#password' : 'button[type=submit]')?.focus());
  }

  protected iniciarSesion(): void {
    const rol = this.rol();
    if (this.cargando()) return;
    if (!rol) {
      this.error.set('Seleccione un rol.');
      return;
    }
    if (this.pideContrasena() && !this.password()) {
      this.error.set('Escriba la contraseña.');
      return;
    }

    this.cargando.set(true);
    this.error.set('');
    this.auth.login(rol, this.pideContrasena() ? this.password() : undefined).subscribe({
      next: () => this.router.navigate(['/home']),
      error: (error: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(mensajeError(error, 'No se pudo iniciar sesión. Intente de nuevo.'));
      },
    });
  }
}
