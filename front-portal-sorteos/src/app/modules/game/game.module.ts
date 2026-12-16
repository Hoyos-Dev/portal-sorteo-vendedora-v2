import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterModule } from '@angular/router';

import { EditSorteoModalComponent } from '../giveaways/components/edit-sorteo-modal/edit-sorteo-modal.component';
import { ViewGameComponent } from './components/view-game/view-game.component';

/** view-game no se modifica: por eso es la única pantalla con NgModule y el spinner de Material. */
@NgModule({
  declarations: [ViewGameComponent],
  imports: [
    CommonModule,
    MatProgressSpinnerModule,
    EditSorteoModalComponent,
    RouterModule.forChild([{ path: '', component: ViewGameComponent }]),
  ],
})
export class GameModule {}
