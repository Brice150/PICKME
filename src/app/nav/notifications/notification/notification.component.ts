import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { Notification } from '../../../core/interfaces/notification';
import { CustomDatePipe } from '../../../shared/pipes/custom-date.pipe';

@Component({
  selector: 'app-notification',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CustomDatePipe],
  templateUrl: './notification.component.html',
  styleUrl: './notification.component.css',
})
export class NotificationComponent {
  readonly notification = input.required<Notification>();
  readonly openEvent = output<void>();

  /** The link holds the kind of the notification, or the name of who wrote a message. */
  readonly kind = computed(() => {
    const { link } = this.notification();
    switch (link) {
      case 'match':
        return { title: 'New match', icon: 'bx bxs-heart', tone: 'match' };
      case 'unmatch':
        return { title: 'Match ended', icon: 'bx bx-user-x', tone: 'muted' };
      case 'delete':
        return { title: 'Account closed', icon: 'bx bx-user-x', tone: 'muted' };
      default:
        return {
          title: `Message from ${link}`,
          icon: 'bx bxs-message-rounded-dots',
          tone: 'message',
        };
    }
  });

  open(): void {
    this.openEvent.emit();
  }
}
