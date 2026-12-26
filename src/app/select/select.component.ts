import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { SpinnerComponent } from '@brice150/socle-ui/spinner';
import { User } from '../core/interfaces/user';
import { DialogService } from '../core/services/dialog.service';
import { SelectService } from '../core/services/select.service';
import { ToastService } from '../core/services/toast.service';
import { pictureUrl } from '../core/utils/picture-url';
import { CardComponent } from './card/card.component';

/** The deck is filled again when no more than this is left in it. */
const REFILL_THRESHOLD = 3;

@Component({
  selector: 'app-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CardComponent, SpinnerComponent, RouterLink],
  templateUrl: './select.component.html',
  styleUrl: './select.component.css',
})
export class SelectComponent implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly selectService = inject(SelectService);
  private readonly dialogService = inject(DialogService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly users = signal<User[]>([]);
  readonly initLoading = signal(true);
  readonly loading = signal(false);
  /** A decision is travelling to the server: no other one is taken meanwhile. */
  readonly busy = signal(false);
  readonly matched = signal<User | undefined>(undefined);

  /** The card on top and the one peeking behind it. */
  readonly deck = computed(() => this.users().slice(0, 2));
  readonly matchedPicture = computed(() =>
    pictureUrl(this.matched()?.pictures?.[0]),
  );

  private readonly decided = new Set<number>();
  private exhausted = false;

  ngOnInit(): void {
    this.loadUsers();
  }

  /**
   * The server leaves out the profiles already liked or disliked, so the first page is always the
   * next one to show: what the deck already holds is skipped.
   */
  loadUsers(): void {
    if (this.loading()) {
      return;
    }
    this.loading.set(true);
    this.selectService
      .getAllSelectedUsers(0)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users: User[]) => {
          const known = new Set(this.users().map((user) => user.id));
          const added = users.filter(
            (user) => !known.has(user.id) && !this.decided.has(user.id!),
          );
          this.exhausted = added.length === 0;
          this.users.update((loaded) => [...loaded, ...added]);
          this.initLoading.set(false);
          this.loading.set(false);
        },
        // The interceptor reports the failure; the screen only has to stop spinning.
        error: () => {
          this.initLoading.set(false);
          this.loading.set(false);
        },
      });
  }

  like(user: User): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.selectService
      .addLike(user.id!)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (matchNotification: string) => {
          this.remove(user);
          if (matchNotification) {
            this.matched.set(user);
            this.toast.celebrate(
              'You have a match with ' + matchNotification,
              'Matched ' + matchNotification,
            );
          } else {
            this.toast.success(
              'You have liked ' + user.nickname,
              'Liked ' + user.nickname,
            );
          }
        },
        error: () => this.busy.set(false),
      });
  }

  dislike(user: User): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.selectService
      .addDislike(user.id!)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.remove(user);
          this.toast.success(
            'You have disliked ' + user.nickname,
            'Disliked ' + user.nickname,
          );
        },
        error: () => this.busy.set(false),
      });
  }

  moreInfo(user: User): void {
    this.dialogService
      .openProfile({ user, mode: 'select' })
      .subscribe((action) => {
        if (action === 'like') {
          this.like(user);
        } else if (action === 'dislike') {
          this.dislike(user);
        }
      });
  }

  closeMatch(): void {
    this.matched.set(undefined);
  }

  viewMatch(): void {
    this.router.navigate(['match']);
  }

  private remove(user: User): void {
    this.decided.add(user.id!);
    this.users.update((users) => users.filter((other) => other.id !== user.id));
    this.busy.set(false);
    if (this.users().length <= REFILL_THRESHOLD && !this.exhausted) {
      this.loadUsers();
    }
  }
}
