import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SpinnerComponent } from '@brice150/socle-ui/spinner';
import { EMPTY, Subject, catchError, map, startWith, switchMap } from 'rxjs';
import { Match } from '../core/interfaces/match';
import { Message } from '../core/interfaces/message';
import { DialogService } from '../core/services/dialog.service';
import { MatchService } from '../core/services/match.service';
import { NotificationService } from '../core/services/notification.service';
import { SelectService } from '../core/services/select.service';
import { ToastService } from '../core/services/toast.service';
import { pictureUrl } from '../core/utils/picture-url';
import { MatchCardComponent } from './match-card/match-card.component';
import { MessageComponent } from './message/message.component';

export const MESSAGE_MAX_LENGTH = 500;

@Component({
  selector: 'app-match',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatchCardComponent,
    MessageComponent,
    SpinnerComponent,
  ],
  templateUrl: './match.component.html',
  styleUrl: './match.component.css',
})
export class MatchComponent implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly dialogService = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly matchService = inject(MatchService);
  private readonly notificationService = inject(NotificationService);
  private readonly selectService = inject(SelectService);
  private readonly destroyRef = inject(DestroyRef);

  readonly maxLength = MESSAGE_MAX_LENGTH;
  readonly icebreakers = [
    'Hi! How is your week going?',
    'I liked your profile 🙂',
    'What do you do for fun?',
  ];
  readonly messageForm: FormGroup = this.fb.group({
    content: [
      '',
      [
        Validators.required,
        Validators.maxLength(MESSAGE_MAX_LENGTH),
        Validators.minLength(2),
      ],
    ],
  });

  readonly search = signal('');
  readonly updatedMessage = signal<Message | undefined>(undefined);
  readonly isModifying = computed(() => this.updatedMessage() !== undefined);
  readonly matches = signal<Match[]>([]);
  readonly loading = signal(true);
  /** Messages of the open conversation, absent until they have been read. */
  readonly messages = signal<Message[] | undefined>(undefined);

  readonly filteredMatches = computed(() => {
    const search = this.search().trim().toLocaleLowerCase();
    if (search === '') {
      return this.matches();
    }
    return this.matches().filter((match: Match) =>
      match.user.nickname.toLocaleLowerCase().includes(search),
    );
  });
  /** The matches nobody has written to yet are put forward, apart from the conversations. */
  readonly newMatches = computed(() =>
    this.filteredMatches().filter((match) => !match.lastMessage),
  );
  readonly conversations = computed(() =>
    this.filteredMatches().filter((match) => !!match.lastMessage),
  );

  /**
   * The conversation being read, named by the profile it belongs to rather than held apart. The
   * list is republished on every signal from the server and on every message written: reading the
   * match back from it keeps the two in step, and closes it on its own when the profile
   * has unmatched in the meantime.
   */
  readonly selectedUserId = signal<number | undefined>(undefined);
  readonly selectedMatch = computed(() =>
    this.matches().find(
      (match: Match) => match.user.id === this.selectedUserId(),
    ),
  );
  readonly selectedPicture = computed(() =>
    pictureUrl(this.selectedMatch()?.user.pictures?.[0], true),
  );

  private readonly conversationRequests = new Subject<number>();
  // Absent as long as no conversation is open.
  private readonly messagesContainer =
    viewChild<ElementRef<HTMLElement>>('messagesContainer');

  ngOnInit(): void {
    // Only the answer of the latest request is kept: a slow conversation must not replace the one
    // opened after it.
    this.conversationRequests
      .pipe(
        switchMap((userId) =>
          this.matchService.getConversation(userId).pipe(
            map((messages) => ({ userId, messages })),
            catchError(() => EMPTY),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ userId, messages }) => {
        if (userId !== this.selectedUserId()) {
          return;
        }
        const grown = this.messages()?.length !== messages.length;
        this.messages.set(messages);
        if (grown) {
          this.scrollDownSoon();
        }
      });

    // Read once on arrival, then again on every signal the server sends: a new message or a
    // profile that unmatched both raise one.
    this.notificationService.serverEvents$
      .pipe(
        startWith(undefined),
        // The failure is caught around the request rather than left to travel up: the interceptor
        // has already reported it, and swallowing it here costs one refresh instead of ending the
        // subscription and leaving the screen frozen until the user navigates away.
        switchMap(() =>
          this.matchService.getAllUserMatches().pipe(
            catchError(() => {
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((matches: Match[]) => {
        this.matches.set(matches);
        this.loading.set(false);
        const selected = this.selectedMatch();
        if (selected) {
          this.conversationRequests.next(selected.user.id!);
        }
      });
  }

  selectMatch(match: Match): void {
    this.unModifyMessage();
    this.selectedUserId.set(match.user.id);
    this.messages.set(undefined);
    this.conversationRequests.next(match.user.id!);
  }

  back(): void {
    this.unModifyMessage();
    this.selectedUserId.set(undefined);
    this.messages.set(undefined);
  }

  moreInfo(): void {
    const match = this.selectedMatch();
    if (!match) {
      return;
    }
    this.dialogService
      .openProfile({ user: match.user, mode: 'match' })
      .subscribe((action) => {
        if (action === 'dislike') {
          this.confirmDislike();
        }
      });
  }

  confirmDislike(): void {
    const nickname = this.selectedMatch()?.user.nickname;
    this.dialogService.confirm(`unmatch ${nickname}`).subscribe((confirmed) => {
      if (confirmed) {
        this.dislike();
      }
    });
  }

  dislike(): void {
    const selectedMatch = this.selectedMatch();
    if (!selectedMatch?.user.id) {
      return;
    }
    this.selectService.addDislike(selectedMatch.user.id).subscribe({
      next: () => {
        this.matches.update((matches: Match[]) =>
          matches.filter(
            (match: Match) => match.user.id !== selectedMatch.user.id,
          ),
        );
        this.back();
        this.toast.success(
          'You have disliked ' + selectedMatch.user.nickname,
          'Disliked ' + selectedMatch.user.nickname,
        );
      },
    });
  }

  useIcebreaker(text: string): void {
    this.messageForm.setValue({ content: text });
    this.messageForm.markAsDirty();
  }

  modifyMessage(message: Message): void {
    if (
      message.sender !== this.selectedMatch()?.user.nickname &&
      message.content
    ) {
      this.updatedMessage.set(message);
      this.messageForm.reset({ content: message.content });
    }
  }

  unModifyMessage(): void {
    this.updatedMessage.set(undefined);
    this.messageForm.reset({ content: '' });
  }

  /** Enter sends, Shift and Enter goes to the next line. */
  onEnter(event: Event): void {
    if ((event as KeyboardEvent).shiftKey) {
      return;
    }
    event.preventDefault();
    this.submit();
  }

  submit(): void {
    if (this.messageForm.invalid) {
      return;
    }
    if (this.isModifying()) {
      this.updateMessage(this.messageForm.value);
    } else {
      this.sendMessage(this.messageForm.value);
    }
  }

  sendMessage(message: Message): void {
    const receiver = this.selectedMatch()?.user.id;
    message.fkReceiver = receiver;
    this.matchService.addMessage(message).subscribe({
      next: (newMessage: Message) => {
        this.publishPreview(receiver, newMessage);
        // The user may have opened another conversation while the message travelled.
        if (this.selectedUserId() === receiver) {
          this.messages.update((messages) => [...(messages ?? []), newMessage]);
          this.unModifyMessage();
          this.scrollDownSoon();
        }
        this.toast.success('You have sent a message', 'Message Sent');
      },
    });
  }

  updateMessage(message: Message): void {
    const edited: Message = {
      ...this.updatedMessage()!,
      content: message.content,
    };
    this.matchService.updateMessage(edited).subscribe({
      next: (updatedMessage: Message) => {
        this.replaceMessage(edited.id, updatedMessage.content);
        this.unModifyMessage();
        this.toast.success('You have updated your message', 'Message Updated');
      },
    });
  }

  deleteMessage(messageToDelete: Message): void {
    this.matchService.deleteMessage(messageToDelete.id).subscribe({
      next: () => {
        // A deleted message keeps its place in the conversation, emptied of its content.
        this.replaceMessage(messageToDelete.id, undefined);
        this.unModifyMessage();
        this.toast.success('You have deleted your message', 'Message Deleted');
      },
    });
  }

  openDialog(): void {
    const message = this.updatedMessage();
    this.dialogService.confirm('delete your message').subscribe((confirmed) => {
      if (confirmed && message) {
        this.deleteMessage(message);
      }
    });
  }

  /** Tells whether a message opens a new day, which the conversation announces. */
  startsDay(messages: Message[], index: number): boolean {
    return (
      index === 0 ||
      new Date(messages[index - 1].date).toDateString() !==
        new Date(messages[index].date).toDateString()
    );
  }

  scrollDown(): void {
    const container = this.messagesContainer()?.nativeElement;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }

  private scrollDownSoon(): void {
    setTimeout(() => this.scrollDown());
  }

  /** Moves a conversation back to the top of the list, where the latest exchange belongs. */
  private publishPreview(userId: number | undefined, message: Message): void {
    this.matches.update((matches) => {
      const match = matches.find((other) => other.user.id === userId);
      return match
        ? [
            { ...match, lastMessage: message },
            ...matches.filter((other) => other !== match),
          ]
        : matches;
    });
  }

  private replaceMessage(messageId: number, content: string | undefined): void {
    this.messages.update((messages) =>
      messages?.map((message) =>
        message.id === messageId ? { ...message, content } : message,
      ),
    );
    this.matches.update((matches) =>
      matches.map((match) =>
        match.lastMessage?.id !== messageId
          ? match
          : { ...match, lastMessage: { ...match.lastMessage, content } },
      ),
    );
  }
}
