import { Routes } from '@angular/router';

import { authGuard, loginGuard, roleGuard } from './core/guards/auth.guards';

// Cada pantalla es un archivo aparte; después de abrir la primera se descargan las demás (ver app.config.ts)
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [loginGuard],
    loadComponent: () => import('./modules/login/pages/login-page/login-page.component').then((m) => m.LoginPageComponent),
  },

  // Pantallas completas, sin el menú
  {
    path: 'voucher/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./modules/payment/pages/voucher-page/voucher-page.component').then((m) => m.VoucherPageComponent),
  },
  // Sin número: vista manager, el fondo del juego sin sorteo; ahí se escribe el número del sorteo
  {
    path: 'jugar-sorteo',
    canActivate: [authGuard],
    loadChildren: () => import('./modules/game/game.module').then((m) => m.GameModule),
  },
  {
    path: 'jugar-sorteo/:id',
    canActivate: [authGuard],
    loadChildren: () => import('./modules/game/game.module').then((m) => m.GameModule),
  },

  // Pantallas con el menú. El acceso por rol sale de MODULOS
  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [roleGuard],
    loadComponent: () => import('./shared/layout/layout.component').then((m) => m.LayoutComponent),
    children: [
      {
        path: 'home',
        loadComponent: () => import('./modules/home/pages/home-page/home-page.component').then((m) => m.HomePageComponent),
      },
      {
        path: 'ejecutar-sorteo',
        loadComponent: () =>
          import('./modules/giveaways/pages/giveaways-page/giveaways-page.component').then((m) => m.GiveawaysPageComponent),
      },
      {
        path: 'almacen',
        loadComponent: () => import('./modules/store/pages/store-page/store-page.component').then((m) => m.StorePageComponent),
      },
      {
        path: 'participantes',
        loadComponent: () =>
          import('./modules/participants/pages/participants-page/participants-page.component').then((m) => m.ParticipantsPageComponent),
      },
      {
        path: 'pendientes',
        loadComponent: () => import('./modules/pending/pages/pending-page/pending-page.component').then((m) => m.PendingPageComponent),
      },
      {
        path: 'aprobacion',
        loadComponent: () => import('./modules/approval/pages/approval-page/approval-page.component').then((m) => m.ApprovalPageComponent),
      },
      {
        path: 'pago-recibo',
        loadComponent: () => import('./modules/payment/pages/payment-page/payment-page.component').then((m) => m.PaymentPageComponent),
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./modules/dashboard/pages/dashboard-page/dashboard-page.component').then((m) => m.DashboardPageComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
