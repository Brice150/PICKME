import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { createSpyObj, SpyObj } from '../../../testing/spy';
import { Picture } from '../../core/interfaces/picture';
import { User } from '../../core/interfaces/user';
import { ProfileService } from '../../core/services/profile.service';
import { ToastService } from '../../core/services/toast.service';
import { userFixture } from '../../core/testing/user.fixture';
import { PicturesComponent } from './pictures.component';

describe('PicturesComponent', () => {
  let fixture: ComponentFixture<PicturesComponent>;
  let component: PicturesComponent;
  let profileService: SpyObj<ProfileService>;
  let toast: SpyObj<ToastService>;
  let user: User;
  let refreshes: string[];

  function picture(id: number, isMainPicture: boolean): Picture {
    return { id, url: `/picture/file/${id}.jpg`, isMainPicture };
  }

  /** Renders the album of the connected user. */
  function render(pictures: Picture[]): void {
    user = userFixture({ pictures });
    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();
  }

  function photo(): File {
    return new File(['bytes'], 'photo.png', { type: 'image/png' });
  }

  /** Lets the resizing, which goes through the reader and the image decoder, finish. */
  async function settled(): Promise<void> {
    await vi.waitFor(() => expect(component.isLoading()).toBe(false));
  }

  beforeEach(async () => {
    HTMLCanvasElement.prototype.toBlob = (callback: BlobCallback) =>
      callback(new Blob(['jpeg'], { type: 'image/jpeg' }));
    profileService = createSpyObj<ProfileService>([
      'addPicture',
      'deletePicture',
      'selectMainPicture',
    ]);
    toast = createSpyObj<ToastService>(['error']);
    await TestBed.configureTestingModule({
      imports: [PicturesComponent],
      providers: [
        { provide: ProfileService, useValue: profileService },
        { provide: ToastService, useValue: toast },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(PicturesComponent);
    component = fixture.componentInstance;
    refreshes = [];
    component.refreshEvent.subscribe((message) => refreshes.push(message));
  });

  it('shows one free place per picture still allowed', () => {
    render([picture(1, true)]);

    expect(component.freeSlots()).toHaveLength(5);
  });

  it('sends the chosen pictures one after the other, up to six', async () => {
    render([1, 2, 3, 4].map((id) => picture(id, id === 1)));
    profileService.addPicture
      .mockReturnValueOnce(of(picture(5, false)))
      .mockReturnValueOnce(of(picture(6, false)));

    component.addPicture([photo(), photo(), photo()]);
    await settled();

    expect(profileService.addPicture).toHaveBeenCalledTimes(2);
    expect(user.pictures).toHaveLength(6);
    expect(refreshes).toEqual(['Picture Added', 'Picture Added']);
  });

  it('does nothing without a chosen file', () => {
    render([]);

    component.addPicture(null);

    expect(component.isLoading()).toBe(false);
    expect(profileService.addPicture).not.toHaveBeenCalled();
  });

  it('reports a file that is not a picture', async () => {
    render([]);
    HTMLCanvasElement.prototype.toBlob = (callback: BlobCallback) =>
      callback(null);

    component.addPicture([photo()]);
    await settled();

    expect(toast.error).toHaveBeenCalled();
  });

  it('leaves the refusal of the server to the interceptor', async () => {
    render([]);
    profileService.addPicture.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403 })),
    );

    component.addPicture([photo()]);
    await settled();

    expect(toast.error).not.toHaveBeenCalled();
  });

  it('moves the main flag to the promoted picture', () => {
    render([picture(1, true), picture(2, false)]);
    profileService.selectMainPicture.mockReturnValue(of(undefined));

    component.selectMainPicture(2);

    expect(user.pictures?.map((p) => p.isMainPicture)).toEqual([false, true]);
    expect(refreshes).toEqual(['Main Picture Selected']);
    expect(component.isLoading()).toBe(false);
  });

  it('removes a deleted picture from the album', () => {
    render([picture(1, true), picture(2, false)]);
    profileService.deletePicture.mockReturnValue(of(undefined));

    component.deletePicture(2);

    expect(user.pictures?.map((p) => p.id)).toEqual([1]);
    expect(refreshes).toEqual(['Picture Deleted']);
  });

  it('promotes the next picture when the main one is deleted', () => {
    render([picture(1, true), picture(2, false)]);
    profileService.deletePicture.mockReturnValue(of(undefined));

    component.deletePicture(1);

    expect(user.pictures?.map((p) => p.id)).toEqual([2]);
    expect(user.pictures?.[0].isMainPicture).toBe(true);
  });

  it('leaves the album untouched when the deleted picture is already gone', () => {
    render([picture(1, true)]);
    profileService.deletePicture.mockReturnValue(of(undefined));

    component.deletePicture(99);

    expect(user.pictures?.length).toBe(1);
    expect(refreshes).toEqual([]);
  });

  it('releases the buttons when a change fails', () => {
    render([picture(1, true), picture(2, false)]);
    const failure = throwError(() => new Error('offline'));
    profileService.deletePicture.mockReturnValue(failure);
    profileService.selectMainPicture.mockReturnValue(failure);

    component.deletePicture(2);
    component.selectMainPicture(2);

    expect(component.isLoading()).toBe(false);
  });
});
