import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { Message } from '../../core/interfaces/message';

@Component({
  selector: 'app-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  templateUrl: './message.component.html',
  styleUrl: './message.component.css',
})
export class MessageComponent {
  readonly message = input.required<Message>();
  /** Nickname of the other side of the conversation. */
  readonly userName = input.required<string>();
  readonly showDay = input(false);
  readonly readOnly = input(false);
  readonly editEvent = output<void>();

  readonly mine = computed(() => this.message().sender !== this.userName());
  readonly editable = computed(
    () => !this.readOnly() && this.mine() && !!this.message().content,
  );

  edit(): void {
    this.editEvent.emit();
  }
}
