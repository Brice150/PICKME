import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SegmentedComponent } from '@brice150/socle-ui/segmented';
import { environment } from '../../environments/environment';
import { APP_VERSION } from '../changelog/releases';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';

@Component({
  selector: 'app-connect',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LoginComponent, RegisterComponent, RouterLink, SegmentedComponent],
  templateUrl: './connect.component.html',
  styleUrl: './connect.component.css',
})
export class ConnectComponent {
  readonly imagePath = environment.imagePath;
  readonly version = APP_VERSION;
  readonly tabs = [
    { value: 'login', label: 'Login' },
    { value: 'register', label: 'Register' },
  ];
  readonly isRegistering = signal(false);

  toggleLoginOrRegister(page: string) {
    this.isRegistering.set(page === 'register');
  }
}
