import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastModule } from 'primeng/toast';

import { ModalComponent } from './shared/modal/modal.component';

// Sin OnPush a propósito: view-game no usa signals y con OnPush aquí arriba el juego no se refresca solo
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastModule, ModalComponent],
  template: `
    <router-outlet />
    <p-toast />
    <app-modal />
  `,
})
export class AppComponent {}
