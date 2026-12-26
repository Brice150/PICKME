import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ToastService } from '../core/services/toast.service';
import { Subject, of, throwError } from 'rxjs';
import { createSpyObj, SpyObj } from '../../testing/spy';
import { Notification } from '../core/interfaces/notification';
import { User } from '../core/interfaces/user';
import { userFixture } from '../core/testing/user.fixture';
import { ConnectService } from '../core/services/connect.service';
import { NotificationService } from '../core/services/notification.service';
import { NavComponent } from './nav.component';

describe('NavComponent', () => {
  let fixture: ComponentFixture<NavComponent>;
  let component: NavComponent;
  let connectService: SpyObj<ConnectService>;
  let notificationService: SpyObj<NotificationService>;
  let toast: SpyObj<ToastService>;
  let router: Router;
  let connectedUserReady$: Subject<void>;
  let serverEvents$: Subject<void>;
  let loggedOut$: Subject<void>;

  function notification(
    id: number,
    seen: boolean,
    link = 'match',
  ): Notification {
    return { id, content: 'content', link, date: new Date(), seen };
  }

  /** Simulates a batch of notifications arriving after a signal from the server. */
  function receive(notifications: Notification[], url = '/select'): void {
    notificationService.getAllUserNotifications.mockReturnValue(
      of(notifications),
    );
    Object.defineProperty(router, 'url', { value: url, configurable: true });
    connectedUserReady$.next();
  }

  beforeEach(async () => {
    connectedUserReady$ = new Subject<void>();
    loggedOut$ = new Subject<void>();
    connectService = {
      connectedUser: signal<User | undefined>(userFixture()),
      connectedUserReady$,
      loggedOut$,
      logout: vi.fn(),
      isAdmin: vi.fn().mockReturnValue(false),
    } as unknown as SpyObj<ConnectService>;
    serverEvents$ = new Subject<void>();
    notificationService = {
      serverEvents$,
      getAllUserNotifications: vi.fn(),
      markUserNotificationsAsSeen: vi.fn(),
    } as unknown as SpyObj<NotificationService>;
    toast = createSpyObj<ToastService>(['success', 'celebrate']);
    notificationService.markUserNotificationsAsSeen.mockReturnValue(
      of(undefined),
    );
    await TestBed.configureTestingModule({
      imports: [NavComponent],
      providers: [
        { provide: ConnectService, useValue: connectService },
        { provide: NotificationService, useValue: notificationService },
        { provide: ToastService, useValue: toast },
        provideRouter([]),
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    Object.defineProperty(router, 'url', {
      value: '/select',
      configurable: true,
    });
    fixture = TestBed.createComponent(NavComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('waits for the account to be loaded before reading the notifications', () => {
    expect(notificationService.getAllUserNotifications).not.toHaveBeenCalled();

    receive([notification(1, false)]);

    expect(component.notifications().length).toBe(1);
  });

  it('keeps following the stream after a read has failed', () => {
    notificationService.getAllUserNotifications.mockReturnValue(
      throwError(() => new Error('offline')),
    );
    connectedUserReady$.next();

    notificationService.getAllUserNotifications.mockReturnValue(
      of([notification(1, false)]),
    );
    serverEvents$.next();

    expect(component.notifications().length).toBe(1);
  });

  it('counts the notifications that have not been seen', () => {
    receive([
      notification(1, false),
      notification(2, true),
      notification(3, false),
    ]);

    expect(component.unseenNotificationsCount()).toBe(2);
  });

  it('marks the notifications as seen while the user reads the conversations', () => {
    receive([notification(1, false)], '/match');

    expect(notificationService.markUserNotificationsAsSeen).toHaveBeenCalled();
    expect(component.notifications()[0].seen).toBe(true);
  });

  it('leaves an unmatch unread even on the conversations screen', () => {
    receive([notification(1, false, 'unmatch')], '/match');

    expect(
      notificationService.markUserNotificationsAsSeen,
    ).not.toHaveBeenCalled();
    expect(component.notifications()[0].seen).toBe(false);
  });

  it('marks the notifications as seen when their panel is closed', () => {
    receive([notification(1, false)]);
    component.toggleNotifications();

    component.toggleNotifications();

    expect(notificationService.markUserNotificationsAsSeen).toHaveBeenCalled();
    expect(component.notifications()[0].seen).toBe(true);
  });

  it('does not call the API when every notification has already been seen', () => {
    receive([notification(1, true)]);
    component.toggleNotifications();

    component.toggleNotifications();

    expect(
      notificationService.markUserNotificationsAsSeen,
    ).not.toHaveBeenCalled();
  });

  it('closes the notification panel on Escape', () => {
    receive([notification(1, true)]);
    component.toggleNotifications();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(component.isNotificationsActive()).toBe(false);
  });

  it('opens the conversations and closes the panel', () => {
    component.toggleNotifications();

    component.goTo();

    expect(router.navigate).toHaveBeenCalledWith(['match']);
    expect(component.isNotificationsActive()).toBe(false);
  });

  it('logs the user out and closes the panel', () => {
    component.toggleNotifications();

    component.logout();

    expect(connectService.logout).toHaveBeenCalled();
    expect(component.isNotificationsActive()).toBe(false);
    expect(toast.success.mock.lastCall![1]).toBe('Logged Out');
  });

  it('offers the back office to an administrator only', () => {
    expect(component.links().map((link) => link.label)).toEqual([
      'Discover',
      'Matches',
      'Profile',
    ]);
  });
});
