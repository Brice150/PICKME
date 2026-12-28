import { NgOptimizedImage } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SegmentedComponent } from '@brice150/socle-ui/segmented';
import { environment } from '../../environments/environment';
import { ACCOUNTS_ENABLED } from '../core/guards/accounts.guard';
import { APP_VERSION } from '../changelog/releases';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';

@Component({
  selector: 'app-connect',
  imports: [
    LoginComponent,
    RegisterComponent,
    RouterLink,
    SegmentedComponent,
    NgOptimizedImage,
  ],
  templateUrl: './connect.component.html',
  styleUrl: './connect.component.css',
})
export class ConnectComponent {
  readonly imagePath = environment.imagePath;
  readonly version = APP_VERSION;
  /** Without an API, the page only says that accounts are paused. */
  readonly accountsEnabled = inject(ACCOUNTS_ENABLED);
  readonly tabs = [
    { value: 'login', label: 'Login' },
    { value: 'register', label: 'Register' },
  ];
  /** The home page links straight to the registration with `?mode=register`. */
  readonly isRegistering = signal(
    inject(ActivatedRoute).snapshot.queryParamMap.get('mode') === 'register',
  );

  toggleLoginOrRegister(page: string) {
    this.isRegistering.set(page === 'register');
  }
}
