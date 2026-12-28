import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  linkedSignal,
} from '@angular/core';
import { form, FormField, maxLength, minLength } from '@angular/forms/signals';
import { fieldError } from '../../core/utils/field-error';
import { User } from '../../core/interfaces/user';
import { ConnectService } from '../../core/services/connect.service';

@Component({
  selector: 'app-description',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField],
  templateUrl: './description.component.html',
  styleUrl: './description.component.css',
})
export class DescriptionComponent {
  private readonly connectService = inject(ConnectService);

  readonly user = input.required<User>();
  readonly model = linkedSignal(() => ({
    description: this.user().description ?? '',
  }));
  readonly descriptionForm = form(this.model, (path) => {
    minLength(path.description, 2);
    maxLength(path.description, 500);
  });
  readonly updateEvent = output<string>();

  updateDescription(): void {
    this.setDescription();
    this.updateEvent.emit('Description Updated');
  }

  setDescription(): void {
    const user = this.user();
    if (user) {
      user.description = this.model().description;
      this.descriptionForm().reset();
    }
  }

  cancel(): void {
    const user = this.user();
    if (user) {
      user.description = this.connectService.connectedUser()!.description;
      this.descriptionForm().reset({ description: user.description ?? '' });
    }
  }

  error(): string | undefined {
    return fieldError(this.descriptionForm.description(), 'Description');
  }
}
