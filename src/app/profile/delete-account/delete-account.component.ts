import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
} from '@angular/core';
import { User } from '../../core/interfaces/user';
import { DialogService } from '../../core/services/dialog.service';

@Component({
  selector: 'app-delete-account',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  templateUrl: './delete-account.component.html',
  styleUrl: './delete-account.component.css',
})
export class DeleteAccountComponent {
  private readonly dialogService = inject(DialogService);

  readonly user = input<User>();
  readonly deleteEvent = output<void>();

  openDialog(): void {
    this.dialogService.confirm('delete your account').subscribe((confirmed) => {
      if (confirmed) {
        this.deleteEvent.emit();
      }
    });
  }
}
