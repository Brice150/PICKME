import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { ToastService } from '../../core/services/toast.service';
import { User } from '../../core/interfaces/user';
import { ConnectService } from '../../core/services/connect.service';
import { SpinnerComponent } from '@brice150/socle-ui/spinner';
import { fieldError } from '../../core/utils/field-error';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, SpinnerComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly connectService = inject(ConnectService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  loginForm!: FormGroup;
  readonly hide = signal(true);
  readonly invalidLogin = signal(false);
  readonly loading = signal(false);

  ngOnInit() {
    this.loginForm = this.fb.group({
      email: [
        '',
        [Validators.required, Validators.email, Validators.maxLength(30)],
      ],
      password: [
        '',
        [
          Validators.required,
          Validators.maxLength(30),
          Validators.minLength(5),
        ],
      ],
    });
  }

  loginUser(user: User) {
    if (this.loginForm.valid) {
      this.loading.set(true);
      this.connectService.login(user).subscribe({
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

  error(name: string, label: string): string | undefined {
    return fieldError(this.loginForm.get(name), label);
  }
}
