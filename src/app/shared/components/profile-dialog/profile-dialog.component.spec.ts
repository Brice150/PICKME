import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { createSpyObj, SpyObj } from '../../../../testing/spy';
import { Smokes } from '../../../core/enums/smokes';
import { User } from '../../../core/interfaces/user';
import { SelectService } from '../../../core/services/select.service';
import { userFixture } from '../../../core/testing/user.fixture';
import {
  ProfileDialogComponent,
  ProfileDialogData,
} from './profile-dialog.component';

describe('ProfileDialogComponent', () => {
  let fixture: ComponentFixture<ProfileDialogComponent>;
  let dialogRef: SpyObj<DialogRef<string>>;
  let selectService: SpyObj<SelectService>;

  beforeEach(() => {
    dialogRef = createSpyObj<DialogRef<string>>(['close']);
    selectService = createSpyObj<SelectService>(['getUserPictures']);
    selectService.getUserPictures.mockReturnValue(
      of([
        { id: 1, url: '/picture/file/a.jpg', isMainPicture: true },
        { id: 2, url: '/picture/file/b.jpg', isMainPicture: false },
      ]),
    );
  });

  function open(mode: ProfileDialogData['mode'], user: Partial<User>): void {
    TestBed.configureTestingModule({
      providers: [
        { provide: DialogRef, useValue: dialogRef },
        { provide: DIALOG_DATA, useValue: { user: userFixture(user), mode } },
        { provide: SelectService, useValue: selectService },
      ],
    });
    fixture = TestBed.createComponent(ProfileDialogComponent);
    fixture.detectChanges();
  }

  function click(title: string): void {
    fixture.nativeElement.querySelector(`[title="${title}"]`).click();
  }

  it('shows the whole profile with its album', () => {
    open('select', {
      id: 2,
      nickname: 'Alice',
      height: 170,
      description: 'Hello there',
      preferences: { smokes: Smokes.NO },
    });

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Alice');
    expect(text).toContain('170 cm');
    expect(text).toContain('Hello there');
    expect(text).toContain(Smokes.NO);
    expect(fixture.componentInstance.photos()).toHaveLength(2);
  });

  it('reports the decision taken about a candidate', () => {
    open('select', { id: 2 });

    click('Like');
    click('Dislike');
    click('Close');

    expect(dialogRef.close.mock.calls).toEqual([['like'], ['dislike'], []]);
  });

  it('offers to unmatch a match, keeping its main picture on a failure', () => {
    selectService.getUserPictures.mockReturnValue(
      throwError(() => new Error('offline')),
    );
    open('match', { id: 2, pictures: [{ id: 1, isMainPicture: true }] });

    click('Dislike');

    expect(dialogRef.close).toHaveBeenCalledWith('dislike');
    expect(fixture.componentInstance.photos()).toHaveLength(1);
  });

  it('offers an administrator to delete, without reading the album', () => {
    open('admin', { id: 2 });

    click('Delete User');

    expect(dialogRef.close).toHaveBeenCalledWith('delete');
    expect(selectService.getUserPictures).not.toHaveBeenCalled();
  });
});
