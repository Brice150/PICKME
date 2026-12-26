import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { User } from '../../core/interfaces/user';
import { DialogService } from '../../core/services/dialog.service';
import { pictureUrl } from '../../core/utils/picture-url';
import { CustomDatePipe } from '../../shared/pipes/custom-date.pipe';

@Component({
  selector: 'app-user-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CustomDatePipe],
  templateUrl: './user-card.component.html',
  styleUrl: './user-card.component.css',
})
export class UserCardComponent {
  private readonly dialogService = inject(DialogService);

  readonly user = input.required<User>();
  readonly deleteEvent = output<void>();

  readonly picture = computed(() =>
    pictureUrl(this.user().pictures?.[0], true),
  );

  moreInfo(): void {
    this.dialogService
      .openProfile({ user: this.user(), mode: 'admin' })
      .subscribe((action) => {
        if (action === 'delete') {
          this.dialogService
            .confirm('delete this user')
            .subscribe((confirmed) => {
              if (confirmed) {
                this.deleteEvent.emit();
              }
            });
        }
      });
  }
}
