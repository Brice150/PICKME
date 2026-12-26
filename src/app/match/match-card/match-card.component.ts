import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { Match } from '../../core/interfaces/match';
import { pictureUrl } from '../../core/utils/picture-url';
import { CustomDatePipe } from '../../shared/pipes/custom-date.pipe';

@Component({
  selector: 'app-match-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CustomDatePipe],
  templateUrl: './match-card.component.html',
  styleUrl: './match-card.component.css',
})
export class MatchCardComponent {
  readonly match = input.required<Match>();
  /** A row of the conversations, or the round of a match nobody has written to. */
  readonly variant = input<'row' | 'bubble'>('row');
  readonly selected = input(false);
  readonly clickEvent = output<void>();

  readonly picture = computed(() =>
    pictureUrl(this.match().user.pictures?.[0], true),
  );

  readonly preview = computed(() => {
    const message = this.match().lastMessage;
    if (!message) {
      return undefined;
    }
    return message.content || 'Message deleted';
  });

  /** The other side wrote last: it is the turn of the connected user to answer. */
  readonly awaitsAnswer = computed(() => {
    const message = this.match().lastMessage;
    return !!message?.content && message.sender === this.match().user.nickname;
  });

  click(): void {
    this.clickEvent.emit();
  }
}
