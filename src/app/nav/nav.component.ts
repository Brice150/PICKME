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
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TabBarComponent, TabBarItem } from '@brice150/socle-ui/tab-bar';
import { EMPTY, catchError, startWith, switchMap, takeUntil } from 'rxjs';
import { Notification } from '../core/interfaces/notification';
import { ConnectService } from '../core/services/connect.service';
import { NotificationService } from '../core/services/notification.service';
import { ToastService } from '../core/services/toast.service';
import { NotificationsComponent } from './notifications/notifications.component';

@Component({
  selector: 'app-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterLinkActive,
    TabBarComponent,
    NotificationsComponent,
  ],
  templateUrl: './nav.component.html',
  styleUrl: './nav.component.css',
  host: { '(document:keydown.escape)': 'closeNotifications()' },
})
export class NavComponent implements OnInit {
  readonly connectService = inject(ConnectService);
  private readonly notificationService = inject(NotificationService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly isNotificationsActive = signal(false);
  readonly notifications = signal<Notification[]>([]);
  /** Drives the badge, so it is derived from the list instead of being counted by the template. */
  readonly unseenNotificationsCount = computed(
    () =>
      this.notifications().filter(
        (notification: Notification) => !notification.seen,
      ).length,
  );

  readonly links = computed<TabBarItem[]>(() => [
    { label: 'Discover', icon: 'bx-compass', link: '/select' },
    { label: 'Matches', icon: 'bx-message-rounded-dots', link: '/match' },
    { label: 'Profile', icon: 'bx-user', link: '/profile' },
    ...(this.connectService.isAdmin()
      ? [{ label: 'Admin', icon: 'bx-shield', link: '/admin' }]
      : []),
  ]);

  ngOnInit(): void {
    this.connectService.connectedUserReady$
      .pipe(
        switchMap(() =>
          // Read once on connection, then again on every signal the server sends.
          this.notificationService.serverEvents$.pipe(
            startWith(undefined),
            // A failed read costs one refresh, not the whole subscription: the bell keeps
            // following the stream and catches up on the next event.
            switchMap(() =>
              this.notificationService
                .getAllUserNotifications()
                .pipe(catchError(() => EMPTY)),
            ),
            takeUntil(this.connectService.loggedOut$),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((notifications: Notification[]) => {
        if (
          this.router.url === '/match' &&
          notifications[0]?.link !== 'unmatch' &&
          notifications[0]?.link !== 'delete'
        ) {
          this.setAllNotificationsToSeenWithNewNotifications(notifications);
        } else {
          this.notifications.set(notifications);
        }
      });
  }

  toggleNotifications(): void {
    if (this.isNotificationsActive()) {
      this.closeNotifications();
    } else {
      this.isNotificationsActive.set(true);
    }
  }

  closeNotifications(): void {
    if (!this.isNotificationsActive()) {
      return;
    }
    this.isNotificationsActive.set(false);
    this.setAllNotificationsToSeen();
  }

  setAllNotificationsToSeen(): void {
    this.markAsSeen(this.notifications());
  }

  setAllNotificationsToSeenWithNewNotifications(
    notifications: Notification[],
  ): void {
    this.markAsSeen(notifications);
  }

  goTo(): void {
    this.closeNotifications();
    this.router.navigate(['match']);
  }

  logout(): void {
    this.isNotificationsActive.set(false);
    this.connectService.logout();
    this.toast.success('You are logged out', 'Logged Out');
  }

  /**
   * Marks a batch as read on the server, then publishes it read. The batch is republished instead
   * of being edited in place: the badge is derived from the list, and a signal only reports a
   * value it has been given.
   */
  private markAsSeen(notifications: Notification[]): void {
    if (
      !notifications.some((notification: Notification) => !notification.seen)
    ) {
      return;
    }
    this.notificationService.markUserNotificationsAsSeen().subscribe({
      next: () => {
        this.notifications.set(
          notifications.map((notification: Notification) => ({
            ...notification,
            seen: true,
          })),
        );
      },
    });
  }
}
