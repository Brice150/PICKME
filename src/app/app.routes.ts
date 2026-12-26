import { Routes } from '@angular/router';
import { accountsGuard } from './core/guards/accounts.guard';
import { userGuard } from './core/guards/user.guard';
import { adminGuard } from './core/guards/admin.guard';
import { noUserGuard } from './core/guards/no-user.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'PickMe | Meet people who share your way of life',
    loadComponent: () =>
      import('./public/welcome/welcome.component').then(
        (m) => m.WelcomeComponent,
      ),
    canActivate: [noUserGuard],
  },
  {
    path: 'features/:feature',
    title: 'Features | PickMe',
    loadComponent: () =>
      import('./public/features/features.component').then(
        (m) => m.FeaturesComponent,
      ),
    canActivate: [noUserGuard],
  },
  {
    path: 'demo',
    title: 'Demo | PickMe',
    loadComponent: () =>
      import('./public/demo/public-demo.component').then(
        (m) => m.PublicDemoComponent,
      ),
    canActivate: [noUserGuard],
  },
  {
    path: 'connect',
    title: 'Sign in | PickMe',
    loadComponent: () =>
      import('./connect/connect.component').then((m) => m.ConnectComponent),
    canActivate: [accountsGuard, noUserGuard],
  },
  {
    path: 'tour',
    title: 'Welcome | PickMe',
    loadComponent: () =>
      import('./tour/tour.component').then((m) => m.TourComponent),
    canActivate: [accountsGuard, noUserGuard],
  },
  {
    path: 'select',
    title: 'Discover | PickMe',
    loadComponent: () =>
      import('./select/select.component').then((m) => m.SelectComponent),
    canActivate: [accountsGuard, userGuard],
  },
  {
    path: 'profile',
    title: 'Profile | PickMe',
    loadComponent: () =>
      import('./profile/profile.component').then((m) => m.ProfileComponent),
    canActivate: [accountsGuard, userGuard],
  },
  {
    path: 'match',
    title: 'Matches | PickMe',
    loadComponent: () =>
      import('./match/match.component').then((m) => m.MatchComponent),
    canActivate: [accountsGuard, userGuard],
  },
  {
    path: 'admin',
    title: 'Back office | PickMe',
    loadComponent: () =>
      import('./admin/admin.component').then((m) => m.AdminComponent),
    canActivate: [accountsGuard, adminGuard],
  },
  {
    path: 'changelog',
    title: "What's new | PickMe",
    loadComponent: () =>
      import('./changelog/changelog.component').then(
        (m) => m.ChangelogComponent,
      ),
  },
  { path: '**', redirectTo: 'select', pathMatch: 'full' },
];
