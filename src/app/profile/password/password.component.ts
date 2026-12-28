import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { fieldError } from '../../core/utils/field-error';
import { passwordRules } from '../../core/utils/password-rules';
import { User } from '../../core/interfaces/user';
import { ConnectService } from '../../core/services/connect.service';

@Component({
  selector: 'app-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField],
  templateUrl: './password.component.html',
  styleUrl: './password.component.css',
})
export class PasswordComponent {
  private readonly connectService = inject(ConnectService);

  readonly user = input.required<User>();
  readonly hide = signal(true);
  readonly hideDuplicate = signal(true);
  readonly model = signal({ password: '', passwordDuplicate: '' });
  readonly passwordForm = form(this.model, (path) => {
    passwordRules(path.password, path.passwordDuplicate);
  });
  readonly updateEvent = output<string>();

  updateConnectionInfos(): void {
    this.setConnectionInfos();
    this.updateEvent.emit('Connection Infos Updated');
  }

  setConnectionInfos(): void {
    const user = this.user();
    if (user) {
      user.password = this.model().password;
      this.passwordForm().reset();
    }
  }

  cancel(): void {
    const user = this.user();
    if (user) {
      user.password = this.connectService.connectedUser()!.password;
      this.passwordForm().reset({ password: '', passwordDuplicate: '' });
    }
  }

  error(
    name: 'password' | 'passwordDuplicate',
    label: string,
  ): string | undefined {
    return fieldError(this.passwordForm[name](), label);
  }
}
