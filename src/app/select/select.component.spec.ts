import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { createSpyObj, SpyObj } from '../../testing/spy';
import { User } from '../core/interfaces/user';
import { DialogService } from '../core/services/dialog.service';
import { SelectService } from '../core/services/select.service';
import { ToastService } from '../core/services/toast.service';
import { userFixture } from '../core/testing/user.fixture';
import { SelectComponent } from './select.component';

describe('SelectComponent', () => {
  let fixture: ComponentFixture<SelectComponent>;
  let component: SelectComponent;
  let selectService: SpyObj<SelectService>;
  let dialogService: SpyObj<DialogService>;
  let toast: SpyObj<ToastService>;
  let router: Router;

  const alice = userFixture({
    id: 2,
    nickname: 'Alice',
    picturesLoaded: true,
  });

  beforeEach(async () => {
    selectService = createSpyObj<SelectService>([
      'getAllSelectedUsers',
      'getUserPictures',
      'addLike',
      'addDislike',
    ]);
    selectService.getAllSelectedUsers.mockReturnValue(of([]));
    selectService.getUserPictures.mockReturnValue(of([]));
    dialogService = createSpyObj<DialogService>(['openProfile']);
    toast = createSpyObj<ToastService>(['success', 'celebrate']);
    await TestBed.configureTestingModule({
      imports: [SelectComponent],
      providers: [
        provideRouter([]),
        { provide: SelectService, useValue: selectService },
        { provide: DialogService, useValue: dialogService },
        { provide: ToastService, useValue: toast },
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(SelectComponent);
    component = fixture.componentInstance;
  });

  /** Starts the screen with a first page of candidates. */
  function start(users: User[]): void {
    selectService.getAllSelectedUsers.mockReturnValueOnce(of(users));
    fixture.detectChanges();
  }

  function candidates(count: number): User[] {
    return Array.from({ length: count }, (_, index) =>
      userFixture({ id: index + 2, nickname: `user${index + 2}` }),
    );
  }

  it('deals the first page of candidates on arrival', () => {
    start(candidates(3));

    expect(selectService.getAllSelectedUsers).toHaveBeenCalledWith(0);
    expect(component.deck()).toHaveLength(2);
    expect(component.initLoading()).toBe(false);
    expect(fixture.nativeElement.querySelectorAll('app-card')).toHaveLength(2);
  });

  it('stops the loader when the candidates cannot be read', () => {
    selectService.getAllSelectedUsers.mockReturnValue(
      throwError(() => new Error('offline')),
    );

    fixture.detectChanges();

    expect(component.initLoading()).toBe(false);
    expect(component.loading()).toBe(false);
  });

  it('suggests widening the search when nobody is left', () => {
    start([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No user to show');
  });

  it('does not read two pages at once', () => {
    selectService.getAllSelectedUsers.mockReturnValue(new Subject<User[]>());
    fixture.detectChanges();

    component.loadUsers();

    expect(selectService.getAllSelectedUsers).toHaveBeenCalledTimes(1);
  });

  it('celebrates a returned like', () => {
    start([alice]);
    selectService.addLike.mockReturnValue(of('Alice'));

    component.like(alice);
    fixture.detectChanges();

    expect(component.users()).toEqual([]);
    expect(toast.celebrate.mock.lastCall![1]).toBe('Matched Alice');
    expect(fixture.nativeElement.textContent).toContain("It's a match!");

    component.viewMatch();
    expect(router.navigate).toHaveBeenCalledWith(['match']);

    component.closeMatch();
    expect(component.matched()).toBeUndefined();
  });

  it('moves on quietly when the like is not returned yet', () => {
    start([alice]);
    selectService.addLike.mockReturnValue(of(''));

    component.like(alice);

    expect(component.matched()).toBeUndefined();
    expect(component.users()).toEqual([]);
    expect(toast.success.mock.lastCall![1]).toBe('Liked Alice');
  });

  it('drops the profile on a dislike', () => {
    start([alice]);
    selectService.addDislike.mockReturnValue(of(undefined));

    component.dislike(alice);

    expect(component.users()).toEqual([]);
    expect(component.busy()).toBe(false);
    expect(toast.success.mock.lastCall![1]).toBe('Disliked Alice');
  });

  it('takes one decision at a time', () => {
    start([alice]);
    selectService.addLike.mockReturnValue(new Subject<string>());
    component.like(alice);

    component.like(alice);
    component.dislike(alice);

    expect(selectService.addLike).toHaveBeenCalledTimes(1);
    expect(selectService.addDislike).not.toHaveBeenCalled();
  });

  it('keeps the profile when a decision fails', () => {
    start([alice]);
    const failure = throwError(() => new Error('offline'));
    selectService.addLike.mockReturnValue(failure);
    selectService.addDislike.mockReturnValue(failure);

    component.like(alice);
    component.dislike(alice);

    expect(component.users()).toHaveLength(1);
    expect(component.busy()).toBe(false);
  });

  it('fills the deck again when it runs low, without dealing a profile twice', () => {
    const users = candidates(4);
    start(users);
    const next = userFixture({ id: 20 });
    selectService.getAllSelectedUsers.mockReturnValue(of([users[1], next]));
    selectService.addDislike.mockReturnValue(of(undefined));

    component.dislike(users[0]);

    expect(component.users().map((user) => user.id)).toEqual([3, 4, 5, 20]);
  });

  it('stops asking once the server has nothing new', () => {
    const users = candidates(3);
    start(users);
    selectService.getAllSelectedUsers.mockReturnValue(of([]));
    selectService.addDislike.mockReturnValue(of(undefined));

    component.dislike(users[0]);
    component.dislike(users[1]);

    expect(selectService.getAllSelectedUsers).toHaveBeenCalledTimes(2);
  });

  it('applies the decision taken on the profile sheet', () => {
    start([alice]);
    selectService.addLike.mockReturnValue(new Subject<string>());
    dialogService.openProfile.mockReturnValue(of('like'));

    component.moreInfo(alice);

    expect(dialogService.openProfile).toHaveBeenCalledWith({
      user: alice,
      mode: 'select',
    });
    expect(selectService.addLike).toHaveBeenCalledWith(2);
  });

  it('applies a dislike from the sheet, and nothing when it is closed', () => {
    start([alice]);
    selectService.addDislike.mockReturnValue(new Subject<void>());

    dialogService.openProfile.mockReturnValue(of(undefined));
    component.moreInfo(alice);
    expect(selectService.addDislike).not.toHaveBeenCalled();

    dialogService.openProfile.mockReturnValue(of('dislike'));
    component.moreInfo(alice);
    expect(selectService.addDislike).toHaveBeenCalledWith(2);
  });
});
