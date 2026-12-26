import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Message } from '../../core/interfaces/message';
import { User } from '../../core/interfaces/user';
import { DialogService } from '../../core/services/dialog.service';
import { pictureUrl } from '../../core/utils/picture-url';
import { MessageComponent } from '../../match/message/message.component';
import { CardComponent } from '../../select/card/card.component';
import { PublicHeaderComponent } from '../header/public-header.component';
import { sampleProfiles } from './sample-profiles';

export const REPLY_DELAY = 900;

const REPLIES = [
  'Hi! Nice to match with you 🙂',
  'Good question… tell me yours first!',
  'I like the way you think.',
  'This is a demo, but I would say yes to that coffee.',
];

/** The swipe and the conversation, on invented profiles: nothing leaves the browser. */
@Component({
  selector: 'app-public-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PublicHeaderComponent, CardComponent, MessageComponent],
  templateUrl: './public-demo.component.html',
  styleUrl: './public-demo.component.css',
})
export class PublicDemoComponent {
  private readonly dialogService = inject(DialogService);

  readonly users = signal<User[]>(sampleProfiles());
  readonly deck = computed(() => this.users().slice(0, 2));
  /** The profile being chatted with, once a like has matched. */
  readonly matched = signal<User | undefined>(undefined);
  readonly matchedPicture = computed(() =>
    pictureUrl(this.matched()?.pictures?.[0], true),
  );
  readonly messages = signal<Message[]>([]);
  readonly draft = signal('');

  private replies = 0;
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** In the demonstration, every like is returned. */
  like(user: User): void {
    this.remove(user);
    this.messages.set([]);
    this.matched.set(user);
  }

  pass(user: User): void {
    this.remove(user);
  }

  moreInfo(user: User): void {
    this.dialogService
      .openProfile({ user, mode: 'select' })
      .subscribe((action) => {
        if (action === 'like') {
          this.like(user);
        } else if (action === 'dislike') {
          this.pass(user);
        }
      });
  }

  send(event: Event): void {
    event.preventDefault();
    const content = this.draft().trim();
    const match = this.matched();
    if (!content || !match) {
      return;
    }
    this.add('You', content);
    this.draft.set('');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.add(match.nickname, REPLIES[this.replies++ % REPLIES.length]);
    }, REPLY_DELAY);
  }

  keepSwiping(): void {
    clearTimeout(this.timer);
    this.matched.set(undefined);
  }

  restart(): void {
    this.keepSwiping();
    this.users.set(sampleProfiles());
  }

  private add(sender: string, content: string): void {
    this.messages.update((messages) => [
      ...messages,
      { id: messages.length + 1, sender, content, date: new Date() },
    ]);
  }

  private remove(user: User): void {
    this.users.update((users) => users.filter((other) => other.id !== user.id));
  }
}
