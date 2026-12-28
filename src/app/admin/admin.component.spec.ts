import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastService } from '../core/services/toast.service';
import { of, Subject, throwError } from 'rxjs';
import { createSpyObj, SpyObj } from '../../testing/spy';
import { DeletedAccount } from '../core/interfaces/deleted-account';
import { User } from '../core/interfaces/user';
import { AdminService } from '../core/services/admin.service';
import { userFixture } from '../core/testing/user.fixture';
import { AdminComponent } from './admin.component';

describe('AdminComponent', () => {
  const archived: DeletedAccount = {
    nickname: 'Bob',
    email: 'bob@pickme.com',
    deletionDate: new Date(),
    totalDislikes: 0,
    totalLikes: 0,
    totalMatches: 0,
    deletedBy: 'User',
  };
  let fixture: ComponentFixture<AdminComponent>;
  let component: AdminComponent;
  let adminService: SpyObj<AdminService>;
  let toast: SpyObj<ToastService>;

  /** Starts the back office with a first page of accounts. */
  async function start(
    users: User[] = [userFixture({ id: 2 })],
  ): Promise<void> {
    adminService.getAllUsers.mockReturnValue(of(users));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    adminService = createSpyObj<AdminService>([
      'getAdminStats',
      'getAllUsers',
      'getAllDeletedAccounts',
      'deleteUser',
    ]);
    toast = createSpyObj<ToastService>(['success', 'celebrate']);
    adminService.getAdminStats.mockReturnValue(
      of({
        totalUsers: 10,
        totalDeletedAccounts: 2,
        totalRecentUsers: 3,
        totalRecentDeletedAccounts: 1,
      }),
    );
    adminService.getAllUsers.mockReturnValue(of([]));
    adminService.getAllDeletedAccounts.mockReturnValue(of([archived]));
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [
        { provide: AdminService, useValue: adminService },
        { provide: ToastService, useValue: toast },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AdminComponent);
    component = fixture.componentInstance;
  });

  it('opens on the statistics and the first page of accounts', async () => {
    await start([userFixture({ id: 2 }), userFixture({ id: 3 })]);

    expect(component.adminStats()?.totalUsers).toBe(10);
    expect(component.users().length).toBe(2);
    expect(component.loading()).toBe(false);
    expect(component.searched()).toBe(true);
  });

  it('stops the loader when the accounts cannot be read', async () => {
    adminService.getAllUsers.mockReturnValue(
      throwError(() => new Error('offline')),
    );

    await fixture.whenStable();

    expect(component.loading()).toBe(false);
  });

  it('searches the accounts on the criteria of the form', async () => {
    await start();
    component.model.set({ email: 'bob', orderBy: 'totalLikes' });

    component.search(0);
    await fixture.whenStable();

    expect(adminService.getAllUsers).toHaveBeenCalledWith(
      { email: 'bob', orderBy: 'totalLikes' },
      0,
    );
  });

  it('switches to the archived accounts', async () => {
    await start();

    component.toggleUserOrDeleted('deleted');
    await fixture.whenStable();

    expect(component.isUserMode()).toBe(false);
    expect(component.deletedAccounts()).toEqual([archived]);
    expect(adminService.getAllDeletedAccounts).toHaveBeenCalled();
  });

  it('stays where it is when the current tab is asked for again', async () => {
    await start();
    const searchesSoFar = adminService.getAllUsers.mock.calls.length;

    component.toggleUserOrDeleted('user');
    await fixture.whenStable();

    expect(component.isUserMode()).toBe(true);
    expect(adminService.getAllUsers.mock.calls.length).toBe(searchesSoFar);
  });

  it('ignores the answer of a search that was superseded', async () => {
    await start();
    const slow = new Subject<User[]>();
    adminService.getAllUsers.mockReturnValueOnce(slow);
    component.search(1);
    TestBed.tick();
    adminService.getAllUsers.mockReturnValue(of([userFixture({ id: 9 })]));
    component.search(2);
    TestBed.tick();
    slow.next([userFixture({ id: 1 })]);
    await fixture.whenStable();

    expect(component.users().map((u) => u.id)).toEqual([9]);
  });

  it('follows the paginator', async () => {
    await start();

    component.handlePageEvent(2);
    await fixture.whenStable();

    expect(adminService.getAllUsers).toHaveBeenCalledWith(expect.anything(), 2);
  });

  it('searches again when the email field loses the focus after a search', async () => {
    await start();
    const searchesSoFar = adminService.getAllUsers.mock.calls.length;

    component.focusOut(0);
    await fixture.whenStable();

    expect(adminService.getAllUsers.mock.calls.length).toBe(searchesSoFar + 1);
  });

  it('does not search on an empty field that was never searched', async () => {
    await start();
    component.searched.set(false);
    const searchesSoFar = adminService.getAllUsers.mock.calls.length;

    component.focusOut(0);
    await fixture.whenStable();

    expect(adminService.getAllUsers.mock.calls.length).toBe(searchesSoFar);
  });

  it('removes a deleted account from the list', async () => {
    const user = userFixture({ id: 2 });
    await start([user, userFixture({ id: 3 })]);
    adminService.deleteUser.mockReturnValue(of(undefined));

    component.deleteUser(user);

    expect(component.users().map((u) => u.id)).toEqual([3]);
    expect(toast.success.mock.lastCall![1]).toBe('User Deleted');
  });

  it('says nothing when the deleted account was already gone from the list', async () => {
    await start([userFixture({ id: 3 })]);
    adminService.deleteUser.mockReturnValue(of(undefined));

    component.deleteUser(userFixture({ id: 2 }));

    expect(component.users().length).toBe(1);
    expect(toast.success).not.toHaveBeenCalled();
  });
});
