import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import {
  email,
  form,
  FormField,
  maxLength,
  minLength,
  required,
} from '@angular/forms/signals';
import { Router } from '@angular/router';
import { ToastService } from '../../core/services/toast.service';
import { User } from '../../core/interfaces/user';
import { ConnectService } from '../../core/services/connect.service';
import { SpinnerComponent } from '@brice150/socle-ui/spinner';
import { fieldError } from '../../core/utils/field-error';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, SpinnerComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly connectService = inject(ConnectService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly model = signal({ email: '', password: '' });
  readonly loginForm = form(this.model, (path) => {
    required(path.email);
    email(path.email);
    maxLength(path.email, 30);
    required(path.password);
    minLength(path.password, 5);
    maxLength(path.password, 30);
  });
  readonly hide = signal(true);
  readonly invalidLogin = signal(false);
  readonly loading = signal(false);

  loginUser(user: Pick<User, 'email' | 'password'>) {
    if (this.loginForm().valid()) {
      this.loading.set(true);
      this.connectService.login(user as User).subscribe({
        next: () => {
          this.loading.set(false);
          this.router.navigate(['/select']);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          if (!error.error.error && error.error.includes('Bad credentials')) {
            this.invalidLogin.set(true);
            this.toast.error('Wrong email or password !', 'Bad Credentials');
            setTimeout(() => {
              this.invalidLogin.set(false);
            }, 2000);
          } else {
            this.toast.error(error.message, 'Error');
          }
        },
        complete: () => {
          this.toast.celebrate('You are logged in !', 'Logged In');
        },
      });
    }
  }

  error(name: 'email' | 'password', label: string): string | undefined {
    return fieldError(this.loginForm[name](), label);
  }
}
