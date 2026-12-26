import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { createSpyObj, SpyObj } from '../../../testing/spy';
import { userFixture } from '../../core/testing/user.fixture';
import { DialogService } from '../../core/services/dialog.service';
import { UserCardComponent } from './user-card.component';

describe('UserCardComponent', () => {
  const user = userFixture({ id: 2, nickname: 'Alice' });
  let fixture: ComponentFixture<UserCardComponent>;
  let component: UserCardComponent;
  let dialogService: SpyObj<DialogService>;
  let deletions: number;

  beforeEach(async () => {
    dialogService = createSpyObj<DialogService>(['confirm', 'openProfile']);
    await TestBed.configureTestingModule({
      imports: [UserCardComponent],
      providers: [{ provide: DialogService, useValue: dialogService }],
    }).compileComponents();
    fixture = TestBed.createComponent(UserCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();
    deletions = 0;
    component.deleteEvent.subscribe(() => deletions++);
  });

  it('identifies the account by its email', () => {
    expect(fixture.nativeElement.textContent).toContain(user.email);
  });

  it('falls back on a placeholder for an account without a picture', () => {
    expect(fixture.nativeElement.querySelector('img').src).toContain(
      'No-Image.png',
    );
  });

  it('shows the thumbnail of the main picture of an account that has one', () => {
    fixture.componentRef.setInput(
      'user',
      userFixture({
        id: 2,
        pictures: [
          {
            id: 1,
            thumbnailUrl: '/picture/file/a_thumb.jpg',
            isMainPicture: true,
          },
        ],
      }),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img').src).toContain(
      '/picture/file/a_thumb.jpg',
    );
  });

  it('opens the profile sheet with the powers of an administrator', () => {
    dialogService.openProfile.mockReturnValue(of(undefined));

    component.moreInfo();

    expect(dialogService.openProfile).toHaveBeenCalledWith({
      user,
      mode: 'admin',
    });
    expect(dialogService.confirm).not.toHaveBeenCalled();
    expect(deletions).toBe(0);
  });

  it('reports the deletion once confirmed', () => {
    dialogService.openProfile.mockReturnValue(of('delete'));
    dialogService.confirm.mockReturnValueOnce(of(false));
    component.moreInfo();
    expect(deletions).toBe(0);

    dialogService.confirm.mockReturnValueOnce(of(true));
    component.moreInfo();

    expect(dialogService.confirm).toHaveBeenCalledWith('delete this user');
    expect(deletions).toBe(1);
  });
});
